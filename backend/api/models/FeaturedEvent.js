const mongoose = require("mongoose");

const featuredEventSchema = new mongoose.Schema(
  {
    league: {
      type: String,
      required: true,
      enum: ["PGA", "NFL"],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    eventType: {
      type: String,
      enum: ["tournament", "offseason", "draft", "schedule"],
      default: "tournament",
    },
    venue: {
      type: String,
      default: "",
      trim: true,
    },
    location: {
      type: String,
      default: "",
      trim: true,
    },
    startsAt: {
      type: Date,
      required: true,
    },
    endsAt: {
      type: Date,
    },
    status: {
      type: String,
      enum: ["scheduled", "live", "final", "offseason"],
      default: "scheduled",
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
    courseDetails: {
      type: String,
      default: "",
      trim: true,
    },
    fieldNotes: {
      type: String,
      default: "",
      trim: true,
    },
    competitors: {
      type: [String],
      default: [],
    },
    logoUrl: {
      type: String,
      default: "",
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

featuredEventSchema.index({ league: 1, startsAt: 1 });

module.exports = mongoose.model("FeaturedEvent", featuredEventSchema);
