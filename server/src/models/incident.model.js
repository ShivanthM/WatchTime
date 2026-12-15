const mongoose = require("mongoose");

const incidentSchema = new mongoose.Schema(
  {
    monitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ApiMonitor",
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "recovered"],
      required: true,
      default: "open",
    },
    openedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    recoveredAt: {
      type: Date,
      default: null,
    },
    failureCountAtOpen: {
      type: Number,
      required: true,
      min: 1,
    },
    lastFailureMessage: {
      type: String,
      maxlength: 200,
      default: null,
    },
  },
  { timestamps: true },
);

incidentSchema.index(
  { monitorId: 1 },
  { unique: true, partialFilterExpression: { status: "open" } },
);
incidentSchema.index({ monitorId: 1, openedAt: -1 });

module.exports = mongoose.model("Incident", incidentSchema);
