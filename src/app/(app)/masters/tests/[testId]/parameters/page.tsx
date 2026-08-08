import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import TestParametersEditor from "@/components/masters/test-parameters-editor";

export default async function TestParametersPage({ params }: { params: Promise<{ testId: string }> }) {
  const { testId } = await params;

  const [test, units] = await Promise.all([
    prisma.test.findUnique({
      where: { id: testId },
      include: { parameters: { include: { unit: true, referenceRanges: true }, orderBy: { displayOrder: "asc" } } },
    }),
    prisma.unit.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  if (!test) notFound();

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-slate-900">{test.name} — Parameters & Reference Ranges</h1>
        <p className="text-sm text-slate-500">
          Define parameter-wise reference ranges. Panic High/Low values trigger mandatory-comment alerts at result entry.
        </p>
      </div>
      <TestParametersEditor testId={test.id} initialParameters={test.parameters} units={units} />
    </div>
  );
}
