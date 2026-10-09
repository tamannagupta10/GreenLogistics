// controllers/authController.js
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { signToken } = require("../middleware/auth");
const { httpError } = require("../middleware/errorHandler");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const publicUser = (u) => ({ id: String(u._id), name: u.name, email: u.email });

async function signup(req, res) {
  const { name, email, password } = req.body || {};
  if (!name?.trim()) throw httpError(400, "Name is required");
  if (!EMAIL_RE.test(email || "")) throw httpError(400, "Enter a valid email");
  if (!password || password.length < 8) throw httpError(400, "Password must be at least 8 characters");

  const normalized = email.toLowerCase().trim();
  if (await User.findOne({ email: normalized })) throw httpError(409, "An account with this email already exists");

  const user = await User.create({
    name: name.trim(),
    email: normalized,
    password: await bcrypt.hash(password, 10),
  });
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}

async function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) throw httpError(400, "Email and password are required");

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) throw httpError(401, "Incorrect email or password");

  res.json({ token: signToken(user), user: publicUser(user) });
}

module.exports = { signup, login };
