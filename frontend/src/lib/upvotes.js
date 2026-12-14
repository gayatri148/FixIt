const STORAGE_KEY = 'fixit_upvoted_issues';

export function getUpvotedIssueIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function hasUpvotedIssue(issueId) {
  return getUpvotedIssueIds().includes(issueId);
}

export function markIssueUpvoted(issueId) {
  const current = getUpvotedIssueIds();
  if (!current.includes(issueId)) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...current, issueId]));
  }
}
