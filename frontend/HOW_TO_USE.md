# GreenLogistics frontend scaffold

This zip is built to drop straight into the `frontend/` folder your Vite
project already created — it does not replace `index.html`, `vite.config.js`,
or your `.env`.

## 1. Copy files in

From this extracted folder, copy into your `frontend/` folder (overwrite
`src/index.css` and `src/App.jsx`, `src/main.jsx` if Vite generated defaults):

```
frontend/
  tailwind.config.js       ← copy to frontend root
  postcss.config.js        ← copy to frontend root
  src/
    index.css              ← replace
    main.jsx                ← replace
    App.jsx                 ← replace
    api/axios.js
    context/AuthContext.jsx
    hooks/useAuth.js
    components/
      Navbar.jsx
      Sidebar.jsx
      StatCard.jsx
      ProtectedRoute.jsx
      RouteManifestCard.jsx
    pages/
      Landing.jsx
      Login.jsx
      Signup.jsx
      Dashboard.jsx
      NewDelivery.jsx
      RouteMap.jsx
      CarbonCalculator.jsx
      AIAssistantChat.jsx
      Reports.jsx
      Profile.jsx
```

You can delete Vite's default `src/App.css` and the counter/logo assets it
scaffolds — they aren't used here.

## 2. Install the packages this scaffold needs

From inside `frontend/`:

```bash
npm install react-router-dom axios chart.js react-chartjs-2 leaflet react-leaflet
npm install -D tailwindcss postcss autoprefixer
```

If Tailwind wasn't initialized yet, you'd normally run `npx tailwindcss init -p`,
but `tailwind.config.js` and `postcss.config.js` are already included here, so
you can skip that step.

## 3. Point Tailwind at your content

`tailwind.config.js` (already included) scans `./index.html` and
`./src/**/*.{js,jsx}` — no changes needed unless you move files outside `src/`.

## 4. Run it

```bash
npm run dev
```

## 5. Backend connection

`src/api/axios.js` points at `http://localhost:5000` (your backend's `PORT`
from `.env`). Every request automatically attaches a JWT from
`localStorage` once a user logs in.

Pages call these endpoints from the blueprint — make sure your backend
implements them:

- `POST /login`, `POST /signup`
- `POST /delivery`, `GET /deliveries`
- `POST /optimize-route`, `POST /carbon`, `POST /ai-suggestion`
- `GET /dashboard`

Until the backend routes exist, each page shows an inline "backend not
reachable yet" message instead of crashing — so you can build the frontend
and backend in parallel.

## Design notes

- Palette: deep forest green (`forest`), soft moss green (`moss`), warm amber
  for carbon/attention figures (`amber`), off-white paper background (`paper`).
- Type: Space Grotesk for headings, Inter for body text, JetBrains Mono for
  every computed number (distance, speed, carbon) — the numbers are the point
  of this product, so they're styled to look like real data, not decoration.
- Signature element: `RouteManifestCard` — renders each route option like a
  delivery manifest with real figures, and flags the lowest-carbon option.
  Used on the landing page and the route comparison screen.
