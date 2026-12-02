import { describe, expect, it } from "vitest";
import { MAX_NOTE_LENGTH, noteFromDraft } from "./entries";
import {
  cancelEdit, editStillValid, saveEdit, setDraft, setFavoriteDraft, setKnownDraft, startEdit,
} from "./notesEdit";
import { createStore } from "./store";
import { emptySaved, fromSaved } from "./storage";

/** The owner, logged in, once the shared entries have loaded. */
const owner = () => ({ ...fromSaved(emptySaved()), canEdit: true, shared: "ready" as const });

describe("notes editing", () => {
  it("saves the trimmed draft, within the length limit", () => {
    expect(noteFromDraft("  buy vials \n")).toBe("buy vials");
    expect(noteFromDraft("x".repeat(MAX_NOTE_LENGTH + 5))).toHaveLength(MAX_NOTE_LENGTH);
  });

  it("saves only what changed, each with the change that undoes it", () => {
    const store = createStore({ ...owner(), notes: { "alchemy:7": "old" } });
    startEdit(store, "alchemy:7", true);
    setDraft(store, "alchemy:7", " old ");
    expect(saveEdit(store)).toEqual([]);
    startEdit(store, "alchemy:7", true);
    setDraft(store, "alchemy:7", "");
    setKnownDraft(store, true);
    expect(saveEdit(store)).toEqual([
      { change: { key: "alchemy:7", note: "" }, undo: { key: "alchemy:7", note: "old" } },
      { change: { key: "alchemy:7", known: true }, undo: { key: "alchemy:7", known: false } },
    ]);
    expect(store.get().notes).toEqual({});
    expect([...store.get().known]).toEqual(["alchemy:7"]);
  });

  it("keeps an edit only while its entry is open in the list", () => {
    const base = { ...fromSaved(emptySaved()), detailOpen: true, canEdit: true,
      editing: { key: "item:1", draft: "x", favorite: false } };
    expect(editStillValid(base, "item:1")).toBe(true);
    expect(editStillValid(base, "item:2")).toBe(false);
    expect(editStillValid(base, null)).toBe(false);
    expect(editStillValid({ ...base, detailOpen: false }, "item:1")).toBe(false);
    expect(editStillValid({ ...base, editing: null }, "item:1")).toBe(false);
    expect(editStillValid({ ...base, canEdit: false }, "item:1")).toBe(false);
  });

  it("starts no edit unless the owner is logged in and the notes have loaded", () => {
    const store = createStore(fromSaved(emptySaved()));
    startEdit(store, "item:1", false);
    expect(store.get().editing).toBeNull();
    // Before the notes arrive the draft would start empty, and saving it would erase the server's note.
    store.set({ canEdit: true });
    startEdit(store, "item:1", false);
    expect(store.get().editing).toBeNull();
    store.set({ shared: "failed" });
    startEdit(store, "item:1", false);
    expect(store.get().editing).toBeNull();
    store.set({ shared: "ready" });
    startEdit(store, "item:1", false);
    expect(store.get().editing?.key).toBe("item:1");
  });

  it("applies the known flag with the note on Save, and drops both on Cancel", () => {
    const store = createStore(owner());
    startEdit(store, "alchemy:7837", true);
    setKnownDraft(store, true);
    expect(store.get().known.has("alchemy:7837")).toBe(false);
    cancelEdit(store);
    expect(store.get().known.has("alchemy:7837")).toBe(false);
    startEdit(store, "alchemy:7837", true);
    setKnownDraft(store, true);
    saveEdit(store);
    expect(store.get().known.has("alchemy:7837")).toBe(true);
    expect(store.get().editing).toBeNull();
  });

  it("saves a favourite flag on items and recipes, undone by its opposite, and drops it on Cancel", () => {
    const store = createStore({ ...owner(), favorites: new Set(["alchemy:7"]) });
    startEdit(store, "item:2", false);
    setFavoriteDraft(store, true);
    cancelEdit(store);
    expect([...store.get().favorites]).toEqual(["alchemy:7"]);
    startEdit(store, "item:2", false);
    setFavoriteDraft(store, true);
    expect(saveEdit(store)).toEqual([
      { change: { key: "item:2", favorite: true }, undo: { key: "item:2", favorite: false } },
    ]);
    startEdit(store, "alchemy:7", true);
    expect(store.get().editing?.favorite).toBe(true);
    setFavoriteDraft(store, false);
    saveEdit(store);
    expect([...store.get().favorites]).toEqual(["item:2"]);
  });
});
