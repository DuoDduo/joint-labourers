"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";

import { AdminError, adminInput } from "@/components/admin/Drawer";
import { Button } from "@/components/ui/Button";
import { DEFAULT_PROGRESS, type WelfareProgress } from "@/config/welfare";
import { ApiError } from "@/lib/api/client";
import type { HomeHero, MoneyBreakdown } from "@/lib/api/types";
import { staff } from "@/lib/auth/staff";

type Blocks = Record<string, unknown>;

export default function AdminContent() {
  const [blocks, setBlocks] = useState<Blocks | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    staff<{ key: string; data: unknown }[]>("/admin/content")
      .then((list) => setBlocks(Object.fromEntries(list.map((b) => [b.key, b.data]))))
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load the page text."));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl">Page text</h1>
        <p className="mt-1 text-ink-500">Changes appear on the website within five minutes.</p>
      </div>
      <AdminError>{error}</AdminError>
      {blocks && (
        <>
          <HeroForm data={(blocks["home.hero"] ?? {}) as Partial<HomeHero>} />
          <BreakdownForm data={(blocks["give.money_breakdown"] ?? { items: [] }) as MoneyBreakdown} />
          <WelfareForm data={(blocks["welfare.progress"] ?? DEFAULT_PROGRESS) as WelfareProgress} />
        </>
      )}
    </div>
  );
}

function BlockForm({
  block,
  title,
  hint,
  read,
  children,
}: {
  block: string;
  title: string;
  hint: string;
  read: (f: FormData) => unknown;
  children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <form
      aria-label={title}
      className="max-w-3xl space-y-5 rounded-[var(--radius-card)] bg-white p-6 ring-1 ring-line sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = read(new FormData(e.currentTarget));
        setBusy(true);
        setResult(null);
        try {
          await staff(`/admin/content/${block}`, { method: "PUT", body: { data } });
          setResult({ ok: true, text: "Saved." });
        } catch (err) {
          setResult({ ok: false, text: err instanceof ApiError ? err.message : "Could not save." });
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <h2 className="text-2xl">{title}</h2>
        <p className="mt-1 text-sm text-ink-500">{hint}</p>
      </div>
      {children}
      {result && !result.ok && <AdminError>{result.text}</AdminError>}
      <div className="flex items-center gap-4">
        <Button type="submit" variant="night" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </Button>
        <span role="status" className="font-semibold text-ink-900">
          {result?.ok ? result.text : ""}
        </span>
      </div>
    </form>
  );
}

function HeroForm({ data }: { data: Partial<HomeHero> }) {
  return (
    <BlockForm
      block="home.hero"
      title="Home page headline"
      hint="The first words visitors see."
      read={(f) => ({ title: f.get("title"), accent: f.get("accent"), intro: f.get("intro") })}
    >
      <label className="block text-sm font-semibold">
        Headline
        <input name="title" required minLength={3} maxLength={80} defaultValue={data.title} className={adminInput} />
      </label>
      <label className="block text-sm font-semibold">
        Closing words in italics (optional)
        <input name="accent" maxLength={40} defaultValue={data.accent} className={adminInput} />
      </label>
      <label className="block text-sm font-semibold">
        Introduction
        <textarea
          name="intro"
          required
          minLength={20}
          maxLength={300}
          rows={4}
          defaultValue={data.intro}
          className={`${adminInput} py-2`}
        />
      </label>
    </BlockForm>
  );
}

function BreakdownForm({ data }: { data: MoneyBreakdown }) {
  const [items, setItems] = useState(data.items.length ? data.items : [{ label: "", percent: 100 }]);
  const total = items.reduce((sum, i) => sum + (i.percent || 0), 0);
  const change = (n: number, patch: Partial<(typeof items)[number]>) =>
    setItems((l) => l.map((x, i) => (i === n ? { ...x, ...patch } : x)));

  return (
    <BlockForm
      block="give.money_breakdown"
      title="Where your money goes"
      hint="Shown on the Give and About pages. Only publish figures JLICI has approved."
      read={(f) => ({ items, note: f.get("note") || null })}
    >
      <ul className="space-y-3">
        {items.map((item, i) => (
          <li key={i} className="flex items-end gap-3">
            <label className="flex-1 text-sm font-semibold">
              Label {i + 1}
              <input
                required
                minLength={2}
                maxLength={80}
                value={item.label}
                onChange={(e) => change(i, { label: e.target.value })}
                className={adminInput}
              />
            </label>
            <label className="w-24 text-sm font-semibold">
              Percent
              <input
                required
                type="number"
                min={0}
                max={100}
                value={Number.isNaN(item.percent) ? "" : item.percent}
                onChange={(e) => change(i, { percent: e.target.valueAsNumber })}
                className={adminInput}
              />
            </label>
            <button
              type="button"
              disabled={items.length === 1}
              onClick={() => setItems((l) => l.filter((_, n) => n !== i))}
              className="flex size-11 items-center justify-center rounded-full hover:bg-surface disabled:opacity-30"
            >
              <Trash2 className="size-4" aria-hidden />
              <span className="sr-only">Remove {item.label || `label ${i + 1}`}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          disabled={items.length >= 8}
          onClick={() => setItems((l) => [...l, { label: "", percent: 0 }])}
          className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden /> Add a line
        </button>
        <p className={total === 100 ? "font-semibold text-ink-900" : "font-semibold text-give-700"}>
          Total: {total}% {total !== 100 && "(must be 100%)"}
        </p>
      </div>
      <label className="block text-sm font-semibold">
        Note (optional)
        <input name="note" maxLength={300} defaultValue={data.note ?? ""} className={adminInput} />
      </label>
    </BlockForm>
  );
}

function WelfareForm({ data }: { data: WelfareProgress }) {
  return (
    <BlockForm
      block="welfare.progress"
      title="Sahel welfare counter"
      hint="Only count families whose cover is signed and paid for."
      read={(f) => ({
        familiesCovered: Number(f.get("familiesCovered")),
        familiesTarget: Number(f.get("familiesTarget")),
        ngnPerUsd: Number(f.get("ngnPerUsd")),
      })}
    >
      <div className="grid gap-5 sm:grid-cols-3">
        {(
          [
            ["familiesCovered", "Families covered", 0],
            ["familiesTarget", "Goal", 1],
            ["ngnPerUsd", "Naira to $1", 1],
          ] as const
        ).map(([name, label, min]) => (
          <label key={name} className="block text-sm font-semibold">
            {label}
            <input name={name} type="number" required min={min} defaultValue={data[name]} className={adminInput} />
          </label>
        ))}
      </div>
    </BlockForm>
  );
}
