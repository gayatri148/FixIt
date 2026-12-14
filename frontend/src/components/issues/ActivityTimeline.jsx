import { CheckCircle2, Clock } from 'lucide-react';
import { formatDateTime } from '../../lib/formatters';

export function ActivityTimeline({ activities = [] }) {
  if (!activities.length) {
    return <p className="text-sm text-slate-500">No activity recorded yet.</p>;
  }

  return (
    <ol className="relative space-y-5 border-l-2 border-slate-200 pl-5">
      {activities.map((item) => {
        const isResolved = item.action === 'RESOLVED';
        return (
          <li key={item._id} className="relative">
            <span
              className={`absolute -left-[29px] flex h-6 w-6 items-center justify-center rounded-full border bg-white ${
                isResolved
                  ? 'border-emerald-500 text-emerald-600'
                  : 'border-blue-500 text-blue-600'
              }`}
            >
              {isResolved ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <Clock className="h-3.5 w-3.5" />
              )}
            </span>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                  {item.action.replace(/_/g, ' ')}
                </span>
                <span className="text-xs text-slate-500">{formatDateTime(item.createdAt)}</span>
              </div>
              <p className="mt-1 text-sm text-slate-800">{item.message}</p>
              <p className="mt-1 text-xs text-slate-500">By: {item.actorLabel}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
