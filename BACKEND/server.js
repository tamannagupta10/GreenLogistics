// server.js - entry point:  npm run dev
require("dotenv").config(); // must run before anything reads process.env

const connectDB = require("./config/db");
const app = require("./app");
const { seedVehicleProfiles } = require("./services/vehicleProfiles");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Add a long random string to BACKEND/.env");
  process.exit(1);
}

const PORT = process.env.PORT || 5000;

(async () => {
  await connectDB(); // connect first, then accept traffic
  await seedVehicleProfiles(); // inserts default VehicleProfiles if missing
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
})();
