import mongoose from 'mongoose';
import { Issue } from '../models/Issue.js';
import { Category } from '../models/Category.js';
import { Vote } from '../models/Vote.js';
import { Activity } from '../models/Activity.js';
import { AppError } from '../utils/AppError.js';
import {
  ALLOWED_STATUS_TRANSITIONS,
  ISSUE_STATUS,
  UNRESOLVED_STATUSES,
} from '../config/constants.js';
import { generateReferenceId, generateTrackingToken, hashToken } from '../utils/tokens.js';
import { calculateDueDate, computePriorityScore } from './priorityService.js';
import { uploadIssueImages } from './uploadService.js';

function sanitizePublicIssue(issueDoc) {
  const obj = typeof issueDoc.toObject === 'function' ? issueDoc.toObject() : { ...issueDoc };
  delete obj.trackingTokenHash;
  delete obj.reporter;
  return obj;
}

export async function createIssue(payload, files = []) {
  if (!mongoose.Types.ObjectId.isValid(payload.categoryId)) {
    throw new AppError('Invalid category ID.', 400);
  }

  const category = await Category.findById(payload.categoryId);
  if (!category || !category.isActive) {
    throw new AppError('Selected category not found or inactive.', 404);
  }

  const matchedSub = category.subcategories.find(
    (s) => s.isActive && (s.name === payload.subcategory || s.slug === payload.subcategory)
  );
  if (!matchedSub) {
    throw new AppError('Selected subcategory does not belong to this category.', 400);
  }

  const severity = payload.severity || matchedSub.defaultSeverity || category.defaultSeverity;
  const dueAt = calculateDueDate(severity);
  const { score, suggestedPriority } = computePriorityScore({
    severity,
    upvotes: 0,
    createdAt: new Date(),
    dueAt,
    status: ISSUE_STATUS.REPORTED,
  });

  const uploadedImages = await uploadIssueImages(files, 'fixit/issues');

  const referenceId = generateReferenceId();
  const trackingToken = generateTrackingToken();
  const trackingTokenHash = hashToken(trackingToken);

  const isAnonymous = Boolean(payload.isAnonymous);
  const reporterData =
    !isAnonymous && payload.consentGiven && (payload.reporterName || payload.reporterContact)
      ? {
          name: payload.reporterName || '',
          contact: payload.reporterContact || '',
          consentGiven: true,
        }
      : { name: '', contact: '', consentGiven: false };

  const issue = await Issue.create({
    referenceId,
    trackingTokenHash,
    title: payload.title,
    description: payload.description,
    category: category._id,
    categoryName: category.name,
    subcategory: matchedSub.name,
    status: ISSUE_STATUS.REPORTED,
    severity,
    priority: suggestedPriority,
    priorityScore: score,
    location: {
      type: 'Point',
      coordinates: [payload.longitude, payload.latitude],
    },
    address: {
      street: payload.street || '',
      locality: payload.locality,
      landmark: payload.landmark || '',
      formattedAddress:
        payload.formattedAddress ||
        [payload.street, payload.locality, payload.landmark].filter(Boolean).join(', '),
    },
    images: uploadedImages,
    isAnonymous,
    reporter: reporterData,
    dueAt,
  });

  await Activity.create({
    issue: issue._id,
    action: 'REPORTED',
    toStatus: ISSUE_STATUS.REPORTED,
    message: isAnonymous
      ? 'Issue reported anonymously by a citizen.'
      : 'Issue reported by a citizen.',
    actorLabel: isAnonymous ? 'Anonymous Citizen' : payload.reporterName || 'Citizen',
  });

  return {
    issue: sanitizePublicIssue(issue),
    trackingCredentials: {
      referenceId,
      trackingToken,
    },
  };
}

