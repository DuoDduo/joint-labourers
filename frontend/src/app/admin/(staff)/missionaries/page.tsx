"use client";

import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, ShieldCheck, X } from "lucide-react";

import { MediaPicker } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { ApiError, apiBrowserGet } from "@/lib/api/client";
import type { Currency, Region } from "@/lib/api/types";
import { staff } from "@/lib/auth/staff";
import { formatMinor } from "@/lib/money/format";

type AdminMissionary = {
  id: string;
  slug: string;
  publicName: string;
  isSensitive: boolean;
  publicLocation: string | null;
  region: Region;
  ministryFocus: string | null;
  bio: string;
  photo: { id: string; url: string; altText: string | null } | null;
  isActive: boolean;
  monthlyTargetMinor: string;
  monthlyTargetCurrency: Currency;
};
type Draft = Partial<AdminMissionary>;

/** "250000" (kobo) -> 2500, or "" when unset. */
function majorUnits(minor: string | null | undefined): number | "" {
  return minor ? Math.floor(Number(minor) / 100) : "";
}

const CURRENCIES: Currency[] = ["NGN", "USD", "GBP", "EUR", "CAD", "AUD", "KES"];
const input =
  "mt-1.5 block min-h-11 w-full rounded-xl border border-line bg-white px-3 font-normal text-ink-900 focus:border-brand";

