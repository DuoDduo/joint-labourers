"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api/client";
import { type Session, problemSlug, staff } from "@/lib/auth/staff";

const input =
  "mt-1.5 block min-h-12 w-full rounded-xl border border-line bg-white px-4 font-normal text-ink-900 focus:border-brand";

export default function StaffLoginPage() {
  const router = useRouter();
  const [needCode, setNeedCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-[var(--radius-card)] bg-white p-8 shadow-[var(--shadow-card)] ring-1 ring-line">
        <Image src="/brand/logo-horizontal.png" alt="JLICI" width={180} height={48} className="h-10 w-auto" />
        <h1 className="mt-8 text-3xl">Staff sign in</h1>
        <p className="mt-1 text-sm text-ink-500">For JLICI staff and coordinators only.</p>

        <form
          className="mt-8 space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setError(null);
            try {
              const s = await staff<Session>("/auth/login", {
                method: "POST",
                body: { email: f.get("email"), password: f.get("password"), totp: f.get("totp") || undefined },
              });
              router.replace(s.requiresTwoFactorSetup ? "/admin/setup-2fa" : "/admin");
            } catch (err) {
              if (problemSlug(err) === "totp-required") {
                setNeedCode(true);
              } else {
                setError(err instanceof ApiError ? err.message : "Could not sign in. Please try again.");
              }
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block text-sm font-semibold text-ink-900">
            Email
            <input name="email" type="email" required autoComplete="username" className={input} />
          </label>
          <label className="block text-sm font-semibold text-ink-900">
            Password
            <input name="password" type="password" required autoComplete="current-password" className={input} />
          </label>
          {needCode && (
            <label className="block text-sm font-semibold text-ink-900">
              6-digit code from your authenticator app
              <input
                name="totp"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
                autoComplete="one-time-code"
                className={`${input} tabular tracking-[0.4em]`}
              />
            </label>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-give-50 px-4 py-3 text-sm font-semibold text-give-700">
              {error}
            </p>
          )}
          <Button type="submit" variant="night" size="lg" arrow className="w-full" disabled={busy}>
            {busy ? "Signing in…" : needCode ? "Verify and sign in" : "Sign in"}
          </Button>
        </form>
      </div>
    </main>
  );
}
