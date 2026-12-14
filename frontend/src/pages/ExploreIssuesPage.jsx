import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, LayoutGrid, Map as MapIcon } from 'lucide-react';
import { api } from '../lib/api';
import { IssueCard } from '../components/issues/IssueCard';
import { IssueMap } from '../components/map/IssueMap';

const STATUS_OPTIONS = ['Reported', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

export function ExploreIssuesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();

  const [view, setView] = useState(searchParams.get('view') === 'map' ? 'map' : 'list');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [subcategory, setSubcategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [voteNotice, setVoteNotice] = useState('');

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const selectedCategoryObj = categories.find((c) => c._id === category);
  const subcategories = selectedCategoryObj?.subcategories || [];

  const { data, isLoading } = useQuery({
    queryKey: ['public-issues', { search, category, subcategory, status, priority, sortBy, page, view }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category) params.set('category', category);
      if (subcategory) params.set('subcategory', subcategory);
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);
      params.set('sortBy', sortBy);
      params.set('page', String(page));
      params.set('limit', view === 'map' ? '100' : '12');
      const res = await api.get(`/issues?${params.toString()}`);
      return res.data;
    },
  });

  const upvoteMutation = useMutation({
    mutationFn: (id) => api.post(`/issues/${id}/upvote`),
    onSuccess: () => {
      setVoteNotice('');
      queryClient.invalidateQueries({ queryKey: ['public-issues'] });
    },
    onError: (err) => {
      setVoteNotice(err.response?.data?.message || 'Could not record vote.');
    },
  });

  const issues = data?.data || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Explore Civic Issues</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse reported issues, filter by category, and upvote reports in your area.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => {
              setView('list');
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
      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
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

        <div className="flex gap-2">
          <select
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
            className="w-1/2 rounded-xl border border-slate-300 px-2.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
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
            className="w-1/2 rounded-xl border border-slate-300 px-2.5 py-2 text-sm focus:border-blue-500 focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="votes">Most Voted</option>
            <option value="priority">Highest Priority</option>
            <option value="oldest">Oldest</option>
          </select>
        </div>
      </div>

      {voteNotice && (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800">
          {voteNotice}
        </div>
      )}

      <div className="mt-4 text-xs text-slate-500">
        Showing {issues.length} of {meta.total} issues
      </div>

      {isLoading ? (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 animate-pulse rounded-xl bg-slate-200" />
          ))}
        </div>
      ) : view === 'map' ? (
        <div className="mt-6">
          <IssueMap issues={issues} height="560px" zoom={12} />
        </div>
      ) : issues.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
          No issues match your current filters.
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
