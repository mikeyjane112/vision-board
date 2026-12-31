import { Redirect } from "@/components/Redirect";
export function generateStaticParams() { return [{ id: "_" }]; }
export default async function LegacyBoardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Redirect to={`/board?id=${encodeURIComponent(id)}`} />;
}
