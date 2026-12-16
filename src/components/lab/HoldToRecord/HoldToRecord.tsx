import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
  type Transition,
} from "motion/react";
import styles from "./HoldToRecord.module.css";

type Mode = "idle" | "recording" | "recorded";
type Bar = { id: number; level: number };

const WIDE = 296;
const LIVE_BARS = 34;
const TAKE_BARS = 36;
const TICK = 70;
const STEP = 6;
const CANCEL = 96;
const RELEASE = 72;
const PRESS = 140;
const MIN_HOLD = 400;
const NUDGE_MS = 1800;
const REWIND_MS = 450;

const WIDTH: Transition = { type: "spring", duration: 0.4, bounce: 0 };
const ICON: Transition = { type: "spring", duration: 0.2, bounce: 0 };
const IN: Transition = { duration: 0.22, ease: [0.23, 1, 0.32, 1] };
const OUT: Transition = { duration: 0.12, ease: [0.23, 1, 0.32, 1] };
const GONE: Transition = { duration: 0.18, ease: [0.23, 1, 0.32, 1] };

const clock = (ms: number) => {
  const s = Math.floor(Math.max(0, ms) / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

function resample(levels: number[], n: number) {
  if (levels.length === 0) return Array(n).fill(0);
  return Array.from({ length: n }, (_, i) => {
    const from = Math.floor((i / n) * levels.length);
    const to = Math.max(from + 1, Math.floor(((i + 1) / n) * levels.length));
    return Math.max(...levels.slice(from, to));
  });
}

const height = (level: number) => Math.max(0.12, level);

function LiveWave({ bars, dim }: { bars: Bar[]; dim: boolean }) {
  const first = bars[0]?.id ?? 0;
  return (
    <span
      className={styles.liveWave}
      data-dim={dim || undefined}
      aria-hidden="true"
    >
      <span
        className={styles.track}
        style={{ "--tick": `${TICK}ms` } as React.CSSProperties}
      >
        {bars.map((b) => (
          <span
            key={b.id}
            className={styles.bar}
            style={
              {
                ["--x" as string]: `${(b.id - first) * STEP}px`,
                ["--s" as string]: height(b.level),
              } as React.CSSProperties
            }
          />
        ))}
      </span>
    </span>
  );
}

function TakeWave({
  levels,
  played,
  rewinding,
}: {
  levels: number[];
  played: number;
  rewinding: boolean;
}) {
  return (
    <span
      className={styles.takeWave}
      data-rewinding={rewinding || undefined}
      aria-hidden="true"
    >
      {levels.map((l, i) => (
        <span
          key={i}
          className={styles.takeBar}
          data-played={(i + 0.5) / levels.length <= played || undefined}
          style={
            {
              transform: `scaleY(${height(l)})`,
              "--back": levels.length - 1 - i,
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  );
}

export default function HoldToRecord() {
  const reduce = useReducedMotion() ?? false;
  const [mode, setMode] = useState<Mode>("idle");
  const [pressed, setPressed] = useState(false);
  const [nudge, setNudge] = useState(false);
  const [discarded, setDiscarded] = useState(false);
  const [idleWidth, setIdleWidth] = useState<number | null>(null);
  const [bars, setBars] = useState<Bar[]>([]);
  const [elapsed, setElapsed] = useState(0);
  const offset = useMotionValue(0);
  const progress = useTransform(offset, (o) => Math.min(1, -o / CANCEL));
  const tint = useTransform(progress, (p) => `${(p * 8).toFixed(2)}%`);
  const grow = useTransform(progress, (p) => 1 + p * 0.6);
  const [armed, setArmed] = useState(false);
  const [take, setTake] = useState<{ levels: number[]; ms: number } | null>(
    null,
  );
  const [playing, setPlaying] = useState(false);
  const [played, setPlayedState] = useState(0);
  const playhead = useRef(0);
  const setPlayed = (p: number) => {
    playhead.current = p;
    setPlayedState(p);
  };

  const hold = useRef<HTMLButtonElement>(null);
  const start = useRef({ x: 0, t: 0 });
  const recorded = useRef<number[]>([]);
  const level = useRef(0);
  const nextId = useRef(0);
  const pressTimer = useRef(0);
  const nudgeTimer = useRef(0);
  const rewindTimer = useRef(0);
  const [rewinding, setRewinding] = useState(false);

  useEffect(
    () => () => {
      window.clearTimeout(pressTimer.current);
      window.clearTimeout(nudgeTimer.current);
      window.clearTimeout(rewindTimer.current);
    },
    [],
  );

  useEffect(() => {
    const el = hold.current;
    if (mode !== "idle" || !el) return;
    const measure = () => setIdleWidth(el.offsetWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  useEffect(() => {
    if (mode !== "recording") return;
    const id = window.setInterval(() => {
      const target = Math.random() < 0.22 ? 0 : 0.3 + Math.random() * 0.7;
      level.current += (target - level.current) * 0.55;
      const l = level.current < 0.14 ? 0 : level.current;
      recorded.current.push(l);
      nextId.current += 1;
      setBars((v) => [
        ...v.slice(-LIVE_BARS),
        { id: nextId.current, level: l },
      ]);
      setElapsed(performance.now() - start.current.t);
    }, TICK);
    return () => window.clearInterval(id);
  }, [mode]);

  useEffect(() => {
    if (!playing || !take) return;
    let raf = 0;
    const from = performance.now() - playhead.current * take.ms;
    const frame = (p: number) =>
      `${Math.round(p * TAKE_BARS)}:${Math.floor((take.ms - p * take.ms) / 1000)}`;
    let shown = frame(playhead.current);
    const step = (now: number) => {
      const p = Math.min(1, (now - from) / take.ms);
      if (p < 1) {
        playhead.current = p;
        if (frame(p) !== shown) {
          shown = frame(p);
          setPlayedState(p);
        }
        raf = requestAnimationFrame(step);
      } else {
        setPlayed(1);
        setPlaying(false);
        rewindTimer.current = window.setTimeout(() => {
          setRewinding(true);
          setPlayed(0);
        }, REWIND_MS);
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const showNudge = () => {
    setNudge(true);
    window.clearTimeout(nudgeTimer.current);
    nudgeTimer.current = window.setTimeout(() => setNudge(false), NUDGE_MS);
  };

  const begin = (x: number) => {
    window.clearTimeout(nudgeTimer.current);
    setNudge(false);
    setDiscarded(false);
    start.current = { x, t: performance.now() };
    recorded.current = [];
    level.current = 0;
    nextId.current = LIVE_BARS;
    setBars(
      Array.from({ length: LIVE_BARS }, (_, i) => ({ id: i + 1, level: 0 })),
    );
    setElapsed(0);
    offset.set(0);
    setArmed(false);
    setMode("recording");
  };

  const finish = (cancel: boolean) => {
    const ms = performance.now() - start.current.t;
    setPressed(false);
    offset.set(0);
    setArmed(false);
    if (cancel) {
      setDiscarded(true);
      return setMode("idle");
    }
    if (ms < MIN_HOLD) {
      setDiscarded(false);
      setMode("idle");
      return showNudge();
    }
    setTake({ levels: resample(recorded.current, TAKE_BARS), ms });
    setPlayed(0);
    setPlaying(false);
    setMode("recorded");
  };

  const reset = () => {
    window.clearTimeout(rewindTimer.current);
    setRewinding(false);
    setPlaying(false);
    setPlayed(0);
    setTake(null);
    setDiscarded(false);
    setMode("idle");
  };

  const r = (t: Transition) => (reduce ? { duration: 0 } : t);
  const enter = reduce ? {} : { opacity: 0, filter: "blur(6px)", scale: 0.98 };
  const shown = {
    opacity: 1,
    filter: "blur(0px)",
    scale: 1,
    transition: r(IN),
  };
  const leave = reduce
    ? { opacity: 0, transition: { duration: 0 } }
    : { opacity: 0, filter: "blur(6px)", scale: 0.98, transition: OUT };
  const discard = reduce
    ? leave
    : {
        opacity: 0,
        filter: "blur(6px)",
        scale: 0.9,
        transition: GONE,
      };
  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { scale: 0.5, opacity: 0, filter: "blur(4px)" },
        animate: { scale: 1, opacity: 1, filter: "blur(0px)" },
        exit: { scale: 0.5, opacity: 0, filter: "blur(4px)" },
      };

  const hint =
    mode === "recording"
      ? armed
        ? "release"
        : "slide"
      : nudge
        ? "nudge"
        : null;

  return (
    <div className={styles.root}>
      <div className={styles.anchor}>
        <motion.div
          initial={false}
          animate={{
            width: mode === "idle" ? (idleWidth ?? "auto") : WIDE,
            scale: pressed && mode === "idle" ? 0.96 : 1,
          }}
          transition={r(WIDTH)}
          className={styles.pill}
          style={
            { "--wide": `${WIDE}px`, "--tint": tint } as React.CSSProperties
          }
          data-mode={mode}
          data-armed={armed || undefined}
          onPointerDown={(e) => {
            if (mode !== "idle" || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            setPressed(true);
            const x = e.clientX;
            pressTimer.current = window.setTimeout(() => begin(x), PRESS);
          }}
          onPointerMove={(e) => {
            if (mode !== "recording") return;
            const o = Math.min(0, e.clientX - start.current.x);
            offset.set(o);
            if (!armed && o <= -CANCEL) setArmed(true);
            else if (armed && o > -RELEASE) setArmed(false);
          }}
          onPointerUp={() => {
            if (mode === "recording") return finish(armed);
            if (!pressed) return;
            window.clearTimeout(pressTimer.current);
            setPressed(false);
            showNudge();
          }}
          onPointerCancel={() => {
            window.clearTimeout(pressTimer.current);
            setPressed(false);
            if (mode === "recording") finish(true);
          }}
        >
          <AnimatePresence initial={false} custom={discarded}>
            {mode === "idle" && (
              <motion.button
                key="idle"
                ref={hold}
                type="button"
                className={styles.hold}
                initial={enter}
                animate={{
                  ...shown,
                  transition: r({ ...IN, delay: discarded ? 0.1 : 0 }),
                }}
                exit={leave}
                onKeyDown={(e) => {
                  if (e.repeat || (e.key !== " " && e.key !== "Enter")) return;
                  e.preventDefault();
                  begin(0);
                }}
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <rect
                    x="7"
                    y="2.75"
                    width="6"
                    height="9.5"
                    rx="3"
                    stroke="currentColor"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M4.5 9.5a5.5 5.5 0 0011 0M10 15v2.25"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
                Hold to record
              </motion.button>
            )}

            {mode === "recording" && (
              <motion.div
                key="recording"
                className={styles.live}
                role="status"
                aria-label={armed ? "Release to cancel" : "Recording"}
                tabIndex={-1}
                ref={(el) => {
                  if (el && document.activeElement !== el) el.focus();
                }}
                onKeyUp={(e) => {
                  if (e.key === " " || e.key === "Enter") finish(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") finish(true);
                }}
                custom={discarded}
                variants={{
                  hidden: enter,
                  shown,
                  gone: (isDiscarded: boolean) =>
                    isDiscarded ? discard : leave,
                }}
                initial="hidden"
                animate="shown"
                exit="gone"
              >
                <span className={styles.lead}>
                  <AnimatePresence initial={false}>
                    {armed ? (
                      <motion.span
                        key="x"
                        className={styles.cancel}
                        {...swap}
                        transition={r(ICON)}
                      >
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path
                            d="M5 5l6 6M11 5l-6 6"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      </motion.span>
                    ) : (
                      <motion.span key="dot" {...swap} transition={r(ICON)}>
                        <motion.span
                          className={styles.dot}
                          style={{ scale: reduce ? 1 : grow }}
                        />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span className={styles.timer} data-dim={armed || undefined}>
                  {clock(elapsed)}
                </span>
                <LiveWave bars={bars} dim={armed} />
              </motion.div>
            )}

            {mode === "recorded" && take && (
              <motion.div
                key="recorded"
                className={styles.playback}
                initial={enter}
                animate={shown}
                exit={leave}
              >
                <button
                  type="button"
                  className={styles.play}
                  aria-label={playing ? "Pause" : "Play"}
                  onClick={() => {
                    window.clearTimeout(rewindTimer.current);
                    setRewinding(false);
                    if (!playing && played >= 1) setPlayed(0);
                    setPlaying((v) => !v);
                  }}
                >
                  <AnimatePresence initial={false}>
                    <motion.svg
                      key={playing ? "pause" : "play"}
                      viewBox="0 0 16 16"
                      aria-hidden="true"
                      {...swap}
                      transition={r(ICON)}
                    >
                      {playing ? (
                        <path
                          d="M5 3.5h1.75a.5.5 0 01.5.5v8a.5.5 0 01-.5.5H5a.5.5 0 01-.5-.5V4a.5.5 0 01.5-.5zM9.25 3.5H11a.5.5 0 01.5.5v8a.5.5 0 01-.5.5H9.25a.5.5 0 01-.5-.5V4a.5.5 0 01.5-.5z"
                          fill="currentColor"
                        />
                      ) : (
                        <path
                          d="M5.5 3.6v8.8a.6.6 0 00.92.5l6.6-4.4a.6.6 0 000-1l-6.6-4.4a.6.6 0 00-.92.5z"
                          fill="currentColor"
                        />
                      )}
                    </motion.svg>
                  </AnimatePresence>
                </button>
                <TakeWave
                  levels={take.levels}
                  played={played}
                  rewinding={rewinding}
                />
                <span className={styles.duration}>
                  {clock(take.ms - played * take.ms)}
                </span>
                <button
                  type="button"
                  className={styles.discard}
                  aria-label="Discard recording"
                  onClick={reset}
                >
                  <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M4.5 4.5l7 7M11.5 4.5l-7 7"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        <AnimatePresence>
          {hint && (
            <motion.p
              key="hint"
              className={styles.hint}
              data-armed={armed || undefined}
              initial={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, y: -4, filter: "blur(4px)" }
              }
              animate={{
                opacity: 1,
                y: 0,
                filter: "blur(0px)",
                transition: r(IN),
              }}
              exit={{ opacity: 0, transition: r(OUT) }}
            >
              <AnimatePresence initial={false}>
                {hint === "slide" && (
                  <motion.span
                    key="slide"
                    className={styles.hintText}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={
                      reduce
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.96, filter: "blur(4px)" }
                    }
                    transition={r({ duration: 0.12 })}
                  >
                    <span className={styles.hintInner}>
                      <svg
                        className={styles.nudge}
                        viewBox="0 0 16 16"
                        fill="none"
                        aria-hidden="true"
                      >
                        <path
                          d="M10 4l-4 4 4 4"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                      Slide to cancel
                    </span>
                  </motion.span>
                )}
                {hint === "release" && (
                  <motion.span
                    key="release"
                    className={styles.hintText}
                    initial={
                      reduce
                        ? { opacity: 0 }
                        : { opacity: 0, scale: 0.96, filter: "blur(4px)" }
                    }
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    exit={{ opacity: 0, transition: r({ duration: 0.1 }) }}
                    transition={r(ICON)}
                  >
                    Release to cancel
                  </motion.span>
                )}
                {hint === "nudge" && (
                  <motion.span
                    key="nudge"
                    className={styles.hintText}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={r({ duration: 0.15 })}
                  >
                    Keep holding to record
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
