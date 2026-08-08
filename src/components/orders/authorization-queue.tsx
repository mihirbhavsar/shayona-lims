"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, FileDown } from "lucide-react";
import { Card, CardContent, Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-elements";

export default function AuthorizationQueue({ orders }: { orders: any[] }) {
  const [state, setState] = useState(orders);
  const [remarksById, setRemarksById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<Record<string, string>>({});
  const [authorizedIds, setAuthorizedIds] = useState<Set<string>>(new Set());

  async function authorize(orderId: string) {
    setBusyId(orderId);
    setError((prev) => ({ ...prev, [orderId]: "" }));

    const res = await fetch("/api/authorization", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, remarks: remarksById[orderId] }),
    });

    setBusyId(null);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError((prev) => ({ ...prev, [orderId]: data.error ?? "Authorization failed." }));
      return;
    }

    setAuthorizedIds((prev) => new Set(prev).add(orderId));
  }

  if (state.length === 0) {
    return <p className="py-10 text-center text-sm text-slate-400">No orders currently awaiting authorization.</p>;
  }

  return (
    <div className="space-y-4">
      {state.map((o) => {
        const allResults = o.samples.flatMap((s: any) => s.results);
        const verified = allResults.filter((r: any) => r.status === "VERIFIED").length;
        const total = allResults.length;
        const ready = total > 0 && verified === total;
        const isAuthorized = authorizedIds.has(o.id);

        return (
          <Card key={o.id}>
            <CardContent>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-slate-900">{o.orderNumber}</span>
                    <Badge variant={ready ? "success" : "warning"}>
                      {verified}/{total} results verified
                    </Badge>
                    {isAuthorized && <Badge variant="info">Authorized</Badge>}
                  </div>
                  <div className="mt-1 text-sm text-slate-500">
                    {o.patient.firstName} {o.patient.lastName} · {o.branch?.name}
                  </div>
                  <ul className="mt-2 space-y-0.5 text-xs text-slate-500">
                    {allResults.map((r: any) => (
                      <li key={r.id}>
                        {r.test.name} — <span className={r.status === "VERIFIED" ? "text-emerald-600" : "text-amber-600"}>{r.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col items-end gap-2">
                  {isAuthorized ? (
                    <Link href={`/api/reports/${o.id}`} target="_blank">
                      <Button variant="outline" size="sm">
                        <FileDown className="h-4 w-4" /> Download Report
                      </Button>
                    </Link>
                  ) : (
                    <>
                      <Input
                        placeholder="Remarks (optional)"
                        className="w-56"
                        value={remarksById[o.id] ?? ""}
                        onChange={(e) => setRemarksById((prev) => ({ ...prev, [o.id]: e.target.value }))}
                      />
                      <Button
                        size="sm"
                        variant="success"
                        disabled={!ready}
                        loading={busyId === o.id}
                        onClick={() => authorize(o.id)}
                      >
                        <CheckCircle2 className="h-4 w-4" /> Authorize & Sign Off
                      </Button>
                    </>
                  )}
                </div>
              </div>
              {error[o.id] && <p className="mt-2 text-sm text-red-600">{error[o.id]}</p>}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
