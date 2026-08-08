"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Select, Checkbox } from "@/components/ui/form-elements";
import { formatCurrency } from "@/lib/utils";

type Lookup = { id: string; name?: string; fullName?: string; price?: any };

export default function OrderRegistrationForm({
  branches,
  doctors,
  referredBy,
  tests,
  panels,
  paymentModes,
}: {
  branches: Lookup[];
  doctors: Lookup[];
  referredBy: Lookup[];
  tests: Lookup[];
  panels: Lookup[];
  paymentModes: Lookup[];
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ orderNumber: string; barcode: string } | null>(null);

  const [patient, setPatient] = useState({
    titleName: "",
    firstName: "",
    lastName: "",
    gender: "MALE",
    ageYears: "",
    phone: "",
    email: "",
    address: "",
  });

  const [branchId, setBranchId] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [referredById, setReferredById] = useState("");
  const [isUrgent, setIsUrgent] = useState(false);
  const [testQuery, setTestQuery] = useState("");
  const [selectedTests, setSelectedTests] = useState<Set<string>>(new Set());
  const [selectedPanels, setSelectedPanels] = useState<Set<string>>(new Set());
  const [discountAmount, setDiscountAmount] = useState("0");
  const [paymentModeId, setPaymentModeId] = useState("");
  const [paidAmount, setPaidAmount] = useState("");

  const filteredTests = useMemo(
    () => tests.filter((t) => (t.name ?? "").toLowerCase().includes(testQuery.toLowerCase())),
    [tests, testQuery]
  );

  const subtotal = useMemo(() => {
    const testTotal = tests
      .filter((t) => selectedTests.has(t.id))
      .reduce((sum, t) => sum + Number(t.price ?? 0), 0);
    const panelTotal = panels
      .filter((p) => selectedPanels.has(p.id))
      .reduce((sum, p) => sum + Number(p.price ?? 0), 0);
    return testTotal + panelTotal;
  }, [tests, panels, selectedTests, selectedPanels]);

  const total = Math.max(0, subtotal - (Number(discountAmount) || 0));

  function toggleTest(id: string) {
    setSelectedTests((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function togglePanel(id: string) {
    setSelectedPanels((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!branchId) return setError("Please select a branch.");
    if (!patient.firstName) return setError("Patient first name is required.");
    if (selectedTests.size === 0 && selectedPanels.size === 0)
      return setError("Select at least one test or panel.");

    setSaving(true);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        patient,
        branchId,
        doctorId: doctorId || undefined,
        referredById: referredById || undefined,
        isUrgent,
        itemTestIds: Array.from(selectedTests),
        itemPanelIds: Array.from(selectedPanels),
        discountAmount: Number(discountAmount) || 0,
        payment: paymentModeId && paidAmount ? { amount: Number(paidAmount), paymentModeId } : undefined,
      }),
    });
    setSaving(false);

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Registration failed.");
      return;
    }

    const data = await res.json();
    setSuccess({ orderNumber: data.order.orderNumber, barcode: data.sample.barcode });
  }

  if (success) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <CheckCircle2 className="h-10 w-10 text-emerald-600" />
          <h2 className="text-base font-semibold text-slate-900">Registration Complete</h2>
          <p className="text-sm text-slate-500">
            Order <span className="font-mono font-medium">{success.orderNumber}</span> created with sample barcode{" "}
            <span className="font-mono font-medium">{success.barcode}</span>.
          </p>
          <div className="mt-3 flex gap-2">
            <Button variant="outline" onClick={() => router.push("/samples")}>
              Go to Sample Tracking
            </Button>
            <Button onClick={() => window.location.reload()}>Register Another</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Card>
          <CardHeader>
            <CardTitle>Patient Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <Label>Title</Label>
              <Select value={patient.titleName} onChange={(e) => setPatient({ ...patient, titleName: e.target.value })}>
                <option value="">—</option>
                <option value="Mr.">Mr.</option>
                <option value="Mrs.">Mrs.</option>
                <option value="Ms.">Ms.</option>
                <option value="Dr.">Dr.</option>
                <option value="Master">Master</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>First Name *</Label>
              <Input value={patient.firstName} required onChange={(e) => setPatient({ ...patient, firstName: e.target.value })} />
            </div>
            <div>
              <Label>Last Name</Label>
              <Input value={patient.lastName} onChange={(e) => setPatient({ ...patient, lastName: e.target.value })} />
            </div>
            <div>
              <Label>Gender *</Label>
              <Select value={patient.gender} onChange={(e) => setPatient({ ...patient, gender: e.target.value })}>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </Select>
            </div>
            <div>
              <Label>Age (years)</Label>
              <Input type="number" value={patient.ageYears} onChange={(e) => setPatient({ ...patient, ageYears: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <Label>Phone</Label>
              <Input value={patient.phone} onChange={(e) => setPatient({ ...patient, phone: e.target.value })} />
            </div>
            <div className="sm:col-span-4">
              <Label>Address</Label>
              <Input value={patient.address} onChange={(e) => setPatient({ ...patient, address: e.target.value })} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Order Details</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div>
              <Label>Branch *</Label>
              <Select value={branchId} required onChange={(e) => setBranchId(e.target.value)}>
                <option value="">Select branch</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Referring Doctor</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                <option value="">—</option>
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.fullName}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Referred By</Label>
              <Select value={referredById} onChange={(e) => setReferredById(e.target.value)}>
                <option value="">—</option>
                {referredBy.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
                <Checkbox checked={isUrgent} onChange={(e) => setIsUrgent(e.target.checked)} />
                Mark as Urgent (STAT)
              </label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Test / Panel Selection</CardTitle>
          </CardHeader>
          <CardContent>
            {panels.length > 0 && (
              <div className="mb-4">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Panels</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {panels.map((p) => (
                    <label
                      key={p.id}
                      className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-sm hover:bg-slate-50"
                    >
                      <span className="flex items-center gap-2">
                        <Checkbox checked={selectedPanels.has(p.id)} onChange={() => togglePanel(p.id)} />
                        {p.name}
                      </span>
                      <span className="text-slate-500">{formatCurrency(p.price)}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={testQuery}
                onChange={(e) => setTestQuery(e.target.value)}
                placeholder="Search tests…"
                className="pl-8"
              />
            </div>
            <div className="max-h-72 space-y-1 overflow-y-auto">
              {filteredTests.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-400">No tests match your search.</p>
              ) : (
                filteredTests.map((t) => (
                  <label
                    key={t.id}
                    className="flex items-center justify-between rounded-md border border-slate-100 px-3 py-2 text-sm hover:bg-slate-50"
                  >
                    <span className="flex items-center gap-2">
                      <Checkbox checked={selectedTests.has(t.id)} onChange={() => toggleTest(t.id)} />
                      {t.name}
                    </span>
                    <span className="text-slate-500">{formatCurrency(t.price)}</span>
                  </label>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-5">
        <Card>
          <CardHeader>
            <CardTitle>Billing Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row label="Subtotal" value={formatCurrency(subtotal)} />
            <div className="flex items-center justify-between">
              <Label className="mb-0">Discount (₹)</Label>
              <Input
                type="number"
                className="w-28"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
              />
            </div>
            <Row label="Total Payable" value={formatCurrency(total)} bold />

            <div className="border-t border-slate-100 pt-3">
              <Label>Payment Mode</Label>
              <Select value={paymentModeId} onChange={(e) => setPaymentModeId(e.target.value)}>
                <option value="">Pay later</option>
                {paymentModes.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {pm.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Amount Received (₹)</Label>
              <Input type="number" value={paidAmount} onChange={(e) => setPaidAmount(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        {error && (
          <div className="flex items-start gap-2 rounded-md bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <Button type="submit" className="w-full" size="lg" loading={saving}>
          {saving ? "Registering…" : "Register & Generate Barcode"}
        </Button>
      </div>
    </form>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${bold ? "font-semibold text-slate-900" : "text-slate-600"}`}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}
