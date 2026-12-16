import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  type AnimationPlaybackControls,
} from "motion/react";
import styles from "./TimeScrubber.module.css";

const MAX = 23 * 60 + 55;
const PX = 2.4;
const STEP = 5;
const START = 9 * 60 + 30;
const STRETCH = 40;
const FAST = 90;
const SAMPLE_MS = 100;

const TICKS = Array.from({ length: MAX / STEP + 1 }, (_, i) => i * STEP);
const HOURS = TICKS.filter((m) => m % 60 === 0);
const BASE = TICKS.map((m) => (m % 60 === 0 ? 1 : m % 30 === 0 ? 0.7 : 0.45));
const BEND = (80 * Math.PI) / 180;

const clamp = (m: number) => Math.min(MAX, Math.max(0, m));
const snap = (m: number) => clamp(Math.round(m / STEP) * STEP);

function rubber(m: number) {
  const over = m < 0 ? m : m > MAX ? m - MAX : 0;
  if (!over) return m;
  const eased = (1 - 1 / ((Math.abs(over) * 0.6) / STRETCH + 1)) * STRETCH;
  return (m < 0 ? 0 : MAX) + Math.sign(over) * eased;
}

function format(m: number) {
  const h24 = Math.floor(m / 60);
  return {
    clock: `${h24 % 12 || 12}:${String(m % 60).padStart(2, "0")}`,
    period: h24 < 12 ? "AM" : "PM",
  };
}

