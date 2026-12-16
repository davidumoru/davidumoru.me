import { useState } from "react";
import { AnimatePresence, motion, type Transition } from "motion/react";
import Slider from "./Slider";
import styles from "./compression.module.css";

const SPRING: Transition = { type: "spring", duration: 0.3, bounce: 0 };

/** How confident the model is in the right answer, and what that costs in bits. */
export default function BitsFromProbability() {
  const [p, setP] = useState(0.9);
  const bits = -Math.log2(p);
  const whole = Math.floor(bits);
  const frac = bits - whole;
  const shown = Math.min(whole, 14);

  return (
    <div className={styles.card}>
      <Slider
        label="how likely the model thinks the right class is"
        value={p}
        min={0.01}
        max={0.999}
        step={0.001}
        onChange={setP}
        format={(v) => `${(v * 100).toFixed(1)}%`}
      />
      <div className={styles.coins} aria-hidden="true">
        <AnimatePresence initial={false}>
          {Array.from({ length: shown }, (_, k) => (
            <motion.span
              key={k}
              className={styles.coin}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={SPRING}
            />
          ))}
        </AnimatePresence>
        <motion.span
          className={`${styles.coin} ${styles.coinPartial}`}
          animate={{ scaleX: frac, opacity: frac > 0.02 ? 1 : 0 }}
          style={{ transformOrigin: "left center" }}
          transition={SPRING}
        />
        {whole > 14 && <span className={styles.mono}>…</span>}
      </div>
      <div className={styles.readout}>
        <span className={styles.mono}>
          cost = log2(1 / {p.toFixed(3)}) = {bits.toFixed(2)} bits
        </span>
      </div>
      <p className={styles.hint}>
        A range coder charges log2 of one over the probability for each symbol.
        A pixel the model is 99.9% sure about costs a hundredth of a bit. A
        pixel it gets badly wrong, with the true class at 1%, costs nearly seven
        bits. Almost all of the 224 KB goes on the few pixels near a moving
        boundary where the model is unsure.
      </p>
    </div>
  );
}
