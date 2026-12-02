import type { Recipe } from "../data";
import { itemKey } from "../data/keys";
import { recipeKey } from "../data/model";

/** The entry the detail pane shows: a recipe, a gatherable or reagent by item id, or nothing. */
export type Selection = { kind: "recipe"; recipe: Recipe } | { kind: "item"; itemId: number } | null;

/** The note key of the selected entry, or null with nothing selected. */
export const selectionKey = (selection: Selection): string | null => !selection ? null
  : selection.kind === "recipe" ? recipeKey(selection.recipe) : itemKey(selection.itemId);
