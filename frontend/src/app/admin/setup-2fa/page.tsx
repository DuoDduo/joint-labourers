"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api/client";
import { type Session, problemSlug, staff } from "@/lib/auth/staff";

/** Staff must turn on two-factor sign-in before any admin action (enforced by the API). */
export default function SetupTwoFactorPage() {
  const router = useRouter();
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    staff<{ secret: string; otpauthUri: string }>("/auth/2fa/setup", { method: "POST" })
      .then(setSetup)
      .catch((e) => {
        if (problemSlug(e) === "2fa-already-on") router.replace("/admin");
        else if (e instanceof ApiError && e.status === 401) router.replace("/admin/login");
        else setError(e instanceof ApiError ? e.message : "Could not start set-up.");
      });
  }, [router]);

  const grouped = setup?.secret.match(/.{1,4}/g)?.join(" ");

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-[var(--radius-card)] bg-white p-8 shadow-[var(--shadow-card)] ring-1 ring-line">
        <ShieldCheck className="size-10 text-brand" aria-hidden />
        <h1 className="mt-4 text-3xl">Turn on two-factor sign-in</h1>
        <p className="mt-2 text-ink-600">
          Staff accounts can see donor and missionary details, so they need a second step at sign-in.
        </p>

        <ol className="mt-6 list-decimal space-y-4 pl-5 text-sm">
          <li>Install an authenticator app (Google Authenticator, Microsoft Authenticator or 1Password).</li>
          <li>
            Add an account and enter this key:
            <code className="tabular mt-2 block rounded-xl bg-surface px-4 py-3 text-base font-semibold tracking-wider break-all text-ink-900">
              {grouped ?? "…"}
            </code>
            {setup && (
              <a href={setup.otpauthUri} className="mt-2 inline-block font-semibold text-brand underline">
                Or open it in an authenticator app on this device
              </a>
            )}
          </li>
          <li>Enter the 6-digit code the app shows.</li>
        </ol>

        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              await staff<Session>("/auth/2fa/verify", {
                method: "POST",
                body: { code: new FormData(e.currentTarget).get("code") },
              });
              router.replace("/admin");
            } catch (err) {
              setError(err instanceof ApiError ? err.message : "That code did not work.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block text-sm font-semibold text-ink-900">
            6-digit code
            <input
              name="code"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              autoComplete="one-time-code"
              className="tabular mt-1.5 block min-h-12 w-full rounded-xl border border-line px-4 tracking-[0.4em] focus:border-brand"
            />
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-give-50 px-4 py-3 text-sm font-semibold text-give-700">
              {error}
            </p>
          )}
          <Button type="submit" variant="night" arrow className="w-full" disabled={busy || !setup}>
            Turn on and continue
          </Button>
        </form>
      </div>
    </main>
  );
}
