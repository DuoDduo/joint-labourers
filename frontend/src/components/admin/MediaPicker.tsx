"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import clsx from "clsx";
import { Check, Upload } from "lucide-react";

import { AdminError, adminInput } from "@/components/admin/Drawer";
import { ApiError } from "@/lib/api/client";
import type { MediaFile } from "@/lib/api/types";
import { staff } from "@/lib/auth/staff";

/** Upload one file. Uses its own button (not a form), so it can sit inside an editor form. */
export function UploadBox({ kind, onUploaded }: { kind: "image" | "pdf"; onUploaded: (m: MediaFile) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const what = kind === "image" ? "photo" : "PDF";

  async function upload() {
    const chosen = file.current?.files?.[0];
    if (!chosen) return setError(`Choose a ${what} first.`);
    if (alt.trim().length < 3) return setError(`Describe the ${what} in a few words.`);
    const body = new FormData();
    body.set("file", chosen);
    body.set("altText", alt.trim());
    setBusy(true);
    setError(null);
    try {
      const saved = await staff<MediaFile>("/admin/media", { method: "POST", body });
      if (saved.kind !== kind) return setError(`That file is not a ${what}.`);
      onUploaded(saved);
      setAlt("");
      if (file.current) file.current.value = "";
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not upload. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-2xl bg-surface p-4">
      <label className="block text-sm font-semibold">
        Add a {what} (up to 15 MB)
        <input
          ref={file}
          type="file"
          accept={kind === "image" ? "image/jpeg,image/png,image/webp" : "application/pdf"}
          className="mt-1.5 block w-full text-sm font-normal"
        />
      </label>
      <label className="block text-sm font-semibold">
        {kind === "image" ? "What does it show? (read aloud to blind visitors)" : "Short description"}
        <input value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} className={adminInput} />
      </label>
      <button
        type="button"
        onClick={upload}
        disabled={busy}
        className="inline-flex min-h-11 items-center gap-2 rounded-full bg-night px-5 text-sm font-semibold text-white disabled:opacity-50"
      >
        <Upload className="size-4" aria-hidden /> {busy ? "Uploading…" : `Upload ${what}`}
      </button>
      {kind === "image" && (
        <p className="text-sm">
          The location saved inside the photo is removed automatically. Check faces and signs too.
        </p>
      )}
      <AdminError>{error}</AdminError>
    </div>
  );
}

/** Upload or choose photos already in the library. */
export function MediaPicker({ selected, onToggle }: { selected: string[]; onToggle: (m: MediaFile) => void }) {
  const [library, setLibrary] = useState<MediaFile[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    staff<MediaFile[]>("/admin/media?kind=image")
      .then(setLibrary)
      .catch((e) => setError(e instanceof ApiError ? e.message : "Could not load photos."));
  }, []);

  return (
    <div className="space-y-4">
      <UploadBox
        kind="image"
        onUploaded={(m) => {
          setLibrary((l) => [m, ...l]);
          onToggle(m);
        }}
      />
      <AdminError>{error}</AdminError>
      {library.length > 0 && (
        <ul className="grid max-h-72 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-4" aria-label="Photo library">
          {library.map((m) => {
            const on = selected.includes(m.id);
            return (
              <li key={m.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onToggle(m)}
                  className={clsx(
                    "relative block aspect-square w-full overflow-hidden rounded-xl border-4",
                    on ? "border-brand" : "border-transparent",
                  )}
                >
                  <Image src={m.url} alt={m.altText ?? "Photo"} fill sizes="160px" className="object-cover" />
                  {on && (
                    <span className="absolute top-2 right-2 rounded-full bg-brand p-1 text-white">
                      <Check className="size-3.5" aria-hidden />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
