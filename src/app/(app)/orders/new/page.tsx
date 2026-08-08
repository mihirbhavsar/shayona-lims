import { prisma } from "@/lib/prisma";
import OrderRegistrationForm from "@/components/orders/order-registration-form";

export default async function NewOrderPage() {
  const [branches, doctorsRaw, referredBy, tests, panels, paymentModes] = await Promise.all([
    prisma.branch.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }).catch(() => []),
    prisma.doctor.findMany({ where: { isActive: true }, orderBy: { firstName: "asc" } }).catch(() => []),
    prisma.referredBy.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }).catch(() => []),
    prisma.test.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }).catch(() => []),
    prisma.panel.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }).catch(() => []),
    prisma.paymentMode.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }).catch(() => []),
  ]);

  // Doctor no longer has a single `fullName` column (split into title/firstName/lastName
  // to match the prototype) — compute a display name here for the simple dropdown lookup.
  const doctors = doctorsRaw.map((d) => ({
    id: d.id,
    fullName: `${d.title ?? ""} ${d.firstName} ${d.lastName ?? ""}`.replace(/\s+/g, " ").trim(),
  }));

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-slate-900">Sample Registration</h1>
        <p className="text-sm text-slate-500">
          Register a patient, select tests/panels, and generate the specimen barcode.
        </p>
      </div>

      <OrderRegistrationForm
        branches={branches}
        doctors={doctors}
        referredBy={referredBy}
        tests={tests}
        panels={panels}
        paymentModes={paymentModes}
      />
    </div>
  );
}
