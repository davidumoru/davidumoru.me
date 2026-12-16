import { useEffect, useState } from "react";
import { motion, useSpring, useTransform, type Transition } from "motion/react";
import Slider from "./Slider";
import styles from "./compression.module.css";

const ORIGINAL_BYTES = 37_545_489;
const SPRING: Transition = { type: "spring", duration: 0.4, bounce: 0 };

function AnimatedNumber({
  value,
  digits = 3,
}: {
  value: number;
  digits?: number;
}) {
  const spring = useSpring(value, { stiffness: 220, damping: 30 });
  const text = useTransform(spring, (v) => v.toFixed(digits));
  useEffect(() => {
    spring.set(value);
  }, [value, spring]);
  return <motion.span className={styles.num}>{text}</motion.span>;
}

export default function ScoreCalculator() {
  // sliders work in log space so the interesting range is reachable
  const [segLog, setSegLog] = useState(Math.log10(0.00115));
  const [poseLog, setPoseLog] = useState(Math.log10(1.68e-4));
  const [kb, setKb] = useState(323);

  const seg = 10 ** segLog;
  const pose = 10 ** poseLog;
  const bytes = kb * 1024;
  const tSeg = 100 * seg;
  const tPose = Math.sqrt(10 * pose);
  const tRate = (25 * bytes) / ORIGINAL_BYTES;
  const score = tSeg + tPose + tRate;
  const total = Math.max(score, 1e-9);

  return (
    <div className={styles.card}>
      <div className={styles.sliders}>
        <Slider
          label="SegNet pixels that disagree"
          value={segLog}
          min={-5}
          max={-1.5}
          step={0.01}
          onChange={setSegLog}
          format={(v) => `${(10 ** v * 100).toFixed(3)}%`}
        />
        <Slider
          label="PoseNet mean squared error"
          value={poseLog}
          min={-6}
          max={-1}
          step={0.01}
          onChange={setPoseLog}
          format={(v) => (10 ** v).toExponential(1)}
        />
        <Slider
          label="archive size"
          value={kb}
          min={50}
          max={2500}
          step={5}
          onChange={setKb}
          format={(v) => `${v} KB`}
        />
      </div>
      <div className={styles.formula}>
        <span className={styles.mono}>
          100 × {seg.toFixed(5)} + √(10 × {pose.toExponential(1)}) + 25 ×{" "}
          {(bytes / ORIGINAL_BYTES).toFixed(5)}
        </span>
      </div>
      <div
        className={styles.track}
        style={{ marginBlockStart: "var(--space-sm)" }}
      >
        {[
          [tSeg, "var(--blue-9)", "SegNet"],
          [tPose, "var(--amber-9)", "PoseNet"],
          [tRate, "var(--green-9)", "size"],
        ].map(([v, c, l]) => (
          <motion.div
            key={l as string}
            className={styles.segment}
            style={{ background: c as string }}
            animate={{ width: `${((v as number) / total) * 100}%` }}
            transition={SPRING}
            title={`${l} term ${(v as number).toFixed(3)}`}
          />
        ))}
      </div>
      <div className={styles.scoreLine}>
        <span className={styles.mono}>
          seg <AnimatedNumber value={tSeg} />
        </span>
        <span className={styles.mono}>
          pose <AnimatedNumber value={tPose} />
        </span>
        <span className={styles.mono}>
          size <AnimatedNumber value={tRate} />
        </span>
        <span className={styles.scoreBig}>
          <AnimatedNumber value={score} />
        </span>
      </div>
      <p className={styles.hint}>
        The sliders start at my final numbers. The leaderboard top is 0.136 and
        the ffmpeg baseline is 4.39. Drag to see which term you would have to
        fix first.
      </p>
    </div>
  );
}
