"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Inbox, Users } from "lucide-react";

import type { ContactMessage, Page } from "@/lib/api/types";
import { useStaff } from "@/lib/auth/StaffContext";
import { hasRole, staff } from "@/lib/auth/staff";

type Tile = { href: string; label: string; value: number | null; hint: string; icon: typeof Inbox };

export default function StaffOverview() {
  const user = useStaff();
  const [inbox, setInbox] = useState<number | null>(null);
  const [missionaries, setMissionaries] = useState<number | null>(null);
  const canInbox = hasRole(user, "ADMIN", "FIELD_COORDINATOR", "FINANCE");
  const canMissionaries = hasRole(user, "ADMIN", "FIELD_COORDINATOR");

  useEffect(() => {
    if (canInbox)
      staff<Page<ContactMessage>>("/admin/contact?pageSize=1")
        .then((p) => setInbox(p.meta.total))
        .catch(() => setInbox(null));
    if (canMissionaries)
      staff<{ isActive: boolean }[]>("/admin/missionaries")
        .then((l) => setMissionaries(l.filter((m) => m.isActive).length))
        .catch(() => setMissionaries(null));
  }, [canInbox, canMissionaries]);

  const tiles: Tile[] = [
    ...(canInbox
      ? [
          {
            href: "/admin/contact",
            label: "Messages waiting",
            value: inbox,
            hint: "Open contact messages",
            icon: Inbox,
          },
        ]
      : []),
    ...(canMissionaries
      ? [
          {
            href: "/admin/missionaries",
            label: "Active missionaries",
            value: missionaries,
            hint: "Shown in the public directory",
            icon: Users,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-4xl">Welcome, {user?.firstName}</h1>
        <p className="mt-1 text-ink-500">Here is what needs your attention.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {tiles.map(({ href, label, value, hint, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group rounded-[var(--radius-card)] bg-white p-6 shadow-[var(--shadow-card)] ring-1 ring-line hover:ring-brand"
          >
            <Icon className="size-6 text-brand" aria-hidden />
            <p className="tabular mt-4 font-display text-5xl text-ink-900">{value ?? "–"}</p>
            <p className="mt-1 font-semibold text-ink-900">{label}</p>
            <p className="mt-3 flex items-center justify-between text-sm text-ink-500">
              {hint} <ArrowRight className="size-4 text-brand" aria-hidden />
            </p>
          </Link>
        ))}
        {tiles.length === 0 && (
          <p className="rounded-[var(--radius-card)] bg-white p-6 ring-1 ring-line">
            Your tools arrive in the next phases (prayer, needs, giving).
          </p>
        )}
      </div>
    </div>
  );
}
