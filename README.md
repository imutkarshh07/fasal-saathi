# फसल साथी (Fasal Saathi) - Crop Advisor for Bihar

PromptWars x Quad Patna hackathon - AgriTech Bihar track. Solo build.

**Live demo:** https://fasal-saathi-eight.vercel.app/ (mirror: https://imutkarshh07.github.io/fasal-saathi/)

**The problem.** Bihar's smallholders farm some of India's most flood-exposed land (BSDMA: 28 of 38 districts are flood-prone, 15 extremely so) while the south faces drought. Generic crop advice ignores all of this. A farmer in Darbhanga and a farmer in Gaya get the same answer today.

**What the app does.** A farmer picks district, land type, irrigation and season (Hindi-first UI, English toggle for judges), and can photograph their Soil Health Card. The app then shows:

1. **Soil intelligence** - Gemini vision reads pH, N, P, K and organic carbon off the card photo (manual entry fallback).
2. **Weather and flood intelligence** - live elevation, 30-day rainfall and 10-day forecast (Open-Meteo), distance to the nearest major river, and the district's official BSDMA flood-proneness class, combined into a transparent flood-risk score (Low/Medium/High). A drought banner appears when monsoon rainfall collapses.
3. **Crop plan (LLM + grounded notes)** - a recommendation call to Gemini constrained to a curated note set (ICAR/IRRI/KVK/Bihar advisories): 3 ranked crops with reasons and flood-tolerance ratings, crops to avoid, a month-wise sowing/irrigation/fertiliser/harvest calendar, and alert banners. Flood-prone profiles get submergence-tolerant varieties (Swarna-Sub1 etc.) and alternatives like makhana or jute where they fit.

Advice text is in simple Hindi (Devanagari). The app is a static page (~40 KB, no frameworks), works on a basic phone, and caches the last plan locally for offline viewing.

## Approach and architecture

This is a recommender, not an autonomous agent. There are no loops, tools or self-directed actions: one user action triggers one data fetch and at most one model call.

```
browser (static page, no backend)
  |- js/env.js     Open-Meteo (weather, elevation) + BSDMA class + river distance  -> flood score
  |- js/gemini.js  -> server.js on Render (holds the key) -> Gemini, constrained to curated notes in js/data.js          -> JSON plan
  |- js/app.js     renders gauge, sparkline, crop cards, timeline calendar
  '- js/i18n.js    Hindi-first strings with English toggle
```

Flood score (0-100) is a transparent weighted blend of four inputs: BSDMA district flood class, elevation, distance to the nearest major river and forecast rain (rain counts less outside the monsoon). Bands: Low, Medium, High. The model is only asked to choose and explain crops from the supplied notes and the computed environment, and must answer in a fixed JSON shape that the UI renders. Without the server, the app serves precomputed plans for two demo profiles (clearly badged "Demo data").

## Run it

No build step. Open `index.html` or serve the folder:

```bash
python3 -m http.server 8000
```

Demo mode works with zero setup (the default): live weather/flood data plus precomputed plans.

Live AI (soil-card reading and fresh crop plans) runs through `server.js`, a dependency-free Node server, so no API key is ever in the browser or this repo. It serves the site, `GET /health` and `POST /api/gemini`.

```bash
GEMINI_API_KEY=your-key node server.js   # http://localhost:8000
```

Deploy on Render (free plan) with the included `render.yaml` Blueprint: New > Blueprint, pick this repo, enter `GEMINI_API_KEY` when asked. Then set `PROXY_URL` in `js/config.js` to the service URL so a static frontend (GitHub Pages, Vercel) can call it. Free Render services sleep when idle, so the page pings `/health` on load, shows an "AI is waking up" note, waits up to 25 seconds, and falls back to demo mode if the server does not answer.

The API accepts POST only, from allowed origins only (GitHub Pages, the Render URL, the Vercel frontend), limits request size, rate-limits per IP and walks a model fallback chain.

## Tests

```bash
npm test             # unit tests, no install needed (Node 18+, built-in test runner)
npm install          # only for the live smoke test (jsdom)
npm run test:smoke   # loads the app in jsdom, runs a live Open-Meteo analysis, renders a plan
```

## Running tests

`npm test` runs `test/*.test.js` with Node's built-in runner and needs no dependencies or network:

- `flood.test.js`: flood-risk score parts (elevation, river distance, flood history, rain), drought signal, and the weighted total and High/Medium/Low band (with a stubbed Open-Meteo).
- `plan.test.js`: district data, demo-plan matching by district and season, language strings.
- `server.test.js`: `/health`, the `/api/gemini` origin check (missing, foreign and look-alike origins get 403), method and body validation, and static file whitelisting.

## Project structure

```
index.html          UI markup (Hindi-first, data-i18n attributes)
style.css           styles
js/i18n.js          Hindi/English string table + language state
js/data.js          districts, river polylines, advisory notes (sources per note)
js/env.js           elevation / weather / river distance / flood+drought scoring
js/gemini.js        proxy calls: soil-card vision + constrained crop-plan JSON, demo fallback
js/config.js        PROXY_URL setting (empty = demo mode)
server.js           Node server: static files, /health, /api/gemini proxy holding the key
render.yaml         Render Blueprint (free web service)
js/precomputed.js   demo-mode plans (regenerate: node tools/precompute.mjs)
js/app.js           UI wiring and state
tools/              test + demo-data generator (not shipped to the browser)
```

## Limitations

- Flood risk is a screening estimate from public data, not a forecast or official warning.
- District-level only; rivers are simplified polylines. Block-level data is on the roadmap.
- Without the server only the Darbhanga kharif and Buxar rabi demo plans are available and card photos are not read; farmers can type soil values instead.
- The rate limit is per server process (best effort, resets on restart), not a hard global quota.
- Advisory text is generated from curated notes and should be checked with the local KVK before big decisions.

## Data sources

- Open-Meteo Forecast + Elevation APIs (free, no key)
- BSDMA "Bihar Floods 2016" (district flood classes)
- OpenStreetMap river courses (simplified)
- ICAR / IRRI / KVK / Soil Health Card scheme advisories (see `source` per note in `js/data.js`)

## Roadmap

- GloFAS river-discharge feed for live flood alerts
- Voice input in Hindi/Bhojpuri
- Block-level granularity instead of district HQ
- WhatsApp delivery for farmers without smartphones
