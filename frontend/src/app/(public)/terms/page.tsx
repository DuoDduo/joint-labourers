import type { Metadata } from "next";
import Link from "next/link";

import { LegalPage } from "@/components/layout/LegalPage";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms of use",
  description: "The terms for using the Joint Labourers In Christ Int'l website and giving through it.",
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of use" updated="8 December 2026">
      <p>
        By using this website you agree to these terms. If you do not agree, please do not use the site. Questions?
        Email{" "}
        <a href={`mailto:${site.email}`} className="font-semibold text-brand underline">
          {site.email}
        </a>
        .
      </p>

      <h2>Giving</h2>
      <ul>
        <li>Gifts are voluntary donations to {site.name} and are not payment for goods or services.</li>
        <li>
          A gift to a specific need is used for that need. If a need is over-funded or can no longer be met, the surplus
          goes to the Missionary Care Fund for other missionaries, and we say so on the need’s page.
        </li>
        <li>
          If you gave by mistake, contact us within 14 days and we will refund it where the funds have not yet been sent
          to the field.
        </li>
      </ul>

      <h2>Needs and stories</h2>
      <p>
        Every need is checked by our field coordinators before it is published. Stories may be shortened, and names or
        places changed, to protect missionaries in sensitive areas.
      </p>

      <h2>Using the content</h2>
      <p>
        The text, illustrations and photos on this site belong to JLICI or are used with permission. You may share pages
        and short quotes to encourage prayer and giving, with a link back. Please do not reuse images of missionaries or
        children without written permission.
      </p>

      <h2>Your conduct</h2>
      <p>Do not misuse the site: no false sign-ups, spam, attempts to break security, or messages that are abusive.</p>

      <h2>Liability</h2>
      <p>
        We work hard to keep the site accurate and available, but it is provided “as is”. Nothing in these terms limits
        rights you have under consumer law.
      </p>

      <h2>Privacy</h2>
      <p>
        How we handle your information is set out in our{" "}
        <Link href="/privacy" className="font-semibold text-brand underline">
          privacy notice
        </Link>
        .
      </p>
    </LegalPage>
  );
}
