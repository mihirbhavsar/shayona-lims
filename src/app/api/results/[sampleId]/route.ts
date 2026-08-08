import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ sampleId: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { sampleId } = await params;

  const sample = await prisma.sample.findUnique({
    where: { id: sampleId },
    include: {
      order: { include: { patient: true } },
      results: {
        include: {
          test: { include: { parameters: { include: { unit: true, referenceRanges: true } } } },
          values: true,
          enteredBy: true,
          verifiedBy: true,
        },
      },
    },
  });

  if (!sample) return NextResponse.json({ error: "Sample not found" }, { status: 404 });
  return NextResponse.json({ sample });
}

function pickRange(ranges: any[], gender: string, ageYears: number) {
  const candidates = ranges.filter(
    (r) => (r.gender === gender || r.gender === "ANY") && ageYears >= r.ageMinYears && ageYears <= r.ageMaxYears
  );
  // Prefer an exact gender match over ANY
  return candidates.sort((a, b) => (a.gender === gender ? -1 : 1))[0] ?? ranges[0];
}

function computeFlag(value: number, range: any | undefined) {
  if (!range) return "NORMAL";
  if (range.panicLow != null && value <= Number(range.panicLow)) return "PANIC_LOW";
  if (range.panicHigh != null && value >= Number(range.panicHigh)) return "PANIC_HIGH";
  if (range.lowValue != null && value < Number(range.lowValue)) return "LOW";
  if (range.highValue != null && value > Number(range.highValue)) return "HIGH";
  return "NORMAL";
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ sampleId: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { sampleId } = await params;
  const body = await req.json();
  const { testResultId, values } = body as {
    testResultId: string;
    values: { testParameterId: string; numericValue?: number; textValue?: string; panicComment?: string }[];
  };

  const userId = (session.user as any).id as string;

  try {
    const testResult = await prisma.testResult.findUniqueOrThrow({
      where: { id: testResultId },
      include: { test: { include: { parameters: { include: { referenceRanges: true } } } }, sample: { include: { order: { include: { patient: true } } } } },
    });

    if (testResult.isLocked && testResult.lockedById && testResult.lockedById !== userId) {
      return NextResponse.json({ error: "This result is currently locked for pathologist review." }, { status: 409 });
    }

    const patient = testResult.sample.order.patient;
    const gender = patient.gender === "FEMALE" ? "FEMALE" : patient.gender === "MALE" ? "MALE" : "ANY";
    const ageYears = patient.ageYears ?? 30;

    for (const v of values) {
      const param = testResult.test.parameters.find((p) => p.id === v.testParameterId);
      const range = param ? pickRange(param.referenceRanges, gender, ageYears) : undefined;

      let flag: string = "NORMAL";
      if (v.numericValue !== undefined && v.numericValue !== null) {
        flag = computeFlag(Number(v.numericValue), range);
      }

      if ((flag === "PANIC_LOW" || flag === "PANIC_HIGH") && !v.panicComment) {
        return NextResponse.json(
          { error: `A comment is required for the critical/panic value on "${param?.name ?? "parameter"}".` },
          { status: 400 }
        );
      }

      await prisma.resultValue.upsert({
        where: {
          // composite lookup via findFirst-like unique — testResultId+testParameterId isn't
          // declared unique in schema, so we upsert manually below instead.
          id: (await prisma.resultValue.findFirst({
            where: { testResultId, testParameterId: v.testParameterId },
          }))?.id ?? "___none___",
        },
        update: {
          numericValue: v.numericValue ?? undefined,
          textValue: v.textValue ?? undefined,
          flag: flag as any,
          panicComment: v.panicComment ?? undefined,
        },
        create: {
          testResultId,
          testParameterId: v.testParameterId,
          numericValue: v.numericValue ?? undefined,
          textValue: v.textValue ?? undefined,
          flag: flag as any,
          panicComment: v.panicComment ?? undefined,
        },
      });
    }

    const updated = await prisma.testResult.update({
      where: { id: testResultId },
      data: { status: "ENTERED", enteredById: userId, enteredAt: new Date(), isLocked: true, lockedById: userId },
      include: { values: true },
    });

    await prisma.auditLog.create({
      data: {
        userId,
        action: "UPDATE",
        entityType: "TestResult",
        entityId: testResultId,
        newValue: updated,
      },
    });

    return NextResponse.json({ testResult: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Save failed" }, { status: 400 });
  }
}