export default function AdminMissionaries() {
  const [list, setList] = useState<AdminMissionary[] | null>(null);
  const [regions, setRegions] = useState<Region[]>([]);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    staff<AdminMissionary[]>("/admin/missionaries")
      .then(setList)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load missionaries."));
  }, []);

  useEffect(() => {
    load();
    apiBrowserGet<Region[]>("/regions")
      .then(setRegions)
      .catch(() => setRegions([]));
  }, [load]);

  const openEditor = (m?: AdminMissionary) =>
    setEditing(m ?? { isActive: true, isSensitive: true, monthlyTargetCurrency: "NGN" });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Missionaries</h1>
          <p className="mt-1 text-ink-500">
            Profiles in the public directory. Use an alias and a general region for anyone in a sensitive area.
          </p>
        </div>
        <Button variant="night" onClick={() => openEditor()}>
          <Plus className="size-4" aria-hidden /> Add missionary
        </Button>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-give-50 px-4 py-3 font-semibold text-give-700">
          {error}
        </p>
      )}

      <div className="overflow-x-auto rounded-[var(--radius-card)] bg-white ring-1 ring-line">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-ink-500">
            <tr>
              <th className="px-5 py-3 font-semibold">Name</th>
              <th className="px-5 py-3 font-semibold">Region</th>
              <th className="px-5 py-3 font-semibold">Monthly goal</th>
              <th className="px-5 py-3 font-semibold">Status</th>
              <th className="px-5 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list?.map((m) => (
              <tr key={m.id} className="border-b border-line last:border-0">
                <td className="px-5 py-3 font-semibold text-ink-900">
                  {m.publicName}
                  {m.isSensitive && (
                    <span className="ml-2 inline-flex items-center gap-1 text-xs font-normal text-ink-500">
                      <ShieldCheck className="size-3.5" aria-hidden /> protected
                    </span>
                  )}
                </td>
                <td className="px-5 py-3">{m.region.name}</td>
                <td className="tabular px-5 py-3">{formatMinor(m.monthlyTargetMinor, m.monthlyTargetCurrency)}</td>
                <td className="px-5 py-3">{m.isActive ? "Listed" : "Hidden"}</td>
                <td className="px-5 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => openEditor(m)}
                    className="inline-flex items-center gap-1.5 font-semibold text-brand"
                  >
                    <Pencil className="size-4" aria-hidden /> Edit<span className="sr-only"> {m.publicName}</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <Editor
          draft={editing}
          regions={regions}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function Editor({
  draft,
  regions,
  onClose,
  onSaved,
}: {
  draft: Draft;
  regions: Region[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [sensitive, setSensitive] = useState(draft.isSensitive ?? true);
  const [photo, setPhoto] = useState<{ id: string } | null>(draft.photo ?? null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-night/50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 sm:p-8"
      >
        <div className="flex items-center justify-between">
          <h2 id="editor-title" className="text-2xl">
            {draft.id ? `Edit ${draft.publicName}` : "Add missionary"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full hover:bg-surface"
          >
            <X className="size-5" aria-hidden />
            <span className="sr-only">Close</span>
          </button>
        </div>

        <form
          className="mt-6 space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const body = {
              publicName: f.get("publicName"),
              regionSlug: f.get("regionSlug"),
              isSensitive: sensitive,
              photoMediaId: sensitive ? null : (photo?.id ?? null),
              publicLocation: f.get("publicLocation") || null,
              ministryFocus: f.get("ministryFocus") || null,
              bio: f.get("bio"),
              monthlyTargetMinor: Math.round(Number(f.get("monthlyTarget") || 0) * 100),
              monthlyTargetCurrency: f.get("currency"),
              isActive: f.get("isActive") === "on",
            };
            setBusy(true);
            setError(null);
            try {
              await staff(draft.id ? `/admin/missionaries/${draft.id}` : "/admin/missionaries", {
                method: draft.id ? "PATCH" : "POST",
                body,
              });
              onSaved();
            } catch (err) {
              setError(err instanceof ApiError ? err.message : "Could not save.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block text-sm font-semibold">
            Public name (alias if sensitive)
            <input name="publicName" required minLength={2} defaultValue={draft.publicName} className={input} />
          </label>
          <label className="flex gap-3 rounded-xl bg-gold-50 p-4 text-sm">
            <input
              type="checkbox"
              checked={sensitive}
              onChange={(e) => setSensitive(e.target.checked)}
              className="mt-0.5 size-4"
            />
            <span>
              <strong>Serves in a sensitive area.</strong> No photo is ever shown, and only the alias and general region
              appear publicly.
            </span>
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              Region
              <select name="regionSlug" required defaultValue={draft.region?.slug ?? ""} className={input}>
                <option value="" disabled>
                  Choose…
                </option>
                {regions.map((r) => (
                  <option key={r.slug} value={r.slug}>
                    {r.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-semibold">
              Public location
              <input
                name="publicLocation"
                placeholder="e.g. Lake Chad Basin"
                defaultValue={draft.publicLocation ?? ""}
                className={input}
              />
            </label>
          </div>
          {!sensitive && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Photo (optional)</legend>
              <MediaPicker
                selected={photo ? [photo.id] : []}
                onToggle={(m) => setPhoto((p) => (p?.id === m.id ? null : m))}
              />
            </fieldset>
          )}
          <label className="block text-sm font-semibold">
            Ministry focus (one line)
            <input name="ministryFocus" maxLength={200} defaultValue={draft.ministryFocus ?? ""} className={input} />
          </label>
          <label className="block text-sm font-semibold">
            Story / bio
            <textarea
              name="bio"
              required
              minLength={20}
              rows={7}
              defaultValue={draft.bio}
              className={`${input} py-2`}
            />
          </label>
          <div className="grid gap-5 sm:grid-cols-[1fr_140px]">
            <label className="block text-sm font-semibold">
              Monthly support goal
              <input
                name="monthlyTarget"
                type="number"
                min={0}
                step="1"
                defaultValue={majorUnits(draft.monthlyTargetMinor)}
                className={input}
              />
            </label>
            <label className="block text-sm font-semibold">
              Currency
              <select name="currency" defaultValue={draft.monthlyTargetCurrency ?? "NGN"} className={input}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="flex gap-3 text-sm">
            <input type="checkbox" name="isActive" defaultChecked={draft.isActive ?? true} className="mt-0.5 size-4" />
            <span>Show in the public directory</span>
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-give-50 px-4 py-3 text-sm font-semibold text-give-700">
              {error}
            </p>
          )}
          <Button type="submit" variant="night" arrow className="w-full" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </form>
      </div>
    </div>
  );
}
