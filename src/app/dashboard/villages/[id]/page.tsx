import { notFound } from "next/navigation";
import { VILLAGES } from "@/lib/catalog";
import { VillageDetail } from "@/components/explorer";
export const dynamicParams = false;
export function generateStaticParams() { return VILLAGES.map(v => ({ id: String(v.id) })); }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const village = VILLAGES.find(v => String(v.id) === id);
  if (!village) notFound();
  return <VillageDetail villageId={village.id}/>;
}
