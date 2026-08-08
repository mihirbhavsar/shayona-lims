import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: NextRequest) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (role !== "PATHOLOGIST" && role !== "SYSTEM_ADMIN") {
    return NextResponse.json({ error: "Only a Pathologist / Lab Director can authorize a report." }, { status: 403 });
  }

  const { orderId, remarks } = await req.json();
  const userId = (session!.user as any).id as string;

  try {
    const order = await prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { samples: { include: { results: true } } },
    });

    const allResults = order.samples.flatMap((s) => s.results);
    const unverified = allResults.filter((r) => r.status !== "VERIFIED");
    if (unverified.length > 0) {
      return NextResponse.json(
        { error: `${unverified.length} result(s) are not yet pathologist-verified. All results must be verified before authorization.` },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const authorization = await tx.sampleAuthorization.create({
        data: { orderId, authorizedById: userId, remarks: remarks || undefined },
      });

      await tx.order.update({ where: { id: orderId }, data: { status: "AUTHORIZED" } });
      await tx.sample.updateMany({ where: { orderId }, data: { status: "ARCHIVED" } });

      await tx.auditLog.create({
        data: {
          userId,
          action: "APPROVE",
          entityType: "Order",
          entityId: orderId,
          newValue: authorization,
          reason: remarks,
        },
      });

      return authorization;
    });

    return NextResponse.json({ authorization: result }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Authorization failed" }, { status: 400 });
  }
}
