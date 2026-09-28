# PRAVAAH — Project Charter (Plan B, adopted)

**Decision:** The database-free, Vercel-deployable Next.js build is the **main PRAVAAH prototype** for SIH26192.
The earlier blueprint (React + FastAPI + Supabase + XGBoost monorepo, "Plan A") is retained as the **scale-up roadmap**, not as a prerequisite for the demo.

## Why Plan B

| Concern | Plan A (monorepo) | Plan B (this build) |
| --- | --- | --- |
| Time to a working demo | Weeks: 3 services, DB, auth, ML pipeline | Done: one repo, one deploy |
| Judge demo reliability | Depends on Supabase + Render + Vercel all being up | Static pages + stateless functions; workspace is in the browser |
| Cost / credentials | Supabase project, Render container, secrets | Zero env vars, zero paid services |
| Explainability | Model outputs need a separate explanation layer | Every score ships with its weighted factors |
| Failure modes | Cold starts, DB migrations, CORS | Weather feed can fail gracefully; everything else is local |

Plan B lets the team spend its remaining time on the **model, data, and pitch**, instead of infrastructure.

## What is in scope for the prototype

- 24 villages / 9 states-UTs, 96 simulated sensors, 6 historical reference events
- Explainable hybrid risk engine (`heuristic-v2`) with LOW / MODERATE / HIGH / CRITICAL banding
- Live risk map (bundled Natural Earth basemap; optional OSM tiles), predictions, villages, sensors, alerts, evacuation planner, event archive
- Simulation Studio: 10-step guided escalation + manual what-if analysis
- Stateless APIs: `/api/predict`, `/api/simulate`, `/api/iot/telemetry`, `/api/weather/:id`
- Browser workspace with JSON backup/import and CSV report export
- Open-Meteo weather feed (real, clearly separated from simulated inputs)

## Explicitly out of scope (and stated honestly in the UI)

- Trained ML model / validated recall metrics
- Multi-user shared state, authentication, RBAC
- SMS / WhatsApp / official warning dissemination
- Field-verified shelters or navigable evacuation routes
- Physical ESP32 hardware (the telemetry API is ready for it)

## Mapping to the SIH26192 problem statement

| PS requirement | Where it lives in Plan B | Status |
| --- | --- | --- |
| Multi-source data (rainfall, soil, slope, historical, IoT) | `src/lib/risk-engine.ts` inputs; `src/lib/catalog.ts` fixtures | Prototype (synthetic + real weather) |
| Prediction model | `computeRisk()` — weighted, explainable | Heuristic; ML upgrade path documented |
| Hyper-local village/ward warnings | Per-village scores, alerts, map markers | Done |
| Actionable evacuation lead time | `leadTimeMinutes` + Evacuation planner | Illustrative formula |
| Real-time IoT ingestion | `POST /api/iot/telemetry` (Zod-validated) | Done (stateless) |
| Historical landslide inventory as supporting factor | `historicalEventCount` (5% weight) + Event archive | Done |
| GIS visualisation | Leaflet + react-leaflet, layer toggles | Done |
| Alerting | Auto-issued on level transitions, ack workflow | Done (in-app only) |

## Roadmap — how Plan A pieces plug in later

Each step is independent and additive; none is required for the demo.

1. **Real training data → `predict.py`**
   Train XGBoost on a flood-target dataset; export `metadata.json` with feature order.
   Swap the composite factor in `risk-engine.ts` for a call to a `/api/ml` function (or a tiny FastAPI service). Interface stays `RiskInputs → RiskResult`.
2. **Durable shared state**
   Add MongoDB Atlas / Upstash Redis / Supabase behind `src/lib/api-handlers.ts`. The browser workspace format (`Session`) is already the storage schema.
3. **Auth + roles**
   NextAuth or Supabase Auth; gate POST routes and the acknowledge workflow.
4. **Physical IoT**
   ESP32 → HTTPS POST to `/api/iot/telemetry` with the documented payload. Add a device key header once auth exists.
5. **Realtime**
   Replace the per-browser `storage` event sync with SSE/WebSocket from the durable store.
6. **Dissemination**
   Alert engine → SMS gateway / CAP feed, only after authority sign-off.

## Team split (4 people)

| Person | Owns | First deliverables |
| --- | --- | --- |
| ML | `risk-engine.ts`, `ml/` (new) | Dataset inventory, first XGBoost notebook, feature parity with `RiskInputs` |
| Backend | `src/app/api/*`, `api-handlers.ts`, `validation.ts` | Durable store adapter, device-key auth |
| Frontend | `src/components/*`, `globals.css` | Polish, a11y pass, pitch screenshots |
| IoT / Integration | `iot/` (new), tests, deployment | ESP32 sketch posting to `/api/iot/telemetry`, Vercel prod deploy |

## Branching

`main` (deployable) · `develop` · `feature/ml`, `feature/backend`, `feature/frontend`, `feature/iot`.
Vercel previews every PR automatically.

## Definition of done for the SIH submission

- [ ] Production URL on Vercel, `/api/health` returns `databaseRequired: false`
- [ ] 2-minute demo rehearsed (see `docs/DEMO_SCRIPT.md`)
- [ ] `npm run build`, `tests/core.test.ts`, `tests/browser-smoke.mjs` all green
- [ ] PPT architecture slide matches `docs/PROJECT.md` (no claims beyond what runs)
- [ ] Every "illustrative / not validated" disclaimer still visible in the UI
