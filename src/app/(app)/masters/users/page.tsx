import { prisma } from "@/lib/prisma";
import UserMasterScreen from "@/components/masters/user-master-screen";

export default async function UsersPage() {
  const [roles, branches] = await Promise.all([
    prisma.role.findMany({ orderBy: { displayName: "asc" } }).catch(() => []),
    prisma.branch.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }).catch(() => []),
  ]);

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-slate-900">User Master</h1>
        <p className="text-sm text-slate-500">Create and manage system users, roles, and branch assignment.</p>
      </div>
      <UserMasterScreen roles={roles} branches={branches} />
    </div>
  );
}
