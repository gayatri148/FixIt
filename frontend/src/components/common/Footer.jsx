import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">FixIt Civic Platform</p>
            <p className="text-xs text-slate-500">
              Transparent community issue reporting & resolution.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-6 text-sm text-slate-600">
          <Link to="/report" className="hover:text-slate-900">
            Report an Issue
          </Link>
          <Link to="/issues" className="hover:text-slate-900">
            Public Explorer
          </Link>
          <Link to="/track" className="hover:text-slate-900">
            Track Complaint
          </Link>
          <Link to="/admin/login" className="hover:text-slate-900">
            Admin Portal
          </Link>
        </div>
      </div>
    </footer>
  );
}
