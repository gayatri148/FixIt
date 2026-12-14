import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from 'recharts';
import { api } from '../../lib/api';
import { PriorityBadge, StatusBadge } from '../../components/common/StatusBadge';
import { AdminDashboardIllustration } from '../../components/illustrations/CivicIllustrations';
import { exportToCsv } from '../../lib/imageUtils';

const PIE_COLORS = ['#10b981', '#3b82f6', '#f59e0b'];

export function AdminAnalyticsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics'],
    queryFn: async () => (await api.get('/admin/analytics')).data.data,
  });

  if (isLoading) {
    return <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />;
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-sm">
        <div>
          <span className="inline-block rounded-full bg-emerald-500/20 px-3 py-0.5 text-xs font-semibold text-emerald-200">
            Performance Insights
          </span>
          <h1 className="mt-2 text-2xl font-bold">Civic Analytics & Trends</h1>
          <p className="mt-1 text-sm text-slate-300">
            Performance metrics, category distributions, and resolution speed across departments.
          </p>
          <button
            type="button"
            onClick={() =>
              exportToCsv(
                'fixit-category-analytics.csv',
                (data?.categoryDistribution || []).map((c) => ({
                  Category: c.category,
                  Total: c.total,
                  Resolved: c.resolved,
                  Pending: c.pending,
                }))
              )
            }
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25"
          >
            <Download className="h-3.5 w-3.5" /> Export Category CSV
          </button>
        </div>
        <AdminDashboardIllustration className="hidden h-24 w-40 shrink-0 sm:block" />
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase text-slate-500">Resolution Rate</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">
            {data?.resolutionPercentage ?? 0}%
          </p>
          <p className="mt-1 text-xs text-slate-500">Excluding rejected reports</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase text-slate-500">Average Resolution Time</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">
            {data?.avgResolutionHours ?? 0} hrs
          </p>
          <p className="mt-1 text-xs text-slate-500">From report to verified completion</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-medium uppercase text-slate-500">Overdue Unresolved</p>
          <p className="mt-2 text-3xl font-bold text-rose-600">
            {data?.overview?.overdue ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Past target SLA deadline</p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Category-Wise Distribution</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.categoryDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="resolved" name="Resolved" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Resolved vs Pending Breakdown</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.resolvedVsPending || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  label
                >
                  {(data?.resolvedVsPending || []).map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="text-base font-bold text-slate-900">Monthly Reporting & Resolution Trends</h2>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.monthlyTrends || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="reported" name="Reported" stroke="#2563eb" strokeWidth={2} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Tables */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">Most Affected Localities</h2>
          <div className="mt-4 divide-y divide-slate-100">
            {(data?.topLocalities || []).map((loc) => (
              <div key={loc.locality} className="flex items-center justify-between py-2.5 text-sm">
                <span className="font-medium text-slate-800">{loc.locality}</span>
                <div className="flex gap-3 text-xs">
                  <span className="text-slate-600">{loc.count} total</span>
                  <span className="font-semibold text-amber-700">{loc.unresolved} open</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">High-Priority Unresolved Issues</h2>
          <div className="mt-4 space-y-3">
            {(data?.highPriorityUnresolved || []).length === 0 ? (
              <p className="text-sm text-slate-500">No high-priority unresolved issues.</p>
            ) : (
              data.highPriorityUnresolved.map((issue) => (
                <Link
                  key={issue._id}
                  to={`/admin/issues/${issue._id}`}
                  className="block rounded-xl border border-slate-100 bg-slate-50 p-3 hover:border-blue-300"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-slate-500">{issue.referenceId}</span>
                    <div className="flex gap-1.5">
                      <StatusBadge status={issue.status} />
                      <PriorityBadge priority={issue.priority} />
                    </div>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{issue.title}</p>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
