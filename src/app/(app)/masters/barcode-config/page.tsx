"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/form-elements";
import { CheckCircle2 } from "lucide-react";

export default function BarcodeConfigPage() {
  const [config, setConfig] = useState<any>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/masters/barcode-config")
      .then((r) => r.json())
      .then((data) => setConfig(data.config));
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/masters/barcode-config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prefix: config.prefix,
        startingSeq: Number(config.startingSeq),
        labelWidthMm: Number(config.labelWidthMm),
        labelHeightMm: Number(config.labelHeightMm),
      }),
    });
    setSaving(false);
    if (res.ok) setSaved(true);
  }

  if (!config) return <p className="text-sm text-slate-400">Loading…</p>;

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-slate-900">Barcode Configuration</h1>
        <p className="text-sm text-slate-500">Controls the barcode prefix, starting sequence, and label dimensions used at sample registration.</p>
      </div>

      <Card className="max-w-md">
        <CardContent>
          <form onSubmit={save} className="space-y-4">
            <div>
              <Label>Barcode Prefix</Label>
              <Input value={config.prefix} onChange={(e) => setConfig({ ...config, prefix: e.target.value })} />
            </div>
            <div>
              <Label>Starting Sequence</Label>
              <Input type="number" value={config.startingSeq} onChange={(e) => setConfig({ ...config, startingSeq: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Label Width (mm)</Label>
                <Input type="number" value={config.labelWidthMm} onChange={(e) => setConfig({ ...config, labelWidthMm: e.target.value })} />
              </div>
              <div>
                <Label>Label Height (mm)</Label>
                <Input type="number" value={config.labelHeightMm} onChange={(e) => setConfig({ ...config, labelHeightMm: e.target.value })} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Button type="submit" loading={saving}>
                Save Configuration
              </Button>
              {saved && (
                <span className="flex items-center gap-1 text-sm text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" /> Saved
                </span>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
