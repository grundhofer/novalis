import { Icon } from "./Icon";

type Props = {
  /** the word of every step, two to nine */
  words: readonly string[];
  /** the index of the current step */
  current: number;
  /** where the person stands, from the product: „Schritt 2 von 5“ */
  stepOf: string;
  /** the hidden word before a done step's word, so a screen reader hears its state: „erledigt:“ */
  doneWord?: string;
};

/**
 * The steps of a fixed flow, also the phases of a process at the top of a web app (sb-progress__steps): done steps
 * with a check, the current one filled with aria-current, the next ones grey. Two to four steps show „Schritt 2 von 3“
 * above and every word. Five to eight start as numbers with „Schritt 3 von 7 · Vorstellen“ under them; sb-fit.js
 * (js/sb-fit.js of the copy, where the page loads it) shows their words once each stands whole on one line. The line
 * under the segments is written here (data-sb-own-now). A screen reader hears every word in every form.
 */
export function Steps({ words, current, stepOf, doneWord }: Props) {
  const long = words.length >= 5;
  const now = words[current] ?? "";
  return (
    <div className="sb-progress">
      {!long && (
        <p className="sb-progress__head">
          <span>{stepOf}</span>
        </p>
      )}
      <ol
        className="sb-progress__steps"
        aria-label={long ? stepOf : undefined}
        data-sb-long={long ? "" : undefined}
        data-sb-fit={long ? "short" : undefined}
        data-sb-own-now=""
      >
        {words.map((word, i) => (
          <li
            key={i}
            className="sb-progress__step"
            data-sb-state={i < current ? "done" : undefined}
            aria-current={i === current ? "step" : undefined}
          >
            {i < current && <Icon name="check--16" size={16} />}
            {i < current && doneWord && <span className="sb-visually-hidden">{doneWord} </span>}
            <span className="sb-progress__word">{word}</span>
          </li>
        ))}
      </ol>
      <p className="sb-progress__now" aria-hidden="true">
        {long ? `${stepOf} · ${now}` : now}
      </p>
    </div>
  );
}
