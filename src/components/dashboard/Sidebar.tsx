"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/dashboard/Icon";
import { NAVIGATION_ITEMS } from "@/config/navigation";
import type { UserRole } from "@/lib/roles";
import { hasPermission, type PermissionId } from "@/lib/permissions";

function isActive(pathname: string, href?: string) {
  if (!href) return false;
  return href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
}

function NavContent({ role, permissions, collapsed, onNavigate, onExpand }: {
  role: UserRole;
  permissions: readonly PermissionId[];
  collapsed: boolean;
  onNavigate?: () => void;
  onExpand?: () => void;
}) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const items = NAVIGATION_ITEMS.filter((item) =>
    item.allowedRoles.includes(role)
    && (!item.requiredPermission || hasPermission(permissions, item.requiredPermission)),
  );

  return (
    <nav aria-label="Primary navigation" className="flex h-full flex-col overflow-y-auto">
      <div className={`px-5 pb-3 pt-6 ${collapsed ? "text-center" : ""}`}>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#64748B] dark:text-[#94A3B8]">{collapsed ? "Menu" : "Navigation"}</p>
      </div>
      <ul className="flex-1 space-y-1 px-3 pb-4">
        {items.map((item) => {
          const active = isActive(pathname, item.href) || item.children?.some((child) => isActive(pathname, child.href));
          const hasChildren = Boolean(item.children?.length);
          const open = expanded[item.label] ?? Boolean(active || item.label === "Audit");
          const row = `kj-focus-ring group relative flex min-h-11 w-full items-center rounded-xl text-sm font-semibold transition-colors motion-reduce:transition-none ${collapsed ? "justify-center px-2" : "gap-2.5 px-2.5"}`;
          const interactive = `${row} ${active
            ? "bg-[#EEF2FF] text-[#3730A3] dark:bg-[#2D315C] dark:text-[#C7D2FE]"
            : "text-[#475569] hover:bg-[#F1F5FF] dark:text-[#CBD5E1] dark:hover:bg-[#252B43]"}`;
          const glyph = `grid size-8 shrink-0 place-items-center rounded-lg ${active ? "bg-white text-[#4F46E5] dark:bg-[#3B4070] dark:text-[#C7D2FE]" : "bg-[#F1F5F9] text-[#64748B] group-hover:bg-white dark:bg-[#252B3D] dark:text-[#A5B4FC] dark:group-hover:bg-[#353C56]"}`;
          return (
            <li key={item.label}>
              {item.href && item.available ? (
                <Link href={item.href} onClick={onNavigate} title={collapsed ? item.label : undefined} aria-label={collapsed ? item.label : undefined} aria-current={isActive(pathname, item.href) ? "page" : undefined} className={interactive}>
                  <span className={glyph}><Icon name={item.icon} className="size-[18px]" /></span>
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              ) : hasChildren ? (
                <button type="button" onClick={() => {
                  if (collapsed) onExpand?.();
                  setExpanded((current) => ({ ...current, [item.label]: collapsed || !open }));
                }} title={collapsed ? item.label : undefined} aria-label={collapsed ? item.label : undefined} aria-expanded={open && !collapsed} className={interactive}>
                  <span className={glyph}><Icon name={item.icon} className="size-[18px]" /></span>
                  {!collapsed && <><span className="min-w-0 flex-1 truncate text-left">{item.label}</span><Icon name="chevron" className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} /></>}
                </button>
              ) : (
                <div title={`${item.label} (coming soon)`} aria-disabled="true" className={`${row} cursor-not-allowed text-[#64748B] dark:text-[#94A3B8]`}>
                  <span className={glyph}><Icon name={item.icon} className="size-[18px]" /></span>
                  {!collapsed && <><span className="min-w-0 flex-1 truncate">{item.label}</span><span className="rounded-full bg-[#F1F5F9] px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[#64748B] dark:bg-[#252B3D] dark:text-[#94A3B8]">Soon</span></>}
                </div>
              )}

              {hasChildren && open && !collapsed && (
                <ul className="ml-[26px] my-1.5 space-y-0.5 border-l border-[#E2E8F0] py-0.5 pl-3 dark:border-[#3B435B]">
                  {item.children?.filter((child) =>
                    child.allowedRoles.includes(role)
                    && (!child.requiredPermission || hasPermission(permissions, child.requiredPermission)),
                  ).map((child) => child.available && child.href ? (
                    <li key={child.label}><Link href={child.href} onClick={onNavigate} aria-current={isActive(pathname, child.href) ? "page" : undefined} className={`kj-focus-ring flex min-h-9 items-center rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors duration-150 ${isActive(pathname, child.href) ? "bg-[#EEF2FF] text-[#3730A3] dark:bg-[#2D315C] dark:text-[#C7D2FE]" : "text-[#64748B] hover:bg-[#F1F5FF] hover:text-[#3730A3] dark:text-[#94A3B8] dark:hover:bg-[#252B43]"}`}>{child.label}</Link></li>
                  ) : (
                    <li key={child.label}><span aria-disabled="true" className="flex min-h-9 cursor-not-allowed items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#94A3B8] dark:text-[#94A3B8]"><span>{child.label}</span><span className="text-[9px] font-bold uppercase tracking-wide text-[#94A3B8]">Soon</span></span></li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default function Sidebar({ role, permissions, collapsed, mobileOpen, onToggleCollapse, onCloseMobile }: {
  role: UserRole;
  permissions: readonly PermissionId[];
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
}) {
  const drawerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    const getFocusableElements = () => Array.from(
      drawerRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? [],
    );
    getFocusableElements()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseMobile();
        return;
      }
      if (event.key !== "Tab") return;

      const focusableElements = getFocusableElements();
      const first = focusableElements[0];
      const last = focusableElements[focusableElements.length - 1];
      if (!first || !last) {
        event.preventDefault();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      <aside className={`sticky top-[72px] hidden h-[calc(100dvh-72px)] shrink-0 border-r border-[#E2E8F0] bg-white transition-[width] duration-200 motion-reduce:transition-none dark:border-[#30374B] dark:bg-[#171C2C] dark:shadow-none lg:block ${collapsed ? "w-[72px]" : "w-[240px]"}`}>
        <button type="button" onClick={onToggleCollapse} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="kj-focus-ring absolute -right-4 top-5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#64748B] shadow-sm hover:text-[#3730A3] dark:border-[#3B435B] dark:bg-[#252B3D] dark:text-[#CBD5E1]">
          <Icon name="collapse" className={`h-4 w-4 transition ${collapsed ? "rotate-180" : ""}`} />
        </button>
        <NavContent role={role} permissions={permissions} collapsed={collapsed} onExpand={onToggleCollapse} />
      </aside>

      {mobileOpen && <div className="fixed inset-0 z-50 bg-[#0F1E17]/35 backdrop-blur-[2px] lg:hidden" onMouseDown={onCloseMobile}>
        <aside ref={drawerRef} role="dialog" aria-modal="true" aria-label="Navigation" onMouseDown={(event) => event.stopPropagation()} className="h-full w-[min(86vw,310px)] border-r border-[#E2E8F0] bg-white shadow-2xl dark:border-[#30374B] dark:bg-[#171C2C]">
          <div className="flex h-[72px] items-center justify-between border-b border-[#E2E8F0] px-4 dark:border-[#30374B]"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4F46E5] text-white"><Icon name="shield" className="h-5 w-5" /></span><div><p className="text-sm font-extrabold text-[#1E293B] dark:text-[#F1F5F9]">ANANT KAVACH</p><p className="text-[9px] font-bold uppercase tracking-[0.17em] text-[#4F46E5] dark:text-[#A5B4FC]">Audit Platform</p></div></div><button type="button" onClick={onCloseMobile} aria-label="Close navigation" className="kj-focus-ring flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5FF] dark:text-[#94A3B8] dark:hover:bg-[#252B43]"><Icon name="close" /></button></div>
          <div className="h-[calc(100dvh-72px)] overflow-y-auto"><NavContent role={role} permissions={permissions} collapsed={false} onNavigate={onCloseMobile} /></div>
        </aside>
      </div>}
    </>
  );
}
