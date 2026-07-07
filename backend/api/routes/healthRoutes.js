const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

router.get("/", (req, res) => {
  res.json({
    status: "ok",
    app: "The Huddle API",
    message: "Backend foundation is running.",
    database: mongoose.connection.readyState === 1 ? "connected" : "not connected",
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
