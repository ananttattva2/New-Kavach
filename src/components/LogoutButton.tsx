"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton({ className, label = "Sign out" }: { className?: string; label?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function logout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <button onClick={logout} disabled={loading} className={className ?? "kj-focus-ring rounded-xl border border-[#cbd5e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#334155] shadow-sm transition hover:border-[#94a3b8] hover:bg-[#f8fafc] disabled:cursor-wait disabled:opacity-60"}>
      {loading ? "Signing out…" : label}
    </button>
  );
}
