import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { Icon } from "./Icon";

type Props = {
  id: string;
  open: boolean;
  title: string;
  /** the name of the close button: „Schließen“ */
  closeLabel: string;
  /** the places the bar does not show: links with the class sb-side-nav__item, icon and word */
  children: ReactNode;
  /** Escape, the close button, a press beside the menu or on one of its places. The owner sets `open` to false here. */
  onClose(): void;
};

/** What „Menü“ of the bar opens: a modal menu at the start edge. It gives the focus back when it closes. */
export function SideMenu({ id, open, title, closeLabel, children, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  // after every render the menu is open exactly while `open` says so
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || dialog.open === open) return;
    if (open) dialog.showModal();
    else dialog.close();
  });

  // the scrim belongs to the dialog element: a press outside its box is a press beside it (a keyboard "click" has
  // detail 0); a chosen place closes the menu as well
  const press = (event: MouseEvent<HTMLDialogElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const beside =
      event.target === event.currentTarget &&
      event.detail !== 0 &&
      (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom);
    const place = event.target instanceof Element && event.target.closest("a.sb-side-nav__item");
    if (beside || place) onClose();
  };

  return (
    <dialog
      ref={ref}
      id={id}
      className="sb-side-menu"
      aria-labelledby={`${id}-title`}
      onClick={press}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="sb-sheet__head">
        <h2 className="sb-sheet__title" id={`${id}-title`}>
          {title}
        </h2>
        <button className="sb-icon-button" type="button" aria-label={closeLabel} onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      <nav aria-labelledby={`${id}-title`}>
        <ul className="sb-side-menu__list">{children}</ul>
      </nav>
    </dialog>
  );
}
