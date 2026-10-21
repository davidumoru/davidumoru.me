import { useRef, useState } from "react";
import { motion, useMotionTemplate, useMotionValue } from "motion/react";
import Slider from "./Slider";
import styles from "./compression.module.css";

export default function CompareSlider({
  before,
  after,
  beforeLabel,
  afterLabel,
  alt,
}: {
  before: string;
  after: string;
  beforeLabel: string;
  afterLabel: string;
  alt: string;
}) {
  // the handle tracks the pointer 1:1, so a motion value (no re-render per move) is the right tool
  const pos = useMotionValue(50);
  const width = useMotionTemplate`${pos}%`;
  const [range, setRange] = useState(50);
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const update = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const p = Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100));
    pos.set(p);
    setRange(Math.round(p));
  };

  return (
    <div className={styles.compare}>
      <div
        ref={ref}
        className={styles.compareStage}
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
          update(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && update(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <img src={after} alt={alt} draggable={false} />
        <motion.div className={styles.compareBefore} style={{ width }}>
          <img src={before} alt="" draggable={false} />
        </motion.div>
        <motion.div className={styles.compareHandle} style={{ left: width }}>
          <span className={styles.compareKnob} aria-hidden="true">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />
            </svg>
          </span>
        </motion.div>
        <span className={styles.compareTag} style={{ left: "var(--space-sm)" }}>
          {beforeLabel}
        </span>
        <span
          className={styles.compareTag}
          style={{ right: "var(--space-sm)" }}
        >
          {afterLabel}
        </span>
      </div>
      <Slider
        value={range}
        min={0}
        max={100}
        onChange={(v) => {
          setRange(v);
          pos.set(v);
        }}
        ariaLabel={`Reveal ${beforeLabel} over ${afterLabel}`}
      />
    </div>
  );
}
