# Favorites and Collapse all

Two features on the `cl-game-recipe-order` PR: the owner's favourite recipes, listed above everything, and one control that collapses or expands every section of a tab. Status: **draft, for review. No code until approved.**

## Step 1: Favorites

### Decisions

- **The owner's, shared with everyone, like Known.**
  - The server document gains `favorites`: recipe keys, once each.
  - Saves send one more change shape, `{ key, favorite }`. The function and the app check it with the same rules (`src/app/entries.ts`).
  - A document saved before this has no `favorites`, which reads as none. Nothing to migrate.
- **Recipes only.** Gatherables (herbs, fish) can't be favourites.
- **Set in edit mode, like Known.**
  - While the owner edits an entry, a star toggle sits at the heading's top right, left of the Known checkbox. That is where the game shows its star.
  - It changes the edit's draft. Save keeps it, Cancel drops it.
  - A favourite and a Known change made in one edit go to the server as two saves, as a note and Known do today.
- **Read mode.** A favourite shows a gold star in that corner, for everyone. Other recipes show nothing there.
- **The list.**
  - Each tab gets a **Favorites** section above everything, Camping included. It holds that profession's favourite recipes.
  - Each favourite also stays in its own category.
  - Order inside Favorites: the game order from this PR (grey skill, item level, name).
  - The section obeys Known only and the search like any other.
  - It collapses like any other (`<profession>:favorites`), and is hidden when empty.
  - Selecting a recipe highlights both of its rows.
- **Rows stay unmarked.** No star in the list, as in the game.

### Stages

| # | Stage |
|---|---|
| 1a | Shared rules and function: `favorites` in the document, the `{ key, favorite }` change, tests. Store and loading read it. |
| 1b | Detail pane: star toggle in edit mode, gold star in read mode. Saving and undo on failure. |
| 1c | List: the Favorites section in `buildRows`, with tests. |

## Step 2: Collapse all / Expand all

### Decisions

- **One toggle for the active tab.**
  - It reads **Collapse All** while any of the tab's sections is open. A press collapses them all.
  - Once all are collapsed, it reads **Expand All**. A press opens them all.
  - Other tabs keep their own state.
  - The state is saved per browser, like single sections today (`collapsed`).
- **Inert while searching.** Search opens every section that has matches, as single headers do now.
- **Placement.**
  - **Desktop:** a button at the bottom left, under the list. That mirrors Search at the bottom right, and the game's Create All.
  - **Mobile:** an icon button (the existing `plus` and `minus` icons), on the controls row left of Search.
  - On wide phones the summary bar shrinks to make room for it.

### Stages

| # | Stage |
|---|---|
| 2a | The toggle's rule (which sections, which caption) as a pure function, with tests. The button on both layouts. |
| 2b | QA on the PR preview: desktop and phone sizes, logged in and out, with search open. |

Each stage ends with `npm run check`, a push, and a pause for review on the PR preview. All in the main session.
