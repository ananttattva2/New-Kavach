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

function NavContent({ role, permissions, collapsed, onNavigate }: {
  role: UserRole;
  permissions: readonly PermissionId[];
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    Audit: true,
    Administration: pathname.startsWith("/dashboard/admin"),
  });
  const items = NAVIGATION_ITEMS.filter((item) =>
    item.allowedRoles.includes(role)
    && (!item.requiredPermission || hasPermission(permissions, item.requiredPermission)),
  );

  return (
    <nav aria-label="Primary navigation" className="flex h-full flex-col">
      <div className={`px-4 pb-3 pt-5 ${collapsed ? "text-center" : ""}`}>
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#718278] dark:text-[#8FA198]">{collapsed ? "Menu" : "Navigation"}</p>
      </div>
      <ul className="flex-1 space-y-1.5 px-3 pb-4">
        {items.map((item) => {
          const active = isActive(pathname, item.href) || item.children?.some((child) => isActive(pathname, child.href));
          const hasChildren = Boolean(item.children?.length);
          const open = expanded[item.label] ?? false;
          return (
            <li key={item.label}>
              {item.href && item.available ? (
                <Link href={item.href} onClick={onNavigate} title={collapsed ? item.label : undefined} aria-current={isActive(pathname, item.href) ? "page" : undefined} className={`kj-focus-ring group flex h-11 items-center rounded-xl text-sm font-semibold transition-colors duration-150 ${collapsed ? "justify-center px-2" : "gap-3 px-3"} ${active ? "bg-[#E8EEFF] text-[#2D4E9C] shadow-[0_2px_8px_rgba(45,78,156,0.10)] dark:bg-[#27385F] dark:text-[#C7D4FF]" : "text-[#40564A] hover:bg-[#F1F5FF] hover:text-[#3156A8] dark:text-[#B2C2B9] dark:hover:bg-[#263653]"}`}>
                  <Icon name={item.icon} className="h-[19px] w-[19px] shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              ) : hasChildren ? (
                <button type="button" onClick={() => setExpanded((current) => ({ ...current, [item.label]: !open }))} title={collapsed ? item.label : undefined} aria-expanded={open} className={`kj-focus-ring flex h-11 w-full items-center rounded-xl text-sm font-semibold transition-colors duration-150 ${collapsed ? "justify-center px-2" : "gap-3 px-3"} ${active ? "bg-[#E8EEFF] text-[#2D4E9C] shadow-[0_2px_8px_rgba(45,78,156,0.10)] dark:bg-[#27385F] dark:text-[#C7D4FF]" : "text-[#40564A] hover:bg-[#F1F5FF] hover:text-[#3156A8] dark:text-[#B2C2B9] dark:hover:bg-[#263653]"}`}>
                  <Icon name={item.icon} className="h-[19px] w-[19px] shrink-0" />
                  {!collapsed && <><span className="min-w-0 flex-1 truncate text-left">{item.label}</span><Icon name="chevron" className={`h-4 w-4 transition ${open ? "rotate-180" : ""}`} /></>}
                </button>
              ) : (
                <div title={`${item.label} — Coming soon`} aria-disabled="true" className={`flex h-11 cursor-not-allowed items-center rounded-xl text-sm font-semibold text-[#819087] dark:text-[#75867D] ${collapsed ? "justify-center px-2" : "gap-3 px-3"}`}>
                  <Icon name={item.icon} className="h-[19px] w-[19px] shrink-0" />
                  {!collapsed && <><span className="min-w-0 flex-1 truncate">{item.label}</span><span className="rounded-full bg-[#F2F5F3] px-2 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[#78877F] dark:bg-[#24362D] dark:text-[#91A198]">Soon</span></>}
                </div>
              )}

              {hasChildren && open && !collapsed && (
                <ul className="ml-[21px] mt-1.5 space-y-1 border-l border-[#C8D9CE] py-1 pl-4 dark:border-[#3B5145]">
                  {item.children?.filter((child) =>
                    child.allowedRoles.includes(role)
                    && (!child.requiredPermission || hasPermission(permissions, child.requiredPermission)),
                  ).map((child) => child.available && child.href ? (
                    <li key={child.label}><Link href={child.href} onClick={onNavigate} aria-current={isActive(pathname, child.href) ? "page" : undefined} className={`kj-focus-ring flex min-h-10 items-center rounded-lg px-3 py-2 text-xs font-semibold transition-colors duration-150 ${isActive(pathname, child.href) ? "bg-[#F0F4FF] text-[#2D4E9C] shadow-[0_2px_8px_rgba(45,78,156,0.10)] ring-1 ring-[#D8E2FF] dark:bg-[#233454] dark:text-[#C7D4FF] dark:ring-[#3B4F80]" : "text-[#687A70] hover:bg-[#F1F5FF] hover:text-[#3156A8] dark:text-[#9FB1A7] dark:hover:bg-[#263653]"}`}>{child.label}</Link></li>
                  ) : (
                    <li key={child.label}><span aria-disabled="true" className="flex min-h-9 cursor-not-allowed items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#89978F] dark:text-[#76877E]"><span>{child.label}</span><span className="text-[9px] font-bold uppercase tracking-wide text-[#9AA69F]">Soon</span></span></li>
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
      <aside className={`sticky top-[72px] hidden h-[calc(100dvh-72px)] shrink-0 border-r border-[#E7EEE9] bg-white shadow-[2px_0_12px_rgba(23,43,36,0.025)] transition-[width] duration-300 dark:border-[#2C4137] dark:bg-[#17261F] dark:shadow-none lg:block ${collapsed ? "w-[82px]" : "w-[258px]"}`}>
        <button type="button" onClick={onToggleCollapse} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} className="kj-focus-ring absolute -right-4 top-5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#4F6358] shadow-sm hover:text-[#3156A8] dark:bg-[#203129] dark:text-[#B2C2B9]">
          <Icon name="collapse" className={`h-4 w-4 transition ${collapsed ? "rotate-180" : ""}`} />
        </button>
        <NavContent role={role} permissions={permissions} collapsed={collapsed} />
      </aside>

      {mobileOpen && <div className="fixed inset-0 z-50 bg-[#0F1E17]/35 backdrop-blur-[2px] lg:hidden" onMouseDown={onCloseMobile}>
        <aside ref={drawerRef} role="dialog" aria-modal="true" aria-label="Navigation" onMouseDown={(event) => event.stopPropagation()} className="h-full w-[min(86vw,310px)] border-r border-[#D6E3DA] bg-white shadow-2xl dark:border-[#2C4137] dark:bg-[#17261F]">
          <div className="flex h-[72px] items-center justify-between border-b border-[#D6E3DA] px-4 dark:border-[#2C4137]"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#276749] text-white"><Icon name="shield" className="h-5 w-5" /></span><div><p className="text-sm font-extrabold text-[#172B24] dark:text-[#EDF3EF]">ANANT KAVACH</p><p className="text-[9px] font-bold uppercase tracking-[0.17em] text-[#276749] dark:text-[#86C8A3]">Audit Platform</p></div></div><button type="button" onClick={onCloseMobile} aria-label="Close navigation" className="kj-focus-ring flex h-9 w-9 items-center justify-center rounded-lg text-[#5E7066] hover:bg-[#F2F7F3] dark:text-[#AAB8B0] dark:hover:bg-[#263A30]"><Icon name="close" /></button></div>
          <div className="h-[calc(100dvh-72px)] overflow-y-auto"><NavContent role={role} permissions={permissions} collapsed={false} onNavigate={onCloseMobile} /></div>
        </aside>
      </div>}
    </>
  );
}
