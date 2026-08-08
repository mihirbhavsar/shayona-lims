import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET(req: NextRequest, { params }: { params: Promise<{ model: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { model } = await params;
  const labelField = req.nextUrl.searchParams.get("labelField") ?? "name";

  const delegate = (prisma as unknown as Record<string, any>)[model];
  if (!delegate) return NextResponse.json({ error: "Unknown model" }, { status: 404 });

  const items = await delegate.findMany({
    where: { isActive: true },
    select: { id: true, [labelField]: true },
    orderBy: { [labelField]: "asc" },
    take: 500,
  });

  return NextResponse.json({
    items: items.map((i: any) => ({ value: i.id, label: i[labelField] })),
  });
}
