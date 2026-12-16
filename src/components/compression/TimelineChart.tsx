import { useRef, useState } from "react";
import { motion, useSpring } from "motion/react";
import styles from "./compression.module.css";

/** Two per-frame series over the 600 pairs, with a hover crosshair. */
export default function TimelineChart({
  bytes,
  dis,
}: {
  bytes: number[];
  dis: number[];
}) {
  const W = 640;
  const H = 220;
  const PAD = { l: 44, r: 44, t: 12, b: 24 };
  const n = bytes.length;
  const [hover, setHover] = useState<number | null>(null);
  const x = useSpring(0, { stiffness: 300, damping: 35 });
  const svgRef = useRef<SVGSVGElement>(null);

  const bMax = Math.max(...bytes);
  const dMax = Math.max(...dis);
  const px = (i: number) => PAD.l + (i / (n - 1)) * (W - PAD.l - PAD.r);
  const pyB = (v: number) => PAD.t + (1 - v / bMax) * (H - PAD.t - PAD.b);
  const pyD = (v: number) => PAD.t + (1 - v / dMax) * (H - PAD.t - PAD.b);
  const path = (arr: number[], py: (v: number) => number) =>
    arr
      .map((v, i) => `${i ? "L" : "M"}${px(i).toFixed(1)} ${py(v).toFixed(1)}`)
      .join(" ");

  const onMove = (clientX: number) => {
    const el = svgRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const fx = ((clientX - r.left) / r.width) * W;
    const i = Math.round(((fx - PAD.l) / (W - PAD.l - PAD.r)) * (n - 1));
    const idx = Math.min(n - 1, Math.max(0, i));
    setHover(idx);
    x.set(px(idx));
  };

  const i = hover ?? 300;
  return (
    <div className={styles.card}>
      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <i style={{ background: "var(--green-9)" }} />
          bytes per frame, after editing and retraining
        </span>
        <span className={styles.legendItem}>
          <i style={{ background: "var(--blue-9)" }} />
          SegNet pixels that disagree, per frame
        </span>
      </div>
      <div
        className={styles.chart}
        onPointerMove={(e) => onMove(e.clientX)}
        onPointerLeave={() => setHover(null)}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="Bytes and SegNet error per frame across the minute"
        >
          {[0, 0.5, 1].map((f) => (
            <line
              key={f}
              x1={PAD.l}
              x2={W - PAD.r}
              y1={PAD.t + f * (H - PAD.t - PAD.b)}
              y2={PAD.t + f * (H - PAD.t - PAD.b)}
              stroke="var(--border)"
              strokeDasharray="2 4"
            />
          ))}
          <text
            x={PAD.l - 6}
            y={PAD.t + 4}
            textAnchor="end"
            className={styles.chartAxis}
          >
            {Math.round(bMax)} B
          </text>
          <text x={W - PAD.r + 6} y={PAD.t + 4} className={styles.chartAxis}>
            {(dMax * 100).toFixed(1)}%
          </text>
          {[0, 15, 30, 45, 60].map((s) => (
            <text
              key={s}
              x={px((s / 60) * (n - 1))}
              y={H - 6}
              textAnchor="middle"
              className={styles.chartAxis}
            >
              {s}s
            </text>
          ))}
          <path
            d={path(bytes, pyB)}
            fill="none"
            stroke="var(--green-9)"
            strokeWidth="1.5"
          />
          <path
            d={path(dis, pyD)}
            fill="none"
            stroke="var(--blue-9)"
            strokeWidth="1.5"
            opacity="0.9"
          />
          <motion.g style={{ x }} initial={false}>
            <line
              y1={PAD.t}
              y2={H - PAD.b}
              stroke="var(--text-subtle)"
              strokeWidth="1"
              opacity={hover === null ? 0 : 1}
            />
          </motion.g>
          <circle
            cx={px(i)}
            cy={pyB(bytes[i])}
            r="3.5"
            fill="var(--green-9)"
            stroke="var(--surface)"
            strokeWidth="1.5"
          />
          <circle
            cx={px(i)}
            cy={pyD(dis[i])}
            r="3.5"
            fill="var(--blue-9)"
            stroke="var(--surface)"
            strokeWidth="1.5"
          />
        </svg>
      </div>
      <div className={styles.readout}>
        <span className={styles.mono}>
          frame {i + 1} of {n}
        </span>
        <span className={styles.mono}>{bytes[i]} bytes</span>
        <span className={styles.mono}>
          {(dis[i] * 100).toFixed(3)}% disagree
        </span>
      </div>
      <p className={styles.hint}>
        Move across the chart. Frames with more lane markings and passing cars
        cost more bytes and produce more disagreement, and the two lines rise
        and fall together.
      </p>
    </div>
  );
}
