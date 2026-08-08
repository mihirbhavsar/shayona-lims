"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/form-elements";

export default function TestParametersEditor({
  testId,
  initialParameters,
  units,
}: {
  testId: string;
  initialParameters: any[];
  units: { id: string; name: string }[];
}) {
  const [parameters, setParameters] = useState(initialParameters);
  const [form, setForm] = useState({
    name: "",
    unitId: "",
    gender: "ANY",
    ageMinYears: "0",
    ageMaxYears: "120",
    lowValue: "",
    highValue: "",
    panicLow: "",
    panicHigh: "",
  });
  const [saving, setSaving] = useState(false);

  async function addParameter(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch(`/api/masters/tests/${testId}/parameters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name,
        unitId: form.unitId || undefined,
        gender: form.gender,
        ageMinYears: Number(form.ageMinYears),
        ageMaxYears: Number(form.ageMaxYears),
        lowValue: form.lowValue ? Number(form.lowValue) : undefined,
        highValue: form.highValue ? Number(form.highValue) : undefined,
        panicLow: form.panicLow ? Number(form.panicLow) : undefined,
        panicHigh: form.panicHigh ? Number(form.panicHigh) : undefined,
      }),
    });
    setSaving(false);
    if (res.ok) {
      const data = await res.json();
      setParameters((prev) => [...prev, data.parameter]);
      setForm({ ...form, name: "", lowValue: "", highValue: "", panicLow: "", panicHigh: "" });
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardContent>
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Existing Parameters</h2>
          {parameters.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No parameters configured yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-1.5">Parameter</th>
                  <th className="py-1.5">Unit</th>
                  <th className="py-1.5">Normal Range</th>
                  <th className="py-1.5">Panic Low / High</th>
                  <th className="py-1.5">Gender / Age</th>
                </tr>
              </thead>
              <tbody>
                {parameters.map((p) => {
                  const r = p.referenceRanges[0];
                  return (
                    <tr key={p.id} className="border-t border-slate-50">
                      <td className="py-2">{p.name}</td>
                      <td className="py-2 text-slate-500">{p.unit?.name ?? "—"}</td>
                      <td className="py-2 text-slate-500">
                        {r ? `${r.lowValue ?? "—"} – ${r.highValue ?? "—"}` : "—"}
                      </td>
                      <td className="py-2 text-red-600">
                        {r ? `${r.panicLow ?? "—"} / ${r.panicHigh ?? "—"}` : "—"}
                      </td>
                      <td className="py-2 text-slate-500">
                        {r ? `${r.gender} / ${r.ageMinYears}-${r.ageMaxYears}y` : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <h2 className="mb-3 text-sm font-semibold text-slate-800">Add Parameter</h2>
          <form onSubmit={addParameter} className="space-y-3">
            <div>
              <Label>Parameter Name *</Label>
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label>Unit</Label>
              <Select value={form.unitId} onChange={(e) => setForm({ ...form, unitId: e.target.value })}>
                <option value="">—</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Gender</Label>
                <Select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  <option value="ANY">Any</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <div>
                  <Label>Age Min</Label>
                  <Input type="number" value={form.ageMinYears} onChange={(e) => setForm({ ...form, ageMinYears: e.target.value })} />
                </div>
                <div>
                  <Label>Age Max</Label>
                  <Input type="number" value={form.ageMaxYears} onChange={(e) => setForm({ ...form, ageMaxYears: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Normal Low</Label>
                <Input type="number" step="any" value={form.lowValue} onChange={(e) => setForm({ ...form, lowValue: e.target.value })} />
              </div>
              <div>
                <Label>Normal High</Label>
                <Input type="number" step="any" value={form.highValue} onChange={(e) => setForm({ ...form, highValue: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Panic Low</Label>
                <Input type="number" step="any" value={form.panicLow} onChange={(e) => setForm({ ...form, panicLow: e.target.value })} />
              </div>
              <div>
                <Label>Panic High</Label>
                <Input type="number" step="any" value={form.panicHigh} onChange={(e) => setForm({ ...form, panicHigh: e.target.value })} />
              </div>
            </div>
            <Button type="submit" className="w-full" loading={saving}>
              <Plus className="h-4 w-4" /> Add Parameter
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
