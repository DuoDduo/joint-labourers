"use client";

import { ApiError } from "@/lib/api/client";
import type { Problem } from "@/lib/api/types";
import { STATIC_EXPORT } from "@/lib/static";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

export type StaffUser = {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  roles: string[];
  totpEnabled: boolean;
};
export type Session = { user: StaffUser; requiresTwoFactorSetup: boolean };

/** Last part of a problem+json `type`, e.g. "totp-required". */
export function problemSlug(e: unknown): string | null {
  return e instanceof ApiError ? (e.problem?.type?.split("/").pop() ?? null) : null;
}

async function raw<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (STATIC_EXPORT) {
    throw new ApiError(503, {
      type: "about:blank",
      title: "The staff area is switched off in this preview.",
      status: 503,
    });
  }
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      ...(typeof init.body === "string" ? { "Content-Type": "application/json" } : {}),
    },
  });
  if (res.status === 204) return undefined as T;
  if (res.ok) return (await res.json()) as T;
  let problem: Problem | null = null;
  try {
    problem = (await res.json()) as Problem;
  } catch {
    /* non-JSON */
  }
  throw new ApiError(res.status, problem);
}

/**
 * Staff API call with cookies. Access tokens are short-lived: on a 401 we rotate the
 * refresh token once and retry, so a long session in the dashboard keeps working.
 */
export async function staff<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const req: RequestInit = {
    method: init.method ?? "GET",
    // FormData (uploads) goes as is: the browser sets its own multipart header.
    body: init.body === undefined || init.body instanceof FormData ? init.body : JSON.stringify(init.body),
  };
  try {
    return await raw<T>(path, req);
  } catch (e) {
    if (!(e instanceof ApiError) || e.status !== 401 || path.startsWith("/auth/")) throw e;
    await raw<Session>("/auth/refresh", { method: "POST" });
    return raw<T>(path, req);
  }
}

export const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Super admin",
  ADMIN: "Admin",
  FINANCE: "Finance",
  FIELD_COORDINATOR: "Field coordinator",
  PRAYER_COORDINATOR: "Prayer coordinator",
  HOUSING_COORDINATOR: "Housing coordinator",
  CONTENT_EDITOR: "Content editor",
};

export const hasRole = (user: StaffUser | null | undefined, ...roles: string[]) =>
  !!user && user.roles.some((r) => r === "SUPER_ADMIN" || roles.includes(r));
