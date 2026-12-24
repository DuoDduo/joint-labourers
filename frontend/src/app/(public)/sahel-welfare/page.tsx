import type { Metadata } from "next";
import { ArrowRight, GraduationCap, HeartPulse, PiggyBank, ShieldCheck } from "lucide-react";

import { Eyebrow, PageIntro, TopPanel } from "@/components/layout/TopPanel";
import { ButtonLink } from "@/components/ui/Button";
import { WelfareCalculator } from "@/components/welfare/WelfareCalculator";
import { DEFAULT_PROGRESS, PEOPLE_PER_FAMILY, SAHEL_COUNTRIES, WELFARE_TIERS } from "@/config/welfare";
import type { WelfareProgress } from "@/config/welfare";
import { apiGet } from "@/lib/api/client";
import { formatMinor } from "@/lib/money/format";

// Draft for JLICI's review: kept out of search engines and the sitemap until approved.
export const metadata: Metadata = {
  title: "Sahel missionary welfare",
  description: "A plan to fund medical, life, education and retirement cover for missionary families in the Sahel.",
  robots: { index: false, follow: false },
};

export const revalidate = 300;

const PILLARS = [
  {
    icon: HeartPulse,
    title: "Medical care and evacuation",
    text: "When a crisis strikes far from a good hospital, a local clinic is not enough. The plan would fund medical cover, with evacuation to a hospital that can help.",
  },
  {
    icon: ShieldCheck,
    title: "Life cover for hard places",
    text: "Ordinary policies often leave out conflict areas. We are seeking cover written for the Sahel, so a bereaved family is not left alone.",
  },
  {
    icon: GraduationCap,
    title: "A trust for the children",
    text: "Money set aside for school fees, held by a licensed trustee and kept apart from other funds.",
  },
  {
    icon: PiggyBank,
    title: "Retirement with dignity",
    text: "Few missionaries have a pension. Small monthly savings in dollars would help them finish well.",
  },
];

const FLOW = [
  { title: "You or your church", text: "Choose a plan and the number of families to stand with." },
  { title: "JLICI welfare fund", text: "Gifts held for this purpose only, apart from our other funds." },
  {
    title: "Licensed providers",
    text: "JLICI pays insurers, trustees and pension managers directly, against their invoices.",
  },
];

