"use client";

import { useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-elements";
import { Card, CardContent, CardHeader, CardTitle, Badge } from "@/components/ui/card";

const FLAG_BADGE: Record<string, { variant: any; label: string }> = {
  NORMAL: { variant: "success", label: "Normal" },
  LOW: { variant: "warning", label: "Low" },
  HIGH: { variant: "warning", label: "High" },
  PANIC_LOW: { variant: "danger", label: "PANIC — LOW" },
  PANIC_HIGH: { variant: "danger", label: "PANIC — HIGH" },
};

export default function ResultEntryPanel({ sample }: { sample: any }) {
  const [results, setResults] = useState(sample.results);
  const [drafts, setDrafts] = useState<Record<string, Record<string, { numericValue?: string; textValue?: string; panicComment?: string }>>>(
    () => {
      const init: any = {};
      for (const r of sample.results) {
        init[r.id] = {};
        for (const p of r.test.parameters) {
          const existing = r.values.find((v: any) => v.testParameterId === p.id);
          init[r.id][p.id] = {
            numericValue: existing?.numericValue?.toString() ?? "",
            textValue: existing?.textValue ?? "",
            panicComment: existing?.panicComment ?? "",
          };
        }
      }
      return init;
    }
  );
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<Record<string, string>>({});

  function setDraft(testResultId: string, paramId: string, field: string, value: string) {
    setDrafts((prev) => ({
      ...prev,
      [testResultId]: {
        ...prev[testResultId],
        [paramId]: { ...prev[testResultId][paramId], [field]: value },
      },
    }));
  }

  async function saveResult(testResultId: string, test: any) {
    setSaving(testResultId);
    setError((prev) => ({ ...prev, [testResultId]: "" }));

    const values = test.parameters.map((p: any) => {
      const d = drafts[testResultId][p.id];
      return {
        testParameterId: p.id,
        numericValue: d.numericValue !== "" ? Number(d.numericValue) : undefined,
        textValue: d.textValue || undefined,
        panicComment: d.panicComment || undefined,
      };
    });

    const res = await fetch(`/api/results/${sample.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testResultId, values }),
    });

    setSaving(null);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError((prev) => ({ ...prev, [testResultId]: data.error ?? "Save failed." }));
      return;
    }

    const data = await res.json();
    setResults((prev: any[]) => prev.map((r) => (r.id === testResultId ? { ...r, ...data.testResult } : r)));
  }

  async function verifyResult(testResultId: string) {
    setSaving(testResultId);
    const res = await fetch(`/api/results/${sample.id}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ testResultId }),
    });
    setSaving(null);
    if (res.ok) {
      const data = await res.json();
      setResults((prev: any[]) => prev.map((r) => (r.id === testResultId ? { ...r, ...data.testResult } : r)));
    } else {
      const data = await res.json().catch(() => ({}));
      setError((prev) => ({ ...prev, [testResultId]: data.error ?? "Verification failed." }));
    }
  }

  // detect any draft numeric value currently outside range so we can prompt for a comment inline
  function currentFlagPreview(testResultId: string, param: any) {
    const d = drafts[testResultId]?.[param.id];
    if (!d || d.numericValue === "" || d.numericValue === undefined) return null;
    const value = Number(d.numericValue);
    const gender = sample.order.patient.gender === "FEMALE" ? "FEMALE" : sample.order.patient.gender === "MALE" ? "MALE" : "ANY";
    const ageYears = sample.order.patient.ageYears ?? 30;
    const candidates = param.referenceRanges.filter(
      (r: any) => (r.gender === gender || r.gender === "ANY") && ageYears >= r.ageMinYears && ageYears <= r.ageMaxYears
    );
    const range = candidates.sort((a: any) => (a.gender === gender ? -1 : 1))[0] ?? param.referenceRanges[0];
    if (!range) return null;
    if (range.panicLow != null && value <= Number(range.panicLow)) return "PANIC_LOW";
    if (range.panicHigh != null && value >= Number(range.panicHigh)) return "PANIC_HIGH";
    if (range.lowValue != null && value < Number(range.lowValue)) return "LOW";
    if (range.highValue != null && value > Number(range.highValue)) return "HIGH";
    return "NORMAL";
  }

  return (
    <div className="space-y-5">
      {results.map((r: any) => {
        const isLockedByOther = r.isLocked && r.status === "ENTERED";
        return (
          <Card key={r.id}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CardTitle>{r.test.name}</CardTitle>
                {r.status === "VERIFIED" && (
                  <Badge variant="success" className="flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" /> Verified
                  </Badge>
                )}
                {r.status === "ENTERED" && (
                  <Badge variant="info" className="flex items-center gap-1">
                    <Lock className="h-3 w-3" /> Pending Sign-off
                  </Badge>
                )}
                {r.status === "PENDING" && <Badge variant="default">Pending Entry</Badge>}
              </div>
              {r.status !== "PENDING" && (
                <div className="text-xs text-slate-500">
                  {r.enteredBy && <>Entered by {r.enteredBy.fullName} · </>}
                  {r.verifiedBy && <>Verified by {r.verifiedBy.fullName}</>}
                </div>
              )}
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {r.test.parameters.map((p: any) => {
                  const flag = currentFlagPreview(r.id, p);
                  const isPanic = flag === "PANIC_LOW" || flag === "PANIC_HIGH";
                  const disabled = r.status === "VERIFIED";
                  return (
                    <div key={p.id} className="grid grid-cols-12 items-center gap-3 border-b border-slate-50 pb-3 last:border-0">
                      <div className="col-span-4 text-sm text-slate-700">
                        {p.name} {p.unit?.name && <span className="text-slate-400">({p.unit.name})</span>}
                      </div>
                      <div className="col-span-3">
                        <Input
                          type="number"
                          step="any"
                          disabled={disabled}
                          value={drafts[r.id]?.[p.id]?.numericValue ?? ""}
                          onChange={(e) => setDraft(r.id, p.id, "numericValue", e.target.value)}
                        />
                      </div>
                      <div className="col-span-2">
                        {flag && (
                          <Badge variant={FLAG_BADGE[flag].variant}>
                            {isPanic && <AlertTriangle className="mr-1 inline h-3 w-3" />}
                            {FLAG_BADGE[flag].label}
                          </Badge>
                        )}
                      </div>
                      <div className="col-span-3">
                        {isPanic && (
                          <Input
                            placeholder="Required: comment on critical value"
                            disabled={disabled}
                            value={drafts[r.id]?.[p.id]?.panicComment ?? ""}
                            onChange={(e) => setDraft(r.id, p.id, "panicComment", e.target.value)}
                          />
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {error[r.id] && <p className="mt-2 text-sm text-red-600">{error[r.id]}</p>}

              <div className="mt-4 flex justify-end gap-2">
                {r.status !== "VERIFIED" && (
                  <Button
                    variant={r.status === "ENTERED" ? "outline" : "default"}
                    loading={saving === r.id}
                    onClick={() => saveResult(r.id, r.test)}
                  >
                    {r.status === "ENTERED" ? "Re-save Entry" : "Save Entry"}
                  </Button>
                )}
                {r.status === "ENTERED" && (
                  <Button variant="success" loading={saving === r.id} onClick={() => verifyResult(r.id)}>
                    <CheckCircle2 className="h-4 w-4" /> Pathologist Sign-off
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
