require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { getIsConnected } = require("./config/db");
const authRoutes = require("./api/routes/authRoutes");
const healthRoutes = require("./api/routes/healthRoutes");
const watchRoutes = require("./api/routes/watchRoutes");
const favRoutes = require("./api/routes/favRoutes");
const sportsRoutes = require("./api/routes/sportsRoutes");
const assistantRoutes = require("./api/routes/assistantRoutes");

const app = express();
const PORT = process.env.PORT || 5050;

connectDB();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

/* ── DB guard: return 503 fast when Mongo is unavailable ── */
app.use("/api", (req, res, next) => {
  if (req.path === "/health" || req.path.startsWith("/health/")) return next();
  if (!getIsConnected()) {
    return res.status(503).json({
      message: "Database is temporarily unavailable. Retrying connection...",
      dbStatus: "disconnected",
    });
  }
  next();
});

app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", watchRoutes)
app.use("/api", favRoutes);
app.use("/api", sportsRoutes);
app.use("/api", assistantRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "API route not found." });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: "Unexpected server error." });
});

const server = app.listen(PORT, () => {
  console.log(`The Huddle API running on port ${PORT}`);
});

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${PORT} is already in use. Stop the other server or set a different PORT.`);
    process.exit(1);
  }

  console.error("Could not start The Huddle API:", error.message);
  process.exit(1);
});
