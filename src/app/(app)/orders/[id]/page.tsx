import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, Badge } from "@/components/ui/card";
import { formatCurrency, formatDateTime } from "@/lib/utils";
import { FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      patient: true,
      branch: true,
      doctor: true,
      referredBy: true,
      registeredBy: true,
      items: { include: { test: true, panel: true } },
      samples: { include: { results: { include: { test: true } } } },
      payments: { include: { paymentMode: true } },
      authorization: { include: { authorizedBy: true } },
    },
  });

  if (!order) notFound();

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Order {order.orderNumber}</h1>
          <p className="text-sm text-slate-500">
            {order.patient.firstName} {order.patient.lastName} · {order.branch.name} · {formatDateTime(order.createdAt)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={order.status === "AUTHORIZED" ? "success" : "info"}>{order.status.replaceAll("_", " ")}</Badge>
          {order.authorization && (
            <Link href={`/api/reports/${order.id}`} target="_blank">
              <Button size="sm" variant="outline">
                <FileDown className="h-4 w-4" /> Report
              </Button>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Ordered Items</CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-1.5">Item</th>
                  <th className="py-1.5">Type</th>
                  <th className="py-1.5 text-right">Price</th>
                </tr>
              </thead>
              <tbody>
                {order.items.map((i) => (
                  <tr key={i.id} className="border-t border-slate-50">
                    <td className="py-2">{i.test?.name ?? i.panel?.name}</td>
                    <td className="py-2 text-slate-500">{i.test ? "Test" : "Panel"}</td>
                    <td className="py-2 text-right">{formatCurrency(i.price)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Billing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row label="Total" value={formatCurrency(order.totalAmount)} />
            <Row label="Discount" value={formatCurrency(order.discountAmount)} />
            <Row label="Paid" value={formatCurrency(order.paidAmount)} bold />
            <Row label="Balance" value={formatCurrency(Number(order.totalAmount) - Number(order.discountAmount) - Number(order.paidAmount))} />
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Samples</CardTitle>
          </CardHeader>
          <CardContent>
            {order.samples.map((s) => (
              <div key={s.id} className="mb-2 flex items-center justify-between border-b border-slate-50 pb-2 last:border-0">
                <div>
                  <span className="font-mono text-slate-800">{s.barcode}</span>
                  <span className="ml-2 text-slate-500">{s.results.map((r) => r.test.name).join(", ")}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="default">{s.status.replaceAll("_", " ")}</Badge>
                  <Link href={`/results/${s.id}`} className="text-cyan-700 hover:underline">
                    Results
                  </Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Referral</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm text-slate-600">
            <div>Doctor: {order.doctor ? `${order.doctor.title ?? ""} ${order.doctor.firstName} ${order.doctor.lastName ?? ""}`.trim() : "—"}</div>
            <div>Referred By: {order.referredBy?.name ?? "—"}</div>
            <div>Registered By: {order.registeredBy.fullName}</div>
            {order.authorization && <div>Authorized By: {order.authorization.authorizedBy.fullName}</div>}
          </CardContent>
        </Card>
      </div>
    </div>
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
