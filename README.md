# WoW: Hantō

Personal assistant for the WoW: Forever profession system, tuned for a specific character. Built with Vite, TypeScript and Pixi.js, with, and largely to explore, Claude AI.

## Requirements

Node 22 (see `.nvmrc`).

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Local dev server |
| `npm run data` | Regenerates `src/data/*.json`, see [docs/DATA.md](docs/DATA.md) |
| `npm run build` | Production build into `dist` |
| `npm run preview` | Serve the `dist` build locally |
| `npm run typecheck` | `tsc` |
| `npm run lint` | ESLint |
| `npm run test` | All Vitest tests |
| `npm run test:fast` | Vitest, skipping tests tagged `@slow` |
| `npm run check` | Typecheck, lint, fast tests and build, in that order |

## Deploys

Netlify builds `main` and every PR (`netlify.toml`). Branch deploys are off, so a branch gets a preview only through its PR:

- Production (`main`): https://zus-hantou.netlify.app
- PR preview: `https://deploy-preview-<pr-number>--zus-hantou.netlify.app`

## Owner notes

Notes, Known flags, favourites and the background scene are the owner's, shared with every visitor. They live in Netlify Blobs behind one Netlify Function (`netlify/functions/notes.mts`, logic in `src/server/notesApi.ts`):

- `GET /api/notes`: everyone. `PUT /api/notes`: the owner only, one change per request. `GET /api/session`: checks a key.
- The edit key is the `NOTES_EDIT_KEY` environment variable (Functions scope). Production has the real key; give Deploy Previews a different, throwaway value to test edits on a PR. To revoke the key, change it and redeploy.
- Production uses the `owner-notes` store, every other deploy `owner-notes-preview`, so previews never touch the owner's notes. Stores appear on first write.
- The lock that logs in shows only when the address has `?zu` (any value), or once this browser holds a key. The browser keeps the key in `localStorage`.

## License

[Unlicense](LICENSE) (public domain).
