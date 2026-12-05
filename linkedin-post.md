# LinkedIn post (final links filled)

Built Fasal Saathi (फसल साथी) at PromptWars x Quad Patna (AgriTech Bihar track) - solo, 3 hours, web app.

Bihar's farmers plan crops against two opposite enemies: floods in the north (28 of 38 districts are officially flood-prone) and drought in the south. Most agri apps ignore both.

Fasal Saathi gives a farmer a full crop plan from 5 simple inputs, in Hindi, on any basic phone:

- Photograph your Soil Health Card - Gemini vision reads pH, N, P, K, organic carbon
- The app pulls live elevation, rainfall and forecast data, measures distance to the nearest river, and combines it with the district's official BSDMA flood class into a transparent flood-risk score
- An LLM call constrained to ICAR/IRRI/KVK advisory notes returns ranked crops with flood-tolerance ratings, crops to avoid, and a month-wise sowing/irrigation/fertiliser calendar in simple Hindi

When flood risk is high, it doesn't just warn - it recommends submergence-tolerant rice like Swarna-Sub1, or alternatives like makhana and jute that turn waterlogged land into an asset.

Built for the field: static page, ~40 KB, Hindi-first UI with an English toggle, last plan cached for offline viewing.

Live demo: https://imutkarshh07.github.io/fasal-saathi/
Code: https://github.com/imutkarshh07/fasal-saathi

#PromptWars #AgriTech #Bihar #AI
