// services/vehicleProfiles.js
// Default VehicleProfiles (blueprint: "one coefficient set per vehicle category").
//
// FC(v) = a + b*v + c*v^2   [litres / 100 km, v in km/h]
//
// IMPORTANT: these a,b,c values are COPERT/MEET-*shaped* starting points (U-curve,
// minimum around 50-75 km/h). Replace them with the exact numbers from the
// published table you cite in your report. Once seeded, you can edit them
// directly in MongoDB (VehicleProfiles collection) with no code change -
// the seeder never overwrites an existing document.

const DEFAULT_PROFILES = [
  {
    type: "2W",
    label: "Two-wheeler (~125cc petrol)",
    fuelType: "petrol",
    unit: "L",
    coefficients: { a: 3.95, b: -0.07, c: 0.0007 }, // min ~2.2 L/100km @ 50 km/h
    emissionFactor: 2.31, // kg CO2 per litre petrol
    payloadPer100kg: 0.01, // +1% fuel per 100 kg load
  },
  {
    type: "car-petrol",
    label: "Car (petrol)",
    fuelType: "petrol",
    unit: "L",
    coefficients: { a: 11.88, b: -0.168, c: 0.0012 }, // min ~6.0 L/100km @ 70 km/h
    emissionFactor: 2.31,
    payloadPer100kg: 0.02,
  },
  {
    type: "car-diesel",
    label: "Car (diesel)",
    fuelType: "diesel",
    unit: "L",
    coefficients: { a: 10.24, b: -0.1425, c: 0.00095 }, // min ~4.9 L/100km @ 75 km/h
    emissionFactor: 2.68, // kg CO2 per litre diesel
    payloadPer100kg: 0.02,
  },
  {
    type: "truck-diesel",
    label: "Truck (diesel)",
    fuelType: "diesel",
    unit: "L",
    coefficients: { a: 34.56, b: -0.325, c: 0.0025 }, // min ~24 L/100km @ 65 km/h
    emissionFactor: 2.68,
    payloadPer100kg: 0.002, // +0.2% per 100 kg (10 t load = +20%)
  },
  {
    type: "EV",
    label: "Electric car",
    fuelType: "electric",
    unit: "kWh",
    // EV does NOT use FC(v) - blueprint: energy (kWh/km) x grid emission factor
    coefficients: { a: 0, b: 0, c: 0 },
    energyKwhPerKm: 0.17,
    emissionFactor: 0.71, // kg CO2 per kWh (approx. India grid average)
    payloadPer100kg: 0.02,
  },
];

const DEFAULT_BY_TYPE = Object.fromEntries(
  DEFAULT_PROFILES.map((p) => [p.type, p])
);

const VEHICLE_TYPES = DEFAULT_PROFILES.map((p) => p.type);

let cache = new Map(); // type -> { profile, at }
const TTL_MS = 60_000;

// Reads from MongoDB (so you can tune values in Atlas); falls back to defaults.
async function getProfile(type) {
  if (!DEFAULT_BY_TYPE[type]) return null;
  const hit = cache.get(type);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.profile;

  let profile = DEFAULT_BY_TYPE[type];
  try {
    const VehicleProfile = require("../models/VehicleProfile");
    const doc = await VehicleProfile.findOne({ type }).lean();
    if (doc) profile = { ...DEFAULT_BY_TYPE[type], ...doc };
  } catch (_) {
    /* DB unavailable -> defaults */
  }
  cache.set(type, { profile, at: Date.now() });
  return profile;
}

// Insert any missing default profiles; never overwrite ones you edited.
async function seedVehicleProfiles() {
  const VehicleProfile = require("../models/VehicleProfile");
  await VehicleProfile.bulkWrite(
    DEFAULT_PROFILES.map((p) => ({
      updateOne: {
        filter: { type: p.type },
        update: { $setOnInsert: p },
        upsert: true,
      },
    }))
  );
}

function clearProfileCache() {
  cache = new Map();
}

module.exports = {
  DEFAULT_PROFILES,
  VEHICLE_TYPES,
  getProfile,
  seedVehicleProfiles,
  clearProfileCache,
};
