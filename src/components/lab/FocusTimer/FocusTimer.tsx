import {
  forwardRef,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type AnimationPlaybackControls,
} from "motion/react";
import { play } from "../../../utils/sound";
import styles from "./FocusTimer.module.css";

type Status = "idle" | "winding" | "running" | "paused" | "done";

const MAX = 60;
const SPEED = 30;
const STRETCH = 3;
const INNER = 66;
const OUTER = 96;
const EASE = [0.23, 1, 0.32, 1] as const;

const PAUSE =
  "M5 3.5h1.75a.5.5 0 01.5.5v8a.5.5 0 01-.5.5H5a.5.5 0 01-.5-.5V4a.5.5 0 01.5-.5zM9.25 3.5H11a.5.5 0 01.5.5v8a.5.5 0 01-.5.5H9.25a.5.5 0 01-.5-.5V4a.5.5 0 01.5-.5z";
const PLAY =
  "M5.5 3.6v8.8a.6.6 0 00.92.5l6.6-4.4a.6.6 0 000-1l-6.6-4.4a.6.6 0 00-.92.5z";

const TICKS = Array.from({ length: MAX }, (_, i) => i);
const NUMERALS = [0, 15, 30, 45];

const clamp = (m: number) => Math.min(MAX, Math.max(0, m));

function rubber(m: number) {
  const over = m < 0 ? m : m > MAX ? m - MAX : 0;
  if (!over) return m;
  const eased = (1 - 1 / ((Math.abs(over) * 0.5) / STRETCH + 1)) * STRETCH;
  return (m < 0 ? 0 : MAX) + Math.sign(over) * eased;
}

function detent(m: number) {
  const base = Math.round(m);
  const frac = m - base;
  let v = base + Math.sign(frac) * Math.pow(Math.abs(frac) * 2, 1.8) * 0.5;
  const five = Math.round(m / 5) * 5;
  const dist = Math.abs(m - five);
  if (dist < 0.9) v += (five - v) * Math.pow(1 - dist / 0.9, 2) * 0.7;
  return v;
}

function point(r: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  return `${100 + Math.sin(a) * r} ${100 - Math.cos(a) * r}`;
}

function sector(m: number) {
  const deg = (clamp(m) / MAX) * 360;
  if (deg <= 0.01) return "";
  if (deg >= 359.99) {
    return `M100 ${100 - OUTER}A${OUTER} ${OUTER} 0 1 1 99.99 ${100 - OUTER}ZM100 ${100 - INNER}A${INNER} ${INNER} 0 1 0 100.01 ${100 - INNER}Z`;
  }
  const large = deg > 180 ? 1 : 0;
  return [
    `M${point(OUTER, 0)}`,
    `A${OUTER} ${OUTER} 0 ${large} 1 ${point(OUTER, deg)}`,
    `L${point(INNER, deg)}`,
    `A${INNER} ${INNER} 0 ${large} 0 ${point(INNER, 0)}`,
    "Z",
  ].join("");
}

function format(seconds: number) {
  const s = Math.max(0, seconds);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function Roll({
  text,
  dir,
  reduce,
  still,
}: {
  text: string;
  dir: number;
  reduce: boolean;
  still: boolean;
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
    <span className={styles.clock} aria-hidden="true">
      {chars.map(({ ch, slot, n }) =>
        still && slot <= 2 ? (
          <span key={slot} className={styles.slot}>
            {ch}
          </span>
        ) : (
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
                    filter: reduce ? "blur(0px)" : "blur(4px)",
                  }),
                  center: { y: "0%", opacity: 1, filter: "blur(0px)" },
                  exit: (d: number) => ({
                    y: reduce ? 0 : `${d * -70}%`,
                    opacity: 0,
                    filter: reduce ? "blur(0px)" : "blur(4px)",
                  }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={
                  reduce
                    ? { duration: 0 }
                    : { type: "spring", duration: 0.35, bounce: 0 }
                }
              >
                {ch}
              </motion.span>
            </AnimatePresence>
          </span>
        ),
      )}
    </span>
  );
}

const LABELS: Record<Status, string> = {
  idle: "Wind to start",
  winding: "Release to start",
  running: "Focus",
  paused: "Paused",
  done: "Done",
};

const Toggle = forwardRef<
  HTMLButtonElement,
  { running: boolean; reduce: boolean; onClick: () => void }
