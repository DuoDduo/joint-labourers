// Sahel welfare plan: figures from JLICI's December 2026 proposal. They are planning
// estimates until licensed operators quote for real families, so the page says "planned".

export type TierId = "shield" | "anchor";
export type Frequency = "monthly" | "quarterly" | "annually";

type Tier = {
  id: TierId;
  name: string;
  label: string;
  annualUsd: number;
  summary: string;
  pillars: { title: string; annualUsd: number; text: string }[];
};

export const WELFARE_TIERS: Record<TierId, Tier> = {
  shield: {
    id: "shield",
    name: "Sahel Shield",
    label: "Baseline",
    annualUsd: 3700,
    summary: "The essentials, so an emergency never leaves a family without help.",
    pillars: [
      {
        title: "Medical and air evacuation",
        annualUsd: 1900,
        text: "Planned hospital, surgery and emergency cover for all six family members, with evacuation from remote posts.",
      },
      {
        title: "Life and high-risk cover",
        annualUsd: 600,
        text: "Planned lump sum of $50,000 per parent, including cover for conflict areas.",
      },
      {
        title: "Children’s education trust",
        annualUsd: 600,
        text: "$50 a month set aside for the children’s schooling.",
      },
      { title: "Dollar retirement savings", annualUsd: 600, text: "$50 a month towards life after the field." },
    ],
  },
  anchor: {
    id: "anchor",
    name: "Sahel Anchor",
    label: "Comprehensive",
    annualUsd: 9650,
    summary: "Fuller care for families with school-age children, ongoing health needs or a baby on the way.",
    pillars: [
      {
        title: "Full medical, maternity and evacuation",
        annualUsd: 4400,
        text: "Everything planned in Shield, plus doctor visits, prescriptions, maternity, dental and optical care.",
      },
      {
        title: "Enhanced life and disability cover",
        annualUsd: 1950,
        text: "Planned lump sum of $150,000 per parent, including permanent disability.",
      },
      {
        title: "Children’s education endowment",
        annualUsd: 1500,
        text: "$125 a month towards school fees while parents are serving.",
      },
      {
        title: "Dollar retirement savings",
        annualUsd: 1800,
        text: "$150 a month towards a home and life after the field.",
      },
    ],
  },
};

export const FREQUENCIES: Record<Frequency, { label: string; unit: string; perYear: number }> = {
  monthly: { label: "Monthly", unit: "a month", perYear: 12 },
  quarterly: { label: "Quarterly", unit: "a quarter", perYear: 4 },
  annually: { label: "Yearly", unit: "a year", perYear: 1 },
};

export const MAX_FAMILIES = 50;
export const PEOPLE_PER_FAMILY = 6;

/** Editable by staff (content block "welfare.progress"); these are the fallbacks. */
export type WelfareProgress = { familiesCovered: number; familiesTarget: number; ngnPerUsd: number };
export const DEFAULT_PROGRESS: WelfareProgress = { familiesCovered: 0, familiesTarget: 200, ngnPerUsd: 1400 };

/** Schematic map: [name, column, row] on a six-column grid, west to east. */
export const SAHEL_COUNTRIES: [name: string, col: number, row: number][] = [
  ["Mauritania", 2, 1],
  ["Mali", 3, 1],
  ["Niger", 4, 1],
  ["Chad", 5, 1],
  ["Sudan", 6, 1],
  ["Senegal", 1, 2],
  ["The Gambia", 2, 2],
  ["Burkina Faso", 3, 2],
  ["Nigeria", 4, 2],
  ["Cameroon", 5, 2],
  ["Guinea-Bissau", 1, 3],
];

/** Whole-dollar plans split into payments, in cents to keep the maths exact. */
export function pledge(tier: TierId, families: number, frequency: Frequency, ngnPerUsd: number) {
  const annualCents = WELFARE_TIERS[tier].annualUsd * families * 100;
  const paymentCents = Math.round(annualCents / FREQUENCIES[frequency].perYear);
  return {
    annualUsdMinor: String(annualCents),
    annualNgnMinor: String(annualCents * ngnPerUsd),
    paymentUsd: paymentCents / 100,
    paymentNgnMinor: String(Math.round((annualCents * ngnPerUsd) / FREQUENCIES[frequency].perYear)),
    people: families * PEOPLE_PER_FAMILY,
  };
}

const isTier = (v?: string): v is TierId => v === "shield" || v === "anchor";
const isFrequency = (v?: string): v is Frequency => v === "monthly" || v === "quarterly" || v === "annually";

/** Contact-form text for "Register interest". Built here so the URL only carries choices, not free text. */
export function interestMessage(q: { tier?: string; families?: string; frequency?: string }): string | undefined {
  const families = Number(q.families);
  if (!isTier(q.tier) || !isFrequency(q.frequency)) return undefined;
  if (!Number.isInteger(families) || families < 1 || families > MAX_FAMILIES) return undefined;
  const who = families === 1 ? "1 missionary family" : `${families} missionary families`;
  return `I am interested in sponsoring ${who} on the ${WELFARE_TIERS[q.tier].name} plan, paying ${FREQUENCIES[
    q.frequency
  ].label.toLowerCase()}. Please let me know when the welfare plan opens.`;
}
