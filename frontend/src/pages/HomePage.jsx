import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  MapPin,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Camera,
  ShieldCheck,
  Zap,
  Construction,
  Trash2,
  Droplets,
  Building2,
  ShieldAlert,
  HelpCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { IssueCard, SkeletonIssueCard } from '../components/issues/IssueCard';
import {
  HeroCivicIllustration,
  EmptyStateIllustration,
} from '../components/illustrations/CivicIllustrations';
import { useLanguage } from '../context/LanguageContext';
import { useToast } from '../context/ToastContext';
import { markIssueUpvoted } from '../lib/upvotes';

const CATEGORY_ICONS = {
  Zap,
  Construction,
  Trash2,
  Droplets,
  Building2,
  ShieldAlert,
  HelpCircle,
};

export function HomePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const { showToast } = useToast();

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: async () => (await api.get('/issues/stats')).data.data,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const { data: recentIssues = [], isLoading: loadingIssues } = useQuery({
    queryKey: ['recent-issues'],
    queryFn: async () => (await api.get('/issues?limit=6&sortBy=newest')).data.data,
  });

  const upvoteMutation = useMutation({
    mutationFn: (id) => api.post(`/issues/${id}/upvote`),
    onSuccess: (_res, id) => {
      markIssueUpvoted(id);
      showToast('Thank you for supporting this issue!', 'success');
      queryClient.invalidateQueries({ queryKey: ['recent-issues'] });
    },
    onError: (err) => {
      showToast(err.response?.data?.message || 'Could not record vote.', 'error');
    },
  });

  function handleSearch(e) {
    e.preventDefault();
    navigate(`/issues${searchTerm.trim() ? `?search=${encodeURIComponent(searchTerm.trim())}` : ''}`);
  }

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-200 ring-1 ring-blue-400/30">
                <ShieldCheck className="h-3.5 w-3.5" />
                No Login Required · Anonymous Reporting Supported
              </span>
              <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
                {t('heroTitle')}
              </h1>
              <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
                {t('heroSubtitle')}
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/report"
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
                >
                  <AlertTriangle className="h-4 w-4" />
                  {t('reportIssue')}
                </Link>
                <Link
                  to="/issues?view=map"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/60 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <MapPin className="h-4 w-4" />
                  {t('viewMap')}
                </Link>
              </div>

              <form onSubmit={handleSearch} className="mt-8 flex max-w-xl gap-2">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={t('searchPlaceholder')}
                    className="w-full rounded-xl border border-slate-700 bg-slate-800/80 py-3 pl-10 pr-4 text-sm text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-slate-100"
                >
                  {t('searchBtn')}
                </button>
              </form>
            </div>

            {/* Hero Illustration + Live Impact Stats */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-slate-700/60 bg-slate-800/40 p-3 backdrop-blur">
                <HeroCivicIllustration className="mx-auto w-full max-w-md" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-slate-700/80 bg-slate-800/70 p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Issues Reported
                  </p>
                  <p className="mt-1 text-2xl font-bold text-white">{stats?.totalReported ?? '—'}</p>
                </div>
                <div className="rounded-2xl border border-emerald-700/40 bg-emerald-950/40 p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-300">
                    Issues Resolved
                  </p>
                  <p className="mt-1 text-2xl font-bold text-emerald-400">
                    {stats?.totalResolved ?? '—'}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-700/80 bg-slate-800/70 p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    In Progress
                  </p>
                  <p className="mt-1 text-2xl font-bold text-blue-400">{stats?.inProgress ?? '—'}</p>
                </div>
                <div className="rounded-2xl border border-slate-700/80 bg-slate-800/70 p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Resolution Rate
                  </p>
                  <p className="mt-1 text-2xl font-bold text-white">
                    {stats?.resolutionRate !== undefined ? `${stats.resolutionRate}%` : '—'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">How FixIt Works</h2>
          <p className="mt-2 text-sm text-slate-600">
            Simple, accessible civic reporting in three transparent steps.
          </p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Camera,
              step: '01',
              title: 'Report in Seconds',
              desc: 'Select a category, pin the exact location on the map, attach photos, and submit—anonymously if you prefer.',
            },
            {
              icon: MapPin,
              step: '02',
              title: 'Community & Triage',
              desc: 'Neighbors can upvote issues to highlight urgency while administrators verify, prioritize, and assign teams.',
            },
            {
              icon: CheckCircle2,
              step: '03',
              title: 'Verified Resolution',
              desc: 'Track every status change with your reference ID and view photographic proof once the issue is resolved.',
            },
          ].map((item) => (
            <div key={item.step} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <item.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-slate-400">STEP {item.step}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Issue Categories Overview */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Issue Categories</h2>
            <p className="mt-1 text-sm text-slate-600">
              Browse civic complaints organized by department and infrastructure type.
            </p>
          </div>
          <Link
            to="/issues"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            All Issues <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => {
            const IconComponent = CATEGORY_ICONS[cat.icon] || HelpCircle;
            return (
              <Link
                key={cat._id}
                to={`/issues?category=${cat._id}`}
                className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: cat.color || '#2563eb' }}
                  >
                    <IconComponent className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-slate-900 group-hover:text-blue-600">
                    {cat.name}
                  </h3>
                </div>
                <p className="mt-3 line-clamp-2 text-xs text-slate-600">{cat.description}</p>
                <p className="mt-3 text-xs font-medium text-slate-400">
                  {cat.subcategories?.length || 0} subcategories
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recently Reported Public Issues */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Recently Reported Issues</h2>
            <p className="mt-1 text-sm text-slate-600">
              Latest community reports across your city.
            </p>
          </div>
          <Link
            to="/issues"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Explore All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loadingIssues ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <SkeletonIssueCard key={n} />
            ))}
          </div>
        ) : recentIssues.length === 0 ? (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <EmptyStateIllustration className="h-28 w-36" />
            <p className="mt-2 text-sm text-slate-600">No issues reported yet. Be the first to report one!</p>
            <Link
              to="/report"
              className="mt-4 inline-block rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Report an Issue
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {recentIssues.map((issue) => (
              <IssueCard
                key={issue._id}
                issue={issue}
                onUpvote={(id) => upvoteMutation.mutate(id)}
                upvoting={upvoteMutation.isPending}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
