const mongoose = require("mongoose");

let isConnected = false;
let retryTimer = null;

function getIsConnected() {
  return isConnected && mongoose.connection.readyState === 1;
}

async function connectDB() {
  const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/the-huddle";
  const requireDb = process.env.REQUIRE_DB === "true";

  try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    isConnected = true;
    console.log(`MongoDB connected: ${mongoose.connection.name}`);

    mongoose.connection.on("disconnected", () => {
      isConnected = false;
      console.warn("MongoDB disconnected — will retry in 10s");
      scheduleRetry(mongoUri);
    });

    mongoose.connection.on("error", (err) => {
      isConnected = false;
      console.warn("MongoDB connection error:", err.message);
    });

    return true;
  } catch (error) {
    isConnected = false;
    console.warn("MongoDB connection not available:", error.message);

    if (requireDb) {
      process.exit(1);
    }

    scheduleRetry(mongoUri);
    return false;
  }
}

function scheduleRetry(mongoUri) {
  if (retryTimer) return;

  retryTimer = setInterval(async () => {
    if (getIsConnected()) {
      clearInterval(retryTimer);
      retryTimer = null;
      return;
    }

    console.log("Retrying MongoDB connection...");
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      isConnected = true;
      console.log(`MongoDB reconnected: ${mongoose.connection.name}`);
      clearInterval(retryTimer);
      retryTimer = null;
    } catch (err) {
      console.warn("MongoDB retry failed:", err.message);
    }
  }, 10000);
}

module.exports = connectDB;
module.exports.getIsConnected = getIsConnected;
