/**
 * Hybrid rate limiter:
 * - Uses Upstash Redis REST API for global cross-instance limiting when
 *   UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are configured.
 * - Falls back to a per-instance sliding-window Map when Upstash is not set.
 */
const buckets = new Map();

function checkMemoryRateLimit(bucketKey, max, windowMs) {
  const now = Date.now();
  const entry = buckets.get(bucketKey) || [];
  const recent = entry.filter((ts) => now - ts < windowMs);

  if (recent.length >= max) {
    buckets.set(bucketKey, recent);
    return {
      allowed: false,
      mode: 'memory',
      retryAfterSec: Math.ceil((windowMs - (now - recent[0])) / 1000),
    };
  }

  recent.push(now);
  buckets.set(bucketKey, recent);

  if (buckets.size > 2000) {
    for (const [k, timestamps] of buckets) {
      if (timestamps.every((ts) => now - ts >= windowMs)) {
        buckets.delete(k);
      }
    }
  }

  return { allowed: true, mode: 'memory', retryAfterSec: 0 };
}

async function checkUpstashRateLimit(bucketKey, max, windowMs) {
  const url = process.env.UPSTASH_REDIS_REST_URL.replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
  const redisKey = `rl:${bucketKey}`;

  const response = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify([
      ['INCR', redisKey],
      ['EXPIRE', redisKey, String(windowSec), 'NX'],
    ]),
  });

  if (!response.ok) {
    throw new Error(`Upstash returned HTTP ${response.status}`);
  }

  const results = await response.json();
  const count = Number(results?.[0]?.result ?? 0);
  if (count > max) {
    return { allowed: false, mode: 'upstash', retryAfterSec: windowSec };
  }
  return { allowed: true, mode: 'upstash', retryAfterSec: 0 };
}

export function getRateLimitMode() {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return 'upstash';
  }
  return 'memory';
}

export async function checkRateLimit(req, key, { max = 20, windowMs = 60_000 } = {}) {
  const ip =
    req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  const bucketKey = `${key}:${ip}`;

  if (getRateLimitMode() === 'upstash') {
    try {
      return await checkUpstashRateLimit(bucketKey, max, windowMs);
    } catch (err) {
      console.warn('[rateLimit] Upstash unavailable, falling back to memory:', err.message);
    }
  }

  return checkMemoryRateLimit(bucketKey, max, windowMs);
}
