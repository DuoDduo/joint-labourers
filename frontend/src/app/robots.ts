import type { MetadataRoute } from "next";

import { site } from "@/config/site";
import { BASE_PATH } from "@/lib/static";

export const dynamic = "force-static";

// Staging and previews: keep search engines out. Production: index the public site,
// never the staff or partner areas. (The build fails if noindex reaches production.)
export default function robots(): MetadataRoute.Robots {
  if (process.env.NEXT_PUBLIC_NOINDEX === "true") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/api"] },
    sitemap: `${site.url}${BASE_PATH}/sitemap.xml`,
  };
}
