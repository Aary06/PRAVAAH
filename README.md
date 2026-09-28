<<<<<<< HEAD
# PRAVAAH 2.0 — Flood Risk Intelligence

**From rainfall to risk — before the flood arrives.**

> **Status: main project prototype (Plan B, adopted).** See [`docs/PROJECT.md`](docs/PROJECT.md) for the charter, PS-requirement mapping and scale-up roadmap, and [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) for the 2-minute judge demo.

A database-free, full-stack Next.js application for the SIH26192 prototype. It demonstrates the complete path from a synthetic observation to an explainable risk assessment, an exercise alert, and response planning.

> **Not an operational warning system.** The risk engine is an illustrative heuristic, not a trained XGBoost model or calibrated flood probability. Planning windows, telemetry, population, terrain attributes, shelter capacities and map connections are demo fixtures. Follow official local warnings for real emergencies.

## Run locally

1. Install Node.js 22.x and run `npm install`.
2. Run `npm run dev`.
3. Open `http://localhost:3000/dashboard`.

**No database, migration, environment variable, seed command, Supabase project, or API key is required.** The workspace starts with 24 populated village scenarios across nine states / union territories and 96 simulated sensors. Old PostgreSQL/Drizzle runtime code and packages have been removed. Any old `DATABASE_URL` in your local environment is ignored.

## Deploy to Vercel

