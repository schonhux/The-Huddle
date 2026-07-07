const mongoose = require("mongoose");

const favoritesSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  team: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Team",
    required: true,
  },
  notes: String,
  priority: {
    type: Number,
    default: 1,
  },
});

favoritesSchema.index({ user: 1, team: 1 }, { unique: true });

module.exports = mongoose.model("Favorite", favoritesSchema);
