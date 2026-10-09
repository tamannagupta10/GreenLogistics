// config/db.js - MongoDB Atlas connection (reads MONGODB_URI from .env)
const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI is missing. Add it to BACKEND/.env");
    process.exit(1);
  }
  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
    console.log(`MongoDB Connected: ${conn.connection.host} / db: ${conn.connection.name}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    console.error(
      "Common causes: (1) your IP isn't in Atlas > Network Access, (2) wrong password in MONGODB_URI, (3) special characters in the password not URL-encoded."
    );
    process.exit(1);
  }
};

module.exports = connectDB;
