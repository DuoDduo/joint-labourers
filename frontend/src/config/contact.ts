import type { ContactCategory } from "@/lib/api/types";

/** Contact topics; each routes to a different team on the backend. */
export const CONTACT_TOPICS: { value: ContactCategory; label: string; hint: string }[] = [
  { value: "GENERAL", label: "General enquiry", hint: "Anything else, or not sure" },
  {
    value: "MISSIONARY_SEEKING_SUPPORT",
    label: "I’m a missionary seeking support",
    hint: "Our field coordinators will reply",
  },
  { value: "CHURCH_PARTNERSHIP", label: "Church or group partnership", hint: "Adopt a missionary, host a watch" },
  { value: "MEDIA_TESTIMONIES", label: "Media or a testimony", hint: "Share a story or request materials" },
  { value: "GIVING_QUESTION", label: "A question about giving", hint: "Receipts, transfers, monthly partnership" },
];
