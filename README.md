# फसल साथी (Fasal Saathi) - Crop Advisor for Bihar

PromptWars x Quad Patna hackathon - AgriTech Bihar track. Solo build.

**Live demo:** https://imutkarshh07.github.io/fasal-saathi/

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
  |- js/gemini.js  -> api/gemini.js (Vercel function, holds the key) -> Gemini, constrained to curated notes in js/data.js          -> JSON plan
  |- js/app.js     renders gauge, sparkline, crop cards, timeline calendar
  '- js/i18n.js    Hindi-first strings with English toggle
```

Flood score (0-100) is a transparent weighted blend of four inputs: BSDMA district flood class, elevation, distance to the nearest major river and forecast rain (rain counts less outside the monsoon). Bands: Low, Medium, High. The model is only asked to choose and explain crops from the supplied notes and the computed environment, and must answer in a fixed JSON shape that the UI renders. Without the function deployed, the app serves precomputed plans for two demo profiles (clearly badged "Demo data").

## Run it

No build step. Open `index.html` or serve the folder:

```bash
python3 -m http.server 8000
```

Demo mode works with zero setup (this is what GitHub Pages serves): live weather/flood data plus precomputed plans.

Live AI (soil-card reading and fresh crop plans) runs through a small serverless function, `api/gemini.js`, so no API key is ever in the browser or this repo. Deploy on Vercel with no build settings:

1. Import this GitHub repo at [vercel.com/new](https://vercel.com/new) (framework preset: Other, leave everything else empty).
2. Add an environment variable `GEMINI_API_KEY` with a free key from [aistudio.google.com](https://aistudio.google.com).
3. Deploy. The page calls `/api/gemini` on the same domain.

The function accepts POST only, from its own origin only, limits request size, rate-limits per IP and walks a model fallback chain. If it is missing or fails, the app falls back to demo mode.

## Tests

```bash
npm install   # jsdom only
npm test      # loads the app, runs a live environment analysis, renders a plan
```

## Project structure

```
index.html          UI markup (Hindi-first, data-i18n attributes)
style.css           styles
js/i18n.js          Hindi/English string table + language state
js/data.js          districts, river polylines, advisory notes (sources per note)
js/env.js           elevation / weather / river distance / flood+drought scoring
js/gemini.js        proxy calls: soil-card vision + constrained crop-plan JSON, demo fallback
js/config.js        PROXY_URL setting (default /api/gemini)
api/gemini.js       Vercel serverless function that holds the Gemini key
js/precomputed.js   demo-mode plans (regenerate: node tools/precompute.mjs)
js/app.js           UI wiring and state
tools/              test + demo-data generator (not shipped to the browser)
```

## Limitations

- Flood risk is a screening estimate from public data, not a forecast or official warning.
- District-level only; rivers are simplified polylines. Block-level data is on the roadmap.
- Without the function (e.g. on GitHub Pages) only the Darbhanga kharif and Buxar rabi demo plans are available and card photos are not read; farmers can type soil values instead.
- The rate limit is per warm serverless instance (best effort), not a hard global quota.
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
