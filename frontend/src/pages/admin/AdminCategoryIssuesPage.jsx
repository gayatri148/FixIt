import { useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Search, AlertTriangle, Columns3, Table2, Download, CheckSquare } from 'lucide-react';
import { api } from '../../lib/api';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { formatDate, getSlaBadgeInfo } from '../../lib/formatters';
import { exportToCsv } from '../../lib/imageUtils';
import { useToast } from '../../context/ToastContext';

const STATUS_OPTIONS = ['Reported', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];
const KANBAN_COLUMNS = ['Reported', 'Verified', 'Assigned', 'In Progress', 'Resolved'];
const PRIORITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'];

export function AdminCategoryIssuesPage() {
  const { categoryId } = useParams();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [viewMode, setViewMode] = useState('table');
  const [subcategory, setSubcategory] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('priority');
  const [overdueOnly, setOverdueOnly] = useState(searchParams.get('overdueOnly') === 'true');
  const [page, setPage] = useState(1);

  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkTeam, setBulkTeam] = useState('');

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories?includeInactive=true')).data.data,
  });

  const currentCategory = categories.find((c) => c._id === categoryId);

  const { data, isLoading } = useQuery({
    queryKey: [
      'admin-issues',
      { categoryId, subcategory, status, priority, search, sortBy, overdueOnly, page, viewMode },
    ],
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
      params.set('limit', viewMode === 'kanban' ? '100' : '15');
      return (await api.get(`/admin/issues?${params.toString()}`)).data;
    },
  });

  const bulkMutation = useMutation({
    mutationFn: (payload) => api.post('/admin/issues/bulk', payload),
    onSuccess: (res) => {
      showToast(res.data.message, 'success');
      setSelectedIds([]);
      setBulkTeam('');
      queryClient.invalidateQueries({ queryKey: ['admin-issues'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      queryClient.invalidateQueries({ queryKey: ['admin-category-stats'] });
    },
    onError: (err) => {
      showToast(err.response?.data?.message || 'Bulk action failed.', 'error');
    },
  });

  const issues = data?.data || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  function toggleSelect(id) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleSelectAll() {
    if (selectedIds.length === issues.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(issues.map((i) => i._id));
    }
  }

  function handleExportCsv() {
    if (!issues.length) {
      showToast('No issues to export.', 'info');
      return;
    }
    const rows = issues.map((i) => ({
      ReferenceID: i.referenceId,
      Title: i.title,
      Category: i.categoryName,
      Subcategory: i.subcategory,
      Status: i.status,
      Priority: i.priority,
      Locality: i.address?.locality || '',
      Votes: i.upvotes,
      AssignedTeam: i.assignedTo?.team || 'Unassigned',
      ReportedAt: formatDate(i.createdAt),
    }));
    exportToCsv(`fixit-${currentCategory?.slug || 'issues'}.csv`, rows);
    showToast('CSV exported!', 'success');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'table' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'kanban' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" /> Kanban
            </button>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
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

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
            <CheckSquare className="h-4 w-4" />
            <span>{selectedIds.length} issue(s) selected</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkMutation.isPending}
              onClick={() => bulkMutation.mutate({ issueIds: selectedIds, action: 'verify' })}
              className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Bulk Verify
            </button>
            <input
              type="text"
              value={bulkTeam}
              onChange={(e) => setBulkTeam(e.target.value)}
              placeholder="Team name..."
              className="rounded-xl border border-blue-200 bg-white px-3 py-1.5 text-xs"
            />
            <button
              type="button"
              disabled={bulkMutation.isPending || !bulkTeam.trim()}
              onClick={() =>
                bulkMutation.mutate({
                  issueIds: selectedIds,
                  action: 'assign',
                  team: bulkTeam.trim(),
                })
              }
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              Bulk Assign
            </button>
          </div>
        </div>
      )}

      {viewMode === 'kanban' ? (
        <div className="grid gap-4 overflow-x-auto pb-4 md:grid-cols-5">
          {KANBAN_COLUMNS.map((colStatus) => {
            const colIssues = issues.filter((i) => i.status === colStatus);
            return (
              <div
                key={colStatus}
                className="flex min-w-[240px] flex-col rounded-2xl border border-slate-200 bg-slate-100/80 p-3"
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {colStatus}
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-700 shadow-sm">
                    {colIssues.length}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {colIssues.map((issue) => {
                    const sla = getSlaBadgeInfo(issue);
                    return (
                      <Link
                        key={issue._id}
                        to={`/admin/issues/${issue._id}`}
                        className="block rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-blue-300 hover:shadow"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[10px] text-slate-500">
                            {issue.referenceId}
                          </span>
                          <PriorityBadge priority={issue.priority} />
                        </div>
                        <p className="mt-1.5 line-clamp-2 text-xs font-semibold text-slate-900">
                          {issue.title}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-500">{issue.address?.locality}</p>
                        {sla && (
                          <span
                            className={`mt-2 inline-block rounded border px-1.5 py-0.5 text-[10px] font-semibold ${sla.className}`}
                          >
                            {sla.text}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                  {colIssues.length === 0 && (
                    <p className="py-6 text-center text-xs text-slate-400">Empty</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Table View */
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={issues.length > 0 && selectedIds.length === issues.length}
                      onChange={toggleSelectAll}
                      aria-label="Select all issues"
                      className="h-4 w-4 rounded border-slate-300"
                    />
                  </th>
                  <th className="px-4 py-3">Issue</th>
                  <th className="px-4 py-3">Subcategory</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Priority & SLA</th>
                  <th className="px-4 py-3">Votes</th>
                  <th className="px-4 py-3">Reported</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-8 text-center text-slate-500">
                      Loading issues...
                    </td>
                  </tr>
                ) : issues.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                      No issues found in this queue.
                    </td>
                  </tr>
                ) : (
                  issues.map((issue) => {
                    const sla = getSlaBadgeInfo(issue);
                    return (
                      <tr key={issue._id} className="hover:bg-slate-50">
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(issue._id)}
                            onChange={() => toggleSelect(issue._id)}
                            aria-label={`Select ${issue.referenceId}`}
                            className="h-4 w-4 rounded border-slate-300"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-500">
                              {issue.referenceId}
                            </span>
                            {sla?.overdue && (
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
                          <div className="flex flex-col items-start gap-1">
                            <PriorityBadge priority={issue.priority} />
                            {sla && (
                              <span
                                className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${sla.className}`}
                              >
                                {sla.text}
                              </span>
                            )}
                          </div>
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
      )}
    </div>
  );
}
