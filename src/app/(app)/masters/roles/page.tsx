import RolePermissionGrid from "@/components/masters/role-permission-grid";

export default function RolesPage() {
  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-slate-900">Roles & Permissions</h1>
        <p className="text-sm text-slate-500">
          Module-level access control. System Admin always has full access and is not shown as editable.
        </p>
      </div>
      <RolePermissionGrid />
    </div>
  );
}
