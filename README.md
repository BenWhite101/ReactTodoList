# Shopix – Our Shopping List

A mobile-first shopping list built with React and [Vite](https://vite.dev/). Items and the chosen theme are saved in the browser's `localStorage`.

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
- `src/Todo.jsx`, `src/TodoList.jsx` – list rows
- `src/Todo.css` – all styles, including the themes
- `src/groceryItems.json` – the produce list groups and items
- `public/` – icons and the web app manifest

When adding a theme, update `THEMES` and `THEME_COLORS` in `src/App.jsx`, the colour map in `index.html`, and the `body.<theme>` and `.theme-dot.<theme>` rules in `src/Todo.css`.
