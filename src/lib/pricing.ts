export type PriceReport = {
  amount: number;
  contributorId: string;
  observedAt: string;
  approved: boolean;
  comparisonKey: string;
};

export type PriceRange = {
  p25: number;
  median: number;
  p75: number;
  contributorCount: number;
  reportCount: number;
  lastUpdated: string;
};

export type PriceVerdict = "below" | "typical" | "above" | "insufficient";

/** Linear interpolation over sorted observations, matching PostgreSQL percentile_cont. */
export function percentile(values: number[], fraction: number): number {
  if (values.length === 0) throw new Error("At least one value is required");
  if (fraction < 0 || fraction > 1) throw new Error("Fraction must be between 0 and 1");
  const sorted = [...values].sort((a, b) => a - b);
  const position = (sorted.length - 1) * fraction;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

export function buildPriceRange(
  reports: PriceReport[],
  options: { now?: Date; freshnessDays?: number; minimumContributors?: number } = {},
): PriceRange | null {
  const now = options.now ?? new Date();
  const freshnessDays = options.freshnessDays ?? 90;
  const minimumContributors = options.minimumContributors ?? 5;
  const cutoff = now.getTime() - freshnessDays * 86_400_000;
  const eligible = reports.filter((report) => {
    const date = Date.parse(report.observedAt);
    return report.approved && Number.isFinite(report.amount) && report.amount > 0 && date >= cutoff && date <= now.getTime();
  });
  const contributors = new Set(eligible.map((report) => report.contributorId));
  if (contributors.size < minimumContributors) return null;
  const prices = eligible.map((report) => report.amount);
  const latest = eligible.reduce((max, report) => Math.max(max, Date.parse(report.observedAt)), 0);
  return {
    p25: percentile(prices, 0.25),
    median: percentile(prices, 0.5),
    p75: percentile(prices, 0.75),
    contributorCount: contributors.size,
    reportCount: eligible.length,
    lastUpdated: new Date(latest).toISOString(),
  };
}

export function comparePrice(quotedPrice: number, range: PriceRange | null): PriceVerdict {
  if (!range || !Number.isFinite(quotedPrice) || quotedPrice <= 0) return "insufficient";
  if (quotedPrice < range.p25) return "below";
  if (quotedPrice > range.p75) return "above";
  return "typical";
}

export function matchesComparison(reportKey: string, requestedKey: string): boolean {
  return reportKey.trim().toLocaleLowerCase() === requestedKey.trim().toLocaleLowerCase();
}
