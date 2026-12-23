const MAX_SCENE_ITEMS = 24;

/**
 * Encodes an array of placed 3D room items into a compact, URL-safe string.
 * Format: id,x,z,scale,rotYDeg;id,x,z,scale,rotYDeg
 */
export function encodeSceneLayout(items) {
  if (!Array.isArray(items) || items.length === 0) return '';
  return items
    .slice(0, MAX_SCENE_ITEMS)
    .map((item) => {
      const id = Number.parseInt(item.productId ?? item.id, 10);
      const x = Number(item.x || 0).toFixed(2);
      const z = Number(item.z || 0).toFixed(2);
      const s = Number(item.scale ?? 1).toFixed(2);
      const r = Math.round(Number(item.rotDeg ?? 0));
      return `${id},${x},${z},${s},${r}`;
    })
    .join(';');
}

/**
 * Decodes a compact URL-safe ?scene=... string back into sanitized room items.
 */
export function decodeSceneLayout(encoded) {
  if (!encoded || typeof encoded !== 'string') return [];
  return encoded
    .split(';')
    .slice(0, MAX_SCENE_ITEMS)
    .map((chunk) => {
      const parts = chunk.split(',');
      if (parts.length !== 5) return null;
      const productId = Number.parseInt(parts[0], 10);
      const x = Number.parseFloat(parts[1]);
      const z = Number.parseFloat(parts[2]);
      const scale = Number.parseFloat(parts[3]);
      const rotDeg = Number.parseFloat(parts[4]);
      if (
        !Number.isInteger(productId) ||
        [x, z, scale, rotDeg].some((n) => Number.isNaN(n) || !Number.isFinite(n))
      ) {
        return null;
      }
      return {
        productId,
        x: Math.max(-4.5, Math.min(4.5, x)),
        z: Math.max(-4.5, Math.min(4.5, z)),
        scale: Math.max(0.4, Math.min(2.0, scale)),
        rotDeg: Math.max(-360, Math.min(360, rotDeg)),
      };
    })
    .filter(Boolean);
}
