"use client";

import { useState } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/utils";

const STATUS_VARIANT: Record<string, "default" | "success" | "warning" | "danger" | "info" | "purple"> = {
  PENDING_COLLECTION: "default",
  COLLECTED: "info",
  RECEIVED: "info",
  PROCESSING: "purple",
  APPROVED: "success",
  REJECTED: "danger",
  RERUN: "warning",
  ARCHIVED: "default",
};

const NEXT_ACTION: Record<string, { action: string; label: string } | null> = {
  PENDING_COLLECTION: { action: "collect", label: "Mark Collected" },
  COLLECTED: { action: "accession", label: "Accession at Lab" },
  RECEIVED: { action: "start_processing", label: "Start Processing" },
  PROCESSING: { action: "approve", label: "Approve" },
  APPROVED: { action: "archive", label: "Archive" },
  REJECTED: null,
  RERUN: { action: "start_processing", label: "Restart Processing" },
  ARCHIVED: null,
};

export default function SampleTrackingTable({ initialSamples }: { initialSamples: any[] }) {
  const [samples, setSamples] = useState(initialSamples);
  const [busyId, setBusyId] = useState<string | null>(null);

  async function transition(id: string, action: string) {
    setBusyId(id);
    let storageLocation: string | undefined;
    if (action === "accession") {
      storageLocation = window.prompt("Storage location (e.g. Fridge-2 / Rack-A / Slot-14)") || undefined;
    }
    const res = await fetch(`/api/samples/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, storageLocation }),
    });
    setBusyId(null);
    if (res.ok) {
      const { sample } = await res.json();
      setSamples((prev) => prev.map((s) => (s.id === id ? { ...s, ...sample } : s)));
    }
  }

  async function reject(id: string) {
    const rejectionReason = window.prompt("Reason for rejection (required)");
    if (!rejectionReason) return;
    setBusyId(id);
    const res = await fetch(`/api/samples/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reject", rejectionReason }),
    });
    setBusyId(null);
    if (res.ok) {
      const { sample } = await res.json();
      setSamples((prev) => prev.map((s) => (s.id === id ? { ...s, ...sample } : s)));
    }
  }

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-4 py-2.5">Barcode</th>
            <th className="px-4 py-2.5">Patient</th>
            <th className="px-4 py-2.5">Order #</th>
            <th className="px-4 py-2.5">Status</th>
            <th className="px-4 py-2.5">Updated</th>
            <th className="px-4 py-2.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {samples.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                No samples yet.
              </td>
            </tr>
          ) : (
            samples.map((s) => {
              const next = NEXT_ACTION[s.status];
              return (
                <tr key={s.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
                  <td className="px-4 py-2.5 font-mono text-slate-800">{s.barcode}</td>
                  <td className="px-4 py-2.5">
                    {s.order?.patient?.firstName} {s.order?.patient?.lastName}
                  </td>
                  <td className="px-4 py-2.5 text-cyan-700">
                    <Link href={`/orders/${s.orderId}`}>{s.order?.orderNumber}</Link>
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge variant={STATUS_VARIANT[s.status] ?? "default"}>{s.status.replaceAll("_", " ")}</Badge>
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">{formatDateTime(s.updatedAt)}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex justify-end gap-2">
                      <Link href={`/results/${s.id}`}>
                        <Button variant="outline" size="sm">
                          Results
                        </Button>
                      </Link>
                      {next && (
                        <Button size="sm" loading={busyId === s.id} onClick={() => transition(s.id, next.action)}>
                          {next.label}
                        </Button>
                      )}
                      {["COLLECTED", "RECEIVED", "PROCESSING"].includes(s.status) && (
                        <Button variant="destructive" size="sm" loading={busyId === s.id} onClick={() => reject(s.id)}>
                          Reject
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
