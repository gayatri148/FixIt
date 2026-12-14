import { Link } from 'react-router-dom';
import { MapPin, ThumbsUp, Calendar, Image as ImageIcon, Check } from 'lucide-react';
import { StatusBadge, PriorityBadge } from '../common/StatusBadge';
import { formatDate } from '../../lib/formatters';
import { resolveMediaUrl } from '../../lib/api';
import { hasUpvotedIssue } from '../../lib/upvotes';

export function SkeletonIssueCard() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="h-44 w-full animate-pulse bg-slate-200" />
      <div className="flex flex-1 flex-col space-y-3 p-4">
        <div className="flex gap-2">
          <div className="h-5 w-16 animate-pulse rounded-full bg-slate-200" />
          <div className="h-5 w-14 animate-pulse rounded-full bg-slate-200" />
        </div>
        <div className="h-5 w-4/5 animate-pulse rounded bg-slate-200" />
        <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-100" />
        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="h-7 w-16 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

export function IssueCard({ issue, onUpvote, upvoting }) {
  const thumb = issue.images?.[0]?.url;
  const supported = hasUpvotedIssue(issue._id);

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <Link to={`/issues/${issue._id}`} className="relative block h-44 w-full bg-slate-100">
        {thumb ? (
          <img
            src={resolveMediaUrl(thumb)}
            alt={issue.title}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
            <ImageIcon className="h-8 w-8" />
            <span className="mt-1 text-xs">No photo attached</span>
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-md bg-slate-900/75 px-2 py-0.5 text-xs font-mono text-white">
          {issue.referenceId}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={issue.status} />
          <PriorityBadge priority={issue.priority} />
        </div>

        <Link
          to={`/issues/${issue._id}`}
          className="line-clamp-2 text-base font-semibold text-slate-900 hover:text-blue-600"
        >
          {issue.title}
        </Link>

        <p className="mt-1 text-xs font-medium text-blue-700">
          {issue.categoryName} · {issue.subcategory}
        </p>

        <div className="mt-3 space-y-1.5 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">
              {[issue.address?.street, issue.address?.locality].filter(Boolean).join(', ')}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>Reported {formatDate(issue.createdAt)}</span>
          </div>
        </div>

        <div className="mt-auto mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <button
            type="button"
            disabled={upvoting || supported}
            onClick={() => onUpvote?.(issue._id)}
            aria-label={supported ? 'Already supported' : 'Upvote this issue'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              supported
                ? 'border-blue-200 bg-blue-50 text-blue-700'
                : 'border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'
            } disabled:opacity-75`}
          >
            {supported ? <Check className="h-3.5 w-3.5" /> : <ThumbsUp className="h-3.5 w-3.5" />}
            <span>{supported ? `Supported (${issue.upvotes})` : issue.upvotes}</span>
          </button>

          <Link
            to={`/issues/${issue._id}`}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            View Details →
          </Link>
        </div>
      </div>
    </div>
  );
}
