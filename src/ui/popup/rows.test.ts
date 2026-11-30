import { describe, expect, it } from "vitest";
import type { Item, Profession, Recipe } from "../../data";
import { allCollapsed, buildRows, sectionIds, toggledAll } from "./rows";

const recipe = (id: number, category: number, yellow: number, name: string, learn?: number): Recipe => ({
  id, name, profession: "herbalism", category, trivialLow: yellow, trivialHigh: yellow + 40,
  source: "trainer", reagents: [], ...(learn !== undefined ? { learn } : {}),
});

const herbalism: Profession = {
  key: "herbalism",
  tier: "primary",
  name: "Herbalism",
  skillLine: 182,
  categories: [{ id: 1, name: "Smelting" }, { id: 2, name: "Empty" }],
  gatherables: [3, 2],
};

const names: Record<number, string> = { 2: "Tin Ore", 3: "Copper Ore" };
const sources = {
  recipes: [recipe(10, 1, 50, "Smelt Tin"), recipe(11, 1, 1, "Smelt Copper")],
  itemOf: (id: number): Item => ({ name: names[id] ?? "?", quality: 1, level: 0, icon: null }),
  recipeKey: (r: Recipe) => `herbalism:${r.id}`,
  zonesOf: (id: number): string[] => (id === 3 ? ["Mulgore", "Dun Morogh"] : []),
};

const none = { known: new Set<string>(), knownOnly: false };

