"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/form-elements";
import { Loader2 } from "lucide-react";

const ACTIONS = ["canView", "canAdd", "canEdit", "canDelete", "canApprove"] as const;
const ACTION_LABELS: Record<(typeof ACTIONS)[number], string> = {
  canView: "View",
  canAdd: "Add",
  canEdit: "Edit",
  canDelete: "Delete",
  canApprove: "Approve",
};

export default function RolePermissionGrid() {
  const [roles, setRoles] = useState<any[]>([]);
  const [modules, setModules] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRole, setActiveRole] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/masters/roles")
      .then((r) => r.json())
      .then((data) => {
        const editable = (data.roles ?? []).filter((r: any) => r.name !== "SYSTEM_ADMIN");
        setRoles(editable);
        setModules(data.modules ?? []);
        setActiveRole(editable[0]?.id ?? null);
        setLoading(false);
      });
  }, []);

  function getPermission(role: any, module: string) {
    return role.permissions.find((p: any) => p.module === module);
  }

  async function toggle(roleId: string, module: string, action: string, value: boolean) {
    setRoles((prev) =>
      prev.map((r) => {
        if (r.id !== roleId) return r;
        const existing = r.permissions.find((p: any) => p.module === module);
        const permissions = existing
          ? r.permissions.map((p: any) => (p.module === module ? { ...p, [action]: value } : p))
          : [...r.permissions, { module, [action]: value }];
        return { ...r, permissions };
      })
    );

    await fetch(`/api/masters/roles/${roleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ module, action, value }),
    });
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    );
  }

  const role = roles.find((r) => r.id === activeRole);

  return (
    <div>
      <div className="mb-4 flex gap-2">
        {roles.map((r) => (
          <button
            key={r.id}
            onClick={() => setActiveRole(r.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              activeRole === r.id ? "bg-cyan-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            {r.displayName}
          </button>
        ))}
      </div>

      {role && (
        <Card>
          <CardContent>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-2 pr-4">Module</th>
                  {ACTIONS.map((a) => (
                    <th key={a} className="px-2 py-2 text-center">
                      {ACTION_LABELS[a]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {modules.map((m) => {
                  const perm = getPermission(role, m);
                  return (
                    <tr key={m} className="border-b border-slate-50 last:border-0">
                      <td className="py-2.5 pr-4 text-slate-700">{m.replaceAll("_", " ")}</td>
                      {ACTIONS.map((a) => (
                        <td key={a} className="px-2 py-2.5 text-center">
                          <Checkbox
                            checked={Boolean(perm?.[a])}
                            onChange={(e) => toggle(role.id, m, a, e.target.checked)}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