function buildIssueQuery(filters = {}) {
  const query = {};

  if (filters.category) {
    if (mongoose.Types.ObjectId.isValid(filters.category)) {
      query.category = filters.category;
    }
  }
  if (filters.subcategory) {
    query.subcategory = filters.subcategory;
  }
  if (filters.status) {
    if (filters.status === 'unresolved') {
      query.status = { $in: UNRESOLVED_STATUSES };
    } else {
      query.status = filters.status;
    }
  }
  if (filters.priority) {
    query.priority = filters.priority;
  }
  if (filters.overdueOnly === 'true' || filters.overdueOnly === true) {
    query.status = { $in: UNRESOLVED_STATUSES };
    query.dueAt = { $lt: new Date() };
  }
  if (filters.lat !== undefined && filters.lng !== undefined && filters.radiusKm) {
    const lat = Number(filters.lat);
    const lng = Number(filters.lng);
    const radiusKm = Number(filters.radiusKm);
    if (!Number.isNaN(lat) && !Number.isNaN(lng) && !Number.isNaN(radiusKm) && radiusKm > 0) {
      query.location = {
        $geoWithin: {
          $centerSphere: [[lng, lat], radiusKm / 6378.1],
        },
      };
    }
  }
  if (filters.search) {
    const regex = new RegExp(filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    query.$or = [
      { title: regex },
      { description: regex },
      { referenceId: regex },
      { 'address.locality': regex },
      { 'address.street': regex },
      { 'address.landmark': regex },
    ];
  }

  return query;
}

function buildSortOption(sortBy = 'newest') {
  switch (sortBy) {
    case 'oldest':
      return { createdAt: 1 };
    case 'votes':
      return { upvotes: -1, createdAt: -1 };
    case 'priority':
      return { priorityScore: -1, createdAt: -1 };
    case 'newest':
    default:
      return { createdAt: -1 };
  }
}

export async function listIssues(filters = {}, { isAdmin = false } = {}) {
  const page = Math.max(1, Number(filters.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(filters.limit) || 12));
  const skip = (page - 1) * limit;

  const query = buildIssueQuery(filters);
  const sort = buildSortOption(filters.sortBy);

  let selectFields = '-trackingTokenHash -reporter';
  if (isAdmin) {
    // Even in admin views, reporter PII is only selected if we explicitly strip anonymous ones below
    selectFields = '-trackingTokenHash +reporter.name +reporter.contact +reporter.consentGiven';
  }

  const [items, total] = await Promise.all([
    Issue.find(query)
      .select(selectFields)
      .populate('category', 'name slug icon color')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Issue.countDocuments(query),
  ]);

  const sanitized = items.map((item) => {
    if (!isAdmin || item.isAnonymous) {
      const copy = { ...item };
      delete copy.reporter;
      return copy;
    }
    return item;
  });

  return {
    items: sanitized,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getIssueByIdOrRef(idOrRef, { isAdmin = false } = {}) {
  const condition = mongoose.Types.ObjectId.isValid(idOrRef)
    ? { _id: idOrRef }
    : { referenceId: String(idOrRef).toUpperCase() };

  let query = Issue.findOne(condition).populate('category', 'name slug icon color');
  if (isAdmin) {
    query = query.select('+reporter.name +reporter.contact +reporter.consentGiven');
  }

  const issue = await query.lean();
  if (!issue) {
    throw new AppError('Issue not found.', 404);
  }

  const activities = await Activity.find({ issue: issue._id })
    .sort({ createdAt: 1 })
    .select('action fromStatus toStatus message actorLabel metadata createdAt')
    .lean();

  if (!isAdmin || issue.isAnonymous) {
    delete issue.reporter;
  }
  delete issue.trackingTokenHash;

  return {
    issue,
    activities,
  };
}

export async function trackIssue({ referenceId, trackingToken }) {
  const issue = await Issue.findOne({ referenceId: referenceId.trim().toUpperCase() })
    .select('+trackingTokenHash')
    .populate('category', 'name slug icon color');

  if (!issue) {
    throw new AppError('No complaint found with the provided reference ID.', 404);
  }

  const providedHash = hashToken(trackingToken.trim());
  if (providedHash !== issue.trackingTokenHash) {
    throw new AppError('Invalid tracking token for this reference ID.', 403);
  }

  const activities = await Activity.find({ issue: issue._id })
    .sort({ createdAt: 1 })
    .select('action fromStatus toStatus message actorLabel metadata createdAt')
    .lean();

  return {
    issue: sanitizePublicIssue(issue),
    activities,
  };
}

export async function upvoteIssue(issueId, voterFingerprint) {
  if (!mongoose.Types.ObjectId.isValid(issueId)) {
    throw new AppError('Invalid issue ID.', 400);
  }

  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new AppError('Issue not found.', 404);
  }

  if (issue.status === ISSUE_STATUS.REJECTED) {
    throw new AppError('Rejected issues cannot be upvoted.', 400);
  }

  const voterHash = hashToken(`${issueId}:${voterFingerprint}`);

  try {
    await Vote.create({ issue: issue._id, voterHash });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('You have already upvoted this issue.', 409);
    }
    throw err;
  }

  issue.upvotes += 1;
  const { score, suggestedPriority } = computePriorityScore({
    severity: issue.severity,
    upvotes: issue.upvotes,
    createdAt: issue.createdAt,
    dueAt: issue.dueAt,
    status: issue.status,
  });

  issue.priorityScore = score;
  if (!issue.priorityOverridden) {
    issue.priority = suggestedPriority;
  }

  await issue.save();

  return {
    issueId: issue._id,
    upvotes: issue.upvotes,
    priority: issue.priority,
    priorityScore: issue.priorityScore,
  };
}

export async function updateIssueStatus(issueId, { status, note, rejectionReason }, adminUser) {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new AppError('Issue not found.', 404);
  }

  const allowedNext = ALLOWED_STATUS_TRANSITIONS[issue.status] || [];
  if (!allowedNext.includes(status)) {
    throw new AppError(
      `Invalid status transition from "${issue.status}" to "${status}". Allowed: ${
        allowedNext.length ? allowedNext.join(', ') : 'none'
      }.`,
      400
    );
  }

  if (status === ISSUE_STATUS.REJECTED && !rejectionReason && !note) {
    throw new AppError('A rejection reason is required when rejecting an issue.', 400);
  }

  const previousStatus = issue.status;
  issue.status = status;

  if (status === ISSUE_STATUS.VERIFIED) {
    issue.verifiedAt = new Date();
  } else if (status === ISSUE_STATUS.RESOLVED) {
    issue.resolvedAt = new Date();
    issue.resolutionEvidence.resolvedAt = issue.resolvedAt;
    issue.resolutionEvidence.resolvedBy = adminUser._id;
    if (note) issue.resolutionEvidence.notes = note;
  } else if (status === ISSUE_STATUS.REJECTED) {
    issue.rejectionReason = rejectionReason || note || 'Rejected by administrator';
  }

  await issue.save();

  let action = 'STATUS_CHANGED';
  if (status === ISSUE_STATUS.VERIFIED) action = 'VERIFIED';
  if (status === ISSUE_STATUS.RESOLVED) action = 'RESOLVED';
  if (status === ISSUE_STATUS.REJECTED) action = 'REJECTED';

  await Activity.create({
    issue: issue._id,
    action,
    fromStatus: previousStatus,
    toStatus: status,
    message:
      note ||
      (status === ISSUE_STATUS.REJECTED
        ? `Issue rejected: ${issue.rejectionReason}`
        : `Status updated from ${previousStatus} to ${status}.`),
    performedBy: adminUser._id,
    actorLabel: `${adminUser.name} (${adminUser.role})`,
  });

  return sanitizePublicIssue(issue);
}