function Roll({
  text,
  dir,
  reduce,
  blur,
  className,
}: {
  text: string;
  dir: number;
  reduce: boolean;
  blur: number;
  className?: string;
}) {
  const seen = useRef<Record<number, { ch: string; n: number }>>({});
  const chars = text.split("").map((ch, i) => {
    const slot = text.length - i;
    const prev = seen.current[slot];
    const n = !prev ? 0 : prev.ch === ch ? prev.n : prev.n + 1;
    seen.current[slot] = { ch, n };
    return { ch, slot, n };
  });

  return (
    <span className={className} aria-hidden="true">
      {chars.map(({ ch, slot, n }) => (
        <span key={slot} className={styles.slot}>
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.span
              key={n}
              custom={dir}
              className={styles.char}
              variants={{
                enter: (d: number) => ({
                  y: reduce ? 0 : `${d * 70}%`,
                  opacity: 0,
                  filter: reduce ? "blur(0px)" : `blur(${blur}px)`,
                }),
                center: { y: "0%", opacity: 1, filter: "blur(0px)" },
                exit: (d: number) => ({
                  y: reduce ? 0 : `${d * -70}%`,
                  opacity: 0,
                  filter: reduce ? "blur(0px)" : `blur(${blur}px)`,
                }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={
                reduce
                  ? { duration: 0 }
                  : { type: "spring", duration: 0.3, bounce: 0 }
              }
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export default function TimeScrubber() {
  const reduce = useReducedMotion() ?? false;
  const minutes = useMotionValue(START);
  const ruler = useRef<HTMLDivElement>(null);
  const ticks = useRef<(HTMLSpanElement | null)[]>([]);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const radius = useRef(180);
  const shown = useRef<Set<HTMLSpanElement>>(new Set());
  const [value, setValue] = useState(START);
  const [dir, setDir] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [fast, setFast] = useState(false);
  const [rested, setRested] = useState(0);
  const last = useRef(START);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const target = useRef<number | null>(null);
  const drag = useRef<{
    x: number;
    m: number;
    samples: { t: number; m: number }[];
  } | null>(null);
  const wheelEnd = useRef(0);

  useMotionValueEvent(minutes, "change", (m) => {
    setFast(Math.abs(minutes.getVelocity()) > FAST);
    const snapped = snap(m);
    if (snapped === last.current) return;
    setDir(snapped > last.current ? 1 : -1);
    last.current = snapped;
    setValue(snapped);
  });

  useMotionValueEvent(minutes, "animationComplete", () => setFast(false));

  useEffect(() => () => window.clearTimeout(wheelEnd.current), []);

  const bend = (m: number) => {
    const r = radius.current;
    const reach = (r * (Math.PI / 2)) / PX;
    const next = new Set<HTMLSpanElement>();
    const place = (
      el: HTMLSpanElement | null,
      at: number,
      style: (x: number, c: number, d: number) => [string, number],
    ) => {
      if (!el) return;
      const u = (at - m) * PX;
      const t = u / r;
      if (Math.abs(t) > Math.PI / 2) return;
      const [transform, opacity] = style(
        r * Math.sin(t),
        Math.cos(t),
        Math.abs(u),
      );
      el.style.transform = transform;
      el.style.opacity = String(opacity);
      next.add(el);
    };
    const from = Math.max(0, Math.floor((m - reach) / STEP));
    const to = Math.min(TICKS.length - 1, Math.ceil((m + reach) / STEP));
    for (let i = from; i <= to; i++) {
      place(ticks.current[i], TICKS[i], (x, c) => [
        `translateX(${x.toFixed(2)}px) scaleY(${(0.5 + 0.5 * c).toFixed(3)})`,
        BASE[i] * c * c,
      ]);
    }
    HOURS.forEach((h, i) =>
      place(labels.current[i], h, (x, c, d) => [
        `translateX(${x.toFixed(2)}px) translateX(-50%) scaleX(${c.toFixed(3)})`,
        c * c * c * (0.4 + 0.6 * Math.max(0, 1 - d / 110)),
      ]),
    );
    shown.current.forEach((el) => {
      if (!next.has(el)) el.style.opacity = "0";
    });
    shown.current = next;
  };

  useLayoutEffect(() => {
    const el = ruler.current;
    if (!el) return;
    const measure = () => {
      radius.current = el.clientWidth / 2 / Math.sin(BEND);
      bend(minutes.get());
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useMotionValueEvent(minutes, "change", bend);

  const settle = (goal: number, velocity = 0, stiff = false) => {
    anim.current?.stop();
    target.current = snap(goal);
    anim.current = animate(minutes, target.current, {
      type: "spring",
      velocity: reduce ? 0 : velocity,
      stiffness: reduce ? 1000 : stiff ? 420 : 140,
      damping: reduce ? 100 : stiff ? 40 : 26,
      restDelta: 0.01,
      onComplete: () => setRested((n) => n + 1),
    });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    anim.current?.stop();
    target.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    const m = minutes.get();
    drag.current = { x: e.clientX, m, samples: [{ t: e.timeStamp, m }] };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const m = rubber(d.m - (e.clientX - d.x) / PX);
    d.samples.push({ t: e.timeStamp, m });
    while (d.samples.length > 2 && e.timeStamp - d.samples[0].t > SAMPLE_MS) {
      d.samples.shift();
    }
    minutes.set(m);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (!d) return;
    const first = d.samples[0];
    const latest = d.samples[d.samples.length - 1];
    const span = latest.t - first.t;
    const idle = e.timeStamp - latest.t > 80;
    const v = idle || span <= 0 ? 0 : ((latest.m - first.m) / span) * 1000;
    const m = minutes.get();
    const inside = m >= 0 && m <= MAX;
    const fling = reduce || !inside || Math.abs(v) < 20 ? 0 : v * 0.25;
    settle(m + fling, inside ? v : 0);
  };

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    anim.current?.stop();
    target.current = null;
    minutes.set(clamp(minutes.get() + e.deltaX / PX));
    window.clearTimeout(wheelEnd.current);
    wheelEnd.current = window.setTimeout(() => settle(minutes.get()), 120);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 60 : STEP;
    const map: Record<string, number> = {
      ArrowRight: step,
      ArrowUp: step,
      ArrowLeft: -step,
      ArrowDown: -step,
      PageUp: 60,
      PageDown: -60,
    };
    const jump = (m: number) => {
      e.preventDefault();
      settle(m, minutes.getVelocity(), true);
    };
    if (e.key === "Home") return jump(0);
    if (e.key === "End") return jump(MAX);
    if (!(e.key in map)) return;
    jump((target.current ?? snap(minutes.get())) + map[e.key]);
  };

  const { clock, period } = format(value);

  return (
    <div className={styles.root}>
      <div className={styles.card}>
        <p className={styles.time}>
          <Roll
            text={clock}
            dir={dir}
            reduce={reduce || fast}
            blur={2.5}
            className={styles.clock}
          />
          <Roll
            text={period}
            dir={dir}
            reduce={reduce || fast}
            blur={1}
            className={styles.period}
          />
        </p>
        <div
          ref={ruler}
          className={styles.ruler}
          role="slider"
          tabIndex={0}
          aria-label="Time"
          aria-valuemin={0}
          aria-valuemax={MAX}
          aria-valuenow={value}
          aria-valuetext={`${clock} ${period}`}
          data-dragging={dragging || undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onWheel={onWheel}
          onKeyDown={onKeyDown}
        >
          <div className={styles.strip} aria-hidden="true">
            {TICKS.map((m, i) => (
              <span
                key={m}
                ref={(el) => {
                  ticks.current[i] = el;
                }}
                className={styles.tick}
                data-size={
                  m % 60 === 0 ? "hour" : m % 30 === 0 ? "half" : undefined
                }
              />
            ))}
            {HOURS.map((m, i) => {
              const h24 = Math.floor(m / 60);
              return (
                <span
                  key={m}
                  ref={(el) => {
                    labels.current[i] = el;
                  }}
                  className={styles.label}
                >
                  {h24 % 12 || 12} {h24 < 12 ? "AM" : "PM"}
                </span>
              );
            })}
          </div>
          <motion.span
            className={styles.needle}
            aria-hidden="true"
            animate={{ scaleY: dragging ? 1.1 : 1 }}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", stiffness: 500, damping: 28 }
            }
          >
            <span
              key={rested}
              className={styles.detent}
              data-tick={rested > 0 || undefined}
            />
          </motion.span>
        </div>
      </div>
    </div>
  );
}
