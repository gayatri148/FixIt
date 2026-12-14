import mongoose from 'mongoose';
import {
  ISSUE_PRIORITY,
  ISSUE_PRIORITY_VALUES,
  ISSUE_SEVERITY,
  ISSUE_SEVERITY_VALUES,
  ISSUE_STATUS,
  ISSUE_STATUS_VALUES,
} from '../config/constants.js';

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    caption: { type: String, default: '' },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    referenceId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    trackingTokenHash: {
      type: String,
      required: true,
      select: false,
    },
    title: {
      type: String,
      required: [true, 'Issue title is required'],
      trim: true,
      minlength: 5,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, 'Issue description is required'],
      trim: true,
      minlength: 10,
      maxlength: 3000,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      index: true,
    },
    categoryName: {
      type: String,
      required: true,
    },
    subcategory: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ISSUE_STATUS_VALUES,
      default: ISSUE_STATUS.REPORTED,
      index: true,
    },
    severity: {
      type: String,
      enum: ISSUE_SEVERITY_VALUES,
      default: ISSUE_SEVERITY.MEDIUM,
    },
    priority: {
      type: String,
      enum: ISSUE_PRIORITY_VALUES,
      default: ISSUE_PRIORITY.MEDIUM,
      index: true,
    },
    priorityOverridden: {
      type: Boolean,
      default: false,
    },
    priorityScore: {
      type: Number,
      default: 0,
      index: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
        required: true,
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        validate: {
          validator(coords) {
            return (
              Array.isArray(coords) &&
              coords.length === 2 &&
              coords[0] >= -180 &&
              coords[0] <= 180 &&
              coords[1] >= -90 &&
              coords[1] <= 90
            );
          },
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
    },
    address: {
      street: { type: String, trim: true, default: '' },
      locality: { type: String, required: [true, 'Locality is required'], trim: true, index: true },
      landmark: { type: String, trim: true, default: '' },
      formattedAddress: { type: String, trim: true, default: '' },
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    resolutionEvidence: {
      images: { type: [imageSchema], default: [] },
      notes: { type: String, trim: true, default: '' },
      resolvedAt: { type: Date, default: null },
      resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    // Stored only when isAnonymous === false and user consents
    reporter: {
      name: { type: String, trim: true, default: '', select: false },
      contact: { type: String, trim: true, default: '', select: false },
      consentGiven: { type: Boolean, default: false, select: false },
    },
    upvotes: {
      type: Number,
      default: 0,
      min: 0,
    },
    assignedTo: {
      team: { type: String, trim: true, default: '' },
      assigneeName: { type: String, trim: true, default: '' },
      assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      assignedAt: { type: Date, default: null },
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    dueAt: {
      type: Date,
      index: true,
    },
    verifiedAt: { type: Date, default: null },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

issueSchema.index({ location: '2dsphere' });
issueSchema.index({ category: 1, status: 1, createdAt: -1 });
issueSchema.index({ title: 'text', description: 'text', 'address.locality': 'text', 'address.street': 'text' });

export const Issue = mongoose.model('Issue', issueSchema);
