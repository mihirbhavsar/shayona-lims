import { prisma } from "@/lib/prisma";
import SampleTrackingTable from "@/components/samples/sample-tracking-table";

export default async function SamplesPage() {
  const samples = await prisma.sample
    .findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        order: { include: { patient: true } },
      },
    })
    .catch(() => []);

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-slate-900">Sample Tracking</h1>
        <p className="text-sm text-slate-500">
          Pipeline: Pending Collection → Collected → Received → Processing → Approved / Rejected → Archived
        </p>
      </div>
      <SampleTrackingTable initialSamples={samples} />
    </div>
  );
}
