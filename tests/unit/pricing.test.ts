import { describe, expect, it } from "vitest";
import { buildPriceRange, comparePrice, matchesComparison, percentile, type PriceReport } from "../../src/lib/pricing";

const now = new Date("2026-12-07T00:00:00.000Z");
function report(overrides: Partial<PriceReport> = {}): PriceReport {
  return { amount: 100, contributorId: crypto.randomUUID(), observedAt: "2026-12-01T00:00:00.000Z", approved: true, comparisonKey: "per ride", ...overrides };
}

describe("percentile calculations", () => {
  it("uses linear interpolation over sorted values", () => {
    expect(percentile([40, 10, 30, 20], 0.25)).toBe(17.5);
    expect(percentile([40, 10, 30, 20], 0.5)).toBe(25);
    expect(percentile([40, 10, 30, 20], 0.75)).toBe(32.5);
  });

  it("requires five independent contributors", () => {
    const fourPeople = ["a", "b", "c", "d"].map((id) => report({ contributorId: id }));
    expect(buildPriceRange(fourPeople, { now })).toBeNull();
    expect(buildPriceRange([...fourPeople, report({ contributorId: "a" })], { now })).toBeNull();
    const accepted = buildPriceRange([...fourPeople, report({ contributorId: "e" })], { now });
    expect(accepted?.contributorCount).toBe(5);
    expect(accepted?.reportCount).toBe(5);
  });

  it("excludes pending, stale and future reports", () => {
    const reports = [
      ...["a", "b", "c", "d"].map((id) => report({ contributorId: id })),
      report({ contributorId: "e", approved: false }),
      report({ contributorId: "f", observedAt: "2025-01-01T00:00:00.000Z" }),
      report({ contributorId: "g", observedAt: "2026-12-08T00:00:00.000Z" }),
    ];
    expect(buildPriceRange(reports, { now, freshnessDays: 90 })).toBeNull();
  });

  it("classifies quotes from P25 to P75 without accusations", () => {
    const range = { p25: 80, median: 100, p75: 120, contributorCount: 5, reportCount: 9, lastUpdated: now.toISOString() };
    expect(comparePrice(79, range)).toBe("below");
    expect(comparePrice(100, range)).toBe("typical");
    expect(comparePrice(121, range)).toBe("above");
    expect(comparePrice(100, null)).toBe("insufficient");
    expect(comparePrice(-1, range)).toBe("insufficient");
  });

  it("matches exact normalized comparison keys", () => {
    expect(matchesComparison("  per night ", "per night")).toBe(true);
    expect(matchesComparison("per ride / 5 km", "per ride / 10 km")).toBe(false);
  });
});
