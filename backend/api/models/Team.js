const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    shortName: {
      type: String,
      required: true,
      trim: true,
    },
    abbreviation: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    league: {
      type: String,
      required: true,
      enum: ["NBA", "MLB", "NHL", "NFL"],
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    logoUrl: {
      type: String,
      default: "",
    },
    primaryColor: {
      type: String,
      default: "#101828",
    },
    secondaryColor: {
      type: String,
      default: "#e5e7eb",
    },
    conference: {
      type: String,
      default: "",
    },
    division: {
      type: String,
      default: "",
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

teamSchema.index({ league: 1, abbreviation: 1 }, { unique: true });
teamSchema.index({ name: "text", city: "text", shortName: "text", abbreviation: "text" });

module.exports = mongoose.model("Team", teamSchema);
