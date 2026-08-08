import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";

export default async function PatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;

  const patients = await prisma.patient
    .findMany({
      where: q
        ? {
            OR: [
              { firstName: { contains: q, mode: "insensitive" } },
              { lastName: { contains: q, mode: "insensitive" } },
              { patientCode: { contains: q, mode: "insensitive" } },
              { phone: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { branch: true },
    })
    .catch(() => []);

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">Patients</h1>
          <p className="text-sm text-slate-500">Patient registry, demographics, and order history.</p>
        </div>
        <Link href="/orders/new">
          <Button>
            <Plus className="h-4 w-4" /> New Registration
          </Button>
        </Link>
      </div>

      <form className="mb-4 max-w-sm">
        <input
          name="q"
          defaultValue={q}
          placeholder="Search by name, patient ID, or phone…"
          className="h-9 w-full rounded-md border border-slate-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-600"
        />
      </form>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-2.5">Patient ID</th>
              <th className="px-4 py-2.5">Name</th>
              <th className="px-4 py-2.5">Gender / Age</th>
              <th className="px-4 py-2.5">Phone</th>
              <th className="px-4 py-2.5">Branch</th>
              <th className="px-4 py-2.5">Registered</th>
            </tr>
          </thead>
          <tbody>
            {patients.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                  No patients found.
                </td>
              </tr>
            ) : (
              patients.map((p) => (
                <tr key={p.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/60">
                  <td className="px-4 py-2.5 font-medium text-cyan-700">{p.patientCode}</td>
                  <td className="px-4 py-2.5 text-slate-800">
                    {p.titleName} {p.firstName} {p.lastName}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">
                    {p.gender} {p.ageYears ? `/ ${p.ageYears}y` : ""}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">{p.phone ?? "—"}</td>
                  <td className="px-4 py-2.5 text-slate-500">{p.branch?.name ?? "—"}</td>
                  <td className="px-4 py-2.5 text-slate-500">{formatDate(p.createdAt)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
