import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, LayoutGrid, Map as MapIcon, Crosshair, X, MapPin, ThumbsUp } from 'lucide-react';
import { api, resolveMediaUrl } from '../lib/api';
import { IssueCard, SkeletonIssueCard } from '../components/issues/IssueCard';
import { IssueMap } from '../components/map/IssueMap';
import { EmptyStateIllustration } from '../components/illustrations/CivicIllustrations';
import { StatusBadge, PriorityBadge } from '../components/common/StatusBadge';
import { formatDate } from '../lib/formatters';
import { useToast } from '../context/ToastContext';
import { useLanguage } from '../context/LanguageContext';
import { markIssueUpvoted, hasUpvotedIssue } from '../lib/upvotes';

const STATUS_OPTIONS = ['Reported', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

export function ExploreIssuesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [view, setView] = useState(searchParams.get('view') === 'map' ? 'map' : 'list');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [subcategory, setSubcategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  // Near Me geo filter
  const [nearMeCoords, setNearMeCoords] = useState(null);
  const [radiusKm, setRadiusKm] = useState('');
  const [locating, setLocating] = useState(false);

  // Map slide-over drawer
  const [selectedMapIssue, setSelectedMapIssue] = useState(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const selectedCategoryObj = categories.find((c) => c._id === category);
  const subcategories = selectedCategoryObj?.subcategories || [];

  const { data, isLoading } = useQuery({
    queryKey: [
      'public-issues',
      { search, category, subcategory, status, priority, sortBy, page, view, nearMeCoords, radiusKm },
    ],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category) params.set('category', category);
      if (subcategory) params.set('subcategory', subcategory);
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);
      if (nearMeCoords && radiusKm) {
        params.set('lat', String(nearMeCoords.latitude));
        params.set('lng', String(nearMeCoords.longitude));
        params.set('radiusKm', radiusKm);
      }
      params.set('sortBy', sortBy);
      params.set('page', String(page));
      params.set('limit', view === 'map' ? '100' : '12');
      const res = await api.get(`/issues?${params.toString()}`);
      return res.data;
    },
  });

  const upvoteMutation = useMutation({
    mutationFn: (id) => api.post(`/issues/${id}/upvote`),
    onSuccess: (res, id) => {
      markIssueUpvoted(id);
      showToast('Upvote recorded!', 'success');
      if (selectedMapIssue?._id === id) {
        setSelectedMapIssue((prev) => (prev ? { ...prev, upvotes: res.data.data.upvotes } : prev));
      }
      queryClient.invalidateQueries({ queryKey: ['public-issues'] });
    },
    onError: (err) => {
      showToast(err.response?.data?.message || 'Could not record vote.', 'error');
    },
  });

  function handleNearMeChange(km) {
    if (!km) {
      setRadiusKm('');
      setNearMeCoords(null);
      setPage(1);
      return;
    }
    if (nearMeCoords) {
      setRadiusKm(km);
      setPage(1);
      return;
    }
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setNearMeCoords({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        });
        setRadiusKm(km);
        setPage(1);
        setLocating(false);
        showToast(`Filtering issues within ${km} km of your location`, 'info');
      },
      (err) => {
        setLocating(false);
        showToast(`Location access failed: ${err.message}`, 'error');
      }
    );
  }

  const issues = data?.data || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t('exploreIssuesTitle')}</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse reported issues, filter by category or proximity, and upvote reports in your area.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => {
              setView('list');
              setSelectedMapIssue(null);
              setSearchParams({});
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              view === 'list' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            List View
          </button>
          <button
            type="button"
            onClick={() => {
              setView('map');
              setSearchParams({ view: 'map' });
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              view === 'map' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <MapIcon className="h-4 w-4" />
            Map View
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-7">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, locality, ref ID..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setSubcategory('');
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          value={subcategory}
          disabled={!category}
          onChange={(e) => {
            setSubcategory(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-slate-100"
        >
          <option value="">All Subcategories</option>
          {subcategories.map((s) => (
            <option key={s._id || s.slug} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <div className="relative flex items-center">
          <Crosshair className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-blue-600" />
          <select
            value={radiusKm}
            disabled={locating}
            onChange={(e) => handleNearMeChange(e.target.value)}
            aria-label="Near me distance filter"
            className="w-full rounded-xl border border-slate-300 py-2 pl-8 pr-2 text-sm focus:border-blue-500 focus:outline-none"
          >
            <option value="">{locating ? 'Locating...' : 'Near Me: Any'}</option>
            <option value="1">Within 1 km</option>
            <option value="5">Within 5 km</option>
            <option value="10">Within 10 km</option>
          </select>
        </div>

        <div className="flex gap-2">
          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
            className="w-1/2 rounded-xl border border-slate-300 px-2 py-2 text-sm focus:border-blue-500 focus:outline-none"
          >
            <option value="">Priority</option>
            {PRIORITY_OPTIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-1/2 rounded-xl border border-slate-300 px-2 py-2 text-sm focus:border-blue-500 focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="votes">Votes</option>
            <option value="priority">Priority</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>

      <div className="mt-4 text-xs text-slate-500">
        Showing {issues.length} of {meta.total} issues
        {radiusKm && ' within ' + radiusKm + ' km of you'}
      </div>

      {isLoading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <SkeletonIssueCard key={n} />
          ))}
        </div>
      ) : view === 'map' ? (
        <div className="relative mt-6">
          <IssueMap
            issues={issues}
            height="580px"
            zoom={nearMeCoords ? 14 : 12}
            center={nearMeCoords ? [nearMeCoords.latitude, nearMeCoords.longitude] : [12.9716, 77.5946]}
            clustered
            onSelectIssue={(issue) => setSelectedMapIssue(issue)}
          />

          {/* Slide-Over Side Drawer */}
          {selectedMapIssue && (
            <aside
              aria-label="Selected issue preview"
              className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl lg:absolute lg:right-4 lg:top-4 lg:z-[500] lg:mt-0 lg:w-80"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-slate-500">
                  {selectedMapIssue.referenceId}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMapIssue(null)}
                  aria-label="Close preview drawer"
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {selectedMapIssue.images?.[0]?.url && (
                <img
                  src={resolveMediaUrl(selectedMapIssue.images[0].url)}
                  alt={selectedMapIssue.title}
                  className="mt-3 h-36 w-full rounded-xl object-cover"
                />
              )}

              <div className="mt-3 flex flex-wrap gap-1.5">
                <StatusBadge status={selectedMapIssue.status} />
                <PriorityBadge priority={selectedMapIssue.priority} />
              </div>

              <h3 className="mt-2 text-base font-bold text-slate-900">{selectedMapIssue.title}</h3>
              <p className="mt-1 text-xs font-medium text-blue-700">
                {selectedMapIssue.categoryName} · {selectedMapIssue.subcategory}
              </p>

              <p className="mt-2 flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                {selectedMapIssue.address?.locality} · {formatDate(selectedMapIssue.createdAt)}
              </p>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  disabled={hasUpvotedIssue(selectedMapIssue._id)}
                  onClick={() => upvoteMutation.mutate(selectedMapIssue._id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50"
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  {hasUpvotedIssue(selectedMapIssue._id)
                    ? `Supported (${selectedMapIssue.upvotes})`
                    : `Upvote (${selectedMapIssue.upvotes})`}
                </button>
                <Link
                  to={`/issues/${selectedMapIssue._id}`}
                  className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Full Details →
                </Link>
              </div>
            </aside>
          )}
        </div>
      ) : issues.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          <EmptyStateIllustration className="h-28 w-36" />
          <p className="mt-2 font-medium text-slate-600">No issues match your current filters.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {issues.map((issue) => (
              <IssueCard
                key={issue._id}
                issue={issue}
                onUpvote={(id) => upvoteMutation.mutate(id)}
                upvoting={upvoteMutation.isPending}
              />
            ))}
          </div>

          {meta.totalPages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-3 text-sm text-slate-600">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
