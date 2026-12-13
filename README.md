# Shopix – Our Shopping List

A mobile-first shopping list built  with React and [Vite](https://vite.dev/). There are two lists:

- **My list** – saved on the phone (`localStorage`), private to that phone.
- **Shared list** – one list stored online that everyone with the passcode can edit. Each phone asks for the passcode once and remembers it.

## Setting up the shared list (Netlify)

1. In Netlify, open the site → **Site configuration → Environment variables**.
2. Add a variable named `SHARED_LIST_PASSCODE` with the passcode you want to use, available to all deploy contexts.
3. Redeploy (**Deploys → Trigger deploy**) so the function picks it up.

The list is stored in [Netlify Blobs](https://docs.netlify.com/build/data-and-storage/netlify-blobs/) by the function in `netlify/functions/shared-list.mjs`. Deploy previews and branch deploys use a separate list, so testing never touches the real one. Changing the passcode in Netlify makes each phone ask for the new one.

The shared list needs Netlify Functions, so it only works on the deployed site (or with `netlify dev`); with `npm start` it shows "can't connect".

## Requirements

Node.js 20.19+ or 22.12+.

## Scripts

| Command | What it does |
| --- | --- |
| `npm install` | Install dependencies |
| `npm start` | Start the dev server on <http://localhost:3000> (also reachable from a phone on the same network via your computer's IP) |
| `npm run build` | Build for production into `build/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run the tests (Vitest) in watch mode; `npm test -- --run` runs them once |

## Project layout

- `index.html` – page shell; also applies the saved theme before the app loads
- `src/App.jsx` – app state, menu, produce list and toolbar
- `src/listOps.js` – list changes ("add", "rename", …) shared by the app and the server
- `src/useSharedList.js` – syncing the shared list (passcode, refreshing, offline changes)
- `netlify/functions/shared-list.mjs` – the shared list API
- `src/Todo.jsx`, `src/TodoList.jsx` – list rows
- `src/Todo.css` – all styles, including the themes
- `src/groceryItems.json` – the produce list groups and items
- `public/` – icons and the web app manifest

When adding a theme, update `THEMES` and `THEME_COLORS` in `src/App.jsx`, the colour map in `index.html`, and the `body.<theme>` and `.theme-dot.<theme>` rules in `src/Todo.css`.
