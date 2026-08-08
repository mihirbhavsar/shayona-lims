import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let config = await prisma.barcodeConfig.findFirst();
  if (!config) {
    config = await prisma.barcodeConfig.create({ data: {} });
  }
  return NextResponse.json({ config });
}

export async function PUT(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  let config = await prisma.barcodeConfig.findFirst();
  config = config
    ? await prisma.barcodeConfig.update({ where: { id: config.id }, data: body })
    : await prisma.barcodeConfig.create({ data: body });

  return NextResponse.json({ config });
}
