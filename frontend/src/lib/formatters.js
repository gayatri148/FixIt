export const STATUS_STYLES = {
  Reported: 'bg-amber-100 text-amber-800 border-amber-200',
  Verified: 'bg-sky-100 text-sky-800 border-sky-200',
  Assigned: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  'In Progress': 'bg-purple-100 text-purple-800 border-purple-200',
  Resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-200',
};

export const PRIORITY_STYLES = {
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
  Medium: 'bg-blue-100 text-blue-800 border-blue-200',
  High: 'bg-orange-100 text-orange-800 border-orange-200',
  Critical: 'bg-red-100 text-red-800 border-red-200 font-semibold',
};

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isIssueOverdue(issue) {
  if (!issue?.dueAt) return false;
  if (['Resolved', 'Rejected'].includes(issue.status)) return false;
  return new Date(issue.dueAt).getTime() < Date.now();
}

export function getSlaBadgeInfo(issue) {
  if (!issue?.dueAt || ['Resolved', 'Rejected'].includes(issue.status)) return null;
  const diffMs = new Date(issue.dueAt).getTime() - Date.now();
  const absHours = Math.max(1, Math.round(Math.abs(diffMs) / (1000 * 60 * 60)));
  const label = absHours >= 24 ? `${Math.round(absHours / 24)}d` : `${absHours}h`;

  if (diffMs < 0) {
    return {
      overdue: true,
      text: `Overdue by ${label}`,
      className: 'bg-red-100 text-red-700 border-red-200',
    };
  }
  return {
    overdue: false,
    text: `Due in ${label}`,
    className:
      absHours <= 24
        ? 'bg-amber-100 text-amber-800 border-amber-200'
        : 'bg-slate-100 text-slate-600 border-slate-200',
  };
}
