"use client";

import { useEffect, type ReactNode } from "react";
import { X } from "lucide-react";

/** Slide-over panel for staff editors. Closes with Escape or a click outside. */
export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-night/50"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="h-full w-full max-w-2xl overflow-y-auto bg-white p-6 sm:p-8"
      >
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-2xl">{title}</h2>
          <button
            type="button"
            autoFocus
            onClick={onClose}
            className="flex size-11 items-center justify-center rounded-full hover:bg-surface"
          >
            <X className="size-5" aria-hidden />
            <span className="sr-only">Close</span>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const adminInput =
  "mt-1.5 block min-h-11 w-full rounded-xl border border-line bg-white px-3 font-normal text-ink-900 focus:border-brand";

export function AdminError({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="rounded-xl bg-give-50 px-4 py-3 font-semibold text-give-700">
      {children}
    </p>
  ) : null;
}
