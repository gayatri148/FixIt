import mongoose from 'mongoose';
import { ISSUE_SEVERITY_VALUES } from '../config/constants.js';

const subcategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    defaultSeverity: {
      type: String,
      enum: ISSUE_SEVERITY_VALUES,
      default: 'Medium',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: [true, 'Category slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    icon: {
      type: String,
      default: 'HelpCircle',
    },
    color: {
      type: String,
      default: '#64748b',
    },
    defaultSeverity: {
      type: String,
      enum: ISSUE_SEVERITY_VALUES,
      default: 'Medium',
    },
    subcategories: [subcategorySchema],
    isActive: {
      type: Boolean,
      default: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export const Category = mongoose.model('Category', categorySchema);
