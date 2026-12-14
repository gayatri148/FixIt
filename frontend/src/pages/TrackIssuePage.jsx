import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, ShieldCheck, AlertCircle } from 'lucide-react';
import { api, resolveMediaUrl } from '../lib/api';
import { StatusBadge, PriorityBadge } from '../components/common/StatusBadge';
import { ActivityTimeline } from '../components/issues/ActivityTimeline';
import { formatDateTime } from '../lib/formatters';
import { TrackIllustration } from '../components/illustrations/CivicIllustrations';

export function TrackIssuePage() {
  const [searchParams] = useSearchParams();
  const [referenceId, setReferenceId] = useState(searchParams.get('ref') || '');
  const [trackingToken, setTrackingToken] = useState(searchParams.get('token') || '');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function fetchTracking(refVal, tokenVal) {
    if (!refVal.trim() || !tokenVal.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.post('/issues/track', {
        referenceId: refVal.trim(),
        trackingToken: tokenVal.trim(),
      });
      setResult(res.data.data);
    } catch (err) {
      setResult(null);
      setError(err.response?.data?.message || 'Unable to verify tracking credentials.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const refParam = searchParams.get('ref');
    const tokenParam = searchParams.get('token');
    if (refParam && tokenParam) {
      fetchTracking(refParam, tokenParam);
    }
  }, [searchParams]);

  function handleSubmit(e) {
    e.preventDefault();
    fetchTracking(referenceId, trackingToken);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-6 w-6 text-blue-600" />
              <h1 className="text-2xl font-bold text-slate-900">Track Your Complaint</h1>
            </div>
            <p className="mt-1 max-w-xl text-sm text-slate-600">
              Enter your Complaint Reference ID and Secure Tracking Token to view real-time progress
              without logging in.
            </p>
          </div>
          <TrackIllustration className="hidden h-28 w-40 shrink-0 sm:block" />
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium uppercase text-slate-500">
              Reference ID
            </label>
            <input
              type="text"
              required
              value={referenceId}
              onChange={(e) => setReferenceId(e.target.value)}
              placeholder="e.g., FIX-2026-A1B2C3"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium uppercase text-slate-500">
              Tracking Token
            </label>
            <input
              type="text"
              required
              value={trackingToken}
              onChange={(e) => setTrackingToken(e.target.value)}
              placeholder="32-character token"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Search className="h-4 w-4" />
              {loading ? 'Checking...' : 'Track Status'}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="mt-8 space-y-6 border-t border-slate-200 pt-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500">
                    {result.issue.referenceId}
                  </span>
                  <StatusBadge status={result.issue.status} />
                  <PriorityBadge priority={result.issue.priority} />
                </div>
                <h2 className="mt-2 text-xl font-bold text-slate-900">{result.issue.title}</h2>
                <p className="text-xs text-slate-500">
                  Reported {formatDateTime(result.issue.createdAt)} · {result.issue.categoryName}
                </p>
              </div>
              <Link
                to={`/issues/${result.issue._id}`}
                className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Open Public Page
              </Link>
            </div>

            {result.issue.rejectionReason && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <strong>Rejection Reason:</strong> {result.issue.rejectionReason}
              </div>
            )}

            {result.issue.resolutionEvidence?.images?.length > 0 && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-sm font-semibold text-emerald-900">Resolution Evidence</p>
                {result.issue.resolutionEvidence.notes && (
                  <p className="mt-1 text-sm text-emerald-800">
                    {result.issue.resolutionEvidence.notes}
                  </p>
                )}
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  {result.issue.resolutionEvidence.images.map((img, i) => (
                    <img
                      key={i}
                      src={resolveMediaUrl(img.url)}
                      alt={`Resolution ${i + 1}`}
                      className="h-36 w-full rounded-lg object-cover"
                    />
                  ))}
                </div>
              </div>
            )}

            <div>
              <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">
                Activity Timeline
              </h3>
              <ActivityTimeline activities={result.activities} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
