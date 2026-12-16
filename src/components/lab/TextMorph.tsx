import { useEffect, useMemo, useRef } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
} from "motion/react";
import styles from "./TextMorph.module.css";

const INSTANT: Transition = { duration: 0 };
const GLIDE: Transition = { duration: 0.4, ease: [0.19, 1, 0.22, 1] };
const ENTER_FADE: Transition = { duration: 0.2, delay: 0.1 };
const EXIT_FADE: Transition = { duration: 0.1 };

type Glyph = { id: number; char: string };

function lcs<T>(a: T[], b: T[], score: (x: T, y: T) => number) {
  const dp = Array.from({ length: a.length + 1 }, () =>
    Array<number>(b.length + 1).fill(0),
  );
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      const w = score(a[i], b[j]);
      dp[i][j] = Math.max(
        w > 0 ? dp[i + 1][j + 1] + w : 0,
        dp[i + 1][j],
        dp[i][j + 1],
      );
    }
  }
  const pairs = new Map<number, number>();
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const w = score(a[i], b[j]);
    if (w > 0 && dp[i][j] === dp[i + 1][j + 1] + w) pairs.set(j++, i++);
    else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
    else j++;
  }
  return pairs;
}

const same = (x: string, y: string) => (x === y ? 1 : 0);

function similarity(a: string, b: string) {
  if (/\s/.test(a) || /\s/.test(b)) return a === b ? 1 : 0;
  const x = Array.from(a.toLowerCase());
  const y = Array.from(b.toLowerCase());
  const ratio = lcs(x, y, same).size / Math.max(x.length, y.length);
  return ratio >= 0.5 ? ratio : 0;
}

const split = (text: string) => text.match(/\s+|\S+/g) ?? [];

function morph(before: Glyph[], text: string, mint: () => number): Glyph[] {
  const oldWords: Glyph[][] = [];
  for (const glyph of before) {
    const last = oldWords.at(-1);
    const space = /\s/.test(glyph.char);
    if (last && /\s/.test(last[0].char) === space) last.push(glyph);
    else oldWords.push([glyph]);
  }
  const newWords = split(text);
  const pairs = lcs(
    oldWords.map((w) => w.map((g) => g.char).join("")),
    newWords,
    similarity,
  );
  return newWords.flatMap((word, index) => {
    const chars = Array.from(word);
    const match = pairs.get(index);
    const source = match === undefined ? [] : oldWords[match];
    const inner = lcs(
      source.map((g) => g.char),
      chars,
      same,
    );
    return chars.map((char, i) => {
      const at = inner.get(i);
      return { id: at === undefined ? mint() : source[at].id, char };
    });
  });
}

export default function TextMorph({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const reduce = useReducedMotion() ?? false;
  const previous = useRef<Glyph[]>([]);
  const next = useRef(0);

  const glyphs = useMemo(
    () => morph(previous.current, children, () => next.current++),
    [children],
  );

  useEffect(() => {
    previous.current = glyphs;
  }, [glyphs]);

  return (
    <span className={className ? `${styles.root} ${className}` : styles.root}>
      <span className={styles.sr}>{children}</span>
      <AnimatePresence mode="popLayout" initial={false}>
        {glyphs.map(({ id, char }) => (
          <motion.span
            key={id}
            layout="position"
            className={styles.glyph}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{
              opacity: 1,
              scale: 1,
              transition: reduce ? INSTANT : { ...GLIDE, opacity: ENTER_FADE },
            }}
            exit={{
              opacity: 0,
              scale: 0.95,
              transition: reduce ? INSTANT : { ...GLIDE, opacity: EXIT_FADE },
            }}
            transition={reduce ? INSTANT : GLIDE}
          >
            {char === " " ? "\u00a0" : char}
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  );
}
