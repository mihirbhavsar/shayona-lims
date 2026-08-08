import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

const MODULES = [
  "patients",
  "sample_registration",
  "sample_collection",
  "sample_accessioning",
  "result_entry",
  "authorization",
  "billing",
  "masters",
];

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const roles = await prisma.role.findMany({
    include: { permissions: true },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({ roles, modules: MODULES });
}
