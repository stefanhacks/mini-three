import type { Container } from "pixi.js";
import { keyboardShift } from "../layout";
import type { DetailPane } from "./detail";
import type { Geometry } from "./geometry";
import type { NotesField } from "./notesField";
import type { SearchField } from "./searchField";

/** Room kept between the notes field and the top of the on-screen keyboard. */
const KEYBOARD_MARGIN = 8;
/** The detail pane's frame width: the notes field is clipped inside it. */
const PANE_INSET = 2;

/**
 * The band of the layout viewport the on-screen keyboard leaves visible, from `visualViewport`. Also puts back the
 * page scroll iOS may add to show a focused field, once the field lets go.
 */
export const watchKeyboardBand = (fields: HTMLElement[]) => {
  const viewport = window.visualViewport;
  let band = { top: 0, bottom: window.innerHeight };
  const read = () => {
    band = viewport ? { top: viewport.offsetTop, bottom: viewport.offsetTop + viewport.height }
      : { top: 0, bottom: window.innerHeight };
  };
  const resetScroll = () => window.scrollTo(0, 0);
  read();
  viewport?.addEventListener("resize", read);
  viewport?.addEventListener("scroll", read);
  fields.forEach((field) => field.addEventListener("focusout", resetScroll));
  return {
    band: () => band,
    destroy: () => {
      viewport?.removeEventListener("resize", read);
      viewport?.removeEventListener("scroll", read);
      fields.forEach((field) => field.removeEventListener("focusout", resetScroll));
    },
  };
};

/**
 * Keeps the DOM fields on their canvas slots, moved every frame (cheap when nothing moved) so they follow the popup's
 * scale, the pane's scrolling and the window size: the notes textarea over the detail pane's note block while a note
 * is edited, and the search input in the list's first row slot, hidden while the mobile detail pane covers the list.
 * With `keyboard` (mobile), the whole frame moves up through its pivot just enough to keep the edited note above the
 * on-screen keyboard.
 */
export const trackFields = ({ win, detail, g, notesField, searchField, keyboard, isEditing, paneOpen, listShown }: {
  win: Container;
  detail: DetailPane;
  g: Geometry;
  notesField: NotesField;
  searchField: SearchField;
  keyboard: ReturnType<typeof watchKeyboardBand> | null;
  isEditing: () => boolean;
  paneOpen: () => boolean;
  listShown: () => boolean;
}) => {
  const shiftFrame = (shift: number) => {
    if (win.pivot.y !== shift) {
      win.pivot.y = shift;
    }
  };
  detail.view.onRender = () => {
    const box = isEditing() ? detail.noteBox() : null;
    if (!box) {
      shiftFrame(0);
      return;
    }
    const { x, y, width, height } = box;
    if (keyboard) {
      // Mobile runs at scale 1, so the field's unshifted top is plain arithmetic.
      const top = win.y + g.detail.y + y;
      const { top: visibleTop, bottom: visibleBottom } = keyboard.band();
      shiftFrame(document.activeElement === notesField.element && paneOpen()
        ? keyboardShift(top, top + height, visibleTop, visibleBottom, KEYBOARD_MARGIN) : 0);
    }
    const { a, tx, ty } = detail.view.worldTransform;
    // The pane's content is masked but the DOM field is not: clip it to the pane when it scrolls past an edge.
    const clip = { top: Math.max(0, PANE_INSET - y), bottom: Math.max(0, y + height - (g.detail.h - PANE_INSET)) };
    notesField.place(tx + x * a, ty + y * a, width, height, a, clip);
  };
  win.onRender = () => {
    searchField.setVisible(listShown());
    const { a, tx, ty } = win.worldTransform;
    searchField.place(tx + g.search.x * a, ty + g.search.y * a, g.search.w, g.search.h, a);
  };
};
