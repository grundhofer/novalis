import { useId } from "react";
import { Icon } from "./Icon";

type Props<T extends string> = {
  /** what is chosen: the legend of the group */
  legend: string;
  /** the legend is heard, not shown: the words right above the control already say it */
  legendHidden?: boolean;
  /** two to four short options */
  options: ReadonlyArray<{ value: T; label: string; disabled?: boolean }>;
  /** the chosen option; null while none is chosen yet */
  value: T | null;
  onChange(value: T): void;
  /** the whole control: options and legend grey, the choice stays visible */
  disabled?: boolean;
};

/**
 * A segmented control (sb-segmented): two to four short options of which one is chosen, side by side on one track.
 * Radio buttons in one named group, so the browser carries the keys: the arrow keys move the choice and skip a
 * disabled option. At large text sb-fit.js (js/sb-fit.js of the copy, where the page loads it) shows a select with the
 * same words instead; the radios stay the value.
 */
export function Segmented<T extends string>({ legend, legendHidden, options, value, onChange, disabled }: Props<T>) {
  const name = useId();
  return (
    <fieldset className="sb-segmented" disabled={disabled}>
      <legend className={legendHidden ? "sb-visually-hidden" : undefined}>{legend}</legend>
      <div className="sb-segmented__options">
        {options.map((option) => (
          <label key={option.value} className="sb-segmented__option">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
            />
            <span className="sb-segmented__face">
              <Icon name="check--16" size={16} />
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
