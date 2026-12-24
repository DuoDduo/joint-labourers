import type { Metadata, Viewport } from "next";
import { Outfit, Playfair_Display } from "next/font/google";

import { site } from "@/config/site";
import { asset } from "@/lib/static";
import "@/styles/globals.css";

const outfit = Outfit({ subsets: ["latin"], variable: "--font-outfit", display: "swap" });
// Serif italic used only for accent words in headlines.
const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["600", "700"],
  style: ["italic"],
  variable: "--font-playfair",
  display: "swap",
});

const noindex = process.env.NEXT_PUBLIC_NOINDEX === "true";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: ${site.tagline}`, template: `%s · ${site.shortName}` },
  description: site.description,
  icons: { icon: asset("/brand/logo-mark.png") },
  robots: noindex ? { index: false, follow: false } : { index: true, follow: true },
  openGraph: { siteName: site.name, type: "website", images: ["/images/illustrations/luke-8-3.jpg"] },
};

const organisationJsonLd = {
  "@context": "https://schema.org",
  "@type": "NGO",
  name: site.name,
  alternateName: site.shortName,
  url: site.url,
  logo: `${site.url}${asset("/brand/logo-mark.png")}`,
  description: site.description,
  email: site.email,
  telephone: site.phone,
  areaServed: "African Sahel",
};

export const viewport: Viewport = { themeColor: "#14145a" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${outfit.variable} ${playfair.variable}`}>
      <body>
        {children}
        <script
          type="application/ld+json"
          // Organisation details for search engines (name, logo, contact). Static, no user input.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organisationJsonLd) }}
        />
      </body>
    </html>
  );
}