export async function assignIssue(issueId, { team, assigneeName, note }, adminUser) {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new AppError('Issue not found.', 404);
  }

  if ([ISSUE_STATUS.RESOLVED, ISSUE_STATUS.REJECTED].includes(issue.status)) {
    throw new AppError('Cannot assign a resolved or rejected issue.', 400);
  }

  const previousStatus = issue.status;
  // Automatically move Verified -> Assigned when assigning; if Reported, verify + assign
  if (issue.status === ISSUE_STATUS.REPORTED) {
    issue.verifiedAt = new Date();
    issue.status = ISSUE_STATUS.ASSIGNED;
  } else if (issue.status === ISSUE_STATUS.VERIFIED) {
    issue.status = ISSUE_STATUS.ASSIGNED;
  }

  issue.assignedTo = {
    team,
    assigneeName: assigneeName || '',
    assignedBy: adminUser._id,
    assignedAt: new Date(),
  };

  await issue.save();

  await Activity.create({
    issue: issue._id,
    action: 'ASSIGNED',
    fromStatus: previousStatus,
    toStatus: issue.status,
    message:
      note ||
      `Assigned to ${team}${assigneeName ? ` (${assigneeName})` : ''}.`,
    performedBy: adminUser._id,
    actorLabel: `${adminUser.name} (${adminUser.role})`,
    metadata: { team, assigneeName },
  });

  return sanitizePublicIssue(issue);
}

