import type { Metadata } from "next";

import { LegalPage } from "@/components/layout/LegalPage";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: "How Joint Labourers In Christ Int'l collects, uses and protects your information.",
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy notice" updated="8 December 2026">
      <p>
        {site.name} (“JLICI”, “we”) cares for missionaries and the people who stand with them. This notice explains what
        we collect through this website, why, and the choices you have. We follow the Nigeria Data Protection Act 2023
        and, for partners in the UK and EU, the UK GDPR and EU GDPR.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>When you give:</strong> your name, email, amount, currency and (if you choose) phone number. Card and
          bank details are handled by our payment providers (Paystack, Flutterwave). We never see or store your card
          number.
        </li>
        <li>
          <strong>When you pray with us:</strong> your name, email or phone, prayer hub and the hours or shifts you
          choose, so we can remind you.
        </li>
        <li>
          <strong>When you contact us:</strong> what you write in the form, and the details you give so we can reply.
        </li>
        <li>
          <strong>When you browse:</strong> privacy-friendly visit counts with no tracking cookies and no advertising
          profiles.
        </li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To process gifts, send receipts and keep proper financial records.</li>
        <li>To remind you of the prayer hours and watches you signed up for.</li>
        <li>To answer your messages and, if you agreed, send ministry updates.</li>
        <li>To keep the site secure and to stop fraud and spam.</li>
      </ul>

      <h2>Missionaries in sensitive areas</h2>
      <p>
        Some missionaries serve where it is not safe to be identified. For them we publish only an alias and a general
        region, never a photo of their face, and we store their real names and exact locations encrypted, readable only
        by authorised coordinators.
      </p>

      <h2>Who we share it with</h2>
      <p>
        We do not sell or rent your information. We share it only with the services that run this website (hosting,
        email, payments), under agreements that protect it, or when the law requires us to.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Giving records are kept for as long as financial law requires (usually six years). Prayer sign-ups and messages
        are deleted or anonymised when no longer needed, and at most two years after your last activity.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your information, or stop updates at any time. Email{" "}
        <a href={`mailto:${site.email}`} className="font-semibold text-brand underline">
          {site.email}
        </a>{" "}
        and we will reply within 30 days. You may also complain to the Nigeria Data Protection Commission or your local
        data protection authority.
      </p>
    </LegalPage>
  );
}