1. Push this project to a Git repository, excluding `.env`, `.next`, `node_modules` and test artifacts.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Framework: **Next.js**. Root directory: **./**. Build command: **npm run build**. Output directory: **automatic**. Node.js: **22.x**.
4. Leave environment variables empty and deploy.
5. Visit `/dashboard` and `/api/health`. Health should return `ok: true` and `databaseRequired: false`.

Alternatively run `npx vercel --prod` from the project root after signing in to your Vercel account. `vercel.json` is included. Deployment still requires your repository/account authorization; this project does not automatically publish to your Vercel account.

Use a normal Next.js deployment, **not `output: export`**: stateless API route handlers provide prediction, telemetry validation, and the weather proxy.

## What is implemented

- **Overview:** populated risk map, regional filters, global village search, risk distribution, rainfall/risk chart, priority alerts, village watchlist and CSV export.
- **Risk map:** region filtering, marker selection, village focusing, sensor/rainfall/history/shelter layer toggles. Rainfall circles illustrate sensor intensity; they are not interpolated weather rasters.
- **Predictions:** selectable per-village assessments, six-factor weighted explanations, and risk-level filters.
- **Villages:** searchable grid/table views and detail pages with per-variable charts and contextual maps.
- **Sensors:** type/status/code filters, per-sensor values, and an interactive JSON telemetry console with server-side validation.
- **Alerts:** active/acknowledged/expired views, severity filters, individual/bulk acknowledgement and export. Repeated unchanged risk levels do not generate duplicate alerts. Moving to low risk expires active alerts.
- **Evacuation exercise:** illustrative shelter connections, capacity-shortfall checks, per-visit readiness checklist and downloadable JSON plan. No navigable route is claimed.
- **Event archive:** regional reference summaries with hazard filters and links to authority homepages. These are context, not validated training labels or sourced local measurements.
- **Simulation studio:** 10-step synthetic monsoon escalation with start, pause, resume, single-step, baseline reset, village selection and playback speeds. Normal speed is approximately two minutes; 4× and 12× modes accelerate demos. Pending requests and timers are cancelled when pausing or leaving the page.
- **What-if analysis:** rain, soil moisture, water level and forecast controls; calm/heavy-rain/cloudburst presets; stateless server evaluation.
- **Weather:** on-demand Open-Meteo model data, current conditions and next-24-hour chart, cached for ten minutes. Errors are shown honestly; no simulated weather is substituted. This data does not overwrite demo risk inputs.
- **Workspace settings:** JSON backup/import with size and schema validation, score recomputation, notification preference, local reset confirmation, deployment guide and API health check.
- **Responsive UI:** mobile navigation, reduced-motion support, keyboard-focus states and accessible dialogs.

## Architecture and persistence

**Browser:** React context holds the current workspace and mirrors it to `localStorage` under `pravaah-workspace-v2`. It contains scenario inputs, synthetic history, alerts, acknowledgement states and preferences. JSON backup/import moves it between browsers. Initial rendering uses a deterministic dated demo snapshot, not invented live timestamps.

**Server:** Vercel-compatible route handlers validate bounded inputs and compute risk on demand. They are stateless and do not write files, retain authoritative mutable process memory, or query a database. The bundled catalog is read-only application code.

**Weather:** `/api/weather/:id` uses the village registry to construct a fixed Open-Meteo URL. Requests have an eight-second upstream timeout, response validation and ten-minute caching. The free endpoint is suitable for non-commercial prototyping; check the provider's terms before commercial use.

### Important limitations

- Each browser has its **own** workspace. Nothing is shared between users, devices or origins. Same-origin tabs synchronize via storage events, using last-write-wins rather than collaborative editing.
- Clearing site data erases local work. A new deployment hostname has a different workspace. Storage failure falls back to session memory with an explicit warning; use exports to retain work.
- Playback controls, map selections, filters and readiness checklist ticks are UI state; the checklist is for the current visit and can be included in the exported exercise plan. Completed assessments and acknowledgements persist.
- APIs and the demo are intentionally **unauthenticated**. There is no claim of JWT, role-based security, device authentication, SMS delivery, or Supabase Realtime. Protect a hosted demo with Vercel deployment protection/firewall controls as appropriate.
- External telemetry receives a prediction response but is **not retained or broadcast**. Only a browser applying that response saves it to its workspace.
- For shared production use, add authenticated ingestion, audit logs, distributed rate limiting and an external durable store such as MongoDB or Redis. Do not replace this with a JSON file on Vercel or a global in-memory array.
- The overview map uses bundled public-domain Natural Earth vectors and needs no external tiles or API key. Detailed maps optionally load OpenStreetMap street tiles using normal browser caching and visible attribution; when unavailable, local regional geometry remains. Boundaries are generalized, not authoritative. Follow the OSM tile policy and choose a suitable hosted provider for higher traffic. Browser data persistence is not a claim of full offline/PWA support.

## API

### Read-only GET routes

| Endpoint | Result |
| --- | --- |
| `/api/health` | Application health, storage mode, model version; no DB check |
| `/api/villages` | Illustrative village catalog |
| `/api/villages/:id` | Individual village |
| `/api/sensors` | Simulated device inventory |
| `/api/predictions` | **Bundled baseline** predictions, not browser edits |
| `/api/alerts` | **Bundled baseline** alerts, not browser acknowledgements |
| `/api/historical-events` | Contextual regional event references |
| `/api/evacuation/:id` | Illustrative shelter metadata, explicitly unverified |
| `/api/weather/:id` | Open-Meteo model forecast, or a 502 error when unavailable |

### Stateless POST routes

All POST requests require `Content-Type: application/json` and are limited to 16 KB. Malformed JSON returns 400; invalid schema returns 422; unknown resources return 404; oversized bodies return 413; unsupported content types return 415.

- `/api/predict`: `villageId` (1–24), `rainfall` (0–150 mm/h), `soil` (0–100%), `water` (0–15 m), optional `forecast` (0–1000 mm/6h), optional `source` (`manual`, `demo`, `telemetry`).
- `/api/simulate`: `villageId` and `step` (integer 0–9).
- `/api/iot/telemetry` (alias `/api/sensors/readings`): `sensor_id` such as `RF-001`, `rainfall`, `soil_moisture`, `water_level`; optional bounded `temperature`, `humidity`, `slope_angle`. Auxiliary fields are validated but are not yet used in scoring or stored as separate telemetry history.

POST responses contain the evaluated snapshot and `persisted: false`. Terrain attributes are resolved from the registry rather than trusted from caller input. There is no long-running server simulation job.

## Risk methodology

The demonstrator blends a **rule-based composite index (40%)**, rainfall (20%), soil (15%), terrain (10%), water level (10%), and historical exposure (5%). The composite itself uses physical signals; it is **not independent ML evidence**. Longer rainfall windows in the simulator are synthetic aggregates, not timestamp-aligned field observations.

Risk bands: **0–25 Low**, **26–50 Moderate**, **51–75 High**, **76–100 Critical**. The rounded weighted sum determines the level. The planning-window formula is a demonstration convenience, not a validated time-to-inundation model.

Before real deployment: assemble provenance-tracked flood-target data, distinguish rainfall-led floods from GLOFs and landslides, use spatial and temporal holdouts, train/calibrate an actual flood model, evaluate recall and false-warning tradeoffs, validate lead times, field-check routes, and obtain authority approval. No accuracy, recall, official compliance or operational safety metrics are claimed here.

## Project layout

- `src/lib/catalog.ts`: typed village catalog, fixtures, immutable workspace transitions.
- `src/lib/risk-engine.ts`: shared pure explainable heuristic.
- `src/lib/validation.ts`: Zod request/backup validation and safe score reconstruction.
- `src/lib/api-handlers.ts`: bounded stateless handlers.
- `src/app/api/`: resource handlers, health and weather proxy.
- `src/components/workspace-provider.tsx`: local persistence and workspace actions.
- `src/components/overview.tsx`, `explorer.tsx`, `operations.tsx`: dashboard views.
- `src/components/simulation-studio.tsx`: cancellable browser-driven scenario playback.
- `src/components/settings-view.tsx`, `weather-panel.tsx`: portability, deployment and weather.
- `src/components/map-client.tsx`, `map-wrapper.tsx`, `charts.tsx`: client-only GIS and charts.
- `tests/`: deterministic risk/API tests and browser interaction checks.

## Validation

- `npx next typegen`
- `npm exec tsc -- --noEmit --pretty false`
- `npm run build`
- `npx tsx --test tests/core.test.ts`
- Install a browser using `npx playwright install --with-deps chromium`, start the app, then run `node tests/browser-smoke.mjs` (set `BASE_URL` if not running on localhost:3000).

## References

[Vercel Next.js deployment](https://vercel.com/docs/frameworks/full-stack/nextjs) · [Open-Meteo documentation](https://open-meteo.com/en/docs) · [OpenStreetMap attribution](https://www.openstreetmap.org/copyright) · [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/) · [Natural Earth public-domain terms](https://www.naturalearthdata.com/about/terms-of-use/)
=======
# PRAVAAH
AI-powered flash flood prediction and early warning system using multi-source environmental data, IoT sensors, ML risk scoring, GIS mapping, and evacuation support
>>>>>>> f86da24f56fdc87fbe57052b782b0d9f85673eab
