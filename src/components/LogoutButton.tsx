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
    <button onClick={logout} disabled={loading} className={className ?? "kj-focus-ring rounded-xl border border-[#cbd5ce] bg-white px-4 py-2.5 text-sm font-semibold text-[#303832] shadow-sm transition hover:border-[#84968a] hover:bg-[#f7f8f5] disabled:cursor-wait disabled:opacity-60"}>
      {loading ? "Signing out…" : label}
    </button>
  );
}
