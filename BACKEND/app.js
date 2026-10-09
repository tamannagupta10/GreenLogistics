// app.js - Express app (no listen/DB here so tests can import it)
const express = require("express");
const cors = require("cors");
const routes = require("./routes");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();

const origins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((s) => s.trim());
app.use(cors({ origin: origins }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/test", (req, res) =>
  res.status(200).json({ message: "Green Logistics backend is running and DB is connected!" })
);

app.use("/", routes);
app.use(notFound);
app.use(errorHandler);

module.exports = app;
