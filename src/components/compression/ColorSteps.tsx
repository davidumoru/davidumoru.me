import { useEffect, useRef, useState } from "react";
import Slider from "./Slider";
import styles from "./compression.module.css";

/** Reduce the number of brightness levels per colour channel and show how many distinct colours remain. */
export default function ColorSteps({ src, alt }: { src: string; alt: string }) {
  const [levels, setLevels] = useState(8);
  const [colors, setColors] = useState<number | null>(null);
  const [fullColors, setFullColors] = useState<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = src;
    image.onload = () => {
      img.current = image;
      draw(levels);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  useEffect(() => {
    draw(levels);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levels]);

  function draw(lv: number) {
    const c = canvas.current;
    const image = img.current;
    if (!c || !image) return;
    const w = 256;
    const h = Math.round((image.height / image.width) * w);
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(image, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h);
    const d = data.data;
    const full = new Set<number>();
    const seen = new Set<number>();
    const step = 255 / (lv - 1);
    for (let i = 0; i < d.length; i += 4) {
      full.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
      for (let k = 0; k < 3; k++)
        d[i + k] = Math.round(Math.round(d[i + k] / step) * step);
      seen.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    }
    ctx.putImageData(data, 0, 0);
    setColors(seen.size);
    if (fullColors === null) setFullColors(full.size);
  }

  return (
    <div className={styles.card}>
      <canvas
        ref={canvas}
        className={styles.canvas}
        role="img"
        aria-label={alt}
      />
      <div style={{ marginBlockStart: "var(--space-md)" }}>
        <Slider
          label="shades per colour channel"
          value={levels}
          min={2}
          max={32}
          onChange={setLevels}
          format={(v) => `${v}`}
        />
      </div>
      <p className={styles.hint}>
        {colors !== null && fullColors !== null
          ? `This small copy uses ${colors.toLocaleString()} different colours now, down from ${fullColors.toLocaleString()}. `
          : ""}
        Fewer shades means more pixels share a colour, and shared colours are
        cheaper to store. Slide down until you can see the steps.
      </p>
    </div>
  );
}
