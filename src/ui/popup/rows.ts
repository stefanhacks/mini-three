import { groupBy } from "../../collections";
import type { Item, Profession, Recipe } from "../../data";
import { itemKey } from "../../data/keys";

export type ListRow =
  | { kind: "header"; id: string; label: string; count: number; collapsed: boolean }
  | { kind: "recipe"; key: string; recipe: Recipe; known: boolean }
  | { kind: "item"; key: string; itemId: number };

/** Heights in the list, in CSS px: a section header's slot, an entry row, and the gap closing a section. */
export interface RowMetrics {
  header: number;
  row: number;
  gap: number;
}

export const DESKTOP_ROWS: RowMetrics = { header: 26, row: 20, gap: 6 };
/** Mobile rows are finger-sized: 34 px targets instead of 20. */
export const TOUCH_ROWS: RowMetrics = { header: 36, row: 34, gap: 8 };

/** The list's scrollbar width, at its right edge. */
export const LIST_SCROLLBAR = 17;
/** How far rows sit from the list's left edge. */
export const ROW_X = 4;
/** A row's width in a list `width` wide: up to the scrollbar, with a gap before it. */
export const listRowWidth = (width: number): number => width - LIST_SCROLLBAR - 9;
/** The header art's height: it sits in its slot with 4 px to spare, as the gap above the first row. */
export const headerArtHeight = (metrics: RowMetrics): number => metrics.header - 4;
/**
 * Where a section header's +/− is centred, from the list's left edge: in a header-tall square at the header's right
 * end, so its right gap matches the top and bottom ones.
 */
export const headerToggleX = (width: number, metrics: RowMetrics): number =>
  ROW_X + listRowWidth(width) - headerArtHeight(metrics) / 2;

export const rowHeight = (row: ListRow, next: ListRow | undefined, metrics: RowMetrics): number => {
  if (row.kind === "header") {
    return metrics.header;
  }
  return metrics.row + (next?.kind === "header" ? metrics.gap : 0);
};

interface RowSources {
  recipes: Recipe[];
  itemOf: (id: number) => Item;
  recipeKey: (recipe: Recipe) => string;
  /** Zones a gatherable is found in (herb nodes, fishing); search matches them too. */
  zonesOf: (id: number) => string[];
}

interface RowFilter {
  known: ReadonlySet<string>;
  /** Hide recipes that are not known. Gatherables are never filtered by this. */
  knownOnly: boolean;
  /** What the search field holds. Blank (or left out) means no search. */
  query?: string;
  /** Recipe and item keys the owner marked as favourites. Left out means none. */
  favorites?: ReadonlySet<string>;
}

/** The category that leads every profession's list, above even its gatherables. */
const CAMPING = "Camping";

/** Lowercase with accents removed ("Élixir" and "elixir" compare equal), for the search match. */
export const normalize = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/**
 * Flattens a profession into list rows: its favourites first (gatherables by name, then recipes in game order; each
 * also stays in its own section), its Camping category, then its gatherables (one section), then the rest
 * of its recipes by category in the game's category order, each in the order the game's profession window shows them:
 * grey skill, highest first, then the created item's level, highest first, then name. Empty sections are skipped;
 * collapsed sections keep their header only. With `knownOnly`, recipes that are not known are left out (and so are
 * sections left empty). With a `query`, only entries whose name contains it stay (a recipe also when one of its
 * reagents does, a gatherable also when one of its zones does: "Mulgore" finds Peacebloom), and collapsed sections
 * open up so every match shows.
 */
export const buildRows = (
  profession: Profession, collapsed: ReadonlySet<string>, sources: RowSources, filter: RowFilter,
): ListRow[] => {
  const rows: ListRow[] = [];
  const query = normalize((filter.query ?? "").trim());
  const searching = query !== "";
  const matches = (name: string) => normalize(name).includes(query);
  const section = (id: string, label: string, children: ListRow[]) => {
    if (children.length === 0) {
      return;
    }
    const isCollapsed = !searching && collapsed.has(id);
    rows.push({ kind: "header", id, label, count: children.length, collapsed: isCollapsed });
    if (!isCollapsed) {
      rows.push(...children);
    }
  };

  const isShown = (recipe: Recipe) => (!filter.knownOnly || filter.known.has(sources.recipeKey(recipe)))
    && (!searching || matches(recipe.name) || recipe.reagents.some(({ item }) => matches(sources.itemOf(item).name)));
  // Recipes that create nothing have no item level to compare.
  const itemLevel = (recipe: Recipe) => (recipe.item === undefined ? 0 : sources.itemOf(recipe.item).level);
  /** The shown recipes as rows, in the game's order. */
  const recipeRows = (recipes: Recipe[]): ListRow[] => recipes.filter(isShown)
    .sort((a, b) => b.trivialHigh - a.trivialHigh || itemLevel(b) - itemLevel(a) || a.name.localeCompare(b.name))
    .map((recipe): ListRow => {
      const key = sources.recipeKey(recipe);
      return { kind: "recipe", key, recipe, known: filter.known.has(key) };
    });
  /** The shown gatherables as rows, by name. */
  const itemRows = (itemIds: number[]): ListRow[] => itemIds
    .filter((itemId) => !searching || matches(sources.itemOf(itemId).name) || sources.zonesOf(itemId).some(matches))
    .sort((a, b) => sources.itemOf(a).name.localeCompare(sources.itemOf(b).name))
    .map((itemId): ListRow => ({ kind: "item", key: itemKey(itemId), itemId }));

  const favorites = filter.favorites ?? new Set<string>();
  section(`${profession.key}:favorites`, "Favorites", [
    ...itemRows(profession.gatherables.filter((itemId) => favorites.has(itemKey(itemId)))),
    ...recipeRows(sources.recipes.filter((recipe) => favorites.has(sources.recipeKey(recipe)))),
  ]);

  const byCategory = groupBy(sources.recipes, (recipe) => recipe.category);
  const categorySection = (category: Profession["categories"][number]) => section(
    `${profession.key}:cat:${category.id}`, category.name, recipeRows(byCategory.get(category.id) ?? []));
  // Camping is its own category id in each profession, so it is matched by name.
  const isCamping = (category: Profession["categories"][number]) => category.name === CAMPING;

  profession.categories.filter(isCamping).forEach(categorySection);
  section(`${profession.key}:gathered`, "Gathered", itemRows(profession.gatherables));
  profession.categories.filter((category) => !isCamping(category)).forEach(categorySection);
  return rows;
};

/** The ids of the sections `rows` shows, collapsed or not: what Collapse All and Expand All act on. */
export const sectionIds = (rows: ListRow[]): string[] => rows.flatMap((row) => row.kind === "header" ? [row.id] : []);

/** Whether every one of the sections `ids` is collapsed (none when there are none). */
export const allCollapsed = (collapsed: ReadonlySet<string>, ids: string[]): boolean =>
  ids.length > 0 && ids.every((id) => collapsed.has(id));

/**
 * Collapse All, or Expand All once all of `ids` are collapsed. Other sections (other tabs', or ones hidden by a
 * filter) keep their state.
 */
export const toggledAll = (collapsed: ReadonlySet<string>, ids: string[]): ReadonlySet<string> => {
  const expand = allCollapsed(collapsed, ids);
  const next = new Set(collapsed);
  ids.forEach((id) => (expand ? next.delete(id) : next.add(id)));
  return next;
};
