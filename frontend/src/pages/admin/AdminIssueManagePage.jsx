import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, AlertTriangle, CheckCircle2, Upload } from 'lucide-react';
import { api, resolveMediaUrl } from '../../lib/api';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { ActivityTimeline } from '../../components/issues/ActivityTimeline';
import { IssueMap } from '../../components/map/IssueMap';
import { formatDateTime, getSlaBadgeInfo } from '../../lib/formatters';
import { useToast } from '../../context/ToastContext';

const NEXT_STATUS_MAP = {
  Reported: ['Verified', 'Rejected'],
  Verified: ['Assigned', 'In Progress', 'Rejected'],
  Assigned: ['In Progress', 'Resolved', 'Rejected'],
  'In Progress': ['Resolved', 'Rejected'],
  Resolved: [],
  Rejected: [],
};

export function AdminIssueManagePage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [statusNote, setStatusNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectConfirm, setShowRejectConfirm] = useState(false);

  const [team, setTeam] = useState('');
  const [assigneeName, setAssigneeName] = useState('');

  const [priorityOverride, setPriorityOverride] = useState('High');
  const [adminNote, setAdminNote] = useState('');

  const [evidenceFiles, setEvidenceFiles] = useState([]);
  const [evidenceNotes, setEvidenceNotes] = useState('');
  const [markResolved, setMarkResolved] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-issue-detail', id],
    queryFn: async () => (await api.get(`/admin/issues/${id}`)).data.data,
  });

  function refreshIssue(msg) {
    setFeedback({ type: 'success', message: msg });
    showToast(msg, 'success');
    queryClient.invalidateQueries({ queryKey: ['admin-issue-detail', id] });
    queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    queryClient.invalidateQueries({ queryKey: ['admin-category-stats'] });
  }

  function handleError(err) {
    const msg = err.response?.data?.message || 'Action failed.';
    setFeedback({ type: 'error', message: msg });
    showToast(msg, 'error');
  }

  const statusMutation = useMutation({
    mutationFn: (payload) => api.patch(`/admin/issues/${id}/status`, payload),
    onSuccess: (res) => {
      setStatusNote('');
      setRejectionReason('');
      setShowRejectConfirm(false);
      refreshIssue(res.data.message);
    },
    onError: handleError,
  });

  const assignMutation = useMutation({
    mutationFn: (payload) => api.patch(`/admin/issues/${id}/assign`, payload),
    onSuccess: (res) => {
      setTeam('');
      setAssigneeName('');
      refreshIssue(res.data.message);
    },
    onError: handleError,
  });

  const priorityMutation = useMutation({
    mutationFn: (payload) => api.patch(`/admin/issues/${id}/priority`, payload),
    onSuccess: (res) => refreshIssue(res.data.message),
    onError: handleError,
  });

  const noteMutation = useMutation({
    mutationFn: (payload) => api.post(`/admin/issues/${id}/notes`, payload),
    onSuccess: () => {
      setAdminNote('');
      refreshIssue('Administrative note added.');
    },
    onError: handleError,
  });

  const evidenceMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('notes', evidenceNotes);
      fd.append('markResolved', String(markResolved));
      evidenceFiles.forEach((f) => fd.append('images', f));
      return api.post(`/admin/issues/${id}/resolution-evidence`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    },
    onSuccess: (res) => {
      setEvidenceFiles([]);
      setEvidenceNotes('');
      refreshIssue(res.data.message);
    },
    onError: handleError,
  });

  if (isLoading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />;
  }

  const issue = data?.issue;
  const activities = data?.activities || [];
  if (!issue) return <p>Issue not found.</p>;

  const nextStatuses = NEXT_STATUS_MAP[issue.status] || [];
  const coords = issue.location?.coordinates || [77.5946, 12.9716];
  const sla = getSlaBadgeInfo(issue);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to={`/admin/category/${issue.category?._id || issue.category}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to {issue.categoryName}
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold text-slate-600">{issue.referenceId}</span>
            <StatusBadge status={issue.status} />
            <PriorityBadge priority={issue.priority} />
            {sla && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${sla.className}`}
              >
                {sla.overdue && <AlertTriangle className="h-3.5 w-3.5" />}
                {sla.text}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{issue.title}</h1>
        </div>
      </div>

      {feedback.message && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Details + Timeline */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Issue Details</h2>
            <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{issue.description}</p>

            <div className="mt-5 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2">
              <div>
                <span className="text-slate-500">Category:</span>{' '}
                <strong className="text-slate-800">
                  {issue.categoryName} / {issue.subcategory}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Location:</span>{' '}
                <strong className="text-slate-800">
                  {[issue.address?.street, issue.address?.locality].filter(Boolean).join(', ')}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Reported:</span>{' '}
                <strong className="text-slate-800">{formatDateTime(issue.createdAt)}</strong>
              </div>
              <div>
                <span className="text-slate-500">Priority Score:</span>{' '}
                <strong className="text-slate-800">
                  {issue.priorityScore} pts ({issue.upvotes} upvotes)
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Assigned Team:</span>{' '}
                <strong className="text-slate-800">
                  {issue.assignedTo?.team || 'Unassigned'}
                  {issue.assignedTo?.assigneeName ? ` (${issue.assignedTo.assigneeName})` : ''}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Reporter:</span>{' '}
                <strong className="text-slate-800">
                  {issue.isAnonymous
                    ? 'Anonymous (Identity Protected)'
                    : issue.reporter?.name || 'Citizen (No contact provided)'}
                </strong>
              </div>
            </div>

            {issue.images?.length > 0 && (
              <div className="mt-5 grid grid-cols-3 gap-2">
                {issue.images.map((img, i) => (
                  <img
                    key={i}
                    src={resolveMediaUrl(img.url)}
                    alt={`Evidence ${i + 1}`}
                    className="h-28 w-full rounded-lg border object-cover"
                  />
                ))}
              </div>
            )}

            <div className="mt-5">
              <IssueMap center={[coords[1], coords[0]]} zoom={15} height="220px" issues={[issue]} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Activity Timeline</h2>
            <ActivityTimeline activities={activities} />
          </div>
        </div>

        {/* Right: Admin Actions */}
        <div className="space-y-6 lg:col-span-5">
          {/* Status Workflow */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Workflow Status</h2>
            {nextStatuses.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                This issue is in a terminal state ({issue.status}).
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Optional status update note..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  {nextStatuses
                    .filter((s) => s !== 'Rejected')
                    .map((nextStatus) => (
                      <button
                        key={nextStatus}
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() =>
                          statusMutation.mutate({ status: nextStatus, note: statusNote })
                        }
                        className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        Mark as {nextStatus}
                      </button>
                    ))}
                  {nextStatuses.includes('Rejected') && (
                    <button
                      type="button"
                      onClick={() => setShowRejectConfirm((v) => !v)}
                      className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      Reject Issue
                    </button>
                  )}
                </div>

                {showRejectConfirm && (
                  <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50 p-3">
                    <p className="text-xs font-semibold text-rose-900">
                      Confirm Rejection (provide reason):
                    </p>
                    <input
                      type="text"
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="e.g., Duplicate report / Spam / Outside jurisdiction"
                      className="w-full rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        statusMutation.mutate({
                          status: 'Rejected',
                          rejectionReason: rejectionReason || 'Invalid report',
                        })
                      }
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      Confirm Reject
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Assign Team */}
          {!['Resolved', 'Rejected'].includes(issue.status) && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-slate-900">Assign Responsible Team</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  assignMutation.mutate({ team, assigneeName });
                }}
                className="mt-3 space-y-3"
              >
                <input
                  type="text"
                  required
                  value={team}
                  onChange={(e) => setTeam(e.target.value)}
                  placeholder="Department / Team (e.g., Road Crew B)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={assigneeName}
                  onChange={(e) => setAssigneeName(e.target.value)}
                  placeholder="Lead Officer / Engineer (optional)"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  disabled={assignMutation.isPending}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  Assign Team
                </button>
              </form>
            </div>
          )}

          {/* Priority Override */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Override Priority</h2>
            <div className="mt-3 flex gap-2">
              <select
                value={priorityOverride}
                onChange={(e) => setPriorityOverride(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
              <button
                type="button"
                onClick={() => priorityMutation.mutate({ priority: priorityOverride })}
                className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Update
              </button>
            </div>
          </div>

          {/* Resolution Evidence */}
          {issue.status !== 'Rejected' && (
            <div className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-5 w-5" />
                <h2 className="text-base font-bold">Upload Resolution Evidence</h2>
              </div>
              <div className="mt-3 space-y-3">
                <textarea
                  rows={2}
                  value={evidenceNotes}
                  onChange={(e) => setEvidenceNotes(e.target.value)}
                  placeholder="Describe completed work..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-xs font-medium text-slate-600">
                  <Upload className="h-4 w-4" />
                  {evidenceFiles.length > 0
                    ? `${evidenceFiles.length} file(s) selected`
                    : 'Select resolution photos'}
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => setEvidenceFiles(Array.from(e.target.files || []))}
                    className="hidden"
                  />
                </label>
                {issue.status !== 'Resolved' && (
                  <label className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={markResolved}
                      onChange={(e) => setMarkResolved(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                    />
                    Mark issue as Resolved upon upload
                  </label>
                )}
                <button
                  type="button"
                  disabled={evidenceMutation.isPending}
                  onClick={() => evidenceMutation.mutate()}
                  className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  {evidenceMutation.isPending ? 'Uploading...' : 'Submit Resolution Evidence'}
                </button>
              </div>
            </div>
          )}

          {/* Add Note */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">Add Progress Note</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (adminNote.trim()) noteMutation.mutate({ note: adminNote });
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Write a public progress update..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Post
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
