import { AlertTriangle, Info } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function BackendNotice({ context = 'account' }) {
  const { backendStatus } = useAuth();

  if (!backendStatus) return null;

  if (backendStatus.storage === 'unconfigured' || (backendStatus.ok && !backendStatus.authConfigured)) {
    return (
      <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-200">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="space-y-1">
          <p className="font-semibold">Database setup required for {context}</p>
          <p className="leading-relaxed opacity-90">
            The 3D catalog, AR previews, wishlist, and cart work immediately. To enable persistent
            accounts and orders on Vercel, set <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/70">DATABASE_URL</code> (Neon or Supabase free tier) and{' '}
            <code className="rounded bg-amber-100 px-1 dark:bg-amber-900/70">JWT_SECRET</code> in your Vercel Project Settings.
          </p>
        </div>
      </div>
    );
  }

  if (backendStatus.storage === 'local-file') {
    return (
      <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
        <p className="leading-relaxed">
          Running in local development mode with file-backed storage (<code className="rounded bg-blue-100 px-1 dark:bg-blue-900/60">data/local-db.json</code>). Set <code className="rounded bg-blue-100 px-1 dark:bg-blue-900/60">DATABASE_URL</code> to connect PostgreSQL.
        </p>
      </div>
    );
  }

  return null;
}
