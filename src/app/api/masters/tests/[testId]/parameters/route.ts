import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ testId: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { testId } = await params;
  const test = await prisma.test.findUnique({
    where: { id: testId },
    include: { parameters: { include: { unit: true, referenceRanges: true }, orderBy: { displayOrder: "asc" } } },
  });
  if (!test) return NextResponse.json({ error: "Test not found" }, { status: 404 });
  return NextResponse.json({ test });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ testId: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { testId } = await params;
  const body = await req.json();

  const parameter = await prisma.testParameter.create({
    data: {
      testId,
      name: body.name,
      unitId: body.unitId || undefined,
      decimalPlaces: body.decimalPlaces ?? 2,
      displayOrder: body.displayOrder ?? 0,
      referenceRanges: {
        create: [
          {
            gender: body.gender ?? "ANY",
            ageMinYears: body.ageMinYears ?? 0,
            ageMaxYears: body.ageMaxYears ?? 120,
            lowValue: body.lowValue ?? undefined,
            highValue: body.highValue ?? undefined,
            panicLow: body.panicLow ?? undefined,
            panicHigh: body.panicHigh ?? undefined,
          },
        ],
      },
    },
    include: { unit: true, referenceRanges: true },
  });

  return NextResponse.json({ parameter }, { status: 201 });
}
