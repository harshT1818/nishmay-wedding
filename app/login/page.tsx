"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

import { createAuthBrowserClient } from "@/lib/supabase/auth-client";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setLoading(true);
    setError(null);

    const supabase = createAuthBrowserClient();

    const { error: loginError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (loginError) {
      setError(loginError.message);
      setLoading(false);
      return;
    }

    router.push("/admin/guests");
    router.refresh();
  }

  return (
    <main className="admin-ui relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b2b2a] px-4 py-10 text-[#0b2b2a]">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background:radial-gradient(60%_50%_at_50%_0%,#175250_0%,transparent_70%),radial-gradient(40%_40%_at_100%_100%,rgba(140,28,46,0.45)_0%,transparent_70%)]"
      />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md rounded-2xl bg-white p-7 shadow-[0_30px_80px_rgba(0,0,0,0.35)] sm:p-9"
      >
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#0b2b2a] text-sm font-semibold text-[#f0cf86]">
            NM
          </span>
          <p className="text-sm font-semibold text-[#0f6b64]">
            NishMay wedding admin
          </p>
        </div>

        <h1 className="admin-display mt-6 text-[2.5rem] leading-none">
          Sign in
        </h1>

        <p className="mt-2 text-sm text-[#4b6261]">
          Manage guests, invitations, events and the live wall.
        </p>

        <div className="mt-8">
          <label
            htmlFor="email"
            className="text-sm font-medium"
          >
            Email
          </label>

          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            className="mt-2 min-h-12 w-full rounded-xl border px-4 py-3"
          />
        </div>

        <div className="mt-5">
          <label
            htmlFor="password"
            className="text-sm font-medium"
          >
            Password
          </label>

          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            className="mt-2 min-h-12 w-full rounded-xl border px-4 py-3"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-7 min-h-12 w-full rounded-xl bg-[#0f6b64] px-5 py-3 font-semibold text-white transition hover:bg-[#0b4f4a] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}