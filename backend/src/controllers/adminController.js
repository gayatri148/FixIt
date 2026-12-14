import * as issueService from '../services/issueService.js';
import * as analyticsService from '../services/analyticsService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function getDashboardOverview(_req, res, next) {
  try {
    const overview = await analyticsService.getAdminOverviewStats();
    return sendSuccess(res, { data: overview });
  } catch (err) {
    return next(err);
  }
}

export async function getAnalytics(_req, res, next) {
  try {
    const analytics = await analyticsService.getAdminAnalytics();
    return sendSuccess(res, { data: analytics });
  } catch (err) {
    return next(err);
  }
}

export async function listAdminIssues(req, res, next) {
  try {
    const result = await issueService.listIssues(req.query, { isAdmin: true });
    return sendSuccess(res, {
      data: result.items,
      meta: result.pagination,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAdminIssue(req, res, next) {
  try {
    const data = await issueService.getIssueByIdOrRef(req.params.id, { isAdmin: true });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

export async function updateIssueStatus(req, res, next) {
  try {
    const issue = await issueService.updateIssueStatus(req.params.id, req.body, req.admin);
    return sendSuccess(res, {
      message: `Issue status updated to ${issue.status}`,
      data: issue,
    });
  } catch (err) {
    return next(err);
  }
}

export async function assignIssue(req, res, next) {
  try {
    const issue = await issueService.assignIssue(req.params.id, req.body, req.admin);
    return sendSuccess(res, {
      message: 'Issue assigned successfully',
      data: issue,
    });
  } catch (err) {
    return next(err);
  }
}

export async function overridePriority(req, res, next) {
  try {
    const issue = await issueService.overridePriority(req.params.id, req.body, req.admin);
    return sendSuccess(res, {
      message: `Priority updated to ${issue.priority}`,
      data: issue,
    });
  } catch (err) {
    return next(err);
  }
}

export async function addAdminNote(req, res, next) {
  try {
    const activity = await issueService.addAdminNote(req.params.id, req.body, req.admin);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Administrative note added',
      data: activity,
    });
  } catch (err) {
    return next(err);
  }
}

export async function uploadResolutionEvidence(req, res, next) {
  try {
    const markResolved =
      req.body.markResolved === true || req.body.markResolved === 'true';
    const issue = await issueService.uploadResolutionEvidence(
      req.params.id,
      req.files || [],
      { notes: req.body.notes || '', markResolved },
      req.admin
    );
    return sendSuccess(res, {
      message: markResolved
        ? 'Resolution evidence uploaded and issue marked as Resolved'
        : 'Resolution evidence uploaded',
      data: issue,
    });
  } catch (err) {
    return next(err);
  }
}

export async function bulkUpdateIssues(req, res, next) {
  try {
    const result = await issueService.bulkUpdateIssues(req.body, req.admin);
    return sendSuccess(res, {
      message: `Updated ${result.updated} issue(s)`,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}
