import * as issueService from '../services/issueService.js';
import * as duplicateService from '../services/duplicateService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function checkDuplicates(req, res, next) {
  try {
    const duplicates = await duplicateService.findPotentialDuplicates(req.body);
    return sendSuccess(res, {
      data: {
        hasPotentialDuplicates: duplicates.length > 0,
        duplicates,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function createIssue(req, res, next) {
  try {
    const result = await issueService.createIssue(req.body, req.files || []);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Issue reported successfully',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listPublicIssues(req, res, next) {
  try {
    const result = await issueService.listIssues(req.query, { isAdmin: false });
    return sendSuccess(res, {
      data: result.items,
      meta: result.pagination,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicStats(_req, res, next) {
  try {
    const stats = await issueService.getPublicSummaryStats();
    return sendSuccess(res, { data: stats });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicIssue(req, res, next) {
  try {
    const data = await issueService.getIssueByIdOrRef(req.params.id, { isAdmin: false });
    return sendSuccess(res, { data });
  } catch (err) {
    return next(err);
  }
}

export async function trackIssue(req, res, next) {
  try {
    const data = await issueService.trackIssue(req.body);
    return sendSuccess(res, {
      message: 'Issue tracking details retrieved',
      data,
    });
  } catch (err) {
    return next(err);
  }
}

export async function upvoteIssue(req, res, next) {
  try {
    const voterToken = req.headers['x-voter-token'] || '';
    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const userAgent = req.headers['user-agent'] || '';
    const fingerprint = voterToken ? `token:${voterToken}` : `ip:${ip}:${userAgent}`;

    const data = await issueService.upvoteIssue(req.params.id, fingerprint);
    return sendSuccess(res, {
      message: 'Upvote recorded',
      data,
    });
  } catch (err) {
    return next(err);
  }
}
