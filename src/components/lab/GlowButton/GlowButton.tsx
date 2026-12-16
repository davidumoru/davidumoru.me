import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import styles from "./GlowButton.module.css";

const DRIFT = 24;
const BURST = 720;
const DECAY = 2.2;

export default function GlowButton() {
  const ref = useRef<HTMLButtonElement>(null);
  const energy = useRef(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;

    let angle = 200;
    let last = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      energy.current *= Math.exp(-DECAY * dt);
      angle = (angle + (DRIFT + BURST * energy.current) * dt) % 360;
      el.style.setProperty("--angle", `${angle}deg`);
      el.style.setProperty("--energy", energy.current.toFixed(3));
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduce]);

  const burst = () => {
    energy.current = 1;
  };

  const flare = () => {
    energy.current = 1.6;
  };

  return (
    <div className={styles.root}>
      <button
        ref={ref}
        type="button"
        className={styles.button}
        onPointerEnter={burst}
        onFocus={burst}
        onClick={flare}
      >
        <span className={styles.glow} aria-hidden="true" />
        <span className={styles.label}>Start a new project</span>
        <span className={styles.ring} aria-hidden="true" />
      </button>
    </div>
  );
}
