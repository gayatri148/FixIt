import { Link, useLocation } from 'react-router-dom';
import { Home, Compass, PlusCircle, ShieldCheck } from 'lucide-react';

export function MobileBottomBar() {
  const { pathname } = useLocation();

  if (pathname.startsWith('/admin')) return null;

  const itemClass = (active) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-medium ${
      active ? 'text-blue-600' : 'text-slate-600'
    }`;

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 pb-safe backdrop-blur md:hidden"
    >
      <Link to="/" className={itemClass(pathname === '/')}>
        <Home className="h-5 w-5" />
        <span>Home</span>
      </Link>
      <Link to="/issues" className={itemClass(pathname.startsWith('/issues'))}>
        <Compass className="h-5 w-5" />
        <span>Explore</span>
      </Link>
      <Link
        to="/report"
        className="flex flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold text-blue-600"
      >
        <PlusCircle className="h-5 w-5" />
        <span>Report</span>
      </Link>
      <Link to="/track" className={itemClass(pathname.startsWith('/track'))}>
        <ShieldCheck className="h-5 w-5" />
        <span>Track</span>
      </Link>
    </nav>
  );
}
