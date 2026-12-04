import PiboAuditReviewPage from "@/components/dashboard/PiboAuditReviewPage";

export default function ClientConnectDetailsPage({ params }: {
  params: Promise<{ registrationId: string }>;
}) {
  return <PiboAuditReviewPage params={params} searchParams={Promise.resolve({})} preAuditOnly />;
}