export async function overridePriority(issueId, { priority, note }, adminUser) {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new AppError('Issue not found.', 404);
  }

  const previousPriority = issue.priority;
  issue.priority = priority;
  issue.priorityOverridden = true;
  issue.dueAt = calculateDueDate(priority, issue.createdAt);
  await issue.save();

  await Activity.create({
    issue: issue._id,
    action: 'PRIORITY_CHANGED',
    message: note || `Priority overridden from ${previousPriority} to ${priority}.`,
    performedBy: adminUser._id,
    actorLabel: `${adminUser.name} (${adminUser.role})`,
    metadata: { previousPriority, priority },
  });

  return sanitizePublicIssue(issue);
}

export async function addAdminNote(issueId, { note }, adminUser) {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new AppError('Issue not found.', 404);
  }

  const activity = await Activity.create({
    issue: issue._id,
    action: 'NOTE_ADDED',
    message: note,
    performedBy: adminUser._id,
    actorLabel: `${adminUser.name} (${adminUser.role})`,
  });

  return activity;
}

export async function uploadResolutionEvidence(
  issueId,
  files = [],
  { notes = '', markResolved = false },
  adminUser
) {
  const issue = await Issue.findById(issueId);
  if (!issue) {
    throw new AppError('Issue not found.', 404);
  }

  if (issue.status === ISSUE_STATUS.REJECTED) {
    throw new AppError('Cannot upload resolution evidence for a rejected issue.', 400);
  }

  const uploaded = await uploadIssueImages(files, 'fixit/resolutions');
  if (uploaded.length === 0 && !notes) {
    throw new AppError('Please provide resolution images or notes.', 400);
  }

  issue.resolutionEvidence.images.push(...uploaded);
  if (notes) {
    issue.resolutionEvidence.notes = notes;
  }

  const previousStatus = issue.status;
  if (markResolved && issue.status !== ISSUE_STATUS.RESOLVED) {
    const allowedNext = ALLOWED_STATUS_TRANSITIONS[issue.status] || [];
    if (!allowedNext.includes(ISSUE_STATUS.RESOLVED)) {
      throw new AppError(
        `Cannot mark issue as Resolved directly from "${issue.status}". Move it to Assigned or In Progress first.`,
        400
      );
    }
    issue.status = ISSUE_STATUS.RESOLVED;
    issue.resolvedAt = new Date();
    issue.resolutionEvidence.resolvedAt = issue.resolvedAt;
    issue.resolutionEvidence.resolvedBy = adminUser._id;
  }

  await issue.save();

  await Activity.create({
    issue: issue._id,
    action: markResolved ? 'RESOLVED' : 'EVIDENCE_UPLOADED',
    fromStatus: previousStatus,
    toStatus: issue.status,
    message:
      notes ||
      (markResolved
        ? 'Resolution evidence uploaded and issue marked as Resolved.'
        : 'Resolution evidence uploaded.'),
    performedBy: adminUser._id,
    actorLabel: `${adminUser.name} (${adminUser.role})`,
    metadata: { imageCount: uploaded.length },
  });

  return sanitizePublicIssue(issue);
}

export async function getPublicSummaryStats() {
  const [total, resolved, inProgress] = await Promise.all([
    Issue.countDocuments({ status: { $ne: ISSUE_STATUS.REJECTED } }),
    Issue.countDocuments({ status: ISSUE_STATUS.RESOLVED }),
    Issue.countDocuments({ status: { $in: [ISSUE_STATUS.ASSIGNED, ISSUE_STATUS.IN_PROGRESS] } }),
  ]);

  return {
    totalReported: total,
    totalResolved: resolved,
    inProgress,
    resolutionRate: total > 0 ? Math.round((resolved / total) * 100) : 0,
  };
}

export async function bulkUpdateIssues({ issueIds = [], action, team, assigneeName, note }, adminUser) {
  const results = { updated: 0, failed: [] };
  for (const id of issueIds) {
    try {
      if (action === 'verify') {
        await updateIssueStatus(id, { status: ISSUE_STATUS.VERIFIED, note: note || 'Bulk verified by admin.' }, adminUser);
        results.updated += 1;
      } else if (action === 'assign' && team) {
        await assignIssue(id, { team, assigneeName: assigneeName || '', note: note || `Bulk assigned to ${team}.` }, adminUser);
        results.updated += 1;
      } else {
        results.failed.push({ id, reason: 'Unsupported bulk action or missing team.' });
      }
    } catch (err) {
      results.failed.push({ id, reason: err.message });
    }
  }
  return results;
}
