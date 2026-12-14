import { Issue } from '../models/Issue.js';
import { ISSUE_STATUS, UNRESOLVED_STATUSES } from '../config/constants.js';

export async function getAdminOverviewStats() {
  const now = new Date();

  const [
    total,
    finished,
    ongoing,
    unfinished,
    rejected,
    overdue,
  ] = await Promise.all([
    Issue.countDocuments(),
    Issue.countDocuments({ status: ISSUE_STATUS.RESOLVED }),
    Issue.countDocuments({ status: { $in: [ISSUE_STATUS.ASSIGNED, ISSUE_STATUS.IN_PROGRESS] } }),
    Issue.countDocuments({ status: { $in: [ISSUE_STATUS.REPORTED, ISSUE_STATUS.VERIFIED] } }),
    Issue.countDocuments({ status: ISSUE_STATUS.REJECTED }),
    Issue.countDocuments({
      status: { $in: UNRESOLVED_STATUSES },
      dueAt: { $lt: now },
    }),
  ]);

  return {
    total,
    finished,
    ongoing,
    unfinished,
    rejected,
    overdue,
  };
}

export async function getAdminAnalytics() {
  const overview = await getAdminOverviewStats();

  const [
    categoryDistribution,
    monthlyReported,
    monthlyResolved,
    resolutionTimeStats,
    topLocalities,
    highPriorityUnresolved,
  ] = await Promise.all([
    Issue.aggregate([
      {
        $group: {
          _id: '$categoryName',
          total: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', ISSUE_STATUS.RESOLVED] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $in: ['$status', UNRESOLVED_STATUSES] }, 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
    ]),
    Issue.aggregate([
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Issue.aggregate([
      { $match: { status: ISSUE_STATUS.RESOLVED, resolvedAt: { $ne: null } } },
      {
        $group: {
          _id: {
            year: { $year: '$resolvedAt' },
            month: { $month: '$resolvedAt' },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
      { $limit: 12 },
    ]),
    Issue.aggregate([
      { $match: { status: ISSUE_STATUS.RESOLVED, resolvedAt: { $ne: null } } },
      {
        $project: {
          resolutionHours: {
            $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgHours: { $avg: '$resolutionHours' },
          count: { $sum: 1 },
        },
      },
    ]),
    Issue.aggregate([
      {
        $group: {
          _id: '$address.locality',
          count: { $sum: 1 },
          unresolved: { $sum: { $cond: [{ $in: ['$status', UNRESOLVED_STATUSES] }, 1, 0] } },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Issue.find({
      status: { $in: UNRESOLVED_STATUSES },
      priority: { $in: ['High', 'Critical'] },
    })
      .select('referenceId title categoryName subcategory status priority priorityScore address createdAt dueAt upvotes')
      .sort({ priorityScore: -1, createdAt: 1 })
      .limit(10)
      .lean(),
  ]);

  // Merge monthly reported and resolved into unified timeline series
  const monthMap = new Map();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  for (const item of monthlyReported) {
    const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
    monthMap.set(key, {
      month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      reported: item.count,
      resolved: 0,
    });
  }
  for (const item of monthlyResolved) {
    const key = `${item._id.year}-${String(item._id.month).padStart(2, '0')}`;
    const existing = monthMap.get(key) || {
      month: `${monthNames[item._id.month - 1]} ${item._id.year}`,
      reported: 0,
      resolved: 0,
    };
    existing.resolved = item.count;
    monthMap.set(key, existing);
  }

  const monthlyTrends = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);

  const validTotal = overview.total - overview.rejected;
  const resolutionPercentage = validTotal > 0 ? Math.round((overview.finished / validTotal) * 100) : 0;
  const avgResolutionHours = resolutionTimeStats[0]?.avgHours
    ? Math.round(resolutionTimeStats[0].avgHours * 10) / 10
    : 0;

  return {
    overview,
    resolutionPercentage,
    avgResolutionHours,
    resolvedVsPending: [
      { name: 'Resolved', value: overview.finished },
      { name: 'Ongoing', value: overview.ongoing },
      { name: 'Unfinished', value: overview.unfinished },
    ],
    categoryDistribution: categoryDistribution.map((c) => ({
      category: c._id,
      total: c.total,
      resolved: c.resolved,
      pending: c.pending,
    })),
    monthlyTrends,
    topLocalities: topLocalities.map((l) => ({
      locality: l._id || 'Unknown',
      count: l.count,
      unresolved: l.unresolved,
    })),
    highPriorityUnresolved,
  };
}