>(function Toggle({ running, reduce, onClick }, ref) {
  const content = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState<number | "auto">("auto");

  useLayoutEffect(() => {
    if (content.current) setWidth(content.current.offsetWidth);
  }, [running]);

  return (
    <motion.button
      ref={ref}
      type="button"
      className={styles.button}
      onClick={onClick}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1, width }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
      transition={{
        duration: 0.18,
        ease: EASE,
        width: reduce
          ? { duration: 0 }
          : { type: "spring", stiffness: 520, damping: 42 },
      }}
    >
      <span ref={content} className={styles.content}>
        <span className={styles.iconSlot}>
          <AnimatePresence initial={false}>
            <motion.svg
              key={running ? "pause" : "play"}
              className={styles.icon}
              viewBox="0 0 16 16"
              aria-hidden="true"
              initial={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.5, filter: "blur(2px)" }
              }
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.5, filter: "blur(2px)" }
              }
              transition={{ duration: reduce ? 0 : 0.18 }}
            >
              <path d={running ? PAUSE : PLAY} fill="currentColor" />
            </motion.svg>
          </AnimatePresence>
        </span>
        <span className={styles.labelSlot}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={running ? "pause" : "resume"}
              className={styles.label}
              initial={{ opacity: 0, filter: "blur(2px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={{
                opacity: 0,
                filter: "blur(2px)",
                transition: { duration: reduce ? 0 : 0.1 },
              }}
              transition={{ duration: reduce ? 0 : 0.18 }}
            >
              {running ? "Pause" : "Resume"}
            </motion.span>
          </AnimatePresence>
        </span>
      </span>
    </motion.button>
  );
});

