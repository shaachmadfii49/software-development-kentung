import { EmergencyWorkbench } from "@/components/EmergencyWorkbench";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ case?: string }>;
}) {
  const params = await searchParams;
  return <EmergencyWorkbench initialCaseId={params.case} />;
}
