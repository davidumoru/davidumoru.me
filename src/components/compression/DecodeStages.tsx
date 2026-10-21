import { useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react";
import styles from "./compression.module.css";

// stage of each (row % 4, col % 4) phase, same table the codec uses
const PHASE: number[][] = [
  [0, 4, 2, 4],
  [5, 3, 5, 3],
  [2, 4, 1, 4],
  [5, 3, 5, 3],
];
const COLORS = [
  "var(--tomato-9)",
  "var(--amber-9)",
  "var(--green-9)",
  "var(--blue-9)",
  "var(--purple-9)",
  "var(--cyan-9)",
];
const SHARE = ["1/16", "1/16", "1/8", "1/4", "1/4", "1/4"];
const KB = [44.4, 25.7, 21.5, 50.5, 20.7, 20.9];
const N = 8;
const SPRING: Transition = { type: "spring", duration: 0.35, bounce: 0 };

export default function DecodeStages() {
  const [stage, setStage] = useState(0);
  const [dir, setDir] = useState(1);
  const reduce = useReducedMotion() ?? false;
  const go = (next: number) => {
    setDir(next > stage ? 1 : -1);
    setStage(next);
  };
  return (
    <div className={styles.card}>
      <div
        className={styles.stageGrid}
        role="img"
        aria-label={`Pixels decoded up to stage ${stage + 1}`}
      >
        {Array.from({ length: N * N }, (_, i) => {
          const r = Math.floor(i / N);
          const c = i % N;
          const s = PHASE[r % 4][c % 4];
          const known = s <= stage;
          return (
            <motion.div
              key={i}
              className={styles.stageCell}
              initial={false}
              animate={{
                backgroundColor: known ? COLORS[s] : "var(--surface-hover)",
                opacity: known ? (s === stage ? 1 : 0.55) : 1,
                scale: known && s === stage ? 1 : 0.92,
              }}
              transition={{
                ...SPRING,
                delay: reduce ? 0 : known && s === stage ? (i % N) * 0.01 : 0,
              }}
            />
          );
        })}
      </div>
      <div className={styles.stageControls}>
        <button
          type="button"
          className={styles.button}
          onClick={() => go(Math.max(0, stage - 1))}
          disabled={stage === 0}
        >
          previous
        </button>
        <div className={styles.stageLabel} aria-live="polite">
          <AnimatePresence initial={false} mode="popLayout" custom={dir}>
            <motion.span
              key={stage}
              className={styles.mono}
              custom={dir}
              initial={{ opacity: 0, y: 8 * dir }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 * dir }}
              transition={reduce ? { duration: 0 } : SPRING}
            >
              stage {stage + 1} of 6, {SHARE[stage]} of the pixels, {KB[stage]}{" "}
              KB
            </motion.span>
          </AnimatePresence>
        </div>
        <button
          type="button"
          className={styles.button}
          onClick={() => go(Math.min(5, stage + 1))}
          disabled={stage === 5}
        >
          next
        </button>
      </div>
      <p className={styles.hint}>
        Every pixel of a stage is predicted at once from the two previous frames
        plus the pixels already decoded in earlier stages. The bright cells are
        the current stage; the dim ones are already known. Six network passes
        decode a whole frame, instead of 196,608 sequential steps.
      </p>
    </div>
  );
}
