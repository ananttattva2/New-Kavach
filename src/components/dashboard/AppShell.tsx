"use client";

import { useCallback, useState } from "react";
import Header, { type ShellUser } from "@/components/dashboard/Header";
import Sidebar from "@/components/dashboard/Sidebar";
import type { PermissionId } from "@/lib/permissions";

export default function AppShell({ user, children }: {
  user: ShellUser & { permissions: PermissionId[] };
  children: React.ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeMobile = useCallback(() => setMobileOpen(false), []);

  return (
    <div className="dashboard-shell min-h-dvh bg-white text-[#172B24] dark:bg-[#101A16] dark:text-[#E7EEE9]">
      <Header user={user} onOpenNavigation={() => setMobileOpen(true)} />
      <div className="dashboard-layout mx-auto flex max-w-[1800px]">
        <Sidebar role={user.role} permissions={user.permissions} collapsed={collapsed} mobileOpen={mobileOpen} onToggleCollapse={() => setCollapsed((value) => !value)} onCloseMobile={closeMobile} />
        <div className="dashboard-content min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
