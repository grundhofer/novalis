import { useId, type CSSProperties } from "react";

type Props = {
  label: string;
  value: number;
  min: number;
  max: number;
  /** the distance between two values; without it 1, as the browser's range input */
  step?: number;
  /** the value as a person reads it, with its unit („8 Gläser“, „+20“): above the track and the slider's aria-valuetext */
  valueText(value: number): string;
  onChange(value: number): void;
  disabled?: boolean;
};

/**
 * A slider for one value (sb-range): the label and the value as text above the track, the accent fill up to the
 * thumb. The browser's range input carries keys (arrows one step, Page Up / Page Down, Home / End) and the screen reader.
 */
export function Range({ label, value, min, max, step, valueText, onChange, disabled }: Props) {
  const id = useId();
  const shown = Math.min(max, Math.max(min, value));
  const text = valueText(shown);
  const fill = { "--sb-range-to": String(max > min ? (shown - min) / (max - min) : 0) } as CSSProperties;
  return (
    <div className="sb-range">
      <div className="sb-range__head">
        <label className="sb-range__label" htmlFor={id}>
          {label}
        </label>
        <span className="sb-range__value">{text}</span>
      </div>
      <div className="sb-range__track" style={fill}>
        <span className="sb-range__rail" />
        <span className="sb-range__fill" />
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={shown}
          aria-valuetext={text}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.currentTarget.value))}
        />
      </div>
    </div>
  );
}
