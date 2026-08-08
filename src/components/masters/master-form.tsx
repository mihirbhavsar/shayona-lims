"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea, Checkbox } from "@/components/ui/form-elements";
import type { MasterConfig } from "@/lib/masters-config";

export default function MasterForm({
  config,
  initial,
  onDone,
  onCancel,
}: {
  config: MasterConfig;
  initial: any | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [values, setValues] = useState<Record<string, any>>({});
  const [relationOptions, setRelationOptions] = useState<Record<string, { value: string; label: string }[]>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const initValues: Record<string, any> = {};
    for (const f of config.fields) {
      if (initial) {
        initValues[f.name] = initial[f.name] ?? f.defaultValue ?? "";
      } else {
        initValues[f.name] = f.defaultValue ?? (f.type === "boolean" ? false : "");
      }
    }
    setValues(initValues);
  }, [config, initial]);

  useEffect(() => {
    const relFields = config.fields.filter((f) => f.type === "relation" && f.relation);
    relFields.forEach(async (f) => {
      const res = await fetch(`/api/lookups/${f.relation!.prismaModel}?labelField=${f.relation!.labelField}`);
      const data = await res.json();
      setRelationOptions((prev) => ({ ...prev, [f.name]: data.items ?? [] }));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config]);

  function setField(name: string, value: any) {
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const payload: Record<string, any> = {};
    for (const f of config.fields) {
      let v = values[f.name];
      if (f.type === "number" || f.type === "decimal") {
        v = v === "" || v === null ? undefined : Number(v);
      }
      if (f.type === "boolean") {
        v = Boolean(v);
      }
      if (v !== "" ) payload[f.name] = v;
    }

    const isEdit = Boolean(initial?.id);
    const res = await fetch(`/api/masters/${config.slug}`, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isEdit ? { id: initial.id, ...payload } : payload),
    });

    setSaving(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Something went wrong. Please check the fields and try again.");
      return;
    }

    onDone();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {config.fields.map((f) => (
        <div key={f.name}>
          {f.type !== "boolean" && (
            <Label htmlFor={f.name}>
              {f.label} {f.required && <span className="text-red-500">*</span>}
            </Label>
          )}

          {f.type === "text" && (
            <Input
              id={f.name}
              value={values[f.name] ?? ""}
              placeholder={f.placeholder}
              required={f.required}
              onChange={(e) => setField(f.name, e.target.value)}
            />
          )}

          {f.type === "email" && (
            <Input
              id={f.name}
              type="email"
              value={values[f.name] ?? ""}
              placeholder={f.placeholder}
              required={f.required}
              onChange={(e) => setField(f.name, e.target.value)}
            />
          )}

          {f.type === "tel" && (
            <Input
              id={f.name}
              type="tel"
              value={values[f.name] ?? ""}
              placeholder={f.placeholder}
              required={f.required}
              onChange={(e) => setField(f.name, e.target.value)}
            />
          )}

          {f.type === "date" && (
            <Input
              id={f.name}
              type="date"
              value={values[f.name] ? String(values[f.name]).slice(0, 10) : ""}
              required={f.required}
              onChange={(e) => setField(f.name, e.target.value)}
            />
          )}

          {(f.type === "number" || f.type === "decimal") && (
            <Input
              id={f.name}
              type="number"
              step={f.type === "decimal" ? "0.01" : "1"}
              value={values[f.name] ?? ""}
              required={f.required}
              onChange={(e) => setField(f.name, e.target.value)}
            />
          )}

          {f.type === "textarea" && (
            <Textarea
              id={f.name}
              value={values[f.name] ?? ""}
              required={f.required}
              onChange={(e) => setField(f.name, e.target.value)}
            />
          )}

          {f.type === "select" && (
            <Select
              id={f.name}
              value={values[f.name] ?? ""}
              required={f.required}
              onChange={(e) => setField(f.name, e.target.value)}
            >
              <option value="">Select {f.label}</option>
              {f.options?.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}

          {f.type === "relation" && (
            <Select
              id={f.name}
              value={values[f.name] ?? ""}
              required={f.required}
              onChange={(e) => setField(f.name, e.target.value)}
            >
              <option value="">Select {f.label}</option>
              {(relationOptions[f.name] ?? []).map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          )}

          {f.type === "boolean" && (
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <Checkbox
                checked={Boolean(values[f.name])}
                onChange={(e) => setField(f.name, e.target.checked)}
              />
              {f.label}
            </label>
          )}
        </div>
      ))}

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {initial ? "Save Changes" : `Add ${config.label}`}
        </Button>
      </div>
    </form>
  );
}
