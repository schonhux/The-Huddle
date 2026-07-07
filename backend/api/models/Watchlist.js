const mongoose = require("mongoose");

const watchlistSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  game: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Game",
    required: true,
  },
  notes: String,
  priority: {
    type: Number,
    default: 1,
  },
  reminder: String,
  status: {
    type: String,
    enum: ["planned", "watching", "watched", "skipped"],
    default: "planned",
  },
});

module.exports = mongoose.model("Watchlist", watchlistSchema);
