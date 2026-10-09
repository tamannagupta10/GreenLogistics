// middleware/auth.js - verifies "Authorization: Bearer <jwt>"
const jwt = require("jsonwebtoken");

function signToken(user) {
  return jwt.sign({ id: String(user._id ?? user.id) }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Not authenticated" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.id;
    next();
  } catch {
    res.status(401).json({ message: "Session expired - please log in again" });
  }
}

module.exports = { signToken, requireAuth };
