import { useState } from "react";
import styles from "./compression.module.css";

const N = 12;
const PALETTE = [
  { name: "sky", color: "var(--blue-6)" },
  { name: "road", color: "var(--gray-8)" },
  { name: "grass", color: "var(--green-6)" },
  { name: "sun", color: "var(--amber-7)" },
];

function startGrid() {
  const g: number[] = [];
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) g.push(r < 5 ? 0 : r < 8 ? 2 : 1);
  g[1 * N + 9] = 3;
  g[1 * N + 10] = 3;
  g[2 * N + 9] = 3;
  g[2 * N + 10] = 3;
  return g;
}

/** Count runs: how many times the colour changes along the reading order, plus one. */
function runs(g: number[]) {
  let n = 1;
  for (let i = 1; i < g.length; i++) if (g[i] !== g[i - 1]) n++;
  return n;
}

export default function PixelPainter() {
  const [grid, setGrid] = useState<number[]>(startGrid);
  const [brush, setBrush] = useState(3);
  const [down, setDown] = useState(false);

  const paint = (i: number) =>
    setGrid((g) =>
      g[i] === brush ? g : g.map((v, k) => (k === i ? brush : v)),
    );

  const total = N * N;
  const r = runs(grid);
  const listCost = total; // one number per pixel
  const runCost = r * 2; // (colour, how many) per run

  return (
    <div className={styles.card}>
      <div className={styles.painterRow}>
        <div
          className={styles.painter}
          style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }}
          onPointerDown={() => setDown(true)}
          onPointerUp={() => setDown(false)}
          onPointerLeave={() => setDown(false)}
        >
          {grid.map((v, i) => (
            <button
              key={i}
              type="button"
              className={styles.painterCell}
              style={{ background: PALETTE[v].color }}
              aria-label={`pixel ${i + 1}, ${PALETTE[v].name}`}
              onPointerDown={() => paint(i)}
              onPointerEnter={() => down && paint(i)}
            />
          ))}
        </div>
        <div className={styles.painterSide}>
          <div className={styles.swatches}>
            {PALETTE.map((p, i) => (
              <button
                key={p.name}
                type="button"
                className={styles.swatch}
                data-on={brush === i ? "" : undefined}
                style={{ background: p.color }}
                onClick={() => setBrush(i)}
                aria-label={`paint with ${p.name}`}
                aria-pressed={brush === i}
              />
            ))}
          </div>
          <div className={styles.painterStats}>
            <div>
              <span className={styles.mono}>{listCost}</span> numbers to list
              every pixel
            </div>
            <div>
              <span className={styles.mono}>{runCost}</span> numbers to list the{" "}
              {r} runs
            </div>
            <div className={styles.painterBig}>
              {runCost < listCost
                ? `${(listCost / runCost).toFixed(1)}× smaller`
                : "no smaller"}
            </div>
          </div>
          <button
            type="button"
            className={styles.button}
            onClick={() => setGrid(startGrid())}
          >
            reset
          </button>
        </div>
      </div>
      <p className={styles.hint}>
        Paint on the picture. A "run" is a stretch of the same colour in a row.
        Big flat areas are cheap. Scribble some noise and watch the saving
        disappear.
      </p>
    </div>
  );
}
