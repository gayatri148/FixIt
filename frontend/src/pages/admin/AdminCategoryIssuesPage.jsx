import { useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Search, AlertTriangle } from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { formatDate, isIssueOverdue } from '../../lib/formatters';

const STATUS_OPTIONS = ['Reported', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

export function AdminCategoryIssuesPage() {
  const { categoryId } = useParams();
  const [searchParams] = useSearchParams();

  const [subcategory, setSubcategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('priority');
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get('overdueOnly') === 'true');
  const [page, setPage] = useState(1);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories?includeInactive=true')).data.data,
  });

  const currentCategory = categories.find((c) => c._id === categoryId);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-issues', { categoryId, subcategory, status, priority, search, sortBy, overdueOnly, page }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (categoryId && categoryId !== 'all') params.set('category', categoryId);
      if (subcategory) params.set('subcategory', subcategory);
      if (status) params.set('status', status);
      if (priority) params.set('priority', priority);
      if (search.trim()) params.set('search', search.trim());
      if (overdueOnly) params.set('overdueOnly', 'true');
      params.set('sortBy', sortBy);
      params.set('page', String(page));
      params.set('limit', '15');
      return (await api.get(`/admin/issues?${params.toString()}`)).data;
    },
  });

  const issues = data?.data || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Category Overview
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          {categoryId === 'all' ? 'All / Overdue Issues' : currentCategory?.name || 'Category Queue'}
        </h1>
        <p className="text-sm text-slate-600">
          {currentCategory?.description || 'Filter, prioritize, and manage issues in this queue.'}
        </p>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search title, location, ref ID..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
          />
        </div>

        <select
          value={subcategory}
          disabled={!currentCategory}
          onChange={(e) => {
            setSubcategory(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100"
        >
          <option value="">All Subcategories</option>
          {(currentCategory?.subcategories || []).map((s) => (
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
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Priorities</option>
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="priority">Sort: Priority Score</option>
          <option value="newest">Sort: Newest</option>
          <option value="votes">Sort: Most Votes</option>
          <option value="oldest">Sort: Oldest</option>
        </select>

        <label className="flex items-center gap-2 text-xs font-medium text-slate-700 lg:col-span-6">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => {
              setOverdueOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-slate-300 text-red-600"
          />
          Show only overdue issues
        </label>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Issue</th>
                <th className="px-4 py-3">Subcategory</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Votes</th>
                <th className="px-4 py-3">Reported</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    Loading issues...
                  </td>
                </tr>
              ) : issues.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                    No issues found in this queue.
                  </td>
                </tr>
              ) : (
                issues.map((issue) => {
                  const overdue = isIssueOverdue(issue);
                  return (
                    <tr key={issue._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-slate-500">
                            {issue.referenceId}
                          </span>
                          {overdue && (
                            <span className="inline-flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                              <AlertTriangle className="h-3 w-3" /> OVERDUE
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-semibold text-slate-900">{issue.title}</p>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">{issue.subcategory}</td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {issue.address?.locality}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={issue.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <PriorityBadge priority={issue.priority} />
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-slate-700">
                        {issue.upvotes}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500">
                        {formatDate(issue.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          to={`/admin/issues/${issue._id}`}
                          className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {meta.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3 text-xs text-slate-600">
            <span>
              Page {meta.page} of {meta.totalPages} ({meta.total} total)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
