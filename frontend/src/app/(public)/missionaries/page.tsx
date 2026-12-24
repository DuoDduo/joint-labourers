import type { Metadata } from "next";
import Link from "next/link";
import clsx from "clsx";

import { PageIntro, TopPanel } from "@/components/layout/TopPanel";
import { MissionaryCard } from "@/components/missionaries/MissionaryCard";
import { ButtonLink } from "@/components/ui/Button";
import { apiGet } from "@/lib/api/client";
import type { MissionaryCard as Missionary, Region } from "@/lib/api/types";
import { readSearch } from "@/lib/static";

export const metadata: Metadata = {
  title: "Missionaries",
  description: "Meet the labourers JLICI stands with across the Sahel, and the needs you can help meet.",
};

export const revalidate = 300;

export default async function MissionariesPage({ searchParams }: { searchParams: Promise<{ region?: string }> }) {
  const sp = await readSearch(searchParams);
  const [missionaries, regions] = await Promise.all([
    apiGet<Missionary[]>(`/missionaries${sp.region ? `?region=${encodeURIComponent(sp.region)}` : ""}`),
    apiGet<Region[]>("/regions", { revalidate: 3600 }),
  ]);

  return (
    <>
      <TopPanel>
        <PageIntro
          eyebrow="Missionaries"
          title={
            <>
              The labourers <em>in the Sahel</em>
            </>
          }
        >
          <p>
            Men and women serving across the African Sahel without a salary. Many serve where it isn’t safe to be named,
            so we use an alias and never show their faces.
          </p>
        </PageIntro>
      </TopPanel>

      <div className="wrap py-10">
        <nav aria-label="Filter by region" className="mb-8 flex flex-wrap gap-2">
          <RegionChip href="/missionaries" active={!sp.region}>
            All regions
          </RegionChip>
          {regions.map((r) => (
            <RegionChip key={r.slug} href={`/missionaries?region=${r.slug}`} active={sp.region === r.slug}>
              {r.name}
            </RegionChip>
          ))}
        </nav>

        {missionaries.length > 0 ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {missionaries.map((m) => (
              <MissionaryCard key={m.slug} m={m} />
            ))}
          </div>
        ) : (
          <p className="rounded-[var(--radius-card)] bg-surface p-10 text-center font-display text-2xl text-ink-900">
            No missionaries listed in this region yet.
          </p>
        )}

        <section className="mt-16 grid gap-6 rounded-[var(--radius-panel)] bg-aqua-50 p-6 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="space-y-2">
            <h2 className="text-3xl">Serving in the field and need support?</h2>
            <p>Tell our field coordinators about your work. Every profile is checked before it appears here.</p>
          </div>
          <ButtonLink href="/contact?topic=MISSIONARY_SEEKING_SUPPORT" variant="night" arrow>
            Contact our coordinators
          </ButtonLink>
        </section>
      </div>
    </>
  );
}

function RegionChip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "rounded-full border px-4 py-2 text-sm font-semibold",
        active ? "border-night bg-night text-white" : "border-line text-ink-900 hover:border-ink-900",
      )}
    >
      {children}
    </Link>
  );
}
