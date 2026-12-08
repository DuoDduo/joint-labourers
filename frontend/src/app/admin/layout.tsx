import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Staff", template: "%s · JLICI staff" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-surface">{children}</div>;
}
