import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    serviceId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    name: {
      type: String,
      required: true,
      trim: true
    },
    module: {
      type: String,
      default: '',
      trim: true
    },
    url: {
      type: String,
      required: true,
      trim: true
    },
    home: {
      type: String,
      default: '',
      trim: true
    },
    enabled: {
      type: Boolean,
      default: true
    },
    lastBuildTime: {
      type: String,
      default: null
    },
    lastCheckTimestamp: {
      type: String,
      default: null
    },
    lastStatus: {
      type: String,
      enum: ['ok', 'error', 'unknown'],
      default: 'unknown'
    },
    lastLatencyMs: {
      type: Number,
      default: 0
    },
    totalChecks: {
      type: Number,
      default: 0
    },
    totalDeployments: {
      type: Number,
      default: 0
    },
    lastError: {
      type: String,
      default: null
    }
  },
  { timestamps: true }
);

export const Service = mongoose.model('Service', serviceSchema);
