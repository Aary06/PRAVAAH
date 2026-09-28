# PRAVAAH — 2-Minute Judge Demo Script

**Setup (before judges arrive):** open the production URL in Chrome, Settings → *Reset workspace*, set Simulation Studio speed to **4× (~30 s)**. Keep `/dashboard` as the landing tab.

| Time | Screen | Say | Do |
| --- | --- | --- | --- |
| 0:00 | Overview | "PRAVAAH turns rainfall, soil, terrain, river level and history into one explainable village-level risk score." | Point at the metric row and the national map. |
| 0:15 | Overview | "Right now three villages are critical — Chungthang, Kedarnath, Joshimath." | Hover the red markers; open the *Villages on watch* table. |
| 0:30 | Predictions | "Every score is decomposed. No black box — judges can see *why*." | Click **Tapovan**; walk down the weighted factor bars. |
| 0:50 | Simulation Studio | "Let's watch a monsoon build up over a calm catchment." | Select **Lachen** (starts LOW). Press **Start simulation**. |
| 1:10 | Simulation Studio | "Soil saturates, the river rises, the score crosses 51 → HIGH, then 76 → CRITICAL, and an alert is issued automatically." | Let it run; narrate the timeline panel as steps land. |
| 1:35 | Alerts | "The officer acknowledges — the state persists, exportable for the incident log." | Click **Acknowledge** on the new Lachen alert. |
| 1:45 | Evacuation planner | "Warning becomes action: shelter capacity check and a readiness checklist. Routes are illustrative until field-verified." | Select Lachen; show the capacity bar. |
| 1:55 | Settings → Deploy | "Zero database, zero secrets, deployed on Vercel. The ML model, durable store and hardware plug into these same APIs next." | Show **Check API health** → *Healthy*. |

**If asked "is this real ML?"** — "Not yet. It's a transparent weighted engine so the pipeline is demonstrable end-to-end today; the XGBoost model replaces one function (`computeRisk`) without touching the UI or APIs."

**If asked "is the weather real?"** — Open *Weather intelligence*, fetch a forecast. "Yes — live Open-Meteo, deliberately kept separate from the simulated sensors so we never mix real and synthetic data."

**If the network drops:** everything except the weather feed and street tiles still works — the workspace is local.
