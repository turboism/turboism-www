/**
 * Performance chart scale. Every benchmark reports its own unit (seconds, fps,
 * gigabytes), so bars plot the optimised result as a share of what the same
 * operation cost before — the only reading that one linear axis can carry.
 * A rate such as 24 → 60 fps compares frame time, so its bar shrinks too.
 */
export const PERF_AXIS_MAX = 100;

export const PERF_AXIS_TICKS = [0, 25, 50, 75, 100] as const;

function amount(text: string): { value: number; rate: boolean } {
  const match = /^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)$/.exec(text.trim());
  if (!match) throw new Error(`Unsupported performance value: ${text}`);
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value <= 0)
    throw new Error(`Unsupported performance value: ${text}`);
  return { value, rate: match[2].toLowerCase() === "fps" };
}

/** Optimised value as a percentage of the pre-optimisation baseline, so 100% means "unchanged". */
export function optimizedShare(before: string, after: string): number {
  const from = amount(before);
  const to = amount(after);
  if (from.rate !== to.rate) throw new Error(`Mismatched units: ${before} / ${after}`);
  const share = from.rate ? from.value / to.value : to.value / from.value;
  return Math.min(100, Math.round(share * 1000) / 10);
}
