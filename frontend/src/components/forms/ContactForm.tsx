"use client";

import { useState } from "react";
import { CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { ApiError, apiSend } from "@/lib/api/client";
import { CONTACT_TOPICS } from "@/config/contact";
import type { ContactAck, ContactCategory } from "@/lib/api/types";

const input =
  "mt-1.5 block min-h-12 w-full rounded-xl border border-line bg-surface px-4 font-normal text-ink-900 focus:border-brand focus:bg-white";

export function ContactForm({
  initialTopic = "GENERAL",
  initialMessage,
}: {
  initialTopic?: ContactCategory;
  initialMessage?: string;
}) {
  const [topic, setTopic] = useState<ContactCategory>(initialTopic);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<ContactAck | null>(null);

  if (done) {
    return (
      <div className="space-y-4 py-6 text-center" role="status">
        <CheckCircle2 className="mx-auto size-14 text-brand" aria-hidden />
        <h2 className="text-3xl">Message received</h2>
        <p>Thank you. It has gone to {done.routedTo}, who will reply by email, usually within two working days.</p>
      </div>
    );
  }

  return (
    <form
      className="relative space-y-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setSending(true);
        setError(null);
        try {
          const ack = await apiSend<ContactAck>("/contact", "POST", {
            category: topic,
            name: f.get("name"),
            email: f.get("email"),
            phone: f.get("phone") || null,
            subject: f.get("subject") || null,
            message: f.get("message"),
            website: f.get("website") || null,
          });
          setDone(ack);
        } catch (err) {
          setError(err instanceof ApiError ? err.message : "Could not send. Please try again or email us.");
        } finally {
          setSending(false);
        }
      }}
    >
      <fieldset>
        <legend className="text-sm font-semibold text-ink-900">What is it about?</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {CONTACT_TOPICS.map((t) => (
            <label
              key={t.value}
              className="flex cursor-pointer gap-3 rounded-xl border border-line p-4 has-[:checked]:border-brand has-[:checked]:bg-brand-50"
            >
              <input
                type="radio"
                name="category"
                value={t.value}
                checked={topic === t.value}
                onChange={() => setTopic(t.value)}
                className="mt-1 size-4 accent-brand"
              />
              <span>
                <span className="block font-semibold text-ink-900">{t.label}</span>
                <span className="block text-sm text-ink-600">{t.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold text-ink-900">
          Your name <span className="text-give-700">*</span>
          <input name="name" required minLength={2} maxLength={160} autoComplete="name" className={input} />
        </label>
        <label className="block text-sm font-semibold text-ink-900">
          Email <span className="text-give-700">*</span>
          <input name="email" type="email" required autoComplete="email" className={input} />
        </label>
        <label className="block text-sm font-semibold text-ink-900">
          Phone or WhatsApp <span className="font-normal text-ink-500">(optional)</span>
          <input name="phone" type="tel" maxLength={32} autoComplete="tel" className={input} />
        </label>
        <label className="block text-sm font-semibold text-ink-900">
          Subject <span className="font-normal text-ink-500">(optional)</span>
          <input name="subject" maxLength={200} className={input} />
        </label>
      </div>

      <label className="block text-sm font-semibold text-ink-900">
        Message <span className="text-give-700">*</span>
        <textarea
          name="message"
          defaultValue={initialMessage}
          required
          minLength={10}
          maxLength={5000}
          rows={6}
          className={`${input} py-3`}
        />
      </label>

      {/* Honeypot: hidden from people and screen readers; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-give-50 px-4 py-3 text-sm font-semibold text-give-700">
          {error}
        </p>
      )}

      <Button type="submit" variant="night" size="lg" arrow disabled={sending}>
        {sending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
