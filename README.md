# TalentFlow (Front-End Only)

Mini hiring platform implementing Jobs, Candidates, and Assessments with a simulated REST API and local persistence.

## Tech
- Vite + React + TypeScript + TailwindCSS
- MirageJS as the network layer with latency and error injection
- Dexie (IndexedDB) for local persistence and seeding
- React Router, React Query, dnd-kit, react-window, react-hook-form, zod

## Run locally
```bash
npm install
npm run dev
```

## Build
```bash
npm run build && npm run preview
```

## Architecture
- `src/mocks/server.ts`: Mirage server exposing REST endpoints with latency (200–1200ms) and ~8% failure for writes. Endpoints match spec.
- `src/persistence/db.ts`: Dexie schema, seeders (25 jobs, 1000 candidates, timelines, 3 assessments), and write-through helper.
- Feature modules under `src/features/*`:
  - Jobs: jobs board with pagination, filtering, modal create, archive/unarchive, drag-and-drop reorder with optimistic update + rollback, deep link.
  - Candidates: virtualized list (1000+), search, server-like filter, profile with timeline, simple kanban to move stages, notes with @mentions rendering.
  - Assessments: job-specific builder with sections/questions, live preview, validation rules and conditional rendering basics, persistence and submission stored locally.

## Persistence model
All resources live in IndexedDB (Dexie). Mirage reads/writes through Dexie, so refresh restores state. Errors and latency are injected at the API layer, not the DB.

## Deployment
Any static host (Netlify, Vercel, GitHub Pages). Build with `npm run build` and deploy `dist/`.

## Decisions
- Mirage used instead of MSW to keep a single runtime and easy seeding.
- React Query for caching and optimistic updates.
- dnd-kit for robust DnD (jobs reorder, kanban transitions simplified with buttons for clarity).
- Validation and form runtime sketched with types; can be expanded using zod/resolvers.

## Known gaps / follow-ups
- More robust error toasts and retry UI.
- Full kanban drag-and-drop between columns.
- Richer assessment validation and conditional logic editor UI.
