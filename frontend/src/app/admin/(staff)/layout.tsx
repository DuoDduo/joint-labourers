"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import clsx from "clsx";
import { Clock, Images, Inbox, LayoutDashboard, PenLine, LogOut, Menu, Users, X } from "lucide-react";

import { ApiError } from "@/lib/api/client";
import { StaffContext } from "@/lib/auth/StaffContext";
import { ROLE_LABELS, type Session, type StaffUser, hasRole, staff } from "@/lib/auth/staff";

const NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, roles: [] as string[] },
  { href: "/admin/contact", label: "Contact inbox", icon: Inbox, roles: ["ADMIN", "FIELD_COORDINATOR", "FINANCE"] },
  { href: "/admin/missionaries", label: "Missionaries", icon: Users, roles: ["ADMIN", "FIELD_COORDINATOR"] },
  { href: "/admin/gallery", label: "Gallery & reports", icon: Images, roles: ["ADMIN", "CONTENT_EDITOR"] },
  { href: "/admin/content", label: "Page text", icon: PenLine, roles: ["ADMIN", "CONTENT_EDITOR"] },
];
const LATER = ["Needs", "Donations", "Prayer", "Users"];

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [user, setUser] = useState<StaffUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    staff<Session>("/auth/me")
      .catch(async (e) => {
        if (e instanceof ApiError && e.status === 401) return staff<Session>("/auth/refresh", { method: "POST" });
        throw e;
      })
      .then((s) => {
        if (s.requiresTwoFactorSetup) router.replace("/admin/setup-2fa");
        else setUser(s.user);
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) router.replace("/admin/login");
        else setError(e instanceof ApiError ? e.message : "Could not reach the server.");
      });
  }, [router]);

  useEffect(() => setOpen(false), [path]);

  if (error) return <p className="p-10 text-center font-semibold text-give-700">{error}</p>;
  if (!user) return <p className="p-10 text-center text-ink-500">Checking your session…</p>;

  const nav = NAV.filter((n) => n.roles.length === 0 || hasRole(user, ...n.roles));

  return (
    <StaffContext.Provider value={user}>
      <div className="lg:grid lg:min-h-dvh lg:grid-cols-[260px_1fr]">
        <header className="flex items-center justify-between bg-night px-4 py-3 text-white lg:hidden">
          <span className="font-semibold">JLICI staff</span>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="staff-nav"
            className="flex size-11 items-center justify-center rounded-full bg-white/10"
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
            <span className="sr-only">Menu</span>
          </button>
        </header>

        <aside
          id="staff-nav"
          className={clsx(
            "flex-col bg-night p-5 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh",
            open ? "flex" : "hidden",
          )}
        >
          <Link href="/" className="hidden rounded-xl bg-white p-3 lg:block">
            <Image
              src="/brand/logo-horizontal.png"
              alt="JLICI website"
              width={180}
              height={48}
              className="h-8 w-auto"
            />
          </Link>
          <nav aria-label="Staff" className="mt-6 flex-1 space-y-1">
            {nav.map(({ href, label, icon: Icon }) => {
              const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={clsx(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold",
                    active ? "bg-white text-night" : "text-white/80 hover:bg-white/10",
                  )}
                >
                  <Icon className="size-4" aria-hidden /> {label}
                </Link>
              );
            })}
            <p className="px-3 pt-6 text-xs font-semibold tracking-wide text-white/65 uppercase">Coming next</p>
            {LATER.map((l) => (
              <span key={l} className="flex items-center gap-3 px-3 py-2 text-sm text-white/65">
                <Clock className="size-4" aria-hidden /> {l}
              </span>
            ))}
          </nav>
          <div className="border-t border-white/10 pt-4 text-sm">
            <p className="font-semibold">{user.firstName}</p>
            <p className="text-white/70">{user.roles.map((r) => ROLE_LABELS[r] ?? r).join(", ")}</p>
            <button
              type="button"
              onClick={async () => {
                await staff("/auth/logout", { method: "POST" }).catch(() => undefined);
                router.replace("/admin/login");
              }}
              className="mt-3 inline-flex items-center gap-2 font-semibold text-aqua hover:underline"
            >
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </div>
        </aside>

        <main className="min-w-0 p-5 sm:p-8 lg:p-10">{children}</main>
      </div>
    </StaffContext.Provider>
  );
}
