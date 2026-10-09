// models/VehicleProfile.js
const mongoose = require("mongoose");

const vehicleProfileSchema = new mongoose.Schema({
  type: { type: String, required: true, unique: true }, // 2W | car-petrol | car-diesel | truck-diesel | EV
  label: String,
  fuelType: { type: String, enum: ["petrol", "diesel", "electric"], required: true },
  unit: { type: String, enum: ["L", "kWh"], required: true },
  coefficients: { a: Number, b: Number, c: Number }, // FC(v) = a + b*v + c*v^2  (L/100km)
  energyKwhPerKm: Number, // EV only
  emissionFactor: { type: Number, required: true }, // kg CO2 per L (or per kWh for EV)
  payloadPer100kg: { type: Number, default: 0.02 },
});

module.exports = mongoose.model("VehicleProfile", vehicleProfileSchema);
