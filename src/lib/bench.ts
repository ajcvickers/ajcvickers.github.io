/** Benchmark rows as [milliseconds, kilobytes allocated] per implementation. */
export type BenchRow = {
  query: string;
  native: number[] | null;
  wrapped: number[] | null;
  driver: number[] | null;
};

export type Baseline = 'wrapped' | 'driver';

export const measures = { time: 0, memory: 1 } as const;
export type Measure = keyof typeof measures;

/** The rows that compare native with a baseline. The wrapped path has no real async, so those are left out. */
export function compare(rows: BenchRow[], baseline: Baseline) {
  return rows
    .filter((row) => row.native && row[baseline] && !(baseline === 'wrapped' && /async/i.test(row.query)))
    .map((row) => ({
      query: row.query,
      native: row.native!,
      base: row[baseline]!,
      ratio: { time: row.native![0] / row[baseline]![0], memory: row.native![1] / row[baseline]![1] },
    }));
}

export const geometricMean = (values: number[]) =>
  Math.exp(values.reduce((sum, value) => sum + Math.log(value), 0) / values.length);

export const percent = (ratio: number) => `${Math.round(ratio * 100)}%`;
export const milliseconds = (value: number) => value.toFixed(1);
export const memory = (kb: number) =>
  kb >= 10240 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb).toLocaleString('en-GB')} KB`;
