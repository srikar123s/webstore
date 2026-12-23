import { applyCors } from './_lib/cors.js';
import { getStorageMode } from './_lib/store.js';
import { isAuthConfigured } from './_lib/auth.js';
import { getRateLimitMode } from './_lib/rateLimit.js';

export default function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const storage = getStorageMode();
  const authConfigured = isAuthConfigured();

  return res.status(200).json({
    ok: true,
    service: 'ar-webstore-api',
    storage,
    authConfigured,
    rateLimitMode: getRateLimitMode(),
    persistentReady: storage === 'postgres' && authConfigured,
    timestamp: new Date().toISOString(),
  });
}
