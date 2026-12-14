import { Navigate, NavLink, Outlet, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  FolderKanban,
  LogOut,
  Wrench,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function AdminLayout() {
  const { admin, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!admin) {
    return <Navigate to="/admin/login" replace />;
  }

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-blue-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <p className="text-base font-bold text-slate-900">FixIt Admin</p>
            <p className="text-xs text-slate-500">{admin.role}</p>
          </div>
        </div>

        <nav className="mt-6 flex-1 space-y-1.5">
          <NavLink to="/admin" end className={linkClass}>
            <LayoutDashboard className="h-4 w-4" />
            Overview & Categories
          </NavLink>
          <NavLink to="/admin/analytics" className={linkClass}>
            <BarChart3 className="h-4 w-4" />
            Analytics & Trends
          </NavLink>
          <NavLink to="/admin/categories" className={linkClass}>
            <FolderKanban className="h-4 w-4" />
            Manage Classifications
          </NavLink>
        </nav>

        <div className="space-y-2 border-t border-slate-200 pt-4">
          <div className="px-2">
            <p className="truncate text-xs font-semibold text-slate-900">{admin.name}</p>
            <p className="truncate text-xs text-slate-500">{admin.email}</p>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100"
          >
            <ExternalLink className="h-4 w-4" />
            Public Citizen Site
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 md:hidden">
          <span className="font-bold text-slate-900">FixIt Admin</span>
          <div className="flex items-center gap-3 text-xs">
            <Link to="/admin" className="font-medium text-blue-600">
              Overview
            </Link>
            <Link to="/admin/analytics" className="font-medium text-slate-600">
              Analytics
            </Link>
            <button type="button" onClick={logout} className="font-medium text-rose-600">
              Logout
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
