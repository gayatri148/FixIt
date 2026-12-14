import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    issue: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      enum: [
        'REPORTED',
        'VERIFIED',
        'ASSIGNED',
        'STATUS_CHANGED',
        'PRIORITY_CHANGED',
        'NOTE_ADDED',
        'EVIDENCE_UPLOADED',
        'RESOLVED',
        'REJECTED',
      ],
    },
    fromStatus: { type: String, default: '' },
    toStatus: { type: String, default: '' },
    message: { type: String, required: true, trim: true },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorLabel: {
      type: String,
      default: 'Citizen',
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

activitySchema.index({ issue: 1, createdAt: 1 });

export const Activity = mongoose.model('Activity', activitySchema);
