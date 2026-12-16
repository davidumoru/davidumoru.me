import { useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react";
import styles from "./compression.module.css";

export type ScoreEntry = {
  name: string;
  seg: number; // 100 * segnet distortion
  pose: number; // sqrt(10 * posenet distortion)
  rate: number; // 25 * bytes / 37,545,489
  note?: string;
};

const TERMS = [
  { key: "seg", label: "SegNet mismatch", color: "var(--blue-9)" },
  { key: "pose", label: "PoseNet mismatch", color: "var(--amber-9)" },
  { key: "rate", label: "archive size", color: "var(--green-9)" },
] as const;

const SPRING: Transition = { type: "spring", duration: 0.6, bounce: 0 };
const QUICK: Transition = { type: "spring", duration: 0.3, bounce: 0 };

export default function ScoreBars({
  entries,
  max,
}: {
  entries: ScoreEntry[];
  max?: number;
}) {
  const [active, setActive] = useState<number | null>(null);
  const reduce = useReducedMotion() ?? false;
  const limit =
    max ?? Math.max(...entries.map((e) => e.seg + e.pose + e.rate)) * 1.05;

  return (
    <div className={styles.card}>
      <div className={styles.legend}>
        {TERMS.map((t) => (
          <span key={t.key} className={styles.legendItem}>
            <i style={{ background: t.color }} />
            {t.label}
          </span>
        ))}
      </div>
      <div className={styles.rows}>
        {entries.map((e, i) => {
          const total = e.seg + e.pose + e.rate;
          const on = active === i;
          return (
            <div
              key={e.name}
              className={styles.row}
              onMouseEnter={() => setActive(i)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
              onClick={() => setActive(on ? null : i)}
              tabIndex={0}
            >
              <div className={styles.rowHead}>
                <span className={styles.rowName}>{e.name}</span>
                <span className={styles.mono}>{total.toFixed(3)}</span>
              </div>
              <div className={styles.track}>
                {TERMS.map((t, k) => (
                  <motion.div
                    key={t.key}
                    className={styles.segment}
                    style={{ background: t.color }}
                    initial={
                      reduce
                        ? { width: `${(e[t.key] / limit) * 100}%` }
                        : { width: "0%" }
                    }
                    whileInView={{ width: `${(e[t.key] / limit) * 100}%` }}
                    viewport={{ once: true, amount: 0.2 }}
                    animate={{ opacity: active === null || on ? 1 : 0.5 }}
                    transition={{
                      width: {
                        ...SPRING,
                        delay: reduce ? 0 : i * 0.08 + k * 0.04,
                      },
                      opacity: { duration: 0.15 },
                    }}
                    title={`${t.label}: ${e[t.key].toFixed(3)}`}
                  />
                ))}
              </div>
              <AnimatePresence initial={false}>
                {on && (
                  <motion.div
                    className={styles.rowDetail}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={QUICK}
                  >
                    {TERMS.map((t) => (
                      <span key={t.key} className={styles.mono}>
                        {t.label} {e[t.key].toFixed(3)}
                      </span>
                    ))}
                    {e.note && <span className={styles.note}>{e.note}</span>}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
      <p className={styles.hint}>
        Hover or tap a row to see the three terms. Bars share one scale, so you
        can compare across rows.
      </p>
    </div>
  );
}
