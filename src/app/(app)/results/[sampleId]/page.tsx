import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ResultEntryPanel from "@/components/results/result-entry-panel";

export default async function ResultEntryPage({ params }: { params: Promise<{ sampleId: string }> }) {
  const { sampleId } = await params;

  const sample = await prisma.sample.findUnique({
    where: { id: sampleId },
    include: {
      order: { include: { patient: true } },
      results: {
        include: {
          test: { include: { parameters: { include: { unit: true, referenceRanges: true } } } },
          values: true,
          enteredBy: true,
          verifiedBy: true,
        },
      },
    },
  });

  if (!sample) notFound();

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-slate-900">Result Entry — {sample.barcode}</h1>
        <p className="text-sm text-slate-500">
          {sample.order.patient.firstName} {sample.order.patient.lastName} · {sample.order.patient.gender}
          {sample.order.patient.ageYears ? ` · ${sample.order.patient.ageYears}y` : ""} · Order {sample.order.orderNumber}
        </p>
      </div>
      <ResultEntryPanel sample={sample as any} />
    </div>
  );
}
