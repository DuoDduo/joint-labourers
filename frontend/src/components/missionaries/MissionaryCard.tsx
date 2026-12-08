import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/Badge";
import type { MissionaryCard as Missionary } from "@/lib/api/types";

export function initials(name: string): string {
  return name
    .replace(/^the\s+/i, "")
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** Photo, or initials on a gradient (always for missionaries in sensitive areas). */
export function MissionaryAvatar({ m, sizes, className }: { m: Missionary; sizes: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-night to-brand ${className ?? ""}`}>
      {m.photo ? (
        <Image src={m.photo} alt="" fill sizes={sizes} className="object-cover" />
      ) : (
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center font-display text-5xl text-white/90"
        >
          {initials(m.publicName)}
        </span>
      )}
    </div>
  );
}

export function MissionaryCard({ m }: { m: Missionary }) {
  return (
    <article className="group flex flex-col rounded-[var(--radius-card)] bg-white p-2.5 shadow-[var(--shadow-card)] ring-1 ring-line">
      <Link href={`/missionaries/${m.slug}`} className="block" tabIndex={-1} aria-hidden>
        <MissionaryAvatar m={m} sizes="(min-width: 1024px) 360px, 100vw" className="aspect-[4/3] rounded-[1.1rem]" />
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          <Badge>{m.region.name}</Badge>
          {m.isSensitive && (
            <Badge tone="neutral">
              <ShieldCheck className="mr-1 size-3.5" aria-hidden /> Identity protected
            </Badge>
          )}
        </div>
        <h3 className="text-2xl">
          <Link href={`/missionaries/${m.slug}`} className="hover:text-brand">
            {m.publicName}
          </Link>
        </h3>
        {m.publicLocation && (
          <p className="flex items-center gap-1.5 text-sm text-ink-500">
            <MapPin className="size-4" aria-hidden /> {m.publicLocation}
          </p>
        )}
        <p className="flex-1 text-sm">{m.summary}</p>
        <div className="flex items-center justify-between border-t border-line pt-3 text-sm">
          <span className="text-ink-500">
            {m.openNeedCount > 0 ? `${m.openNeedCount} open need${m.openNeedCount > 1 ? "s" : ""}` : "No open needs"}
          </span>
          <Link href={`/missionaries/${m.slug}`} className="inline-flex items-center gap-1 font-semibold text-brand">
            Read more<span className="sr-only"> about {m.publicName}</span>{" "}
            <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </article>
  );
}
