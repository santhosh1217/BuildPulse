import mongoose from 'mongoose';

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'system_config'
    },
    webhookUrl: {
      type: String,
      default: ''
    },
    intervalSeconds: {
      type: Number,
      default: 15,
      min: 5
    },
    notifyOnStart: {
      type: Boolean,
      default: false
    },
    enabled: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

export const Setting = mongoose.model('Setting', settingSchema);
