import type { ProfessionKey } from "../data";
import type { BackgroundVariant } from "./backgroundNames";
import type { Selection } from "./selection";

export interface AppState {
  /** The open tab. */
  active: ProfessionKey;
  selection: Selection;
  /** Collapsed list section ids. */
  collapsed: ReadonlySet<string>;
  /** The mobile layout shows the detail pane over the list. Transient; desktop always shows both. */
  detailOpen: boolean;
  /** `recipeKey`s of the recipes the owner marked as known. From the server. */
  known: ReadonlySet<string>;
  /** `recipeKey`s and `itemKey`s of the entries the owner marked as favourites. From the server. */
  favorites: ReadonlySet<string>;
  /** Professions whose list shows only known recipes; each tab keeps its own Known only. Saved. */
  knownOnly: ReadonlySet<ProfessionKey>;
  /**
   * The search field: null while closed, else its text (blank shows everything). Filters the active tab's list.
   * Transient: never saved, kept across tabs and layout rebuilds.
   */
  search: string | null;
  /** The owner's notes by `recipeKey` (recipes) or `itemKey` (items). From the server. */
  notes: Readonly<Record<string, string>>;
  /** The background scene the owner picked. From the server; the default until it arrives, and on failure. */
  background: BackgroundVariant;
  /**
   * Whether `notes`, `known`, `favorites` and `background` arrived from the server yet: until then they are empty (the
   * default scene), and on failure stay so.
   */
  shared: "loading" | "ready" | "failed";
  /** The owner is logged in: notes, Known flags, favourites and the background can be edited. Transient. */
  canEdit: boolean;
  /** Why the last save of `key` failed (it was undone), until the next save or edit. Transient. */
  saveError: { key: string; message: string } | null;
  /**
   * The entry being edited: its unsaved note text, its unsaved favourite flag and, for recipes, its unsaved known flag
   * (absent for items). Transient: never saved, and cleared when the entry is left.
   */
  editing: { key: string; draft: string; favorite: boolean; known?: boolean } | null;
}

export interface Store {
  get: () => AppState;
  set: (patch: Partial<AppState>) => void;
  /** Returns a function that removes the listener. */
  subscribe: (listener: (state: AppState, previous: AppState) => void) => () => void;
}

/**
 * A tiny observable state holder. `persist` in storage.ts saves it through `subscribe`. A listener removed while
 * others are being notified is not called again, and one added then waits for the next change.
 */
export const createStore = (initial: AppState): Store => {
  let state = initial;
  let listeners: ((state: AppState, previous: AppState) => void)[] = [];
  return {
    get: () => state,
    set: (patch) => {
      const previous = state;
      state = { ...state, ...patch };
      const current = listeners;
      current.forEach((listener) => {
        if (listeners.includes(listener)) {
          listener(state, previous);
        }
      });
    },
    subscribe: (listener) => {
      listeners = [...listeners, listener];
      return () => {
        listeners = listeners.filter((entry) => entry !== listener);
      };
    },
  };
};
