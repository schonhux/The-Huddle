const mongoose = require("mongoose");

const gameSchema = new mongoose.Schema(
  {
    league: {
      type: String,
      required: true,
      enum: ["NBA", "MLB", "NHL", "NFL"],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    gameType: {
      type: String,
      enum: ["matchup", "playoff", "offseason"],
      default: "matchup",
    },
    awayTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
    },
    homeTeam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
    },
    venue: {
      type: String,
      default: "",
      trim: true,
    },
    startsAt: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: ["scheduled", "live", "final", "offseason"],
      default: "scheduled",
    },
    stage: {
      type: String,
      default: "",
      trim: true,
    },
    broadcast: {
      type: String,
      default: "",
      trim: true,
    },
    summary: {
      type: String,
      default: "",
      trim: true,
    },
    storyline: {
      type: String,
      default: "",
      trim: true,
    },
    sourceLabel: {
      type: String,
      default: "Seed data",
      trim: true,
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },
    priority: {
      type: Number,
      default: 5,
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

gameSchema.index({ league: 1, startsAt: 1 });
gameSchema.index({ homeTeam: 1 });
gameSchema.index({ awayTeam: 1 });

module.exports = mongoose.model("Game", gameSchema);
