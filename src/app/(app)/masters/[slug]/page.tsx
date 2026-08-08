import { notFound } from "next/navigation";
import { getMasterConfig } from "@/lib/masters-config";
import MasterScreen from "@/components/masters/master-screen";

export default async function MasterPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const config = getMasterConfig(slug);
  if (!config) notFound();

  return <MasterScreen config={config} />;
}
