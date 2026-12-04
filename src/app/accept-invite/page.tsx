import AcceptInviteForm from "@/components/AcceptInviteForm";

export default async function AcceptInvitePage({ searchParams }: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const query = await searchParams;
  const token = Array.isArray(query.token) ? query.token[0] ?? "" : query.token ?? "";
  return <AcceptInviteForm token={token} />;
}
