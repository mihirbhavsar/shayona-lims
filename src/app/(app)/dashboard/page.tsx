import { prisma } from "@/lib/prisma";
import { Card, CardContent } from "@/components/ui/card";
import { Users, TestTube2, ClipboardList, AlertTriangle, FileCheck2, Stethoscope } from "lucide-react";
import Link from "next/link";
import { formatDateTime } from "@/lib/utils";

export default async function DashboardPage() {
  const [patientCount, pendingOrders, samplesInProcess, panicResults, doctorCount, recentOrders] =
    await Promise.all([
      prisma.patient.count({ where: { isActive: true } }).catch(() => 0),
      prisma.order.count({ where: { status: { in: ["REGISTERED", "SAMPLE_COLLECTED", "ACCESSIONED"] } } }).catch(() => 0),
      prisma.sample.count({ where: { status: "PROCESSING" } }).catch(() => 0),
      prisma.resultValue.count({ where: { flag: { in: ["PANIC_LOW", "PANIC_HIGH"] } } }).catch(() => 0),
      prisma.doctor.count({ where: { isActive: true } }).catch(() => 0),
      prisma.order
        .findMany({
          take: 6,
          orderBy: { createdAt: "desc" },
          include: { patient: true, branch: true },
        })
        .catch(() => []),
    ]); // each query gracefully falls back on its own before DB is migrated/seeded

  const kpis = [
    { label: "Active Patients", value: patientCount, icon: Users, color: "bg-cyan-100 text-cyan-700" },
    { label: "Orders Pending", value: pendingOrders, icon: ClipboardList, color: "bg-amber-100 text-amber-700" },
    { label: "Samples In Process", value: samplesInProcess, icon: TestTube2, color: "bg-purple-100 text-purple-700" },
    { label: "Panic Flags (Total)", value: panicResults, icon: AlertTriangle, color: "bg-red-100 text-red-700" },
    { label: "Active Doctors", value: doctorCount, icon: Stethoscope, color: "bg-emerald-100 text-emerald-700" },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-lg font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">Welcome back — here&apos;s what&apos;s happening across the lab today.</p>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardContent className="flex items-center gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${k.color}`}>
                <k.icon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xl font-semibold text-slate-900">{k.value}</div>
                <div className="text-xs text-slate-500">{k.label}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardContent>
            <h2 className="mb-3 text-sm font-semibold text-slate-800">Recent Orders</h2>
            {recentOrders.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                No orders yet. Register your first patient to get started.
              </p>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-400">
                  <tr>
                    <th className="py-1.5">Order #</th>
                    <th className="py-1.5">Patient</th>
                    <th className="py-1.5">Branch</th>
                    <th className="py-1.5">Status</th>
                    <th className="py-1.5">Registered</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((o: any) => (
                    <tr key={o.id} className="border-t border-slate-50">
                      <td className="py-2 font-medium text-cyan-700">
                        <Link href={`/orders/${o.id}`}>{o.orderNumber}</Link>
                      </td>
                      <td className="py-2">{o.patient?.firstName} {o.patient?.lastName}</td>
                      <td className="py-2 text-slate-500">{o.branch?.name}</td>
                      <td className="py-2 text-slate-500">{o.status.replaceAll("_", " ")}</td>
                      <td className="py-2 text-slate-500">{formatDateTime(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h2 className="mb-3 text-sm font-semibold text-slate-800">Quick Actions</h2>
            <div className="space-y-2">
              <QuickLink href="/orders/new" icon={ClipboardList} label="New Sample Registration" />
              <QuickLink href="/samples" icon={TestTube2} label="Sample Tracking" />
              <QuickLink href="/authorization" icon={FileCheck2} label="Pending Authorization" />
              <QuickLink href="/masters/test-catalog" icon={Stethoscope} label="Test Catalog" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function QuickLink({ href, icon: Icon, label }: { href: string; icon: any; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2.5 rounded-md border border-slate-100 px-3 py-2.5 text-sm text-slate-700 hover:border-cyan-200 hover:bg-cyan-50"
    >
      <Icon className="h-4 w-4 text-cyan-700" />
      {label}
    </Link>
  );
}
