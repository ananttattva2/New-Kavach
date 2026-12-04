"use client";

import { useState } from "react";
import type { UserRole } from "@/lib/roles";
import Icon from "@/components/dashboard/Icon";
import LogoutButton from "@/components/LogoutButton";

export interface ShellUser {
  name: string;
  email: string;
  role: UserRole;
}

export default function Header({ user, onOpenNavigation }: { user: ShellUser; onOpenNavigation: () => void }) {
  const [isDark, setIsDark] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const initials = user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "U";

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
  }

  return (
    <>
      <header className="sticky top-0 z-40 h-[72px] border-b border-[#DCE7DF] bg-white/95 px-4 backdrop-blur-xl dark:border-[#2C4137] dark:bg-[#15231D]/95 sm:px-6">
        <div className="mx-auto flex h-full max-w-[1800px] items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button type="button" onClick={onOpenNavigation} aria-label="Open navigation" className="kj-focus-ring flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#276749] hover:bg-[#F2F7F3] dark:hover:bg-[#203229] sm:h-10 sm:w-10 lg:hidden">
              <Icon name="menu" />
            </button>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#276749] text-white shadow-[0_7px_18px_rgba(39,103,73,0.18)] sm:h-10 sm:w-10">
              <Icon name="shield" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="whitespace-nowrap text-[12px] font-extrabold tracking-[0.035em] text-[#172B24] dark:text-[#EDF3EF] sm:text-base sm:tracking-[0.055em]">ANANT KAVACH</p>
              <p className="whitespace-nowrap text-[9px] font-bold uppercase tracking-[0.14em] text-[#276749] dark:text-[#86C8A3] sm:text-[10px] sm:tracking-[0.18em]">Audit Platform</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-3">
            <button type="button" onClick={toggleTheme} aria-label={isDark ? "Use light theme" : "Use dark theme"} aria-pressed={isDark} className="kj-focus-ring inline-flex h-9 w-9 items-center justify-center gap-2 rounded-xl bg-[#F4F7F5] px-0 text-sm font-semibold text-[#5E7066] transition hover:bg-[#EAF1EC] dark:bg-[#1A2A22] dark:text-[#BED0C6] dark:hover:bg-[#23372D] sm:h-10 sm:w-auto sm:justify-normal sm:px-3">
              <Icon name={isDark ? "sun" : "moon"} className="h-4 w-4" />
              <span className="hidden sm:inline">{isDark ? "Light" : "Dark"}</span>
            </button>

            <div className="relative">
              <button type="button" onClick={() => { setNotificationsOpen((value) => !value); setUserMenuOpen(false); }} aria-label="Notifications" aria-expanded={notificationsOpen} className="kj-focus-ring flex h-9 w-9 items-center justify-center rounded-xl bg-[#F4F7F5] text-[#5E7066] hover:text-[#276749] dark:bg-[#1A2A22] dark:text-[#BED0C6] sm:h-10 sm:w-10">
                <Icon name="bell" className="h-[18px] w-[18px]" />
              </button>
              {notificationsOpen && <div className="absolute right-0 top-12 w-72 rounded-xl bg-white p-4 shadow-[0_18px_48px_rgba(23,43,36,0.14)] dark:bg-[#1A2A22]"><p className="text-sm font-bold text-[#172B24] dark:text-[#EDF3EF]">Notifications</p><p className="mt-2 text-sm leading-6 text-[#5E7066] dark:text-[#AAB8B0]">You have no new notifications.</p></div>}
            </div>

            <div className="relative">
              <button type="button" onClick={() => { setUserMenuOpen((value) => !value); setNotificationsOpen(false); }} aria-label="Open user menu" aria-expanded={userMenuOpen} className="kj-focus-ring flex min-w-0 items-center gap-2 rounded-xl bg-[#F4F7F5] p-1 transition hover:bg-[#EAF1EC] dark:bg-[#1A2A22] dark:hover:bg-[#23372D] sm:gap-3 sm:p-1.5 sm:pr-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#D7EBDD] text-[11px] font-extrabold text-[#276749] dark:bg-[#2B4C3C] dark:text-[#B5E0C8] sm:h-8 sm:w-8 sm:text-xs">{initials}</span>
                <span className="hidden min-w-0 text-left md:block">
                  <span className="block max-w-40 truncate text-xs font-bold text-[#172B24] dark:text-[#EDF3EF]">{user.name}</span>
                  <span className="block max-w-40 truncate text-[10px] text-[#5E7066] dark:text-[#9FB1A7]">{user.role}</span>
                </span>
                <Icon name="chevron" className="hidden h-4 w-4 text-[#708078] md:block" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 top-12 w-72 overflow-hidden rounded-xl bg-white shadow-[0_18px_48px_rgba(23,43,36,0.14)] dark:bg-[#1A2A22]">
                  <div className="p-4">
                    <p className="truncate text-sm font-bold text-[#172B24] dark:text-[#EDF3EF]">{user.name}</p>
                    <p className="mt-1 truncate text-xs text-[#5E7066] dark:text-[#AAB8B0]">{user.email}</p>
                    <span className="mt-2 inline-flex rounded-full bg-[#EDF4EF] px-2.5 py-1 text-[10px] font-bold text-[#276749] dark:bg-[#29483A] dark:text-[#A9DBBE]">{user.role}</span>
                  </div>
                  <div className="p-2">
                    <button type="button" onClick={() => { setProfileOpen(true); setUserMenuOpen(false); }} className="kj-focus-ring flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#31463C] hover:bg-[#F1F6F2] dark:text-[#D5E1DA] dark:hover:bg-[#25372E]"><Icon name="user" className="h-4 w-4" /> Profile</button>
                    <LogoutButton className="kj-focus-ring flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[#31463C] hover:bg-[#F1F6F2] disabled:opacity-60 dark:text-[#D5E1DA] dark:hover:bg-[#25372E]" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {profileOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0F1E17]/35 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="profile-title" onMouseDown={(event) => { if (event.currentTarget === event.target) setProfileOpen(false); }}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#1A2A22]">
            <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#276749] dark:text-[#8ED0AB]">Signed-in profile</p><h2 id="profile-title" className="mt-2 text-xl font-bold text-[#172B24] dark:text-[#EDF3EF]">{user.name}</h2></div><button type="button" onClick={() => setProfileOpen(false)} aria-label="Close profile" className="kj-focus-ring flex h-9 w-9 items-center justify-center rounded-lg text-[#5E7066] hover:bg-[#F1F6F2] dark:hover:bg-[#25372E]"><Icon name="close" className="h-5 w-5" /></button></div>
            <dl className="mt-6 space-y-4 text-sm"><div><dt className="text-xs font-semibold uppercase tracking-wide text-[#718179] dark:text-[#91A198]">Email</dt><dd className="mt-1 break-all font-medium text-[#31463C] dark:text-[#D5E1DA]">{user.email}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-[#718179] dark:text-[#91A198]">Role</dt><dd className="mt-1 font-medium text-[#31463C] dark:text-[#D5E1DA]">{user.role}</dd></div></dl>
          </div>
        </div>
      )}
    </>
  );
}
