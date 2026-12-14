import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, ShieldCheck, Wrench, Globe } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { admin } = useAuth();
  const { lang, changeLanguage, t } = useLanguage();

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-blue-600' : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-slate-900">FixIt</span>
            <span className="hidden text-xs text-slate-500 sm:block">Civic Issue Platform</span>
          </div>
        </Link>

        <nav className="hidden items-center gap-5 md:flex" aria-label="Main navigation">
          <NavLink to="/" className={navLinkClass}>
            {t('navHome')}
          </NavLink>
          <NavLink to="/issues" className={navLinkClass}>
            {t('navExplore')}
          </NavLink>
          <NavLink to="/track" className={navLinkClass}>
            {t('navTrack')}
          </NavLink>
          <NavLink
            to={admin ? '/admin' : '/admin/login'}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ShieldCheck className="h-4 w-4 text-slate-500" />
            {admin ? t('navDashboard') : t('navAdmin')}
          </NavLink>

          <div className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1">
            <Globe className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={lang}
              onChange={(e) => changeLanguage(e.target.value)}
              aria-label="Select language"
              className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none"
            >
              <option value="en">EN</option>
              <option value="hi">HI</option>
              <option value="es">ES</option>
            </select>
          </div>

          <Link
            to="/report"
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            {t('reportIssue')}
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-3">
            <NavLink to="/" onClick={() => setOpen(false)} className={navLinkClass}>
              {t('navHome')}
            </NavLink>
            <NavLink to="/issues" onClick={() => setOpen(false)} className={navLinkClass}>
              {t('navExplore')}
            </NavLink>
            <NavLink to="/track" onClick={() => setOpen(false)} className={navLinkClass}>
              {t('navTrack')}
            </NavLink>
            <NavLink
              to={admin ? '/admin' : '/admin/login'}
              onClick={() => setOpen(false)}
              className={navLinkClass}
            >
              {admin ? t('navDashboard') : t('navAdmin')}
            </NavLink>
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-slate-500">Language</span>
              <select
                value={lang}
                onChange={(e) => changeLanguage(e.target.value)}
                aria-label="Select language"
                className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700"
              >
                <option value="en">English (EN)</option>
                <option value="hi">हिन्दी (HI)</option>
                <option value="es">Español (ES)</option>
              </select>
            </div>
            <Link
              to="/report"
              onClick={() => setOpen(false)}
              className="rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white"
            >
              {t('reportIssue')}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
