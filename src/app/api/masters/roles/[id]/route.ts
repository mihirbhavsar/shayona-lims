import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const role = (session?.user as any)?.role;
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (role !== "SYSTEM_ADMIN") return NextResponse.json({ error: "Only System Admin can edit permissions." }, { status: 403 });

  const { id } = await params; // roleId
  const { module, action, value } = await req.json();

  const permission = await prisma.permission.upsert({
    where: { roleId_module: { roleId: id, module } },
    update: { [action]: value },
    create: { roleId: id, module, [action]: value },
  });

  return NextResponse.json({ permission });
}
