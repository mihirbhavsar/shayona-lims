import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { generateCode } from "@/lib/utils";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const {
    patientId, // if reusing an existing patient
    patient, // { firstName, lastName, gender, ageYears, phone, ... } if new
    branchId,
    doctorId,
    referredById,
    b2bClientId,
    isUrgent,
    itemTestIds = [],
    itemPanelIds = [],
    discountAmount = 0,
    payment, // { amount, paymentModeId, referenceNumber }
  } = body;

  if (!branchId) return NextResponse.json({ error: "Branch is required" }, { status: 400 });
  if (itemTestIds.length === 0 && itemPanelIds.length === 0) {
    return NextResponse.json({ error: "Select at least one test or panel" }, { status: 400 });
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      let resolvedPatientId = patientId as string | undefined;

      if (!resolvedPatientId) {
        const year = new Date().getFullYear();
        const countThisYear = await tx.patient.count({ where: { createdAt: { gte: new Date(`${year}-01-01`) } } });
        const patientCode = generateCode("PAT", countThisYear + 1, year);
        const created = await tx.patient.create({
          data: {
            patientCode,
            titleName: patient.titleName || undefined,
            firstName: patient.firstName,
            lastName: patient.lastName || undefined,
            gender: patient.gender,
            ageYears: patient.ageYears ? Number(patient.ageYears) : undefined,
            dateOfBirth: patient.dateOfBirth ? new Date(patient.dateOfBirth) : undefined,
            phone: patient.phone || undefined,
            email: patient.email || undefined,
            address: patient.address || undefined,
            branchId,
          },
        });
        resolvedPatientId = created.id;
      }

      const tests = itemTestIds.length
        ? await tx.test.findMany({ where: { id: { in: itemTestIds } } })
        : [];
      const panels = itemPanelIds.length
        ? await tx.panel.findMany({ where: { id: { in: itemPanelIds } } })
        : [];

      const totalAmount =
        tests.reduce((sum, t) => sum + Number(t.price), 0) +
        panels.reduce((sum, p) => sum + Number(p.price), 0);

      const year = new Date().getFullYear();
      const orderCountThisYear = await tx.order.count({ where: { createdAt: { gte: new Date(`${year}-01-01`) } } });
      const orderNumber = generateCode("ORD", orderCountThisYear + 1, year);

      const order = await tx.order.create({
        data: {
          orderNumber,
          patientId: resolvedPatientId!,
          branchId,
          doctorId: doctorId || undefined,
          referredById: referredById || undefined,
          b2bClientId: b2bClientId || undefined,
          isUrgent: Boolean(isUrgent),
          totalAmount,
          discountAmount: Number(discountAmount) || 0,
          paidAmount: payment?.amount ? Number(payment.amount) : 0,
          registeredById: (session.user as any).id,
          items: {
            create: [
              ...tests.map((t) => ({ testId: t.id, price: t.price })),
              ...panels.map((p) => ({ panelId: p.id, price: p.price })),
            ],
          },
        },
        include: { items: true },
      });

      // One sample per distinct specimen implied by selected tests (simplified:
      // one barcode per order line here; a fuller build would group by specimen type).
      const specimenSeed = await tx.sample.count();
      const barcodeConfig = await tx.barcodeConfig.findFirst();
      const prefix = barcodeConfig?.prefix ?? "SH";
      const startSeq = barcodeConfig?.startingSeq ?? 100000;

      const sample = await tx.sample.create({
        data: {
          barcode: `${prefix}${startSeq + specimenSeed}`,
          orderId: order.id,
          status: "PENDING_COLLECTION",
        },
      });

      await tx.chainOfCustodyLog.create({
        data: {
          sampleId: sample.id,
          event: "REGISTERED",
          handledBy: (session.user as any).name,
          notes: "Sample slot created at registration",
        },
      });

      // Pre-create pending TestResult rows for every ordered test (including panel tests)
      const panelTestIds = panels.length
        ? (
            await tx.panelTest.findMany({ where: { panelId: { in: panels.map((p) => p.id) } } })
          ).map((pt) => pt.testId)
        : [];
      const allTestIds = Array.from(new Set([...tests.map((t) => t.id), ...panelTestIds]));

      if (allTestIds.length) {
        await tx.testResult.createMany({
          data: allTestIds.map((testId) => ({ sampleId: sample.id, testId, status: "PENDING" })),
          skipDuplicates: true,
        });
      }

      if (payment?.amount && Number(payment.amount) > 0) {
        await tx.payment.create({
          data: {
            orderId: order.id,
            amount: Number(payment.amount),
            paymentModeId: payment.paymentModeId,
            referenceNumber: payment.referenceNumber || undefined,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: (session.user as any).id,
          action: "CREATE",
          entityType: "Order",
          entityId: order.id,
          newValue: order,
        },
      });

      return { order, sample };
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: err.message ?? "Registration failed" }, { status: 400 });
  }
}
