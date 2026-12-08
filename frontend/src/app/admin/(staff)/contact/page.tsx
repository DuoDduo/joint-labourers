"use client";

import { useCallback, useEffect, useState } from "react";
import clsx from "clsx";
import { CheckCircle2, Mail, Phone, RotateCcw } from "lucide-react";

import { CONTACT_TOPICS } from "@/config/contact";
import { ApiError } from "@/lib/api/client";
import type { ContactCategory, ContactMessage, Page } from "@/lib/api/types";
import { staff } from "@/lib/auth/staff";

const topicLabel = (c: ContactCategory) => CONTACT_TOPICS.find((t) => t.value === c)?.label ?? c;
const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

export default function ContactInbox() {
  const [category, setCategory] = useState<ContactCategory | "">("");
  const [resolved, setResolved] = useState(false);
  const [page, setPage] = useState<Page<ContactMessage> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    const qs = new URLSearchParams({ resolved: String(resolved), pageSize: "50" });
    if (category) qs.set("category", category);
    staff<Page<ContactMessage>>(`/admin/contact?${qs}`)
      .then((p) => {
        setPage(p);
        setError(null);
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load messages."));
  }, [category, resolved]);

  useEffect(load, [load]);

  async function toggle(m: ContactMessage) {
    await staff(`/admin/contact/${m.id}`, { method: "PATCH", body: { isResolved: !m.isResolved } });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Contact inbox</h1>
          <p className="mt-1 text-ink-500">{page ? `${page.meta.total} ${resolved ? "done" : "waiting"}` : "…"}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="text-sm font-semibold">
            <span className="sr-only">Topic</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ContactCategory | "")}
              className="min-h-11 rounded-xl border border-line bg-white px-3"
            >
              <option value="">All topics</option>
              {CONTACT_TOPICS.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex rounded-xl bg-white p-1 ring-1 ring-line" role="group" aria-label="Status">
            {[false, true].map((r) => (
              <button
                key={String(r)}
                type="button"
                aria-pressed={resolved === r}
                onClick={() => setResolved(r)}
                className={clsx(
                  "rounded-lg px-4 py-2 text-sm font-semibold",
                  resolved === r ? "bg-night text-white" : "text-ink-900",
                )}
              >
                {r ? "Done" : "Waiting"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-give-50 px-4 py-3 font-semibold text-give-700">
          {error}
        </p>
      )}

      <ul className="space-y-4">
        {page?.data.map((m) => (
          <li key={m.id} className="rounded-[var(--radius-card)] bg-white p-6 ring-1 ring-line">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wide text-brand uppercase">{topicLabel(m.category)}</p>
                <h2 className="mt-1 text-xl">{m.subject || m.name}</h2>
                <p className="text-sm text-ink-500">
                  {m.name} · {when(m.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggle(m)}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold hover:border-ink-900"
              >
                {m.isResolved ? (
                  <>
                    <RotateCcw className="size-4" aria-hidden /> Reopen
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" aria-hidden /> Mark done
                  </>
                )}
              </button>
            </div>
            <p className="mt-4 whitespace-pre-line">{m.message}</p>
            <div className="mt-4 flex flex-wrap gap-4 border-t border-line pt-4 text-sm">
              <a
                href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject ?? "your message to JLICI"}`)}`}
                className="inline-flex items-center gap-1.5 font-semibold text-brand"
              >
                <Mail className="size-4" aria-hidden /> {m.email}
              </a>
              {m.phone && (
                <a href={`tel:${m.phone}`} className="inline-flex items-center gap-1.5 font-semibold text-brand">
                  <Phone className="size-4" aria-hidden /> {m.phone}
                </a>
              )}
            </div>
          </li>
        ))}
        {page && page.data.length === 0 && (
          <li className="rounded-[var(--radius-card)] bg-white p-10 text-center text-ink-500 ring-1 ring-line">
            Nothing here. {resolved ? "" : "All caught up."}
          </li>
        )}
      </ul>
    </div>
  );
}
