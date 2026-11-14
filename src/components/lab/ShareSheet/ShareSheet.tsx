import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react";
import styles from "./ShareSheet.module.css";

const SENT_MS = 1100;
const BADGE: Transition = { type: "spring", duration: 0.3, bounce: 0.3 };
const SWAP: Transition = { type: "spring", duration: 0.25, bounce: 0 };
const STACKED: Transition = { type: "spring", duration: 0.3, bounce: 0.15 };
const STACK = 3;
const TRAY_OPEN: Transition = { type: "spring", duration: 0.45, bounce: 0 };
const TRAY_CLOSE: Transition = { type: "spring", duration: 0.38, bounce: 0 };

const PEOPLE = [
  { id: "ada", name: "Ada", hue: "#fbcfe8, #ec4899 45%, #9d174d" },
  { id: "tomi", name: "Tomi", hue: "#bae6fd, #3b82f6 45%, #312e81" },
  { id: "lena", name: "Lena", hue: "#d9f99d, #22c55e 45%, #14532d" },
  { id: "sami", name: "Sami", hue: "#fed7aa, #f97316 45%, #9a3412" },
  { id: "noor", name: "Noor", hue: "#e9d5ff, #a855f7 45%, #4c1d95" },
  { id: "kofi", name: "Kofi", hue: "#fde68a, #eab308 45%, #713f12" },
  { id: "mira", name: "Mira", hue: "#a5f3fc, #06b6d4 45%, #164e63" },
  { id: "jude", name: "Jude", hue: "#fecaca, #ef4444 45%, #7f1d1d" },
];

const byId = Object.fromEntries(PEOPLE.map((p) => [p.id, p]));

const face = (hue: string) => ({
  background: `radial-gradient(circle at 30% 25%, ${hue})`,
});

const list = (names: string[]) =>
  names.length < 2
    ? names.join("")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

export default function ShareSheet() {
  const reduce = useReducedMotion() ?? false;
  const [picked, setPicked] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [announce, setAnnounce] = useState("");
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const toggle = (id: string) => {
    if (sent) return;
    setPicked((p) => (p.includes(id) ? p.filter((v) => v !== id) : [...p, id]));
  };

  const send = () => {
    if (!picked.length || sent) return;
    setAnnounce(`Sent to ${list(picked.map((id) => byId[id].name))}`);
    setSent(true);
    setPicked([]);
    timer.current = window.setTimeout(() => {
      setSent(false);
      setMessage("");
    }, SENT_MS);
  };

  const open = picked.length > 0 || sent;
  const swap = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: 6, filter: "blur(3px)" },
        animate: { opacity: 1, y: 0, filter: "blur(0px)" },
        exit: { opacity: 0, y: -6, filter: "blur(3px)" },
      };
  const t = reduce ? { duration: 0 } : SWAP;
  const move = reduce ? { duration: 0 } : STACKED;
  const many = picked.length > 1;
  const pop = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, scale: 0.5, filter: "blur(3px)" },
        animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
        exit: { opacity: 0, scale: 0.5, filter: "blur(3px)" },
      };

  return (
    <div className={styles.root}>
      <div className={styles.card}>
        <p className={styles.title}>Send to</p>
        <div className={styles.grid} role="group" aria-label="People">
          {PEOPLE.map((p) => {
            const isPicked = picked.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                className={styles.person}
                aria-pressed={isPicked}
                aria-label={p.name}
                disabled={sent}
                onClick={() => toggle(p.id)}
              >
                <span className={styles.slot}>
                  <span className={styles.face} style={face(p.hue)} />
                  <AnimatePresence initial={false}>
                    {isPicked && (
                      <motion.span
                        key="badge"
                        className={styles.badge}
                        initial={
                          reduce ? { opacity: 0 } : { opacity: 0, scale: 0.4 }
                        }
                        animate={{
                          opacity: 1,
                          scale: 1,
                          transition: reduce ? { duration: 0 } : BADGE,
                        }}
                        exit={{
                          opacity: 0,
                          scale: reduce ? 1 : 0.4,
                          transition: { duration: reduce ? 0 : 0.1 },
                        }}
                      >
                        <svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
                          <path
                            d="M3.75 8.5l2.75 2.75 5.75-6.5"
                            stroke="currentColor"
                            strokeWidth="2.25"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
                <span className={styles.name} aria-hidden="true">
                  {p.name}
                </span>
              </button>
            );
          })}
        </div>

        <motion.div
          className={styles.tray}
          inert={!open}
          initial={false}
          animate={
            open
              ? {
                  height: "auto",
                  opacity: 1,
                  transition: reduce
                    ? { duration: 0 }
                    : {
                        height: TRAY_OPEN,
                        opacity: { delay: 0.08, duration: 0.25 },
                      },
                }
              : {
                  height: 0,
                  opacity: 0,
                  transition: reduce
                    ? { duration: 0 }
                    : { height: TRAY_CLOSE, opacity: { duration: 0.15 } },
                }
          }
        >
          <form
            className={styles.compose}
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <input
              className={styles.input}
              type="text"
              placeholder="Add a message"
              aria-label="Message"
              value={message}
              disabled={sent}
              onChange={(e) => setMessage(e.target.value)}
            />
            <button
              type="submit"
              className={styles.send}
              data-sent={sent || undefined}
            >
              <AnimatePresence initial={false}>
                {sent ? (
                  <motion.span
                    key="sent"
                    className={styles.label}
                    {...swap}
                    transition={t}
                  >
                    <svg
                      className={styles.check}
                      viewBox="0 0 16 16"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M3.75 8.5l2.75 2.75 5.75-6.5"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    Sent
                  </motion.span>
                ) : (
                  <motion.span
                    key="send"
                    className={styles.label}
                    {...swap}
                    transition={t}
                  >
                    <span className={styles.stack} aria-hidden="true">
                      <AnimatePresence mode="popLayout" initial={false}>
                        {picked.slice(0, STACK).map((id) => (
                          <motion.span
                            key={id}
                            layout="position"
                            className={styles.stackFace}
                            style={face(byId[id].hue)}
                            {...pop}
                            transition={move}
                          />
                        ))}
                      </AnimatePresence>
                    </span>
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={many ? "many" : "one"}
                        layout="position"
                        className={styles.word}
                        initial={{
                          opacity: 0,
                          filter: reduce ? "none" : "blur(3px)",
                        }}
                        animate={{
                          opacity: 1,
                          filter: reduce ? "none" : "blur(0px)",
                        }}
                        exit={{
                          opacity: 0,
                          filter: reduce ? "none" : "blur(3px)",
                        }}
                        transition={move}
                      >
                        {many ? "Send separately" : "Send"}
                      </motion.span>
                    </AnimatePresence>
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </form>
        </motion.div>
      </div>
      <p className={styles.sr} aria-live="polite">
        {announce}
      </p>
    </div>
  );
}
