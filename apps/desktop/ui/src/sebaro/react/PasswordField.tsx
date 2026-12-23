import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Field } from "./Field";

type Props = {
  id: string;
  label: string;
  help?: string;
  error?: string;
  value: string;
  onChange(value: string): void;
  /** "new-password" where one is set, "current-password" where one is asked for */
  autoComplete: "new-password" | "current-password";
  /** the words of the check row under the field: „Passwort zeigen“ */
  revealWord: string;
  /** false: no „Passwort zeigen“; never for a backup password, which always has it */
  reveal?: boolean;
};

/** A password field (Blueprint text-field): masked, one line, no corrections or suggestions; under it „Passwort
 *  zeigen“ shows the value as typed. It starts off with every mount and is never stored; a press keeps the focus and
 *  the selection in the field, and sending the form masks the value again. The field carries data-sb-private: it
 *  is black in a feedback picture, shown or not. */
export function PasswordField({
  id,
  label,
  help,
  error,
  value,
  onChange,
  autoComplete,
  revealWord,
  reveal = true,
}: Props) {
  const [shown, setShown] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const kept = useRef<[number, number] | null>(null);
  const visible = reveal && shown;

  // a new type may move the cursor: the selection it had comes back while the field has the focus
  useLayoutEffect(() => {
    const field = input.current;
    const range = kept.current;
    kept.current = null;
    if (!field || !range || document.activeElement !== field) return;
    void field.offsetWidth; // the new type takes effect at the next layout and puts the cursor at 0: lay out first
    field.setSelectionRange(range[0], range[1]);
  }, [visible]);

  // the browser keeps no plain password from a sent form
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const hide = () => setShown(false);
    form.addEventListener("submit", hide);
    return () => form.removeEventListener("submit", hide);
  }, []);

  const toggle = (on: boolean) => {
    const field = input.current;
    if (field && field.selectionStart !== null && field.selectionEnd !== null)
      kept.current = [field.selectionStart, field.selectionEnd];
    setShown(on);
  };

  return (
    <Field
      id={id}
      label={label}
      {...(help === undefined ? {} : { help })}
      {...(error === undefined ? {} : { error })}
      after={
        reveal && (
          <label
            className="sb-checkbox sb-field__reveal"
            // a press leaves the focus where it is: in the field, the keyboard stays open
            onMouseDown={(event) => {
              if (document.activeElement === input.current) event.preventDefault();
            }}
            onClick={(event) => {
              // the label would move the focus to its checkbox: the press on its words toggles it in place
              if (document.activeElement !== input.current || (event.target as HTMLElement).tagName === "INPUT") return;
              event.preventDefault();
              toggle(!shown);
            }}
          >
            <input type="checkbox" checked={shown} onChange={(event) => toggle(event.target.checked)} />
            <span>{revealWord}</span>
          </label>
        )
      }
    >
      {(control) => (
        <input
          {...control}
          ref={input}
          // black in a feedback picture, shown or not (sb-feedback.js)
          data-sb-private
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}
