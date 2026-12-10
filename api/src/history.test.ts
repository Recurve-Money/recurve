import {describe, expect, it} from "vitest";
import {bucketSeconds, RANGE_KEYS, resolveRange} from "./history.js";

describe("resolveRange", () => {
  it("resolves every allowed key", () => {
    expect(resolveRange("24h")).toEqual({key: "24h", interval: "24 hours", bucket: "10 minutes"});
    expect(resolveRange("7d")).toEqual({key: "7d", interval: "7 days", bucket: "1 hour"});
    expect(resolveRange("30d")).toEqual({key: "30d", interval: "30 days", bucket: "6 hours"});
    expect(resolveRange("all")).toEqual({key: "all", interval: "100 years", bucket: "1 day"});
    expect(RANGE_KEYS).toEqual(["24h", "7d", "30d", "all"]);
  });

  it("defaults to 7d when no range is given", () => {
    expect(resolveRange(undefined)?.key).toBe("7d");
    expect(resolveRange("")?.key).toBe("7d");
  });

  it("returns null for anything unknown", () => {
    expect(resolveRange("bogus")).toBeNull();
    expect(resolveRange(["24h", "7d"])).toBeNull();
  });
});

describe("bucketSeconds", () => {
  const MINUTE = 60, HOUR = 3600, DAY = 86400;
  const of = (key: string, seconds: number) => bucketSeconds(resolveRange(key)!, seconds);

  it("keeps each range's own bucket once there is that much history", () => {
    expect(of("24h", DAY)).toBe(10 * MINUTE);
    expect(of("7d", 7 * DAY)).toBe(HOUR);
    expect(of("30d", 30 * DAY)).toBe(6 * HOUR);
    expect(of("all", 365 * DAY)).toBe(DAY);
  });

  it("draws a fund minutes old by the minute, on every range", () => {
    for (const key of RANGE_KEYS) expect(of(key, 25 * MINUTE)).toBe(MINUTE);
  });

  it("widens as the history grows and never ships more points than a full week does", () => {
    for (const key of RANGE_KEYS) {
      let last = 0;
      for (let age = MINUTE; age <= 40 * DAY; age += 17 * MINUTE) {
        const bucket = of(key, age);
        expect(bucket).toBeGreaterThanOrEqual(last);
        const shown = Math.min(age, {"24h": DAY, "7d": 7 * DAY, "30d": 30 * DAY, all: Infinity}[key]!);
        expect(shown / bucket).toBeLessThanOrEqual(168);
        last = bucket;
      }
    }
  });

  it("takes no history at all as the youngest there is", () => {
    expect(of("7d", 0)).toBe(MINUTE);
  });
});
