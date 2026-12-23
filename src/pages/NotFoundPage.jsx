import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
        <Compass className="h-8 w-8" />
      </div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
        404 — Not Found
      </p>
      <h1 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
        This page doesn&apos;t exist
      </h1>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        The route you visited may have been moved or removed.
      </p>
      <Link
        to="/"
        className="mt-7 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>
    </div>
  );
}
