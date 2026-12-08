import type { ReactNode } from "react";

import { PageIntro, TopPanel } from "@/components/layout/TopPanel";

/** Shared frame for privacy/terms: plain reading column, last-updated date, draft notice. */
export function LegalPage({
  title,
  updated,
  draft = true,
  children,
}: {
  title: string;
  updated: string;
  draft?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <TopPanel>
        <PageIntro eyebrow="Legal" title={title}>
          <p>Last updated {updated}.</p>
        </PageIntro>
      </TopPanel>
      <div className="wrap py-14">
        {draft && (
          <p className="mb-10 max-w-prose rounded-xl bg-gold-50 px-5 py-4 text-sm text-ink-900" role="note">
            Draft for JLICI to review before launch. It describes how this website handles information; it is not legal
            advice.
          </p>
        )}
        <div className="legal max-w-prose space-y-5 [&_h2]:mt-10 [&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
          {children}
        </div>
      </div>
    </>
  );
}
