import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import styles from "./compression.module.css";

/** Every leaderboard score as a dot on a log axis, with mine placed among them. */
export default function LeaderboardStrip({
  scores,
  mine,
}: {
  scores: number[];
  mine: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const all = [
    ...scores.map((s) => ({ s, mine: false })),
    { s: mine, mine: true },
  ].sort((a, b) => a.s - b.s);
  const lo = Math.log10(0.1);
  const hi = Math.log10(30);
  const left = (s: number) => `${((Math.log10(s) - lo) / (hi - lo)) * 100}%`;
  const rank = all.findIndex((e) => e.mine) + 1;
  const best = Math.min(...scores);
  return (
    <div className={styles.card}>
      <div className={styles.strip}>
        {all.map((e, i) => (
          <motion.span
            key={i}
            className={styles.stripDot}
            data-mine={e.mine ? "" : undefined}
            data-top={e.s === best ? "" : undefined}
            style={{ left: left(e.s) }}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            whileHover={{ scale: 1.6 }}
            transition={{ type: "spring", duration: 0.25, bounce: 0 }}
            role="img"
            aria-label={`${e.mine ? "my entry" : "entry"} scoring ${e.s}`}
          />
        ))}
        {[0.1, 0.2, 0.5, 1, 2, 5, 10, 25].map((t) => (
          <span key={t} className={styles.stripTick} style={{ left: left(t) }}>
            {t}
          </span>
        ))}
      </div>
      <div className={styles.readout}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={hover ?? "none"}
            className={styles.mono}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.12 }}
          >
            {hover === null
              ? `${all.length} entries. Mine is the red dot, ${rank}${rank === 1 ? "st" : rank === 2 ? "nd" : rank === 3 ? "rd" : "th"} from the left. Lower is better.`
              : `${all[hover].mine ? "my entry" : all[hover].s === best ? "the leader" : "an entry"}: ${all[hover].s}`}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
