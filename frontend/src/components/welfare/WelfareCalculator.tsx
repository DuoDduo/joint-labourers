"use client";

import { useState } from "react";
import clsx from "clsx";

import { ButtonLink } from "@/components/ui/Button";
import { FREQUENCIES, MAX_FAMILIES, WELFARE_TIERS, pledge, type Frequency, type TierId } from "@/config/welfare";
import { formatMinor } from "@/lib/money/format";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function WelfareCalculator({ ngnPerUsd }: { ngnPerUsd: number }) {
  const [tier, setTier] = useState<TierId>("shield");
  const [families, setFamilies] = useState(1);
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const p = pledge(tier, families, frequency, ngnPerUsd);
  const familyText = families === 1 ? "1 family" : `${families} families`;

  return (
    <div className="grid overflow-hidden rounded-[var(--radius-panel)] ring-1 ring-line lg:grid-cols-[1.3fr_1fr]">
      <div className="space-y-8 bg-white p-6 sm:p-10">
        <fieldset>
          <legend className="font-semibold text-ink-900">1. Choose a level of care</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {Object.values(WELFARE_TIERS).map((t) => (
              <label
                key={t.id}
                className={clsx(
                  "flex cursor-pointer gap-3 rounded-2xl border p-4",
                  tier === t.id ? "border-brand bg-brand-50" : "border-line",
                )}
              >
                <input
                  type="radio"
                  name="tier"
                  value={t.id}
                  checked={tier === t.id}
                  onChange={() => setTier(t.id)}
                  className="mt-1 size-4 accent-brand"
                />
                <span>
                  <span className="block font-semibold text-ink-900">{t.name}</span>
                  <span className="block text-sm">
                    {t.label} · {formatMinor(String(t.annualUsd * 100), "USD")} per family a year
                  </span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label htmlFor="families" className="font-semibold text-ink-900">
              2. How many families?
            </label>
            <output htmlFor="families" className="tabular font-display text-3xl text-ink-900">
              {families}
            </output>
          </div>
          <input
            id="families"
            type="range"
            min={1}
            max={MAX_FAMILIES}
            value={families}
            aria-valuetext={familyText}
            onChange={(e) => setFamilies(Number(e.target.value))}
            className="mt-3 h-11 w-full cursor-pointer accent-brand"
          />
          <div className="flex justify-between text-sm" aria-hidden>
            <span>1</span>
            <span>{MAX_FAMILIES}</span>
          </div>
        </div>

        <fieldset>
          <legend className="font-semibold text-ink-900">3. How often would you give?</legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {(Object.keys(FREQUENCIES) as Frequency[]).map((f) => (
              <label
                key={f}
                className={clsx(
                  "flex min-h-11 cursor-pointer items-center rounded-full border px-5 text-sm font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-aqua",
                  frequency === f ? "border-night bg-night text-white" : "border-line text-ink-900",
                )}
              >
                <input
                  type="radio"
                  name="frequency"
                  value={f}
                  checked={frequency === f}
                  onChange={() => setFrequency(f)}
                  className="sr-only"
                />
                {FREQUENCIES[f].label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="flex flex-col justify-between gap-8 bg-night p-6 text-white sm:p-10">
        <div role="status">
          <p className="text-sm text-white/75">
            {familyText}, about {p.people} people, on {WELFARE_TIERS[tier].name}
          </p>
          <p className="tabular mt-3 font-display text-4xl font-semibold sm:text-5xl" data-testid="payment">
            {usd.format(p.paymentUsd)}
          </p>
          <p className="mt-1 text-white/75">
            {FREQUENCIES[frequency].unit} (about {formatMinor(p.paymentNgnMinor, "NGN")})
          </p>
          <dl className="mt-6 space-y-2 border-t border-white/15 pt-5 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-white/75">Whole year, dollars</dt>
              <dd className="tabular font-semibold">{formatMinor(p.annualUsdMinor, "USD")}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-white/75">Whole year, naira</dt>
              <dd className="tabular font-semibold">{formatMinor(p.annualNgnMinor, "NGN")}</dd>
            </div>
          </dl>
        </div>
        <div className="space-y-4">
          <ButtonLink
            href={`/contact?topic=CHURCH_PARTNERSHIP&tier=${tier}&families=${families}&frequency=${frequency}`}
            variant="accent"
            size="lg"
            arrow
          >
            Register interest
          </ButtonLink>
          <p className="text-sm text-white/75">
            No payment is taken. Estimate at ₦{ngnPerUsd.toLocaleString("en-NG")} to $1; the plan is priced in dollars.
          </p>
        </div>
      </div>
    </div>
  );
}
