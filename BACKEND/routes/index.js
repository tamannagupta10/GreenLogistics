// routes/index.js - matches the blueprint's API table (mounted at "/")
const express = require("express");
const { requireAuth } = require("../middleware/auth");
const auth = require("../controllers/authController");
const delivery = require("../controllers/deliveryController");
const route = require("../controllers/routeController");
const carbon = require("../controllers/carbonController");
const ai = require("../controllers/aiController");
const dashboard = require("../controllers/dashboardController");

const router = express.Router();

router.post("/signup", auth.signup);
router.post("/login", auth.login);

router.post("/delivery", requireAuth, delivery.createDelivery);
router.get("/deliveries", requireAuth, delivery.listDeliveries);
router.post("/optimize-route", requireAuth, route.optimizeRoute);
router.post("/delivery/:id/select-route", requireAuth, route.selectRoute);
router.post("/carbon", requireAuth, carbon.calculate);
router.post("/ai-suggestion", requireAuth, ai.suggest);
router.get("/dashboard", requireAuth, dashboard.getDashboard);

module.exports = router;
