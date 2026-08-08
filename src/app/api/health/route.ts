import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// Forces this route to run fresh on every request instead of being cached
// as static output from build time — without this, Next.js has no reason
// to know this handler depends on live, changing data (no cookies/headers
// are read), so it can silently serve a stale build-time snapshot forever.
export const dynamic = "force-dynamic";

/**
 * Temporary diagnostic endpoint. Visit /api/health in the browser after
 * deploying to see exactly what's misconfigured, without needing to dig
 * through Vercel's log viewer. Delete this file once things are working —
 * it doesn't leak secret values, but there's no reason to leave a status
 * endpoint like this in a GxP-adjacent app long-term.
 */
export async function GET() {
  const env = {
    DATABASE_URL: Boolean(process.env.DATABASE_URL),
    DIRECT_URL: Boolean(process.env.DIRECT_URL),
    AUTH_SECRET: Boolean(process.env.AUTH_SECRET),
    NEXTAUTH_SECRET: Boolean(process.env.NEXTAUTH_SECRET),
    NEXTAUTH_URL: Boolean(process.env.NEXTAUTH_URL),
  };

  // Extract just the hostname (never the password) from each connection
  // string, so we can compare "which database is this actually pointed
  // at?" without passwords getting pasted around anywhere.
  function safeHost(url: string | undefined) {
    if (!url) return null;
    try {
      const u = new URL(url);
      return { host: u.hostname, database: u.pathname.replace("/", "") };
    } catch {
      return "unparseable";
    }
  }
  const connectionTargets = {
    DATABASE_URL: safeHost(process.env.DATABASE_URL),
    DIRECT_URL: safeHost(process.env.DIRECT_URL),
  };

  let db: { ok: boolean; error?: string } = { ok: false };
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = { ok: true };
  } catch (err: any) {
    db = { ok: false, error: err?.message ?? String(err) };
  }

  let userCount: number | null = null;
  let userCountError: string | undefined;
  if (db.ok) {
    try {
      userCount = await prisma.user.count();
    } catch (err: any) {
      userCountError = err?.message ?? String(err);
    }
  }

  return NextResponse.json(
    {
      env,
      connectionTargets,
      db,
      userCount,
      userCountError,
      nodeEnv: process.env.NODE_ENV,
      vercelEnv: process.env.VERCEL_ENV,
      checkedAt: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
