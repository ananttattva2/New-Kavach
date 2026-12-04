import PiboAuditReviewPage from "@/components/dashboard/PiboAuditReviewPage";

export default function PiboAuditPage(props: {
  params: Promise<{ registrationId: string }>;
  searchParams: Promise<{ submitted?: string | string[]; stage?: string | string[] }>;
}) {
  return <PiboAuditReviewPage {...props} />;
}
