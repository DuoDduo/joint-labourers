import type { Metadata } from "next";
import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";

import { ContactForm } from "@/components/forms/ContactForm";
import { PageIntro, TopPanel } from "@/components/layout/TopPanel";
import { CONTACT_TOPICS } from "@/config/contact";
import { site } from "@/config/site";
import { interestMessage } from "@/config/welfare";
import type { ContactCategory } from "@/lib/api/types";
import { readSearch } from "@/lib/static";

export const metadata: Metadata = {
  title: "Contact",
  description: "Write to Joint Labourers In Christ Int'l. Your message goes straight to the right team.",
};

type Search = { topic?: string; tier?: string; families?: string; frequency?: string };

export default async function ContactPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await readSearch(searchParams);
  const topic = CONTACT_TOPICS.find((t) => t.value === sp.topic?.toUpperCase())?.value as ContactCategory | undefined;
  const tel = site.phone.replace(/\s/g, "");

  return (
    <>
      <TopPanel>
        <PageIntro
          eyebrow="Contact"
          title={
            <>
              We’d love to <em>hear from you</em>
            </>
          }
        >
          <p>Tell us what it’s about and your message goes straight to the right team.</p>
        </PageIntro>
      </TopPanel>

      <div className="wrap grid gap-12 py-14 lg:grid-cols-[1fr_360px]">
        <section aria-label="Contact form" className="rounded-[var(--radius-card)] border border-line p-6 sm:p-10">
          <ContactForm initialTopic={topic} initialMessage={interestMessage(sp)} />
        </section>

        <aside className="space-y-4">
          <a
            href={`tel:${tel}`}
            className="flex items-center gap-4 rounded-[var(--radius-card)] bg-surface p-5 hover:bg-aqua-50"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-night text-white">
              <Phone className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm text-ink-500">Call us</span>
              <span className="font-semibold text-ink-900">{site.phone}</span>
            </span>
          </a>
          <a
            href={`https://wa.me/${tel.replace("+", "")}`}
            className="flex items-center gap-4 rounded-[var(--radius-card)] bg-surface p-5 hover:bg-aqua-50"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-night text-white">
              <MessageCircle className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm text-ink-500">WhatsApp</span>
              <span className="font-semibold text-ink-900">Message us</span>
            </span>
          </a>
          <a
            href={`mailto:${site.email}`}
            className="flex items-center gap-4 rounded-[var(--radius-card)] bg-surface p-5 hover:bg-aqua-50"
          >
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-night text-white">
              <Mail className="size-5" aria-hidden />
            </span>
            <span>
              <span className="block text-sm text-ink-500">Email</span>
              <span className="font-semibold break-all text-ink-900">{site.email}</span>
            </span>
          </a>
          <p className="px-1 text-sm text-ink-500">
            We reply within two working days. For prayer, you can also{" "}
            <Link href="/pray" className="font-semibold text-brand underline">
              claim a prayer hour
            </Link>
            .
          </p>
        </aside>
      </div>
    </>
  );
}
