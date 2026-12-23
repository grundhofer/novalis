import { useId, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

const GLYPH = { note: "info--filled", warning: "warning--filled", error: "error--filled", success: "success--filled" };

const FOCUSABLE =
  "a[href], button:not([disabled]), input:not([disabled]):not([type='hidden']), select:not([disabled]), " +
  "textarea:not([disabled]), summary, [tabindex]:not([tabindex='-1'])";

type Props = {
  kind: keyof typeof GLYPH;
  /** the text: a sentence or a few, inline when the callout has a lead */
  children: ReactNode;
  /** secondary or text actions, never the primary one; they wrap under the text */
  actions?: ReactNode;
  /** „Ausblenden“, last in the actions: the product keeps the choice and stops showing the callout */
  hide?: { label: string; onHide(): void };
  /** a callout that appears while the page is in use: one that asks for a decision is announced now, any other
   *  politely; without it the callout is a note of the content */
  announce?: "polite" | "now";
} & (
  | { /** the kind's word or a title: „Hinweis“, „Gewohnheiten nicht geladen“ */ title: string; lead?: never }
  | {
      /** a callout of one sentence without a title starts with the kind's word and a colon: „Achtung:“ */ lead: string;
      title?: never;
    }
);

/**
 * A callout (sb-callout): a notice in the content, told apart by a filled glyph in the status colour plus the title
 * word, on a tile of its own; no line and no coloured edge. „Ausblenden“ moves the focus, when it was in the callout,
 * to the next control after it (else the one before it), never to the page's start.
 */
export function Callout({ kind, title, lead, children, actions, hide, announce }: Props) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const role = announce === "now" ? "alert" : announce === "polite" ? "status" : "note";

  const hideNow = () => {
    const callout = box.current;
    if (callout?.contains(document.activeElement)) {
      const others = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => !callout.contains(el) && !el.closest("[hidden]") && (el.checkVisibility?.() ?? true),
      );
      const after = others.find((el) => callout.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
      const before = others.filter((el) => callout.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
      (after ?? before.at(-1))?.focus({ preventScroll: true });
    }
    hide?.onHide();
  };

  return (
    <div ref={box} className={`sb-callout sb-callout--${kind}`} role={role} aria-labelledby={title ? id : undefined}>
      <Icon name={GLYPH[kind]} size={20} />
      {title && (
        <p className="sb-callout__title" id={id}>
          {title}
        </p>
      )}
      <div className="sb-callout__text">
        {lead && (
          <>
            <strong className="sb-callout__kind">{lead}</strong>{" "}
          </>
        )}
        {children}
      </div>
      {(actions || hide) && (
        <div className="sb-callout__actions">
          {actions}
          {hide && (
            <button className="sb-text-action sb-callout__hide" type="button" onClick={hideNow}>
              <Icon name="close--16" size={16} />
              {hide.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
