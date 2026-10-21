import { useState } from "react";
import Slider from "./Slider";
import styles from "./compression.module.css";

const SRC = 1164; // camera width
const DST = 512; // judge width

/** PyTorch bilinear, align_corners=False: where does judge pixel j sample from? */
function support(j: number) {
  const scale = SRC / DST;
  const src = Math.max((j + 0.5) * scale - 0.5, 0);
  const i0 = Math.floor(src);
  const lam = src - i0;
  return { src, i0, i1: Math.min(i0 + 1, SRC - 1), w0: 1 - lam, w1: lam };
}

export default function ExactGrid() {
  const [j, setJ] = useState(200);
  const s = support(j);
  const prev = support(Math.max(j - 1, 0));
  const next = support(Math.min(j + 1, DST - 1));
  // window of source pixels to draw
  const start = Math.max(s.i0 - 6, 0);
  const cells = Array.from({ length: 14 }, (_, k) => start + k);
  const pinned = new Set([prev.i0, prev.i1, s.i0, s.i1, next.i0, next.i1]);

  return (
    <div className={styles.card}>
      <Slider
        label="judge pixel column"
        value={j}
        min={0}
        max={DST - 1}
        onChange={setJ}
        format={(v) => `${v} of 512`}
      />
      <div className={styles.gridStrip} aria-hidden="true">
        {cells.map((c) => {
          const mine = c === s.i0 || c === s.i1;
          const other = pinned.has(c) && !mine;
          return (
            <div
              key={c}
              className={styles.gridCell}
              data-mine={mine ? "" : undefined}
              data-other={other ? "" : undefined}
            >
              <span className={styles.mono}>{c}</span>
            </div>
          );
        })}
      </div>
      <p className={styles.hint}>
        Judge column {j} samples camera columns{" "}
        <span className={styles.mono}>{s.i0}</span> and{" "}
        <span className={styles.mono}>{s.i1}</span> with weights{" "}
        <span className={styles.mono}>{s.w0.toFixed(3)}</span> and{" "}
        <span className={styles.mono}>{s.w1.toFixed(3)}</span>. Its neighbours
        use the lighter cells. Camera columns in between belong to nobody, so
        the decoder can put anything there. When both sampled pixels hold the
        same value, the weighted average is that value exactly.
      </p>
    </div>
  );
}
