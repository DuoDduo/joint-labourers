"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ArrowUp, FileText, Pencil, Plus, Trash2 } from "lucide-react";

import { AdminError, Drawer, adminInput } from "@/components/admin/Drawer";
import { MediaPicker, UploadBox } from "@/components/admin/MediaPicker";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api/client";
import type { Album, AlbumPhoto, MediaFile, Report } from "@/lib/api/types";
import { staff } from "@/lib/auth/staff";

const message = (e: unknown, fallback: string) => (e instanceof ApiError ? e.message : fallback);

export default function AdminGallery() {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [album, setAlbum] = useState<Album | "new" | null>(null);
  const [report, setReport] = useState<Report | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    Promise.all([staff<Album[]>("/admin/albums"), staff<Report[]>("/admin/reports")])
      .then(([a, r]) => {
        setAlbums(a);
        setReports(r);
        setError(null);
      })
      .catch((e) => setError(message(e, "Could not load the gallery.")));
  }, []);
  useEffect(load, [load]);

  const closeAlbum = useCallback(() => setAlbum(null), []);
  const closeReport = useCallback(() => setReport(null), []);

  return (
    <div className="space-y-12">
      <AdminError>{error}</AdminError>
      <section className="space-y-5" aria-labelledby="albums-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 id="albums-title" className="text-4xl">
              Gallery
            </h1>
            <p className="mt-1 text-ink-500">Published albums appear under “From the field” within five minutes.</p>
          </div>
          <Button variant="night" onClick={() => setAlbum("new")}>
            <Plus className="size-4" aria-hidden /> New album
          </Button>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {albums.map((a) => (
            <li key={a.id} className="overflow-hidden rounded-[var(--radius-card)] bg-white ring-1 ring-line">
              <div className="relative h-40 bg-surface">
                {a.photos[0] && (
                  <Image src={a.photos[0].url} alt={a.photos[0].alt} fill sizes="400px" className="object-cover" />
                )}
              </div>
              <div className="flex items-start justify-between gap-3 p-5">
                <div>
                  <h2 className="text-xl">{a.title}</h2>
                  <p className="text-sm text-ink-500">
                    {a.photos.length} photo{a.photos.length === 1 ? "" : "s"} · {a.publishedAt ? "Published" : "Draft"}
                  </p>
                </div>
                <EditButton label={a.title} onClick={() => setAlbum(a)} />
              </div>
            </li>
          ))}
          {albums.length === 0 && (
            <li className="rounded-[var(--radius-card)] bg-white p-8 ring-1 ring-line">No albums yet.</li>
          )}
        </ul>
      </section>

      <section className="space-y-5" aria-labelledby="reports-title">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 id="reports-title" className="text-3xl">
            Quarterly reports
          </h2>
          <Button variant="night" onClick={() => setReport("new")}>
            <Plus className="size-4" aria-hidden /> New report
          </Button>
        </div>
        <ul className="divide-y divide-line rounded-[var(--radius-card)] bg-white ring-1 ring-line">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <span className="flex items-center gap-3">
                <FileText className="size-4 text-brand" aria-hidden />
                <span>
                  <a href={r.fileUrl} target="_blank" rel="noreferrer" className="font-semibold text-ink-900 underline">
                    {r.title}
                  </a>
                  <span className="block text-sm text-ink-500">
                    {r.period} · {r.publishedAt ? "Published" : "Draft"}
                  </span>
                </span>
              </span>
              <EditButton label={r.title} onClick={() => setReport(r)} />
            </li>
          ))}
          {reports.length === 0 && <li className="p-8">No reports yet.</li>}
        </ul>
      </section>

      {album && (
        <AlbumEditor
          album={album === "new" ? null : album}
          onClose={closeAlbum}
          onSaved={() => {
            setAlbum(null);
            load();
          }}
        />
      )}
      {report && (
        <ReportEditor
          report={report === "new" ? null : report}
          onClose={closeReport}
          onSaved={() => {
            setReport(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function EditButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-brand"
    >
      <Pencil className="size-4" aria-hidden /> Edit<span className="sr-only"> {label}</span>
    </button>
  );
}

function PublishBox({ on }: { on: boolean }) {
  return (
    <label className="flex items-center gap-3 rounded-xl bg-gold-50 p-4 text-sm font-semibold">
      <input type="checkbox" name="isPublished" defaultChecked={on} className="size-4" /> Show on the public website
    </label>
  );
}

function AlbumEditor({ album, onClose, onSaved }: { album: Album | null; onClose: () => void; onSaved: () => void }) {
  const [photos, setPhotos] = useState<AlbumPhoto[]>(album?.photos ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = (m: MediaFile) =>
    setPhotos((list) =>
      list.some((p) => p.mediaId === m.id)
        ? list.filter((p) => p.mediaId !== m.id)
        : [
            ...list,
            { mediaId: m.id, url: m.url, width: m.width, height: m.height, alt: m.altText ?? "", caption: null },
          ],
    );

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await staff(album ? `/admin/albums/${album.id}` : "/admin/albums", {
        method: album ? "PATCH" : "POST",
        body: {
          title: f.get("title"),
          category: f.get("category"),
          description: f.get("description") || null,
          isPublished: f.get("isPublished") === "on",
          items: photos.map((p) => ({ mediaId: p.mediaId, caption: p.caption || null })),
        },
      });
      onSaved();
    } catch (err) {
      setError(message(err, "Could not save."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer title={album ? `Edit ${album.title}` : "New album"} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        <label className="block text-sm font-semibold">
          Title
          <input
            name="title"
            required
            minLength={3}
            maxLength={160}
            defaultValue={album?.title}
            className={adminInput}
          />
        </label>
        <label className="block text-sm font-semibold">
          Category
          <input
            name="category"
            required
            minLength={2}
            maxLength={80}
            placeholder="Outreach, medical, schools…"
            defaultValue={album?.category}
            className={adminInput}
          />
        </label>
        <label className="block text-sm font-semibold">
          Description (optional)
          <textarea
            name="description"
            rows={3}
            maxLength={1000}
            defaultValue={album?.description ?? ""}
            className={`${adminInput} py-2`}
          />
        </label>

        {photos.length > 0 && (
          <ol className="space-y-2" aria-label="Photos in this album">
            {photos.map((p, i) => (
              <li key={p.mediaId} className="flex items-center gap-3 rounded-xl border border-line p-2">
                <Image src={p.url} alt="" width={64} height={64} className="size-14 rounded-lg object-cover" />
                <label className="flex-1 text-sm">
                  <span className="sr-only">Caption for {p.alt}</span>
                  <input
                    value={p.caption ?? ""}
                    placeholder={p.alt || "Caption"}
                    maxLength={300}
                    onChange={(e) =>
                      setPhotos((l) => l.map((x, n) => (n === i ? { ...x, caption: e.target.value } : x)))
                    }
                    className="min-h-11 w-full rounded-lg border border-line px-3"
                  />
                </label>
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() =>
                    setPhotos((l) => {
                      const next = [...l];
                      next.splice(i - 1, 0, ...next.splice(i, 1));
                      return next;
                    })
                  }
                  className="flex size-11 items-center justify-center rounded-full hover:bg-surface disabled:opacity-30"
                >
                  <ArrowUp className="size-4" aria-hidden />
                  <span className="sr-only">Move {p.alt} up</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPhotos((l) => l.filter((x) => x.mediaId !== p.mediaId))}
                  className="flex size-11 items-center justify-center rounded-full hover:bg-surface"
                >
                  <Trash2 className="size-4" aria-hidden />
                  <span className="sr-only">Remove {p.alt} from the album</span>
                </button>
              </li>
            ))}
          </ol>
        )}
        <MediaPicker selected={photos.map((p) => p.mediaId)} onToggle={toggle} />
        <PublishBox on={!!album?.publishedAt} />
        <AdminError>{error}</AdminError>
        <Button type="submit" variant="night" disabled={busy}>
          {busy ? "Saving…" : "Save album"}
        </Button>
      </form>
    </Drawer>
  );
}

function ReportEditor({
  report,
  onClose,
  onSaved,
}: {
  report: Report | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [pdf, setPdf] = useState<MediaFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!report && !pdf) return setError("Upload the PDF first.");
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await staff(report ? `/admin/reports/${report.id}` : "/admin/reports", {
        method: report ? "PATCH" : "POST",
        body: {
          title: f.get("title"),
          period: f.get("period"),
          isPublished: f.get("isPublished") === "on",
          ...(pdf ? { mediaId: pdf.id } : {}),
        },
      });
      onSaved();
    } catch (err) {
      setError(message(err, "Could not save."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer title={report ? `Edit ${report.title}` : "New report"} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        <label className="block text-sm font-semibold">
          Title
          <input
            name="title"
            required
            minLength={3}
            maxLength={160}
            defaultValue={report?.title}
            className={adminInput}
          />
        </label>
        <label className="block text-sm font-semibold">
          Quarter, e.g. 2026-Q4
          <input
            name="period"
            required
            pattern="20[0-9]{2}-Q[1-4]"
            title="Year and quarter, like 2026-Q4"
            defaultValue={report?.period}
            className={adminInput}
          />
        </label>
        {!report &&
          (pdf ? (
            <p className="rounded-xl bg-surface p-4 font-semibold">PDF uploaded: {pdf.altText}</p>
          ) : (
            <UploadBox kind="pdf" onUploaded={setPdf} />
          ))}
        <PublishBox on={!!report?.publishedAt} />
        <AdminError>{error}</AdminError>
        <Button type="submit" variant="night" disabled={busy}>
          {busy ? "Saving…" : "Save report"}
        </Button>
      </form>
    </Drawer>
  );
}
