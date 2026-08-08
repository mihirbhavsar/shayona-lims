import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getMasterConfig } from "@/lib/masters-config";
import { auth } from "@/auth";

/** Access an arbitrary Prisma model delegate by its lowerCamelCase name. */
function modelDelegate(prismaModel: string) {
  const delegate = (prisma as unknown as Record<string, any>)[prismaModel];
  if (!delegate) throw new Error(`Unknown Prisma model: ${prismaModel}`);
  return delegate;
}

/** Builds a Prisma `include` object for relation fields so labels resolve in one query. */
function buildInclude(config: ReturnType<typeof getMasterConfig>) {
  if (!config) return undefined;
  const include: Record<string, boolean> = {};
  for (const f of config.fields) {
    if (f.type === "relation" && f.relation) {
      // relation field name convention: xId -> x
      const relName = f.name.endsWith("Id") ? f.name.slice(0, -2) : f.name;
      include[relName] = true;
    }
  }
  return Object.keys(include).length ? include : undefined;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const config = getMasterConfig(slug);
  if (!config) return NextResponse.json({ error: "Unknown master" }, { status: 404 });

  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const searchParams = req.nextUrl.searchParams;
  const q = searchParams.get("q")?.trim();

  const where = q
    ? {
        OR: config.searchFields.map((f) => ({
          [f]: { contains: q, mode: "insensitive" as const },
        })),
      }
    : {};

  const delegate = modelDelegate(config.prismaModel);
  const items = await delegate.findMany({
    where,
    include: buildInclude(config),
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const config = getMasterConfig(slug);
  if (!config) return NextResponse.json({ error: "Unknown master" }, { status: 404 });

  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const delegate = modelDelegate(config.prismaModel);

  try {
    const created = await delegate.create({ data: body });

    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        action: "CREATE",
        entityType: config.prismaModel,
        entityId: created.id,
        newValue: created,
      },
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Create failed" }, { status: 400 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const config = getMasterConfig(slug);
  if (!config) return NextResponse.json({ error: "Unknown master" }, { status: 404 });

  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { id, ...data } = body;
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const delegate = modelDelegate(config.prismaModel);

  try {
    const before = await delegate.findUnique({ where: { id } });
    const updated = await delegate.update({ where: { id }, data });

    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        action: "UPDATE",
        entityType: config.prismaModel,
        entityId: id,
        previousValue: before,
        newValue: updated,
      },
    });

    return NextResponse.json({ item: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Update failed" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const config = getMasterConfig(slug);
  if (!config) return NextResponse.json({ error: "Unknown master" }, { status: 404 });

  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id is required" }, { status: 400 });

  const delegate = modelDelegate(config.prismaModel);

  try {
    const before = await delegate.findUnique({ where: { id } });
    // Soft-delete pattern: masters are referenced widely, so we deactivate
    // instead of hard-deleting to preserve referential integrity & history.
    const updated = await delegate.update({ where: { id }, data: { isActive: false } });

    await prisma.auditLog.create({
      data: {
        userId: (session.user as any).id,
        action: "DELETE",
        entityType: config.prismaModel,
        entityId: id,
        previousValue: before,
        reason: "Soft delete (deactivated) via master UI",
      },
    });

    return NextResponse.json({ item: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message ?? "Delete failed" }, { status: 400 });
  }
}
