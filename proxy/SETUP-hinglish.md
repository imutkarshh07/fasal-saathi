# Cloudflare Worker setup (5-10 min, free account)

1. dash.cloudflare.com pe login karo (free account chalega). Left menu: **Workers & Pages** > **Create** > **Create Worker**. Naam do: `fasal-saathi-proxy` > **Deploy**.
2. **Edit code** dabao. Pura default code delete karo, `proxy/worker.js` ka code paste karo (file saath me hai) > **Deploy**.
3. Worker ke page pe **Settings** > **Variables and Secrets** > **Add**. Type: **Secret**. Name: `GEMINI_API_KEY` (bilkul aise). Value: apni naya Gemini key (aistudio.google.com se) yahin paste karo. Chat me key kabhi mat bhejna. > **Deploy**.
4. Worker ka URL copy karo, kuch aisa: `https://fasal-saathi-proxy.<tumhara-naam>.workers.dev`
5. Wo URL (sirf URL, key nahi) mujhe chat me bhej do. Main `js/config.js` me `PROXY_URL` set karke live site verify kar dunga.
6. Purani/leak hui keys aur GitHub token baad me delete kar dena.

Note: worker me sirf `https://imutkarshh07.github.io` se request chalegi. Agar tumhara Pages URL alag ho to `ALLOWED_ORIGIN` badalna padega.
