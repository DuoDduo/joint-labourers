import { describe, expect, it } from "vitest";

import { DEFAULT_HUBS, activeHub, formatDuration, hubForZone, localSlot, nextHandover } from "@/lib/time/hubs";
import { formatRange, formatShift, isMultiDay, toIcs } from "@/lib/time/watch";

describe("prayer relay", () => {
  it("covers every UTC minute of the day exactly once, in relay order", () => {
    const sorted = [...DEFAULT_HUBS].sort((a, b) => a.watchStartUtc - b.watchStartUtc);
    expect(sorted[0]!.watchStartUtc).toBe(0);
    expect(sorted.at(-1)!.watchEndUtc).toBe(1440);
    for (let i = 1; i < sorted.length; i++) expect(sorted[i]!.watchStartUtc).toBe(sorted[i - 1]!.watchEndUtc);
    expect(sorted.map((h) => h.hub)).toEqual(["SYDNEY", "LAGOS", "NEW_YORK", "VANCOUVER"]);
  });

  it("picks the hub on watch and the next handover", () => {
    const at = new Date("2027-01-10T07:30:00Z");
    expect(activeHub(DEFAULT_HUBS, at).hub).toBe("LAGOS");
    const { next, msUntil } = nextHandover(DEFAULT_HUBS, at);
    expect(next.hub).toBe("NEW_YORK");
    expect(msUntil).toBe(4.5 * 3_600_000);
  });

  it("hands over from Vancouver back to Sydney at midnight UTC", () => {
    const { next } = nextHandover(DEFAULT_HUBS, new Date("2027-01-10T23:59:00Z"));
    expect(next.hub).toBe("SYDNEY");
  });

  it("maps a time zone to its hub, defaulting to Lagos", () => {
    expect(hubForZone("America/Vancouver", DEFAULT_HUBS)).toBe("VANCOUVER");
    expect(hubForZone("Europe/London", DEFAULT_HUBS)).toBe("LAGOS");
  });
});

describe("local time across daylight saving", () => {
  it("shifts New York by an hour between winter and summer", () => {
    expect(localSlot("America/New_York", new Date("2027-01-15T12:00:00Z")).hour).toBe(7);
    expect(localSlot("America/New_York", new Date("2027-07-15T12:00:00Z")).hour).toBe(8);
  });

  it("keeps Lagos on UTC+1 all year", () => {
    expect(localSlot("Africa/Lagos", new Date("2027-01-15T12:00:00Z")).hour).toBe(13);
    expect(localSlot("Africa/Lagos", new Date("2027-07-15T12:00:00Z")).hour).toBe(13);
  });

  it("rolls the weekday over in Sydney", () => {
    // Sunday 20:00 UTC is Monday morning in Sydney
    expect(localSlot("Australia/Sydney", new Date("2027-01-17T20:00:00Z"))).toEqual({ weekday: 1, hour: 7 });
  });
});

describe("watch formatting", () => {
  it("formats a 3-hour shift in the viewer's zone", () => {
    expect(formatShift("2027-01-30T06:00:00Z", "2027-01-30T09:00:00Z", "Africa/Lagos")).toBe(
      "Sat 30 Jan · 07:00 – 10:00",
    );
  });

  it("formats a multi-day block with ordinals and an exclusive end", () => {
    expect(isMultiDay("2027-02-01T00:00:00Z", "2027-02-04T00:00:00Z")).toBe(true);
    expect(formatShift("2027-02-01T00:00:00Z", "2027-02-04T00:00:00Z", "UTC")).toBe("1st – 3rd Feb");
  });

  it("collapses a one-day range", () => {
    expect(formatRange("2027-01-30T00:00:00Z", "2027-01-31T00:00:00Z", "UTC")).toBe("30 January 2027");
  });

  it("writes a valid calendar file", () => {
    const ics = toIcs("Quarterly watch", [
      { roundLabel: "Shift 1", startsAt: "2027-01-30T06:00:00Z", endsAt: "2027-01-30T09:00:00Z" },
    ]);
    expect(ics).toMatch(/^BEGIN:VCALENDAR\r\n/);
    expect(ics).toContain("DTSTART:20270130T060000Z");
    expect(ics).toContain("DTEND:20270130T090000Z");
    expect(ics.trimEnd()).toMatch(/END:VCALENDAR$/);
  });

  it("formats countdowns", () => {
    expect(formatDuration(90 * 60_000)).toBe("1h 30m");
    expect(formatDuration(-5)).toBe("0m");
  });
});
