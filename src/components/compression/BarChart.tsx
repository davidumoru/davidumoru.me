import { motion, useReducedMotion, type Transition } from "motion/react";
import styles from "./compression.module.css";

export type Bar = {
  label: string;
  value: number;
  detail?: string;
  highlight?: boolean;
};

const SPRING: Transition = { type: "spring", duration: 0.6, bounce: 0 };

export default function BarChart({
  bars,
  unit,
  format,
  max,
  log,
}: {
  bars: Bar[];
  unit?: string;
  format?: "plain" | "fixed3" | "exp";
  max?: number;
  log?: boolean;
}) {
  const reduce = useReducedMotion() ?? false;
  const fmt = (v: number) =>
    format === "fixed3"
      ? v.toFixed(3)
      : format === "exp"
        ? v.toExponential(1)
        : v.toLocaleString();
  const vals = bars.map((b) => (log ? Math.log10(b.value) : b.value));
  const lo = log ? Math.min(...vals) - 0.3 : 0;
  const hi = max ?? Math.max(...vals);
  const width = (v: number) =>
    `${Math.max(1.5, ((v - lo) / (hi - lo)) * 100)}%`;
  return (
    <div className={styles.card}>
      <div className={styles.rows}>
        {bars.map((b, i) => (
          <div key={b.label} className={styles.row}>
            <div className={styles.rowHead}>
              <span className={styles.rowName}>{b.label}</span>
              <span className={styles.mono}>
                {fmt(b.value)}
                {unit ? ` ${unit}` : ""}
              </span>
            </div>
            <div className={styles.track}>
              <motion.div
                className={styles.segment}
                style={{
                  background: b.highlight ? "var(--primary)" : "var(--blue-9)",
                }}
                initial={reduce ? { width: width(vals[i]) } : { width: "0%" }}
                whileInView={{ width: width(vals[i]) }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ ...SPRING, delay: reduce ? 0 : i * 0.06 }}
              />
            </div>
            {b.detail && <span className={styles.note}>{b.detail}</span>}
          </div>
        ))}
      </div>
      {log && <p className={styles.hint}>Bars are on a log scale.</p>}
    </div>
  );
}
