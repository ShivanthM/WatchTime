const mongoose = require("mongoose");

const monitorCheckSchema = new mongoose.Schema(
  {
    monitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ApiMonitor",
      required: true,
    },
    checkedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    responseTimeMs: {
      type: Number,
      required: true,
      min: 0,
    },
    statusCode: {
      type: Number,
      default: null,
    },
    success: {
      type: Boolean,
      required: true,
    },
    failureCategory: {
      type: String,
      enum: ["http", "timeout", "network", "unsafe-target", null],
      default: null,
    },
    failureMessage: {
      type: String,
      maxlength: 200,
      default: null,
    },
  },
  { timestamps: true },
);

monitorCheckSchema.index({ monitorId: 1, checkedAt: -1 });

module.exports = mongoose.model("MonitorCheck", monitorCheckSchema);
