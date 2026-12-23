import { useId } from "react";
import { Icon } from "./Icon";

type Props<T extends string> = {
  /** the question: the legend of the group */
  legend: string;
  /** options whose labels read like sentences */
  options: ReadonlyArray<{ value: T; label: string; disabled?: boolean }>;
  /** the chosen option; null while none is chosen yet */
  value: T | null;
  onChange(value: T): void;
  help?: string;
  /** the sentence that says what is wrong and what to do */
  error?: string;
};

/**
 * A choice row (sb-choice-row): radio rows under the question as the legend, one choice of a few options whose
 * labels read like sentences. The browser carries the keys: the arrow keys move the choice and skip a disabled option.
 * Error and help stand under the options, as in a field.
 */
export function Choice<T extends string>({ legend, options, value, onChange, help, error }: Props<T>) {
  const id = useId();
  const described = [error && `${id}-error`, help && `${id}-help`].filter(Boolean).join(" ");
  return (
    <fieldset className="sb-choice-row" aria-describedby={described || undefined}>
      <legend>{legend}</legend>
      <div className="sb-choice-row__options">
        {options.map((option) => (
          <label key={option.value} className="sb-radio">
            <input
              type="radio"
              name={id}
              value={option.value}
              checked={option.value === value}
              disabled={option.disabled}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      {error && (
        <p className="sb-field__error" id={`${id}-error`}>
          <Icon name="error--filled-16" size={16} />
          {error}
        </p>
      )}
      {help && (
        <p className="sb-field__help" id={`${id}-help`}>
          <span>{help}</span>
        </p>
      )}
    </fieldset>
  );
}
