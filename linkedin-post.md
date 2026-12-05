# LinkedIn post draft

Just built Fasal Saathi at PromptWars x Quad Patna (AgriTech Bihar track) - a 3-hour solo build.

Bihar's farmers plan crops against two opposite enemies: floods in the north (28 of 38 districts are officially flood-prone) and drought in the south. Most agri apps ignore both.

Fasal Saathi is a lightweight web app that gives a farmer a full crop plan from 5 inputs:

- Photograph your Soil Health Card - Gemini Vision reads pH, N, P, K, organic carbon
- The app pulls live elevation, rainfall and forecast data, checks distance to the nearest river, and combines it with the district's official flood-proneness class into a transparent flood-risk score
- A RAG pipeline grounded in ICAR/IRRI/KVK advisories (never free-hallucinated) returns ranked crops with flood-tolerance ratings, crops to avoid, and a month-wise sowing/irrigation/fertiliser calendar in simple Hindi

When flood risk is high, it doesn't just warn - it recommends submergence-tolerant rice like Swarna-Sub1, or alternatives like makhana and jute that turn waterlogged land into an asset.

Built for the reality of the field: static page, ~30 KB, works on a basic phone, last plan cached for offline viewing.

Live demo: [LINK]
Code: [LINK]

#PromptWars #AgriTech #Bihar #AI #Gemini
