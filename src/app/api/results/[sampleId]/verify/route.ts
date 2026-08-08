import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function POST(req: NextRequest, { params }: { params: Promise<{ sampleId: string }> }) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (role !== "PATHOLOGIST" && role !== "SYSTEM_ADMIN") {
    return NextResponse.json({ error: "Only a Pathologist / Lab Director can verify results." }, { status: 403 });
  }

  const { testResultId } = await req.json();
  const userId = (session!.user as any).id as string;

  try {
    const testResult = await prisma.testResult.update({
      where: { id: testResultId },
      data: { status: "VERIFIED", verifiedById: userId, verifiedAt: new Date(), isLocked: false, lockedById: null },
    });

    await prisma.auditLog.create({
      data: {
        userId,
        action: "SIGN_OFF",
        entityType: "TestResult",
        entityId: testResultId,
        newValue: testResult,
      },
    });

    return NextResponse.json({ testResult });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Verification failed" }, { status: 400 });
  }
}
