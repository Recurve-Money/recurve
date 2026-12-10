export interface RangeSpec {
  key: string;
  interval: string;
  /** The widest bucket this range uses: the one for a fund older than the range. */
  bucket: string;
}

/**
 * Buckets so a year of minute snapshots does not ship 500k rows to a chart
 * that can draw a few hundred points.
 */
const RANGES: Record<string, Omit<RangeSpec, "key">> = {
  "24h": {interval: "24 hours", bucket: "10 minutes"},
  "7d": {interval: "7 days", bucket: "1 hour"},
  "30d": {interval: "30 days", bucket: "6 hours"},
  all: {interval: "100 years", bucket: "1 day"},
};

export const RANGE_KEYS = Object.keys(RANGES);

const STEPS = [60, 300, 600, 1800, 3600, 3 * 3600, 6 * 3600, 12 * 3600, 86400];
const WIDEST: Record<string, number> = {"24h": 600, "7d": 3600, "30d": 6 * 3600, all: 86400};
/** A full week by the hour. No range draws more points than this. */
const MAX_POINTS = 168;

/**
 * How wide a bucket to draw, in seconds, given how much history the range holds.
 * A range's own bucket is made for a fund older than the range: an hour-old fund
 * cut by the hour is one point, and one point is not a line. So a young fund is
 * cut as finely as the point count allows, down to the minute snapshots are taken.
 */
export function bucketSeconds(range: RangeSpec, historySeconds: number): number {
  const widest = WIDEST[range.key] ?? 3600;
  return STEPS.find((step) => step >= widest || historySeconds / step <= MAX_POINTS) ?? widest;
}

/** Maps a ?range value to its SQL intervals; null for anything unknown. */
export function resolveRange(raw: unknown): RangeSpec | null {
  const key = raw === undefined || raw === "" ? "7d" : String(raw);
  const spec = RANGES[key];
  return spec ? {key, ...spec} : null;
}
