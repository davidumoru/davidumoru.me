import { useEffect, useRef, useState } from "react";
import Slider from "./Slider";
import styles from "./compression.module.css";

/** Two consecutive frames side by side in one image; show only what changed between them. */
export default function FrameChange({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const [threshold, setThreshold] = useState(24);
  const [changed, setChanged] = useState<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.src = src;
    image.onload = () => {
      img.current = image;
      draw(threshold);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  useEffect(() => {
    draw(threshold);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threshold]);

  function draw(t: number) {
    const c = canvas.current;
    const image = img.current;
    if (!c || !image) return;
    // the source image is two frames side by side with an 8 px gap
    const fw = Math.floor((image.width - 8) / 2);
    const w = 256;
    const h = Math.round((image.height / fw) * w);
    const off = document.createElement("canvas");
    off.width = w * 2;
    off.height = h;
    const octx = off.getContext("2d");
    if (!octx) return;
    octx.drawImage(image, 0, 0, fw, image.height, 0, 0, w, h);
    octx.drawImage(image, fw + 8, 0, fw, image.height, w, 0, w, h);
    const a = octx.getImageData(0, 0, w, h).data;
    const b = octx.getImageData(w, 0, w, h).data;
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const out = ctx.createImageData(w, h);
    let n = 0;
    for (let i = 0; i < a.length; i += 4) {
      const diff =
        Math.abs(a[i] - b[i]) +
        Math.abs(a[i + 1] - b[i + 1]) +
        Math.abs(a[i + 2] - b[i + 2]);
      const moved = diff > t * 3;
      if (moved) n++;
      out.data[i] = moved ? b[i] : 20;
      out.data[i + 1] = moved ? b[i + 1] : 20;
      out.data[i + 2] = moved ? b[i + 2] : 24;
      out.data[i + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
    setChanged(n / (w * h));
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
          label='how different counts as "changed"'
          value={threshold}
          min={4}
          max={80}
          onChange={setThreshold}
          format={(v) => `${v}`}
        />
      </div>
      <p className={styles.hint}>
        {changed !== null
          ? `Only ${(changed * 100).toFixed(1)}% of the pixels changed between these two frames at this setting. `
          : ""}
        Everything dark stayed the same, so a video file only needs to describe
        the bright parts and say "keep the rest".
      </p>
    </div>
  );
}
