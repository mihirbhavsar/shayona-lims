"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { Plus, Search, Pencil, Ban, CheckCircle2, Loader2, FlaskConical } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-elements";
import { Badge } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import MasterForm from "@/components/masters/master-form";
import type { MasterConfig } from "@/lib/masters-config";
import { formatDate } from "@/lib/utils";

export default function MasterScreen({ config }: { config: MasterConfig }) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);

  const load = useCallback(async (q?: string) => {
    setLoading(true);
    const url = new URL(`/api/masters/${config.slug}`, window.location.origin);
    if (q) url.searchParams.set("q", q);
    const res = await fetch(url.toString());
    const data = await res.json();
    setItems(data.items ?? []);
    setLoading(false);
  }, [config.slug]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.slug]);

  useEffect(() => {
    const t = setTimeout(() => load(query), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function handleToggleActive(item: any) {
    if (item.isActive) {
      await fetch(`/api/masters/${config.slug}?id=${item.id}`, { method: "DELETE" });
    } else {
      await fetch(`/api/masters/${config.slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, isActive: true }),
      });
    }
    load(query);
  }

  function renderCell(item: any, field: string) {
    const value = item[field];
    if (field === "isActive") {
      return value ? (
        <Badge variant="success">Active</Badge>
      ) : (
        <Badge variant="danger">Inactive</Badge>
      );
    }
    if (typeof value === "boolean") {
      return value ? <Badge variant="info">Yes</Badge> : <span className="text-slate-400">No</span>;
    }
    if (value && typeof value === "object") {
      // resolved relation object, e.g. item.country = { name: "India" }
      return value.name ?? value.fullName ?? value.label ?? "—";
    }
    if (field.toLowerCase().includes("date") && value) {
      return formatDate(value);
    }
    if (value === null || value === undefined || value === "") return <span className="text-slate-300">—</span>;
    return String(value);
  }

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">{config.pluralLabel}</h1>
          <p className="text-sm text-slate-500">Manage {config.pluralLabel.toLowerCase()} used across CRONOS-style Shayona LIMS.</p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setDialogOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> Add {config.label}
        </Button>
      </div>

      <div className="mb-4 flex items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${config.pluralLabel.toLowerCase()}…`}
            className="pl-8"
          />
        </div>
        <span className="text-xs text-slate-400">{items.length} record{items.length !== 1 ? "s" : ""}</span>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {config.columns.map((c) => (
                <th key={c} className="px-4 py-2.5 font-medium">
                  {c === "isActive" ? "Status" : humanize(c)}
                </th>
              ))}
              <th className="px-4 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={config.columns.length + 1} className="px-4 py-10 text-center text-slate-400">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={config.columns.length + 1} className="px-4 py-10 text-center text-slate-400">
                  No records found.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
                  {config.columns.map((c) => (
                    <td key={c} className="px-4 py-2.5 text-slate-700">
                      {renderCell(item, c)}
                    </td>
                  ))}
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-1">
                      {config.slug === "tests" && (
                        <Link
                          href={`/masters/tests/${item.id}/parameters`}
                          className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-cyan-700"
                          title="Manage Parameters & Reference Ranges"
                        >
                          <FlaskConical className="h-4 w-4" />
                        </Link>
                      )}
                      <button
                        onClick={() => {
                          setEditing(item);
                          setDialogOpen(true);
                        }}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-cyan-700"
                        title="Edit"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleToggleActive(item)}
                        className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-red-600"
                        title={item.isActive ? "Deactivate" : "Reactivate"}
                      >
                        {item.isActive ? <Ban className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        title={editing ? `Edit ${config.label}` : `Add ${config.label}`}
      >
        <MasterForm
          config={config}
          initial={editing}
          onDone={() => {
            setDialogOpen(false);
            load(query);
          }}
          onCancel={() => setDialogOpen(false)}
        />
      </Dialog>
    </div>
  );
}

function humanize(field: string) {
  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (s) => s.toUpperCase())
    .trim();
}