describe("buildRows", () => {
  it("lists gatherables first, sorts sections, and skips empty categories", () => {
    const rows = buildRows(herbalism, new Set(), sources, none);
    expect(rows.map((row) => row.kind === "header" ? `# ${row.label}` : row.kind === "item"
      ? names[row.itemId] : row.recipe.name)).toEqual([
      "# Gathered", "Copper Ore", "Tin Ore", "# Smelting", "Smelt Tin", "Smelt Copper",
    ]);
  });

  it("puts the Camping category above the gatherables", () => {
    const camper: Profession = { ...herbalism, categories: [...herbalism.categories, { id: 4, name: "Camping" }] };
    const withTent = { ...sources, recipes: [...sources.recipes, recipe(12, 4, 1, "Tent")] };
    const rows = buildRows(camper, new Set(), withTent, none);
    expect(rows.filter((row) => row.kind === "header").map((row) => row.label))
      .toEqual(["Camping", "Gathered", "Smelting"]);
  });

  it("keeps only the header of a collapsed section", () => {
    const rows = buildRows(herbalism, new Set(["herbalism:gathered"]), sources, none);
    expect(rows[0]).toMatchObject({ kind: "header", collapsed: true, count: 2 });
    expect(rows[1]).toMatchObject({ kind: "header", label: "Smelting" });
  });

  it("marks known recipes, and with knownOnly keeps only those but leaves gatherables alone", () => {
    const known = new Set(["herbalism:10"]);
    const all = buildRows(herbalism, new Set(), sources, { known, knownOnly: false });
    expect(all.filter((row) => row.kind === "recipe").map((row) => row.kind === "recipe" && row.known))
      .toEqual([true, false]);

    const only = buildRows(herbalism, new Set(), sources, { known, knownOnly: true });
    expect(only.map((row) => row.kind === "header" ? `# ${row.label}` : row.kind === "item"
      ? names[row.itemId] : row.recipe.name)).toEqual([
      "# Gathered", "Copper Ore", "Tin Ore", "# Smelting", "Smelt Tin",
    ]);
    // Nothing known: the recipe section disappears entirely.
    expect(buildRows(herbalism, new Set(), sources, { known: new Set(), knownOnly: true }).map((row) => row.kind))
      .toEqual(["header", "item", "item"]);
  });

  it("orders recipes as the game does: grey skill, highest first, then item level, highest first, then name", () => {
    const levels: Record<number, number> = { 100: 15, 101: 25 };
    const making = (r: Recipe, item: number): Recipe => ({ ...r, item });
    const recipes = [recipe(1, 1, 20, "Low"), making(recipe(2, 1, 60, "Bear Steak"), 100),
      making(recipe(3, 1, 60, "Venison"), 101), recipe(4, 1, 60, "Acid"), recipe(5, 1, 60, "Dye", 1),
      recipe(6, 1, 90, "High", 1)];
    const itemOf = (id: number): Item => ({ ...sources.itemOf(id), level: levels[id] ?? 0 });
    expect(buildRows(herbalism, new Set(), { ...sources, recipes, itemOf }, none)
      .flatMap((row) => row.kind === "recipe" ? [row.recipe.name] : []))
      .toEqual(["High", "Venison", "Bear Steak", "Acid", "Dye", "Low"]);
  });

  it("lists favourites first, gatherables then recipes, filtered and collapsed like any section", () => {
    const show = (rows: ReturnType<typeof buildRows>) => rows.map((row) => row.kind === "header" ? `# ${row.label}`
      : row.kind === "item" ? names[row.itemId] : row.recipe.name);
    const favorites = new Set(["herbalism:11", "item:2", "item:99"]);
    expect(show(buildRows(herbalism, new Set(), sources, { ...none, favorites }))).toEqual([
      "# Favorites", "Tin Ore", "Smelt Copper", "# Gathered", "Copper Ore", "Tin Ore",
      "# Smelting", "Smelt Tin", "Smelt Copper",
    ]);
    // Known only leaves the unknown recipe out of Favorites too; gatherables stay.
    expect(show(buildRows(herbalism, new Set(), sources, { ...none, favorites, knownOnly: true })))
      .toEqual(["# Favorites", "Tin Ore", "# Gathered", "Copper Ore", "Tin Ore"]);
    expect(show(buildRows(herbalism, new Set(["herbalism:favorites"]), sources, { ...none, favorites })).slice(0, 2))
      .toEqual(["# Favorites", "# Gathered"]);
    expect(show(buildRows(herbalism, new Set(), sources, { ...none, favorites, query: "copper" }))).toEqual([
      "# Favorites", "Smelt Copper", "# Gathered", "Copper Ore", "# Smelting", "Smelt Copper",
    ]);
  });

  describe("with a query", () => {
    const labels = (rows: ReturnType<typeof buildRows>) => rows.map((row) => row.kind === "header" ? `# ${row.label}`
      : row.kind === "item" ? names[row.itemId] : row.recipe.name);
    // Smelting turns Copper Ore into a bar: the recipes reference ore items by reagent.
    const withReagents = {
      ...sources,
      recipes: [
        { ...recipe(10, 1, 50, "Smelt Tin"), reagents: [{ item: 2, count: 1 }] },
        { ...recipe(11, 1, 1, "Fundição Élfica"), reagents: [{ item: 3, count: 1 }] },
      ],
    };

    it("ignores case and accents, and drops the sections left without matches", () => {
      expect(labels(buildRows(herbalism, new Set(), withReagents, { ...none, query: "FUNDICAO" })))
        .toEqual(["# Smelting", "Fundição Élfica"]);
      expect(labels(buildRows(herbalism, new Set(), withReagents, { ...none, query: "  élfica " })))
        .toEqual(["# Smelting", "Fundição Élfica"]);
      expect(buildRows(herbalism, new Set(), withReagents, { ...none, query: "zzz" })).toEqual([]);
    });

    it("matches a recipe by its reagents, and gatherables by their own name", () => {
      expect(labels(buildRows(herbalism, new Set(), withReagents, { ...none, query: "copper" })))
        .toEqual(["# Gathered", "Copper Ore", "# Smelting", "Fundição Élfica"]);
    });

    it("matches gatherables by the zones they are found in, not recipes by their reagents' zones", () => {
      expect(labels(buildRows(herbalism, new Set(), withReagents, { ...none, query: "mulgore" })))
        .toEqual(["# Gathered", "Copper Ore"]);
    });

    it("shows matches in collapsed sections, and still applies known only", () => {
      const collapsed = new Set(["herbalism:gathered", "herbalism:cat:1"]);
      expect(labels(buildRows(herbalism, collapsed, withReagents, { ...none, query: "ore" })))
        .toEqual(["# Gathered", "Copper Ore", "Tin Ore", "# Smelting", "Smelt Tin", "Fundição Élfica"]);
      const known = new Set(["herbalism:10"]);
      expect(labels(buildRows(herbalism, collapsed, withReagents, { known, knownOnly: true, query: "ore" })))
        .toEqual(["# Gathered", "Copper Ore", "Tin Ore", "# Smelting", "Smelt Tin"]);
      // A blank query is no query: the collapsed state holds.
      expect(buildRows(herbalism, collapsed, withReagents, { ...none, query: "  " })
        .every((row) => row.kind === "header"))
        .toBe(true);
    });
  });
});

describe("collapse and expand all", () => {
  it("collapses every shown section, then expands them, leaving other sections alone", () => {
    const ids = sectionIds(buildRows(herbalism, new Set(["herbalism:gathered"]), sources, none));
    expect(ids).toEqual(["herbalism:gathered", "herbalism:cat:1"]);
    const start = new Set(["herbalism:gathered", "alchemy:cat:9"]);
    expect(allCollapsed(start, ids)).toBe(false);
    const collapsed = toggledAll(start, ids);
    expect([...collapsed].sort()).toEqual(["alchemy:cat:9", "herbalism:cat:1", "herbalism:gathered"]);
    expect(allCollapsed(collapsed, ids)).toBe(true);
    expect([...toggledAll(collapsed, ids)]).toEqual(["alchemy:cat:9"]);
    expect(allCollapsed(new Set(), [])).toBe(false);
  });
});
