# HalvenMotos

Interactive WebGL motorcycle showcase and private concierge booking application built with vanilla TypeScript, Vite, and Express.

## Features

- **WebGL Carousel Hero**: Exact side-profile studio photography for four 2025 production motorcycles (**Ducati Panigale V4 S**, **Yamaha MT-09 SP**, **Triumph Scrambler 1200 XE**, and **BMW R 1300 GS**) rendered with dynamic colour-room lighting, drag/wheel physics, and depth blur.
- **Per-Motorcycle Detail Pages**: Clicking any motorcycle triggers a shared-element transition into its dedicated showcase with engineering highlights, interactive factory ride modes, and chassis telemetry.
- **Full Technical Dossier & Concierge**: Switchable model comparison sheets and an Express-backed appointment portal with live studio slot availability, reference lookup, rescheduling, and cancellation.

## Requirements

- **Node.js**: `>= 22.0.0` (uses Node's native TypeScript type stripping in production `node server.ts`)

## Setup

```bash
npm install
```

Optional environment variables:

- `PORT`: Server port (defaults to `3000`).
- `NODE_ENV`: Set to `production` to serve prebuilt static assets from `dist/`.
- `DISABLE_HMR`: Set to `true` to disable Vite HMR/file watching in development.

## Scripts

| Script | Command | Description |
|---|---|---|
| `npm run dev` | `tsx server.ts` | Starts the Express + Vite middleware development server on `PORT` (default `3000`). |
| `npm run lint` | `tsc --noEmit` | Runs TypeScript type checking across client and server sources. |
| `npm run build` | `vite build` | Builds the production bundle into `dist/` and copies `src/assets/` into `dist/src/assets/`. |
| `npm start` | `NODE_ENV=production node server.ts` | Runs the production server serving `dist/` and API routes on `PORT` (default `3000`). |
| `npm run clean` | `rm -rf dist server.js` | Removes build artifacts. |

## API Endpoints

Arrangements are persisted atomically to `/data/arrangements.json`. All `/api/arrangements*` routes enforce sliding-window IP rate limiting (`25` requests per `15` minutes) and validate dates against the upcoming 10-day booking window (excluding today, past dates, and Sundays).

- `GET /api/health` — Health check (`{ ok: true }`).
- `GET /api/editions` — Returns the four motorcycle models, studio locations, and inquiry types.
- `GET /api/availability?studio=<studio>` — Returns remaining daily capacity (4 slots/day, closed Sundays) for the next 10 days.
- `POST /api/arrangements` — Creates a new confirmed arrangement (`201`) and returns a unique `HM-XXXXXX` reference code.
- `POST /api/arrangements/lookup` — Looks up an existing arrangement by `{ ref, email }` in the JSON request body.
- `PATCH /api/arrangements/:ref/reschedule` — Moves a `Confirmed` arrangement to an open studio/date (`409` if the booking is already `Cancelled` or the target date is full).
- `PATCH /api/arrangements/:ref/cancel` — Marks an arrangement as `Cancelled`.
