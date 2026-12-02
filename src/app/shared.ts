import { DEFAULT_BACKGROUND } from "../ui/art/backgroundNames";
import { readEntries } from "./entries";
import type { AppState, Store } from "./store";

export const NOTES_URL = "/api/notes";

/** The store fields a server answer sets: its entries as sets, on the default scene until the owner picks one. */
export const sharedState = (value: unknown): Pick<AppState, "notes" | "known" | "favorites" | "background"> => {
  const { notes, known, favorites, background = DEFAULT_BACKGROUND } = readEntries(value);
  return { notes, known: new Set(known), favorites: new Set(favorites), background };
};

/**
 * Loads the owner's notes, Known flags, favourites and background scene into the store, once at startup. Anything but
 * a readable answer marks them failed: the app stays usable, without notes and on the default scene.
 */
export const loadShared = async(store: Store, fetchJson: typeof fetch = fetch) => {
  try {
    const response = await fetchJson(NOTES_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`${NOTES_URL} answered ${response.status}`);
    }
    store.set({ ...sharedState(await response.json()), shared: "ready" });
  } catch {
    store.set({ shared: "failed" });
  }
};
