# Favorites and Collapse all

Two features on the `cl-game-recipe-order` PR: the owner's favourite recipes and gatherables, listed above everything, and one control that collapses or expands every section of a tab. Status: **approved, in progress.**

## Step 1: Favorites

### Decisions

- **The owner's, shared with everyone, like Known.**
  - The server document gains `favorites`: recipe and item keys (`<profession>:<spell id>`, `item:<id>`), once each.
  - Saves send one more change shape, `{ key, favorite }`. The function and the app check it with the same rules (`src/app/entries.ts`).
  - A document saved before this has no `favorites`, which reads as none. Nothing to migrate.
- **Recipes and gatherables.** Herbs and fish can be favourites too (answered by the owner). Other items (reagents such as vials) have no star: no tab's Favorites would show them.
- **Set in edit mode, like Known.**
  - While the owner edits an entry, a star toggle sits at the heading's top right, where the game shows its star. It always takes the far corner; on a recipe the Known checkbox sits left of it.
  - It changes the edit's draft. Save keeps it, Cancel drops it.
  - A favourite and a Known change made in one edit go to the server as two saves, as a note and Known do today.
- **Read mode.** A favourite shows a gold star in that corner, for everyone. Other entries show nothing there.
- **The list.**
  - Each tab gets a **Favorites** section above everything, Camping included. It holds that profession's favourite gatherables and recipes.
  - Each favourite also stays in its own section (Gathered or its category).
  - Order inside Favorites follows the list below it: gatherables first, by name, then recipes in the game order from this PR (grey skill, item level, name).
  - The section obeys Known only and the search like any other.
  - It collapses like any other (`<profession>:favorites`), and is hidden when empty.
  - Selecting an entry highlights both of its rows.
- **Rows stay unmarked.** No star in the list, as in the game.

### Stages

| # | Stage |
|---|---|
| 1a | Shared rules and function: `favorites` in the document, the `{ key, favorite }` change, tests. Store and loading read it. Done. |
| 1b | Detail pane: star toggle in edit mode, gold star in read mode. Saving and undo on failure. Done. |
| 1c | List: the Favorites section in `buildRows`, with tests. Done. |

## Step 2: Collapse all / Expand all

### Decisions

- **One toggle for the active tab.**
  - It collapses them all while any of the tab's sections is open.
  - Once all are collapsed, it opens them all.
  - Other tabs keep their own state.
  - The state is saved per browser, like single sections today (`collapsed`).
- **Inert while searching.** Search opens every section that has matches, as single headers do now.
- **Look and placement (revised by the owner).** A small chip in the section headers' art, with a gold − that turns into + once all sections are collapsed. It is 20 px, the size of the Known only checkbox. Dimmed while inert.
  - **Desktop:** at the right end of the Known only row, above the headers' own −/+ column.
  - **Mobile:** left of Search, with the same enlarged tap area as Known only. On wide phones the summary bar shrinks to make room for it.

### Stages

| # | Stage |
|---|---|
| 2a | The toggle's rule (which sections, which caption) as a pure function, with tests. The button on both layouts. Done. |
| 2b | QA on the PR preview: desktop and phone sizes, logged in and out, with search open. |

Each stage ends with `npm run check`, a push, and a pause for review on the PR preview. All in the main session.