export default async function SahelWelfarePage() {
  const progress = await apiGet<{ data: WelfareProgress }>("/content/welfare.progress", { revalidate: 300 })
    .then((b) => b.data)
    .catch(() => DEFAULT_PROGRESS);
  const { familiesCovered: covered, familiesTarget: target, ngnPerUsd } = progress;
  const people = (target * PEOPLE_PER_FAMILY).toLocaleString("en-GB");

  return (
    <>
      <TopPanel>
        <PageIntro
          eyebrow="Sahel missionary welfare"
          title={
            <>
              Keep them on the frontlines. <em>Protect their families.</em>
            </>
          }
          aside={
            <div className="w-full rounded-2xl border border-white/15 bg-white/10 p-6 lg:w-80">
              <p className="font-display text-4xl font-semibold text-white">
                {covered} / {target}
              </p>
              <p className="mt-1 text-sm text-white/80">missionary families covered so far</p>
              <div
                role="progressbar"
                aria-label="Families covered"
                aria-valuenow={covered}
                aria-valuemin={0}
                aria-valuemax={target}
                className="mt-4 h-2.5 overflow-hidden rounded-full bg-white/20"
              >
                <div className="h-full rounded-full bg-gold" style={{ width: `${(covered / target) * 100}%` }} />
              </div>
              <p className="mt-3 text-sm text-white/80">Goal: about {people} parents and children</p>
            </div>
          }
        >
          <p>
            Across the African Sahel, missionaries give up almost everything to reach unreached communities, often with
            no salary, health cover or safety net. JLICI is planning welfare cover for {target} of their families.
          </p>
          <ButtonLink href="#calculator" variant="accent" size="lg" arrow className="mt-6">
            See what a family costs
          </ButtonLink>
        </PageIntro>
      </TopPanel>

      <div className="wrap">
        <p role="note" className="mt-8 rounded-2xl border border-gold bg-gold-50 px-5 py-4 text-ink-900">
          <strong>Draft for review.</strong> This plan is not open yet. No cover is in place, and prices and benefits
          are estimates that may change once licensed providers have quoted.
        </p>

        <section className="mt-20" aria-labelledby="why-title">
          <Eyebrow>Why it matters</Eyebrow>
          <h2 id="why-title" className="mt-4 max-w-3xl text-4xl leading-tight sm:text-5xl">
            Four kinds of care <em>for the whole family</em>
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {PILLARS.map((p) => (
              <article key={p.title} className="rounded-[var(--radius-card)] bg-surface p-7">
                <span className="flex size-12 items-center justify-center rounded-full bg-night text-gold">
                  <p.icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-5 text-2xl">{p.title}</h3>
                <p className="mt-2">{p.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-24" aria-labelledby="where-title">
          <Eyebrow>Where the plan would reach</Eyebrow>
          <h2 id="where-title" className="mt-4 text-4xl leading-tight sm:text-5xl">
            Eleven countries, <em>one field</em>
          </h2>
          <ul className="mt-10 grid grid-cols-2 gap-2 sm:grid-cols-6">
            {SAHEL_COUNTRIES.map(([name, col, row]) => (
              <li
                key={name}
                style={{ "--c": col, "--r": row } as React.CSSProperties}
                className="flex min-h-16 items-center justify-center rounded-2xl bg-night px-2 text-center text-sm font-semibold text-white sm:col-start-(--c) sm:row-start-(--r) sm:min-h-24"
              >
                {name}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm">
            A simplified map, not to scale. It shows where the plan hopes to reach. We never say where a particular
            family serves.
          </p>
        </section>

        <section className="mt-24" aria-labelledby="tiers-title">
          <Eyebrow>Two levels of care</Eyebrow>
          <h2 id="tiers-title" className="mt-4 text-4xl leading-tight sm:text-5xl">
            Shield <em>or</em> Anchor
          </h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            {Object.values(WELFARE_TIERS).map((t) => (
              <article key={t.id} className="rounded-[var(--radius-card)] border border-line p-7 sm:p-9">
                <p className="text-sm font-semibold text-brand">{t.label}</p>
                <h3 className="mt-1 text-3xl">{t.name}</h3>
                <p className="mt-2">{t.summary}</p>
                <p className="tabular mt-5 font-display text-4xl text-ink-900">
                  {formatMinor(String(t.annualUsd * 100), "USD")}
                </p>
                <p className="text-sm">per family of six, each year</p>
                <ul className="mt-6 divide-y divide-line border-t border-line">
                  {t.pillars.map((p) => (
                    <li key={p.title} className="py-4">
                      <p className="flex justify-between gap-4 font-semibold text-ink-900">
                        <span>{p.title}</span>
                        <span className="tabular">{formatMinor(String(p.annualUsd * 100), "USD")}</span>
                      </p>
                      <p className="mt-1 text-sm">{p.text}</p>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section id="calculator" className="mt-24 scroll-mt-6" aria-labelledby="calc-title">
          <Eyebrow>Sponsorship calculator</Eyebrow>
          <h2 id="calc-title" className="mt-4 mb-10 text-4xl leading-tight sm:text-5xl">
            Stand with <em>a family</em>
          </h2>
          <WelfareCalculator ngnPerUsd={ngnPerUsd} />
        </section>

        <section className="mt-24" aria-labelledby="flow-title">
          <Eyebrow>How the money would move</Eyebrow>
          <h2 id="flow-title" className="mt-4 text-4xl leading-tight sm:text-5xl">
            From you <em>to their cover</em>
          </h2>
          <ol className="mt-10 grid gap-5 lg:grid-cols-3">
            {FLOW.map((s, i) => (
              <li key={s.title} className="relative rounded-[var(--radius-card)] bg-aqua-50 p-7">
                <span className="font-serif text-4xl text-brand italic" aria-hidden>
                  {i + 1}
                </span>
                <h3 className="mt-3 text-2xl">{s.title}</h3>
                <p className="mt-2">{s.text}</p>
                {i < FLOW.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute top-1/2 -right-6 z-10 hidden size-9 items-center justify-center rounded-full bg-night text-white lg:flex"
                  >
                    <ArrowRight className="size-4" />
                  </span>
                )}
              </li>
            ))}
          </ol>
          <p className="mt-6 max-w-3xl text-sm">
            JLICI raises funds. It is not an insurer, trustee or pension manager. Fees, providers and final terms will
            be published here before any gift is taken.
          </p>
        </section>
      </div>
    </>
  );
}
