import { useEffect, useRef, useState } from "react";
import styles from "./compression.module.css";

const CLASSES = [
  { name: "road", rgb: [70, 70, 78] },
  { name: "lane lines", rgb: [255, 92, 60] },
  { name: "sky and far away", rgb: [110, 150, 220] },
  { name: "vehicles", rgb: [250, 200, 60] },
  { name: "our own hood", rgb: [60, 180, 110] },
];

/** Overlay the class map on the real frame; hover a class to see only its pixels. */
export default function LabelLayers({
  photo,
  map,
  alt,
}: {
  photo: string;
  map: string;
  alt: string;
}) {
  const [only, setOnly] = useState<number | null>(null);
  const [share, setShare] = useState<number[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const imgs = useRef<{ photo?: HTMLImageElement; map?: HTMLImageElement }>({});

  useEffect(() => {
    let left = 2;
    const load = (src: string, key: "photo" | "map") => {
      const im = new Image();
      im.crossOrigin = "anonymous";
      im.src = src;
      im.onload = () => {
        imgs.current[key] = im;
        if (--left === 0) draw(null, true);
      };
    };
    load(photo, "photo");
    load(map, "map");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [photo, map]);

  useEffect(() => {
    draw(only, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [only]);

  function classOf(r: number, g: number, b: number) {
    let best = 0;
    let bd = 1e9;
    CLASSES.forEach((c, k) => {
      const d = (c.rgb[0] - r) ** 2 + (c.rgb[1] - g) ** 2 + (c.rgb[2] - b) ** 2;
      if (d < bd) {
        bd = d;
        best = k;
      }
    });
    return best;
  }

  function draw(sel: number | null, first: boolean) {
    const c = canvas.current;
    const { photo: p, map: m } = imgs.current;
    if (!c || !p || !m) return;
    const w = 512;
    const h = 384;
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(p, 0, 0, w, h);
    const base = ctx.getImageData(0, 0, w, h);
    const off = document.createElement("canvas");
    off.width = w;
    off.height = h;
    const octx = off.getContext("2d");
    if (!octx) return;
    octx.drawImage(m, 0, 0, w, h);
    const lab = octx.getImageData(0, 0, w, h).data;
    const d = base.data;
    const counts = new Array(CLASSES.length).fill(0);
    for (let i = 0; i < d.length; i += 4) {
      const k = classOf(lab[i], lab[i + 1], lab[i + 2]);
      counts[k]++;
      const col = CLASSES[k].rgb;
      const a = sel === null ? 0.45 : sel === k ? 0.85 : 0;
      d[i] = d[i] * (1 - a) + col[0] * a;
      d[i + 1] = d[i + 1] * (1 - a) + col[1] * a;
      d[i + 2] = d[i + 2] * (1 - a) + col[2] * a;
      if (sel !== null && sel !== k) {
        d[i] *= 0.35;
        d[i + 1] *= 0.35;
        d[i + 2] *= 0.35;
      }
    }
    ctx.putImageData(base, 0, 0);
    if (first) setShare(counts.map((n) => n / (w * h)));
  }

  return (
    <div className={styles.card}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        role="img"
        aria-label={alt}
      />
      <div className={styles.layerLegend}>
        {CLASSES.map((c, k) => (
          <button
            key={c.name}
            type="button"
            className={styles.layerChip}
            data-dim={only !== null && only !== k ? "" : undefined}
            onMouseEnter={() => setOnly(k)}
            onMouseLeave={() => setOnly(null)}
            onFocus={() => setOnly(k)}
            onBlur={() => setOnly(null)}
            onClick={() => setOnly(only === k ? null : k)}
          >
            <i style={{ background: `rgb(${c.rgb.join(",")})` }} />
            {c.name}
            {share[k] !== undefined && (
              <span className={styles.mono}>
                {(share[k] * 100).toFixed(1)}%
              </span>
            )}
          </button>
        ))}
      </div>
      <p className={styles.hint}>
        The five labels SegNet assigns, painted over the real frame. Hover or
        tap a label to isolate it. The percentages are that label's share of
        this frame.
      </p>
    </div>
  );
}
