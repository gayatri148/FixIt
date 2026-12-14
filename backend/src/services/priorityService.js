import { env } from '../config/env.js';
import { ISSUE_PRIORITY, ISSUE_SEVERITY, UNRESOLVED_STATUSES } from '../config/constants.js';

const SEVERITY_WEIGHTS = {
  [ISSUE_SEVERITY.LOW]: 10,
  [ISSUE_SEVERITY.MEDIUM]: 25,
  [ISSUE_SEVERITY.HIGH]: 45,
  [ISSUE_SEVERITY.CRITICAL]: 70,
};

export function calculateDueDate(priorityOrSeverity, fromDate = new Date()) {
  const key = String(priorityOrSeverity || 'medium').toLowerCase();
  const days = env.overdueDays[key] ?? env.overdueDays.medium;
  const due = new Date(fromDate);
  due.setDate(due.getDate() + days);
  return due;
}

export function computePriorityScore({
  severity = ISSUE_SEVERITY.MEDIUM,
  upvotes = 0,
  createdAt = new Date(),
  dueAt = null,
  status = 'Reported',
}) {
  const severityScore = SEVERITY_WEIGHTS[severity] ?? 25;
  const upvoteScore = Math.min(upvotes * 3, 30);

  const ageMs = Math.max(0, Date.now() - new Date(createdAt).getTime());
  const ageDays = ageMs / (1000 * 60 * 60 * 24);
  const ageScore = Math.min(Math.round(ageDays * 2), 20);

  const isUnresolved = UNRESOLVED_STATUSES.includes(status);
  const isOverdue = Boolean(isUnresolved && dueAt && new Date(dueAt).getTime() < Date.now());
  const overdueScore = isOverdue ? 25 : 0;

  const totalScore = severityScore + upvoteScore + ageScore + overdueScore;

  let suggestedPriority = ISSUE_PRIORITY.LOW;
  if (severity === ISSUE_SEVERITY.CRITICAL || totalScore >= 75) {
    suggestedPriority = ISSUE_PRIORITY.CRITICAL;
  } else if (totalScore >= 50) {
    suggestedPriority = ISSUE_PRIORITY.HIGH;
  } else if (totalScore >= 25) {
    suggestedPriority = ISSUE_PRIORITY.MEDIUM;
  }

  return {
    score: totalScore,
    suggestedPriority,
    breakdown: {
      severityScore,
      upvoteScore,
      ageScore,
      overdueScore,
    },
  };
}
