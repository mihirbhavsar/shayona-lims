import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { action, storageLocation, rejectionReason } = await req.json();
  const userId = (session.user as any).id as string;
  const userName = (session.user as any).name as string;

  try {
    const sample = await prisma.$transaction(async (tx) => {
      const current = await tx.sample.findUniqueOrThrow({ where: { id } });

      let data: any = {};
      let event = "";

      switch (action) {
        case "collect":
          data = { status: "COLLECTED", collectedById: userId, collectedAt: new Date() };
          event = "COLLECTED";
          break;
        case "accession":
          data = { status: "RECEIVED", accessionedById: userId, accessionedAt: new Date(), storageLocation };
          event = "RECEIVED_AT_LAB";
          break;
        case "start_processing":
          data = { status: "PROCESSING" };
          event = "TRANSFERRED";
          break;
        case "approve":
          data = { status: "APPROVED" };
          event = "ALIQUOTED";
          break;
        case "reject":
          data = { status: "REJECTED", rejectionReason };
          event = "REJECTED";
          break;
        case "rerun":
          data = { status: "RERUN" };
          event = "RERUN_REQUESTED";
          break;
        case "archive":
          data = { status: "ARCHIVED" };
          event = "ARCHIVED";
          break;
        default:
          throw new Error("Unknown action");
      }

      const updated = await tx.sample.update({ where: { id }, data });

      await tx.chainOfCustodyLog.create({
        data: {
          sampleId: id,
          event,
          location: storageLocation,
          handledBy: userName,
          notes: rejectionReason,
        },
      });

      await tx.auditLog.create({
        data: {
          userId,
          action: "UPDATE",
          entityType: "Sample",
          entityId: id,
          previousValue: current,
          newValue: updated,
          reason: rejectionReason,
        },
      });

      return updated;
    });

    return NextResponse.json({ sample });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Update failed" }, { status: 400 });
  }
}
