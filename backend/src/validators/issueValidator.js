import { z } from 'zod';
import {
  ISSUE_PRIORITY_VALUES,
  ISSUE_SEVERITY_VALUES,
  ISSUE_STATUS_VALUES,
} from '../config/constants.js';

// Handles multipart/form-data where booleans/numbers arrive as strings
const coerceBoolean = z.preprocess((val) => {
  if (typeof val === 'string') {
    return val === 'true' || val === '1';
  }
  return Boolean(val);
}, z.boolean());

const coerceNumber = z.preprocess((val) => {
  if (typeof val === 'string' && val.trim() !== '') {
    return Number(val);
  }
  return val;
}, z.number());

export const createIssueSchema = z.object({
  title: z.string().trim().min(5, 'Title must be at least 5 characters').max(150),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(3000),
  categoryId: z.string().trim().min(1, 'Category is required'),
  subcategory: z.string().trim().min(1, 'Subcategory is required'),
  severity: z.enum(ISSUE_SEVERITY_VALUES).optional(),
  latitude: coerceNumber.pipe(z.number().min(-90).max(90)),
  longitude: coerceNumber.pipe(z.number().min(-180).max(180)),
  street: z.string().trim().max(200).optional().default(''),
  locality: z.string().trim().min(2, 'Locality or neighborhood is required').max(150),
  landmark: z.string().trim().max(200).optional().default(''),
  formattedAddress: z.string().trim().max(300).optional().default(''),
  isAnonymous: coerceBoolean.optional().default(false),
  reporterName: z.string().trim().max(100).optional().default(''),
  reporterContact: z.string().trim().max(120).optional().default(''),
  consentGiven: coerceBoolean.optional().default(false),
  ignoreDuplicateWarning: coerceBoolean.optional().default(false),
});

export const trackIssueSchema = z.object({
  referenceId: z.string().trim().min(4, 'Reference ID is required'),
  trackingToken: z.string().trim().min(8, 'Tracking token is required'),
});

export const duplicateCheckSchema = z.object({
  categoryId: z.string().trim().min(1),
  subcategory: z.string().trim().optional(),
  latitude: coerceNumber.pipe(z.number().min(-90).max(90)),
  longitude: coerceNumber.pipe(z.number().min(-180).max(180)),
  radiusMeters: coerceNumber.pipe(z.number().min(10).max(5000)).optional(),
});

export const updateIssueStatusSchema = z.object({
  status: z.enum(ISSUE_STATUS_VALUES),
  note: z.string().trim().max(1000).optional(),
  rejectionReason: z.string().trim().max(500).optional(),
});

export const assignIssueSchema = z.object({
  team: z.string().trim().min(2, 'Team name is required').max(100),
  assigneeName: z.string().trim().max(100).optional().default(''),
  note: z.string().trim().max(1000).optional(),
});

export const updatePrioritySchema = z.object({
  priority: z.enum(ISSUE_PRIORITY_VALUES),
  note: z.string().trim().max(500).optional(),
});

export const addAdminNoteSchema = z.object({
  note: z.string().trim().min(2, 'Note cannot be empty').max(1000),
});

export const bulkUpdateIssuesSchema = z.object({
  issueIds: z.array(z.string().min(1)).min(1, 'Select at least one issue'),
  action: z.enum(['verify', 'assign']),
  team: z.string().trim().optional(),
  assigneeName: z.string().trim().optional(),
  note: z.string().trim().max(500).optional(),
});
