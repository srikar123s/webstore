export function formatPrice(amount) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export function getPublicSiteOrigin() {
  const envUrl = import.meta.env?.VITE_PUBLIC_SITE_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

export function buildArDeepLink(productId) {
  return `${getPublicSiteOrigin()}/?ar=true&model=${encodeURIComponent(productId)}`;
}

export function buildMultiArLink(ids) {
  const query = ids.length > 0 ? `?ids=${ids.join(',')}` : '';
  return `${getPublicSiteOrigin()}/multi-ar-mobile${query}`;
}

export function calculate3DDistance(posA, posB) {
  if (!posA || !posB) return Infinity;
  const dx = posA.x - posB.x;
  const dy = posA.y - posB.y;
  const dz = posA.z - posB.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}
