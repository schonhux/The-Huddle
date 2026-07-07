const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { protect, requireRole } = require("../middleware/auth");

const router = express.Router();

function createToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET || "dev-secret-change-me",
    { expiresIn: "2d" }
  );
}

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, adminCode } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, and password are required." });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Use a valid email address." });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters." });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      return res.status(409).json({ message: "That email is already on the roster." });
    }

    const role = adminCode && adminCode === process.env.ADMIN_SIGNUP_CODE ? "admin" : "user";

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role,
    });

    res.status(201).json({
      user: publicUser(user),
      token: createToken(user),
    });
  } catch (error) {
    res.status(500).json({ message: "Could not create account.", detail: error.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;

    if (!user || !passwordMatches) {
      return res.status(401).json({ message: "Email or password did not match." });
    }

    res.json({
      user: publicUser(user),
      token: createToken(user),
    });
  } catch (error) {
    res.status(500).json({ message: "Could not log in.", detail: error.message });
  }
});

router.get("/me", protect, (req, res) => {
  res.json({ user: publicUser(req.user) });
});

router.get("/users", protect, requireRole("admin"), async (req, res) => {
  try {
    const users = await User.find().select("-passwordHash");

    res.json({
      users,
    });
  } catch (error) {
    res.status(500).json({
      message: "Could not fetch users.",
      detail: error.message,
    });
  }
});

module.exports = router;
