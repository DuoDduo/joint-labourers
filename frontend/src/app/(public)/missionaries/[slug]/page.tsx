import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, MapPin, ShieldCheck } from "lucide-react";

import { TopPanel } from "@/components/layout/TopPanel";
import { MissionaryAvatar } from "@/components/missionaries/MissionaryCard";
import { NeedCard } from "@/components/needs/NeedCard";
import { ButtonLink } from "@/components/ui/Button";
import { apiGet, apiGetOrNull } from "@/lib/api/client";
import type { MissionaryCard as Missionary, MissionaryDetail } from "@/lib/api/types";
import { formatMinor } from "@/lib/money/format";
import { STATIC_EXPORT } from "@/lib/static";

type Params = { slug: string };

export const revalidate = 300;

export async function generateStaticParams(): Promise<Params[]> {
  if (!STATIC_EXPORT) return [];
  const all = await apiGet<Missionary[]>("/missionaries");
  return all.map((m) => ({ slug: m.slug }));
}

const load = (slug: string) => apiGetOrNull<MissionaryDetail>(`/missionaries/${encodeURIComponent(slug)}`);

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const m = await load((await params).slug);
  return m ? { title: m.publicName, description: m.summary } : { title: "Missionary not found" };
}

export default async function MissionaryPage({ params }: { params: Promise<Params> }) {
  const m = await load((await params).slug);
  if (!m) notFound();
  const paragraphs = m.bio.split(/\n{2,}/).filter(Boolean);

  return (
    <>
      <TopPanel>
        <div className="grid gap-8 px-5 pt-10 pb-12 sm:px-8 sm:pt-14 lg:grid-cols-[1fr_280px] lg:items-end lg:px-12">
          <div className="space-y-5">
            <Link href="/missionaries" className="inline-flex items-center gap-1.5 text-sm font-semibold text-aqua">
              <ArrowLeft className="size-4" aria-hidden /> All missionaries
            </Link>
            <h1 className="text-4xl leading-[1.05] text-white sm:text-6xl">{m.publicName}</h1>
            <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-white/80">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4" aria-hidden /> {m.publicLocation ?? m.region.name}
              </span>
              {m.isSensitive && (
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-4" aria-hidden /> Identity protected for safety
                </span>
              )}
            </p>
            {m.ministryFocus && <p className="max-w-2xl text-lg text-white/75">{m.ministryFocus}</p>}
          </div>
          <MissionaryAvatar
            m={m}
            sizes="280px"
            className="hidden aspect-square rounded-[var(--radius-card)] lg:block"
          />
        </div>
      </TopPanel>

      <div className="wrap grid gap-12 py-14 lg:grid-cols-[1fr_340px]">
        <article className="max-w-prose space-y-5 text-lg">
          {paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </article>

        <aside className="space-y-4">
          <div className="rounded-[var(--radius-card)] bg-surface p-6">
            <p className="text-sm text-ink-500">Monthly support goal</p>
            <p className="tabular mt-1 font-display text-3xl text-ink-900">
              {formatMinor(m.monthlyTargetMinor, m.monthlyTargetCurrency)}
            </p>
            <p className="mt-3 text-sm">
              Partner monthly and you’ll receive prayer points and field updates. Monthly partnership opens with online
              giving.
            </p>
            <ButtonLink href="/give" variant="night" arrow className="mt-5 w-full">
              Give now
            </ButtonLink>
          </div>
          <ButtonLink href="/pray" variant="outline" arrow className="w-full">
            Pray for {m.publicName}
          </ButtonLink>
        </aside>
      </div>

      {m.needs.length > 0 && (
        <section className="wrap pb-6" aria-labelledby="needs-title">
          <h2 id="needs-title" className="mb-6 text-3xl">
            Open needs
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {m.needs.map((n) => (
              <NeedCard key={n.code} need={n} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
