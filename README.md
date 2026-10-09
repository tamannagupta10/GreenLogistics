# GreenLogistics
AI-powered carbon footprint & delivery route optimizer.

## Run it
```bash
# 1) Backend (port 5000)
cd BACKEND
npm install
# .env already has your Atlas MONGODB_URI + JWT_SECRET (see .env.example)
npm run dev          # -> "MongoDB Connected: ..." then "Server running on port 5000"
npm test             # 11 tests: carbon model + full API flow

# 2) Frontend (port 5173) - second terminal
cd frontend
npm install
npm run dev
```

## MongoDB Atlas connection - where things live
| What | File |
|---|---|
| Connection string (secret) | `BACKEND/.env` -> `MONGODB_URI` |
| Connect logic | `BACKEND/config/db.js` |
| Called on startup | `BACKEND/server.js` (connects, seeds VehicleProfiles, then listens) |
| Collections | `BACKEND/models/` -> `User`, `Delivery`, `VehicleProfile` |

In Atlas: **Network Access -> add your current IP** (or 0.0.0.0/0 while developing) or the connection will time out.

## Backend layout (matches the blueprint)
```
BACKEND/
  server.js  app.js
  config/db.js
  routes/index.js                 # POST /signup /login /delivery /optimize-route /carbon /ai-suggestion, GET /deliveries /dashboard
  controllers/                    # auth, delivery, route, carbon, ai, dashboard
  models/                         # User, Delivery, VehicleProfile
  middleware/                     # auth (JWT), errorHandler
  services/
    carbonModel.js                # FC(v) x road multiplier x grade adjustment x payload -> fuel -> CO2
    routeService.js               # OSRM + Nominatim + Open-Meteo elevation
    vehicleProfiles.js            # coefficient sets (seeded into MongoDB, editable in Atlas)
    insights.js                   # stop-go %, climb, road mix (what the LLM may cite)
  AI/ llm.js  prompts/            # Gemini / OpenAI, rule-based fallback
  tests/
```
