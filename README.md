# Fasal Saathi - AI Crop Advisor for Bihar

PromptWars x Quad Patna hackathon - AgriTech Bihar track.

**The problem.** Bihar's smallholders farm some of India's most flood-exposed land (BSDMA: 28 of 38 districts are flood-prone, 15 extremely so) while the south faces drought. Generic crop advice ignores all of this. A farmer in Darbhanga and a farmer in Gaya get the same answer today.

**What Fasal Saathi does.** A farmer picks their district, land type, irrigation and season, and optionally photographs their Soil Health Card. The app then:

1. **Soil intelligence** - Gemini Vision reads pH, N, P, K and organic carbon off the card photo (manual entry fallback).
2. **Environmental intelligence** - live elevation, 30-day rainfall and 10-day forecast (Open-Meteo), distance to the nearest major river, and the district's official BSDMA flood-proneness class, combined into a transparent flood-risk score (Low/Medium/High). A drought signal fires when monsoon rainfall collapses.
3. **AI crop plan (RAG)** - Gemini answers strictly from a grounded note set (ICAR/IRRI/KVK/Bihar advisories): 3 ranked crops with reasons and flood-tolerance ratings, crops to avoid, a month-by-month sowing/irrigation/fertiliser/harvest calendar, and alerts. Flood-prone profiles get submergence-tolerant varieties (Swarna-Sub1 etc.) and alternatives like makhana or jute where they fit.

Output is in simple Hindi for the farmer; the UI is English. The whole app is a static page, light enough for a basic phone on a weak connection, and the last plan is cached locally for offline viewing.

## Run it

No build step. Open `index.html`, or serve the folder:

```bash
python3 -m http.server 8000
```

Demo mode works with zero setup: live weather/flood data plus precomputed AI plans. To run live AI, get a free Gemini key at [aistudio.google.com](https://aistudio.google.com) and paste it into **Settings** in the app. The key is stored only in your browser's localStorage and is never in this repo.

## Tech

- Vanilla HTML/CSS/JS, no dependencies, ~30 KB total.
- Open-Meteo Forecast + Elevation APIs (free, no key).
- Gemini 2.0 Flash (vision + structured JSON output).
- Data: BSDMA Bihar Floods 2016 (district flood classes), simplified major-river courses (OSM), curated agronomy notes with per-note sources (`js/data.js`).

## Repo layout

- `index.html`, `style.css`, `js/app.js` - UI
- `js/env.js` - elevation/weather/river/flood-score engine
- `js/gemini.js` - soil-card vision + RAG plan generation
- `js/data.js` - districts, rivers, advisory knowledge base
- `js/precomputed.js` - demo-mode AI outputs (`tools/precompute.mjs` regenerates)

## Roadmap

- GloFAS river-discharge feed for live flood warnings
- Voice input in Hindi/Bhojpuri
- Per-block granularity instead of district HQ
- WhatsApp bot delivery for farmers without smartphones