export default function FocusTimer() {
  const reduce = useReducedMotion() ?? false;
  const minutes = useMotionValue(0);
  const rotate = useTransform(minutes, (m) => (m / MAX) * 360);
  const d = useTransform(minutes, sector);

  const [status, setStatus] = useState<Status>("idle");
  const [text, setText] = useState("00:00");
  const [dir, setDir] = useState(1);
  const [pulse, setPulse] = useState(0);
  const statusRef = useRef<Status>("idle");
  const last = useRef("00:00");
  const dial = useRef<HTMLDivElement>(null);
  const anim = useRef<AnimationPlaybackControls | null>(null);
  const doneTimer = useRef(0);
  const notch = useRef(0);
  const lastTick = useRef(0);
  const drag = useRef<{
    angle: number;
    raw: number;
    t: number;
    v: number;
  } | null>(null);

  const go = (s: Status) => {
    statusRef.current = s;
    setStatus(s);
  };

  const read = (m: number) => {
    const s = statusRef.current;
    if (s === "running" || s === "paused") return format(Math.ceil(m * 60));
    return format(Math.round(clamp(m)) * 60);
  };

  useMotionValueEvent(minutes, "change", (m) => {
    const s = statusRef.current;
    const ticking = s === "running";
    const whole = Math.max(
      0,
      Math.min(MAX, ticking ? Math.ceil(m) : Math.round(m)),
    );
    if (whole !== notch.current) {
      notch.current = whole;
      const now = performance.now();
      if (now - lastTick.current > 30) {
        lastTick.current = now;
        if (ticking) play("key-press", { volume: 0.6 });
        else if (s === "winding" || s === "idle")
          play(whole % 5 === 0 ? "click" : "tap");
      }
    }
    const next = read(m);
    if (next === last.current) return;
    setDir(next > last.current ? 1 : -1);
    last.current = next;
    setText(next);
  });

  useEffect(
    () => () => {
      anim.current?.stop();
      window.clearTimeout(doneTimer.current);
    },
    [],
  );

  const sync = () => {
    const next = read(minutes.get());
    last.current = next;
    setText(next);
  };

  const finish = () => {
    go("done");
    play("success");
    setPulse((p) => p + 1);
    doneTimer.current = window.setTimeout(() => {
      go("idle");
      sync();
    }, 1800);
  };

  const run = () => {
    anim.current?.stop();
    const from = minutes.get();
    if (from <= 0) return go("idle");
    if (statusRef.current !== "paused") play("select");
    go("running");
    anim.current = animate(minutes, 0, {
      duration: (from * 60) / SPEED,
      ease: "linear",
      onComplete: finish,
    });
  };

  const pause = () => {
    anim.current?.stop();
    go("paused");
  };

  const settle = (goal: number, velocity: number) => {
    anim.current?.stop();
    const target = Math.round(clamp(goal));
    anim.current = animate(minutes, target, {
      type: "spring",
      velocity: reduce ? 0 : velocity,
      stiffness: reduce ? 1000 : 260,
      damping: reduce ? 100 : 24,
      restDelta: 0.001,
      onComplete: () => (target > 0 ? run() : (go("idle"), sync())),
    });
  };

  const angleOf = (e: React.PointerEvent) => {
    const r = dial.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    anim.current?.stop();
    window.clearTimeout(doneTimer.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    const raw = Math.max(0, minutes.get());
    drag.current = { angle: angleOf(e), raw, t: e.timeStamp, v: 0 };
    go("winding");
    sync();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    if (!g) return;
    const angle = angleOf(e);
    let delta = angle - g.angle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    g.angle = angle;
    const step = (delta / 360) * MAX;
    const dt = e.timeStamp - g.t;
    if (dt > 0) g.v = g.v * 0.4 + (step / dt) * 1000 * 0.6;
    g.t = e.timeStamp;
    g.raw = Math.min(MAX + 8, Math.max(-8, g.raw + step));
    const m = rubber(g.raw);
    minutes.set(m >= 0 && m <= MAX ? detent(m) : m);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = drag.current;
    drag.current = null;
    if (!g) return;
    if (e.timeStamp - g.t > 80) g.v = 0;
    const m = minutes.get();
    const inside = m >= 0 && m <= MAX;
    const fling = reduce || !inside || Math.abs(g.v) < 4 ? 0 : g.v * 0.12;
    settle(m + fling, inside ? g.v : 0);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const s = statusRef.current;
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      if (s === "running") pause();
      else run();
      return;
    }
    if (e.key === "Escape") {
      e.preventDefault();
      anim.current?.stop();
      window.clearTimeout(doneTimer.current);
      go("idle");
      minutes.set(0);
      sync();
      return;
    }
    const map: Record<string, number> = {
      ArrowRight: 1,
      ArrowUp: 1,
      ArrowLeft: -1,
      ArrowDown: -1,
      PageUp: 5,
      PageDown: -5,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    anim.current?.stop();
    const base =
      s === "running" || s === "paused"
        ? Math.ceil(minutes.get())
        : Math.round(minutes.get());
    minutes.set(clamp(base + map[e.key]));
    if (s === "running") run();
    else if (s !== "paused") {
      go("idle");
      sync();
    } else sync();
  };

  const value = Math.round(clamp(minutes.get()));
  const live = status === "running" || status === "paused";

  return (
    <div className={styles.root}>
      <div
        ref={dial}
        className={styles.dial}
        role="slider"
        tabIndex={0}
        aria-label="Focus timer"
        aria-valuemin={0}
        aria-valuemax={MAX}
        aria-valuenow={value}
        aria-valuetext={`${text.replace(":", " minutes ")} seconds, ${LABELS[status].toLowerCase()}`}
        data-status={status}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <svg className={styles.face} viewBox="0 0 200 200" aria-hidden="true">
          <motion.path className={styles.wedge} d={d} />
          {TICKS.map((i) => {
            const major = i % 5 === 0;
            return (
              <line
                key={i}
                className={styles.tick}
                data-major={major || undefined}
                x1="100"
                y1={major ? 9 : 10}
                x2="100"
                y2={major ? 15 : 13}
                transform={`rotate(${i * 6} 100 100)`}
              />
            );
          })}
          {NUMERALS.map((n) => (
            <text
              key={n}
              className={styles.numeral}
              x={point(76, n * 6).split(" ")[0]}
              y={point(76, n * 6).split(" ")[1]}
            >
              {n}
            </text>
          ))}
          <circle className={styles.inner} cx="100" cy="100" r={INNER - 1} />
        </svg>

        <motion.div className={styles.arm} style={{ rotate }}>
          <motion.span
            className={styles.knob}
            animate={{ scale: status === "winding" ? 1.15 : 1 }}
            transition={
              reduce
                ? { duration: 0 }
                : { type: "spring", duration: 0.3, bounce: 0 }
            }
          />
        </motion.div>

        <AnimatePresence>
          {status === "done" && (
            <motion.span
              key={pulse}
              className={styles.pulse}
              aria-hidden="true"
              initial={{ opacity: 0.6, scale: 1 }}
              animate={{ opacity: 0, scale: reduce ? 1 : 1.08 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: EASE }}
            />
          )}
        </AnimatePresence>

        <div className={styles.readout}>
          <Roll
            text={text}
            dir={dir}
            reduce={reduce}
            still={status === "running"}
          />
          <span className={styles.status}>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={status}
                className={styles.statusText}
                data-status={status}
                initial={
                  reduce
                    ? { opacity: 0 }
                    : { opacity: 0, y: 4, filter: "blur(4px)" }
                }
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={
                  reduce
                    ? { opacity: 0 }
                    : { opacity: 0, y: -4, filter: "blur(4px)" }
                }
                transition={{ duration: 0.2, ease: EASE }}
              >
                {LABELS[status]}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>
      </div>

      <div className={styles.footer}>
        <AnimatePresence mode="popLayout" initial={false}>
          {live ? (
            <Toggle
              key="toggle"
              running={status === "running"}
              reduce={reduce}
              onClick={() => (status === "running" ? pause() : run())}
            />
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
