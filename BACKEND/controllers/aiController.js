// controllers/aiController.js
const Delivery = require("../models/Delivery");
const { httpError } = require("../middleware/errorHandler");
const { generate } = require("../AI/llm");
const { SYSTEM, buildPrompt, fallbackExplanation } = require("../AI/prompts/routeExplanation");

// POST /ai-suggestion  { question, [deliveryId] }
// Grounds the LLM in the computed route data of the given (or most recent optimized) delivery.
async function suggest(req, res) {
  const question = String(req.body?.question || "").trim().slice(0, 500);
  if (!question) throw httpError(400, "Ask a question first");

  let delivery;
  if (req.body?.deliveryId) {
    delivery = await Delivery.findById(req.body.deliveryId);
    if (!delivery || String(delivery.userId) !== String(req.userId)) throw httpError(404, "Delivery not found");
  } else {
    const recent = await Delivery.find({ userId: req.userId }).sort({ updatedAt: -1 }).limit(20).lean();
    delivery = recent.find((d) => d.routeOptions?.length);
  }

  if (!delivery?.routeOptions?.length) {
    return res.json({
      answer: "I don't have any route data yet. Create a delivery and open Route Map first, then ask me to compare the routes.",
      source: "none",
    });
  }

  const plain = delivery.toObject ? delivery.toObject() : delivery;
  try {
    const text = await generate(SYSTEM, buildPrompt(plain, question));
    if (text) return res.json({ answer: text.trim(), source: "llm" });
  } catch (e) {
    console.warn("LLM failed, using rule-based explanation:", e.message);
  }
  res.json({ answer: fallbackExplanation(plain), source: "rule-based" });
}

module.exports = { suggest };
