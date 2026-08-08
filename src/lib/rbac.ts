import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { RoleName } from "@prisma/client";

export type PermissionAction = "canView" | "canAdd" | "canEdit" | "canDelete" | "canApprove";

/**
 * Returns the current session, or null if unauthenticated.
 * Use in server components / route handlers.
 */
export async function getSession() {
  return auth();
}

/**
 * Checks whether the currently signed-in user's role has a given
 * permission on a module (e.g. "patients", "result_entry").
 * SYSTEM_ADMIN always passes.
 */
export async function hasPermission(module: string, action: PermissionAction): Promise<boolean> {
  const session = await auth();
  const role = (session?.user as any)?.role as RoleName | undefined;
  if (!role) return false;
  if (role === "SYSTEM_ADMIN") return true;

  const roleRecord = await prisma.role.findUnique({
    where: { name: role },
    include: { permissions: { where: { module } } },
  });

  const perm = roleRecord?.permissions[0];
  return Boolean(perm?.[action]);
}

/** Throws-free guard for use inside server actions / route handlers. */
export async function requirePermission(module: string, action: PermissionAction) {
  const ok = await hasPermission(module, action);
  if (!ok) {
    throw new Error(`FORBIDDEN: missing ${action} on ${module}`);
  }
}

/** Default permission matrix seeded per role — used by prisma/seed.ts */
export const DEFAULT_ROLE_PERMISSIONS: Record<RoleName, Record<string, PermissionAction[]>> = {
  SYSTEM_ADMIN: {}, // admin bypasses checks entirely
  LAB_TECHNOLOGIST: {
    patients: ["canView"],
    sample_registration: ["canView"],
    sample_collection: ["canView", "canAdd", "canEdit"],
    sample_accessioning: ["canView", "canAdd", "canEdit"],
    result_entry: ["canView", "canAdd", "canEdit"],
    masters: ["canView"],
  },
  PATHOLOGIST: {
    patients: ["canView"],
    result_entry: ["canView", "canEdit", "canApprove"],
    authorization: ["canView", "canAdd", "canApprove"],
    masters: ["canView"],
  },
  FRONT_DESK: {
    patients: ["canView", "canAdd", "canEdit"],
    sample_registration: ["canView", "canAdd", "canEdit"],
    billing: ["canView", "canAdd"],
    masters: ["canView"],
  },
  SAMPLE_COLLECTOR: {
    sample_collection: ["canView", "canAdd", "canEdit"],
    patients: ["canView"],
  },
};
