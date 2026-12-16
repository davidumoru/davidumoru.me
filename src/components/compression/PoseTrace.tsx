import { useState } from "react";
import styles from "./compression.module.css";

const NAMES = [
  "forward motion",
  "output 2",
  "output 3",
  "output 4",
  "output 5",
  "output 6",
];

/** The six PoseNet outputs across the 600 pairs, each on its own scale. */
export default function PoseTrace({ pose }: { pose: number[][] }) {
  const [sel, setSel] = useState<number | null>(null);
  const W = 640;
  const H = 54;
  const n = pose.length;
  const px = (i: number) => 4 + (i / (n - 1)) * (W - 8);
  const series = NAMES.map((_, k) => pose.map((r) => r[k]));
  const stats = series.map((s) => {
    const mean = s.reduce((a, b) => a + b, 0) / n;
    const sd = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
    const lo = Math.min(...s);
    const hi = Math.max(...s);
    return { mean, sd, lo, hi };
  });
  return (
    <div className={styles.card}>
      <div style={{ display: "grid", gap: "var(--space-sm)" }}>
        {series.map((s, k) => {
          const { lo, hi, mean, sd } = stats[k];
          const py = (v: number) =>
            6 + (1 - (v - lo) / (hi - lo || 1)) * (H - 12);
          const d = s
            .map(
              (v, i) =>
                `${i ? "L" : "M"}${px(i).toFixed(1)} ${py(v).toFixed(1)}`,
            )
            .join(" ");
          const dim = sel !== null && sel !== k;
          return (
            <div
              key={k}
              className={styles.row}
              tabIndex={0}
              onMouseEnter={() => setSel(k)}
              onMouseLeave={() => setSel(null)}
              onFocus={() => setSel(k)}
              onBlur={() => setSel(null)}
              style={{
                opacity: dim ? 0.4 : 1,
                transition: "opacity 150ms var(--ease-out)",
              }}
            >
              <div className={styles.rowHead}>
                <span className={styles.rowName}>{NAMES[k]}</span>
                <span className={styles.mono}>
                  mean {mean.toFixed(3)}, spread {sd.toFixed(3)}
                </span>
              </div>
              <div className={styles.chart}>
                <svg
                  viewBox={`0 0 ${W} ${H}`}
                  role="img"
                  aria-label={`${NAMES[k]} over the minute`}
                >
                  <path
                    d={d}
                    fill="none"
                    stroke={k === 0 ? "var(--primary)" : "var(--blue-9)"}
                    strokeWidth="1.25"
                  />
                </svg>
              </div>
            </div>
          );
        })}
      </div>
      <p className={styles.hint}>
        Each line is stretched to fill its own row, so the shapes are comparable
        but the scales are not. The first output swings by more than one unit.
        The other five barely move, between a hundredth and a few hundredths. A
        plain squared-error loss only ever notices the first one.
      </p>
    </div>
  );
}
