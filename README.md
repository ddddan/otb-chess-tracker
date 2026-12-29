# OTB Chess Tracker

A browser-based dashboard for reviewing over-the-board chess games from a PGN file.

## Features

- Select a `.pgn` file from your device. The file is read and analyzed in the browser.
- View the imported games in a collapsible table, including player names, ratings, date, result, and ECO code. After choosing a player, the table is filtered to games involving that player.
- Bound the table and chart analysis with start and end date dropdowns populated from valid game dates in the loaded PGN. The full file range is selected by default, and start dates after end dates are rejected.
- Explore win, draw, and loss counts by quarter and by the side you played.
- Compare results by ECO opening separately for games played as White and Black. Hover over an ECO code to see its opening name.
- See the charts in a responsive layout: two columns on desktop and one column on smaller screens.
- View a selected filename in the file picker before or after analysis.

After importing a PGN, choose a player from the dropdown populated with names in the file's `White` and `Black` headers. The charts update when you choose a different player or date range. Only complete, valid game dates can be selected; games without one are excluded when date filtering is available. ECO charts include games that have an ECO header.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

To run the production build locally:

```bash
npm run build
npm run start
```

## Run with Docker

The Docker image listens on port `8080`:

```bash
docker build -t otb-chess-tracker .
docker run --rm -p 8080:8080 otb-chess-tracker
```

Then open [http://localhost:8080](http://localhost:8080).

## Available npm scripts

- `npm run dev` — start the development server.
- `npm run build` — create an optimized production build.
- `npm run start` — serve the production build.
- `npm run lint` — run Next.js linting.

## Project structure

- `app/page.tsx` — page layout and analysis state.
- `app/ui/` — file picker, game table, and chart components.
- `app/lib/dataProcessing.js` — PGN parsing and result aggregation.
- `app/lib/eco.json` — ECO opening data used by the table tooltip and chart.
