import AppShell from "@/components/dashboard/AppShell";
import { requireSession } from "@/lib/auth";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession();
  return (
    <AppShell user={{ name: session.name, email: session.email, role: session.role, permissions: session.permissions }}>
      {children}
    </AppShell>
  );
}
