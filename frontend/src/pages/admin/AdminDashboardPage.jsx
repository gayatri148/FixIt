import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileWarning,
  XCircle,
  Layers,
  ArrowRight,
} from 'lucide-react';
import { api } from '../../lib/api';
import { AdminDashboardIllustration } from '../../components/illustrations/CivicIllustrations';

export function AdminDashboardPage() {
  const { data: overview, isLoading: loadingOverview } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: async () => (await api.get('/admin/overview')).data.data,
  });

  const { data: categoryStats = [], isLoading: loadingCats } = useQuery({
    queryKey: ['admin-category-stats'],
    queryFn: async () => (await api.get('/categories/stats')).data.data,
  });

  const statCards = [
    {
      label: 'Total Reported',
      value: overview?.total ?? 0,
      sub: 'All submitted complaints',
      icon: Layers,
      color: 'text-slate-700 bg-slate-100',
    },
    {
      label: 'Finished (Resolved)',
      value: overview?.finished ?? 0,
      sub: 'Status: Resolved',
      icon: CheckCircle2,
      color: 'text-emerald-700 bg-emerald-100',
    },
    {
      label: 'Ongoing',
      value: overview?.ongoing ?? 0,
      sub: 'Assigned & In Progress',
      icon: Clock,
      color: 'text-blue-700 bg-blue-100',
    },
    {
      label: 'Unfinished',
      value: overview?.unfinished ?? 0,
      sub: 'Reported & Verified',
      icon: FileWarning,
      color: 'text-amber-700 bg-amber-100',
    },
    {
      label: 'Rejected',
      value: overview?.rejected ?? 0,
      sub: 'Invalid or spam reports',
      icon: XCircle,
      color: 'text-rose-700 bg-rose-100',
    },
    {
      label: 'Overdue Issues',
      value: overview?.overdue ?? 0,
      sub: 'Past resolution target',
      icon: AlertTriangle,
      color: 'text-red-700 bg-red-100',
      link: '/admin/category/all?overdueOnly=true',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-6 text-white shadow-sm">
        <div>
          <span className="inline-block rounded-full bg-blue-500/20 px-3 py-0.5 text-xs font-semibold text-blue-200">
            Command Center
          </span>
          <h1 className="mt-2 text-2xl font-bold">Administrative Overview</h1>
          <p className="mt-1 text-sm text-slate-300">
            Monitor live complaint metrics and manage issues organized by category.
          </p>
          <Link
            to="/admin/analytics"
            className="mt-4 inline-block rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-500"
          >
            View Full Analytics →
          </Link>
        </div>
        <AdminDashboardIllustration className="hidden h-28 w-44 shrink-0 sm:block" />
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map((card) => {
          const content = (
            <div className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className={`rounded-lg p-2 ${card.color}`}>
                  <card.icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-4 text-2xl font-bold text-slate-900">
                {loadingOverview ? '—' : card.value}
              </p>
              <p className="mt-0.5 text-sm font-semibold text-slate-800">{card.label}</p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
          return card.link ? (
            <Link key={card.label} to={card.link}>
              {content}
            </Link>
          ) : (
            <div key={card.label}>{content}</div>
          );
        })}
      </div>

      {/* Category-wise Management */}
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Category-Wise Issue Management</h2>
            <p className="text-xs text-slate-500">
              Select a category to open its dedicated complaint queue, filters, and assignment tools.
            </p>
          </div>
          <Link
            to="/admin/categories"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            + Add Category / Subcategory
          </Link>
        </div>

        {loadingCats ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-36 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categoryStats.map((cat) => (
              <Link
                key={cat._id}
                to={`/admin/category/${cat._id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className="inline-block h-2.5 w-8 rounded-full"
                      style={{ backgroundColor: cat.color || '#2563eb' }}
                    />
                    <h3 className="mt-2 text-base font-bold text-slate-900 group-hover:text-blue-600">
                      {cat.name}
                    </h3>
                  </div>
                  <span className="rounded-xl bg-slate-100 px-3 py-1 text-sm font-bold text-slate-900">
                    {cat.stats?.total ?? 0}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center text-xs">
                  <div>
                    <p className="font-bold text-amber-700">{cat.stats?.unfinished ?? 0}</p>
                    <p className="text-slate-500">Unfinished</p>
                  </div>
                  <div>
                    <p className="font-bold text-blue-700">{cat.stats?.ongoing ?? 0}</p>
                    <p className="text-slate-500">Ongoing</p>
                  </div>
                  <div>
                    <p className="font-bold text-emerald-700">{cat.stats?.resolved ?? 0}</p>
                    <p className="text-slate-500">Resolved</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-end text-xs font-semibold text-blue-600">
                  Manage Category <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
