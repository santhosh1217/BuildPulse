import mongoose from 'mongoose';

const deploymentSchema = new mongoose.Schema(
  {
    serviceId: {
      type: String,
      required: true,
      index: true
    },
    serviceName: {
      type: String,
      required: true
    },
    module: {
      type: String,
      default: ''
    },
    targetUrl: {
      type: String
    },
    previousBuildTime: {
      type: String,
      default: null
    },
    newBuildTime: {
      type: String,
      required: true
    },
    status: {
      type: String,
      default: 'ok'
    },
    latencyMs: {
      type: Number,
      default: 0
    },
    webhookDelivered: {
      type: Boolean,
      default: false
    },
    webhookError: {
      type: String,
      default: null
    },
    detectedAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    formattedDetectedAt: {
      type: String
    }
  },
  { timestamps: true }
);

export const Deployment = mongoose.model('Deployment', deploymentSchema);
