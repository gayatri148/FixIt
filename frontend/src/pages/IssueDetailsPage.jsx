import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MapPin, ThumbsUp, Calendar, ArrowLeft, CheckCircle2, Users, Check, ZoomIn } from 'lucide-react';
import { api, resolveMediaUrl } from '../lib/api';
import { StatusBadge, PriorityBadge } from '../components/common/StatusBadge';
import { IssueMap } from '../components/map/IssueMap';
import { ActivityTimeline } from '../components/issues/ActivityTimeline';
import { BeforeAfterSlider } from '../components/issues/BeforeAfterSlider';
import { ImageLightbox } from '../components/common/ImageLightbox';
import { formatDateTime } from '../lib/formatters';
import { useToast } from '../context/ToastContext';
import { hasUpvotedIssue, markIssueUpvoted } from '../lib/upvotes';

export function IssueDetailsPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [lightbox, setLightbox] = useState({ open: false, images: [], index: 0 });

  const { data, isLoading, isError } = useQuery({
    queryKey: ['issue-detail', id],
    queryFn: async () => (await api.get(`/issues/${id}`)).data.data,
  });

  const upvoteMutation = useMutation({
    mutationFn: () => api.post(`/issues/${id}/upvote`),
    onSuccess: () => {
      markIssueUpvoted(id);
      showToast('Thank you for supporting this issue!', 'success');
      queryClient.invalidateQueries({ queryKey: ['issue-detail', id] });
    },
    onError: (err) => {
      showToast(err.response?.data?.message || 'Unable to upvote.', 'error');
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-10">
        <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (isError || !data?.issue) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-slate-900">Issue Not Found</h1>
        <Link to="/issues" className="mt-4 inline-block text-sm font-semibold text-blue-600">
          ← Back to Explore Issues
        </Link>
      </div>
    );
  }

  const { issue, activities } = data;
  const coords = issue.location?.coordinates || [77.5946, 12.9716];
  const supported = hasUpvotedIssue(issue._id);

  const reportedUrls = (issue.images || []).map((img) => resolveMediaUrl(img.url));
  const resolutionUrls = (issue.resolutionEvidence?.images || []).map((img) =>
    resolveMediaUrl(img.url)
  );
  const canShowBeforeAfter = reportedUrls.length > 0 && resolutionUrls.length > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/issues"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to All Issues
      </Link>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700">
                {issue.referenceId}
              </span>
              <StatusBadge status={issue.status} />
              <PriorityBadge priority={issue.priority} />
              {issue.isAnonymous && (
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                  Anonymous Report
                </span>
              )}
            </div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900 sm:text-3xl">{issue.title}</h1>
            <p className="mt-1 text-sm font-medium text-blue-700">
              {issue.categoryName} · {issue.subcategory}
            </p>
          </div>

          <button
            type="button"
            disabled={upvoteMutation.isPending || supported}
            onClick={() => upvoteMutation.mutate()}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
              supported
                ? 'border-blue-200 bg-blue-50 text-blue-700'
                : 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50'
            }`}
          >
            {supported ? <Check className="h-4 w-4" /> : <ThumbsUp className="h-4 w-4" />}
            {supported ? `Supported (${issue.upvotes})` : `Support (${issue.upvotes})`}
          </button>
        </div>

        <p className="mt-5 whitespace-pre-line text-sm leading-relaxed text-slate-700">
          {issue.description}
        </p>

        <div className="mt-6 grid gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm sm:grid-cols-3">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div>
              <p className="text-xs font-medium text-slate-500">Location</p>
              <p className="text-slate-800">
                {[issue.address?.street, issue.address?.locality, issue.address?.landmark]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div>
              <p className="text-xs font-medium text-slate-500">Reported On</p>
              <p className="text-slate-800">{formatDateTime(issue.createdAt)}</p>
            </div>
          </div>
          <div className="flex items-start gap-2">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <div>
              <p className="text-xs font-medium text-slate-500">Assigned Team</p>
              <p className="text-slate-800">
                {issue.assignedTo?.team || 'Pending assignment'}
              </p>
            </div>
          </div>
        </div>

        {/* Before / After Comparison Slider */}
        {canShowBeforeAfter && (
          <div className="mt-8">
            <h2 className="mb-3 text-base font-semibold text-slate-900">
              Before & After Comparison
            </h2>
            <BeforeAfterSlider beforeUrl={reportedUrls[0]} afterUrl={resolutionUrls[0]} />
          </div>
        )}

        {/* Supporting Photos with Lightbox */}
        {reportedUrls.length > 0 && (
          <div className="mt-8">
            <h2 className="text-base font-semibold text-slate-900">
              Reported Photographs (click to zoom)
            </h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {reportedUrls.map((url, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setLightbox({ open: true, images: reportedUrls, index: i })}
                  className="group relative overflow-hidden rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <img
                    src={url}
                    alt={`Issue evidence ${i + 1}`}
                    className="h-48 w-full object-cover transition group-hover:scale-105"
                  />
                  <span className="absolute bottom-2 right-2 rounded-lg bg-slate-900/70 p-1.5 text-white opacity-0 transition group-hover:opacity-100">
                    <ZoomIn className="h-4 w-4" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Resolution Evidence */}
        {(issue.status === 'Resolved' || resolutionUrls.length > 0) && (
          <div className="mt-8 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-6">
            <div className="flex items-center gap-2 text-emerald-800">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="text-base font-bold">Resolution Evidence</h2>
            </div>
            {issue.resolutionEvidence?.notes && (
              <p className="mt-2 text-sm text-emerald-900">{issue.resolutionEvidence.notes}</p>
            )}
            {resolutionUrls.length > 0 && (
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {resolutionUrls.map((url, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setLightbox({ open: true, images: resolutionUrls, index: i })}
                    className="group relative overflow-hidden rounded-xl border border-emerald-200"
                  >
                    <img
                      src={url}
                      alt={`Resolution proof ${i + 1}`}
                      className="h-44 w-full object-cover transition group-hover:scale-105"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Map */}
        <div className="mt-8">
          <h2 className="mb-3 text-base font-semibold text-slate-900">Location Map</h2>
          <IssueMap
            center={[coords[1], coords[0]]}
            zoom={15}
            height="280px"
            issues={[issue]}
          />
        </div>

        {/* Activity Timeline */}
        <div className="mt-8">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Status History & Progress</h2>
          <ActivityTimeline activities={activities} />
        </div>
      </div>

      {lightbox.open && (
        <ImageLightbox
          images={lightbox.images}
          currentIndex={lightbox.index}
          onClose={() => setLightbox((prev) => ({ ...prev, open: false }))}
          onNavigate={(idx) => setLightbox((prev) => ({ ...prev, index: idx }))}
        />
      )}
    </div>
  );
}
