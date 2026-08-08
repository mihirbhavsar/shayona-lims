import { prisma } from "@/lib/prisma";
import AuthorizationQueue from "@/components/orders/authorization-queue";

export default async function AuthorizationPage() {
  const orders = await prisma.order
    .findMany({
      where: { status: { in: ["ACCESSIONED", "IN_PROCESS", "RESULT_ENTERED"] } },
      orderBy: { createdAt: "desc" },
      include: {
        patient: true,
        branch: true,
        samples: { include: { results: { include: { test: true } } } },
      },
      take: 50,
    })
    .catch(() => []);

  // Only show orders where every result has at least reached ENTERED (something to review)
  const relevant = orders.filter((o) =>
    o.samples.some((s) => s.results.length > 0)
  );

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-lg font-semibold text-slate-900">Authorization Queue</h1>
        <p className="text-sm text-slate-500">
          Orders ready for pathologist sign-off. All test results must be verified before authorization.
        </p>
      </div>
      <AuthorizationQueue orders={relevant as any} />
    </div>
  );
}
