const mongoose = require('mongoose');

const GPU_TYPES = [
  'NVIDIA A100',
  'NVIDIA H100',
  'NVIDIA L40S',
  'NVIDIA T4',
  'CPU-Only',
];

const REGIONS = [
  'ap-south-1',
  'us-east-1',
  'eu-central-1',
  'ap-southeast-1',
];

const STATUSES = ['running', 'stopped'];

const instanceSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Instance name is required'],
      trim: true,
      minlength: [2, 'Instance name must be at least 2 characters'],
      maxlength: [80, 'Instance name cannot exceed 80 characters'],
    },
    gpuType: {
      type: String,
      required: [true, 'GPU type is required'],
      enum: {
        values: GPU_TYPES,
        message: 'Invalid GPU type. Allowed: ' + GPU_TYPES.join(', '),
      },
    },
    region: {
      type: String,
      required: [true, 'Region is required'],
      enum: {
        values: REGIONS,
        message: 'Invalid region. Allowed: ' + REGIONS.join(', '),
      },
    },
    hourlyRate: {
      type: Number,
      required: [true, 'Hourly rate is required'],
      min: [0.01, 'Hourly rate must be at least $0.01'],
      max: [100, 'Hourly rate cannot exceed $100.00'],
    },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: {
        values: STATUSES,
        message: 'Status must be either running or stopped',
      },
      default: 'running',
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.every((t) => typeof t === 'string'),
        message: 'Tags must be an array of strings',
      },
    },
  },
  {
    timestamps: true,
  }
);

instanceSchema.index({ status: 1, region: 1 });
instanceSchema.index({ user: 1, status: 1, region: 1 });

const Instance = mongoose.model('Instance', instanceSchema);

module.exports = {
  Instance,
  GPU_TYPES,
  REGIONS,
  STATUSES,
};
