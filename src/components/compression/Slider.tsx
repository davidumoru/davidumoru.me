import styles from "./compression.module.css";

/** Native range input styled like shadcn's Slider: thin muted track, primary fill, white bordered thumb. */
export default function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  format,
  ariaLabel,
}: {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  format?: (v: number) => string;
  ariaLabel?: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const input = (
    <input
      className={styles.range}
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      style={{ "--pct": `${pct}%` } as React.CSSProperties}
      aria-label={label ? undefined : ariaLabel}
    />
  );
  if (!label) return input;
  return (
    <label className={styles.slider}>
      <span className={styles.sliderHead}>
        <span>{label}</span>
        <span className={styles.mono}>{format ? format(value) : value}</span>
      </span>
      {input}
    </label>
  );
}
