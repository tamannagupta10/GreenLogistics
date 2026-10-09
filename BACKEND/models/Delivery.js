// models/Delivery.js  (blueprint "Deliveries" collection)
const mongoose = require("mongoose");

const segmentSchema = new mongoose.Schema(
  {
    distance: Number, // km
    avgSpeed: Number, // km/h
    roadClass: String,
    speedRatio: Number,
    elevationChange: Number, // metres (net over the segment)
    roadMultiplier: Number,
    gradeMultiplier: Number,
    fuel: Number,
    carbon: Number, // kg CO2
  },
  { _id: false }
);

const routeOptionSchema = new mongoose.Schema(
  {
    label: String,
    tags: [String], // fastest | shortest | lowest-carbon
    distanceKm: Number,
    durationMin: Number,
    avgSpeedKmh: Number,
    vehicle: String,
    carbonKg: Number,
    fuelUsed: Number,
    fuelUnit: String,
    pathCoords: [[Number]], // [lat, lng] - decimated for the map
    segments: [segmentSchema],
    insights: mongoose.Schema.Types.Mixed,
  },
  { _id: false }
);

const coordSchema = new mongoose.Schema({ lat: Number, lng: Number }, { _id: false });

const deliverySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    pickup: { type: String, required: true, trim: true },
    destination: { type: String, required: true, trim: true },
    pickupCoords: coordSchema,
    destinationCoords: coordSchema,
    vehicle: { type: String, required: true },
    fuelType: String,
    weight: { type: Number, default: 0 },

    routeOptions: [routeOptionSchema], // all candidates from /optimize-route

    // chosen route (filled by /delivery/:id/select-route)
    segments: [segmentSchema],
    totalDistance: { type: Number, default: 0 },
    totalFuel: { type: Number, default: 0 },
    totalCarbon: { type: Number, default: 0 },
    totalDuration: { type: Number, default: 0 }, // minutes
    optimizedRoute: String, // label of the chosen route
    co2Saved: { type: Number, default: 0 }, // vs the fastest route
    status: { type: String, enum: ["created", "optimized", "routed"], default: "created" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Delivery", deliverySchema);
