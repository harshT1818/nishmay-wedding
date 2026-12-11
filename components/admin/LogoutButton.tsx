"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { createAuthBrowserClient } from "@/lib/supabase/auth-client";

export default function LogoutButton({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    const supabase = createAuthBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  if (compact) {
    return (
      <button
        type="button"
        onClick={logout}
        disabled={busy}
        aria-label="Sign out"
        title="Sign out"
        className="grid h-11 w-11 place-items-center rounded-lg text-[#c5d6d4] hover:bg-white/10 hover:text-white"
      >
        <LogOut size={17} aria-hidden />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={logout}
      disabled={busy}
      className="flex min-h-10 w-full items-center gap-3 rounded-xl px-3 text-sm text-[#b7cbc9] transition hover:bg-[#103735] hover:text-white"
    >
      <LogOut size={17} aria-hidden className="text-[#7fa29e]" />
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
