const mongoose = require("mongoose");

const apiMonitorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },
    active: {
      type: Boolean,
      default: true,
    },
    intervalSeconds: {
      type: Number,
      default: 60,
      min: 10,
      max: 86400,
    },
    timeoutMs: {
      type: Number,
      default: 10000,
      min: 100,
      max: 120000,
    },
    failureThreshold: {
      type: Number,
      default: 3,
      min: 1,
      max: 20,
    },
    consecutiveFailures: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastCheckedAt: {
      type: Date,
      default: null,
    },
    nextCheckAt: {
      type: Date,
      default: Date.now,
    },
    lastStatus: {
      type: String,
      enum: ["unknown", "healthy", "failing"],
      default: "unknown",
    },
  },
  { timestamps: true },
);

apiMonitorSchema.index({ active: 1, nextCheckAt: 1 });

module.exports = mongoose.model("ApiMonitor", apiMonitorSchema);
