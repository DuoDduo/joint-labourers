import type { MetadataRoute } from "next";

import { site } from "@/config/site";
import { apiGet } from "@/lib/api/client";
import type { MissionaryCard, NeedCard, Page, WatchSummary } from "@/lib/api/types";
import { BASE_PATH } from "@/lib/static";

export const dynamic = "force-static";
export const revalidate = 3600;

const STATIC_ROUTES: [string, MetadataRoute.Sitemap[number]["changeFrequency"], number][] = [
  ["/", "daily", 1],
  ["/needs", "daily", 0.9],
  ["/pray", "weekly", 0.8],
  ["/pray/watches", "weekly", 0.7],
  ["/missionaries", "weekly", 0.7],
  ["/give", "monthly", 0.8],
  ["/about", "monthly", 0.6],
  ["/gallery", "monthly", 0.5],
  ["/contact", "yearly", 0.4],
  ["/privacy", "yearly", 0.2],
  ["/terms", "yearly", 0.2],
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => `${site.url}${BASE_PATH}${path}`;
  const [needs, missionaries, watches] = await Promise.all([
    apiGet<Page<NeedCard>>("/needs?status=live&pageSize=50").catch(() => null),
    apiGet<MissionaryCard[]>("/missionaries").catch(() => []),
    apiGet<WatchSummary[]>("/prayer/watches").catch(() => []),
  ]);

  return [
    ...STATIC_ROUTES.map(([path, changeFrequency, priority]) => ({ url: url(path), changeFrequency, priority })),
    ...(needs?.data ?? []).map((n) => ({
      url: url(`/needs/${n.code}`),
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    ...missionaries.map((m) => ({
      url: url(`/missionaries/${m.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...watches.map((w) => ({ url: url(`/pray/watches/${w.slug}`), changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
