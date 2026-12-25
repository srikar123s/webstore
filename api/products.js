import { productItems, getProductById } from '../shared/products.js';
import { applyCors } from './_lib/cors.js';
import { verifyAdmin } from './_lib/auth.js';
import {
  getProductOverrides,
  upsertProductOverride,
  StorageConfigError,
} from './_lib/store.js';

async function getMergedProducts() {
  let overrides = {};
  try {
    overrides = await getProductOverrides();
  } catch {
    overrides = {};
  }
  return productItems.map((item) => {
    const patch = overrides[item.id];
    return patch ? { ...item, ...patch, id: item.id } : item;
  });
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;

  if (req.method === 'PATCH') {
    const decoded = verifyAdmin(req, res);
    if (!decoded) return;

    const id = Number.parseInt(req.query?.id ?? req.body?.id, 10);
    const baseProduct = getProductById(id);
    if (!baseProduct) {
      return res.status(404).json({ message: 'Product not found' });
    }

    const body = req.body || {};
    const patch = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2 || name.length > 100) {
        return res.status(400).json({ message: 'Product name must be 2-100 characters.' });
      }
      patch.name = name;
    }
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) {
        return res.status(400).json({ message: 'Price must be a valid positive number.' });
      }
      patch.price = Math.round(price);
    }
    if (body.description !== undefined) {
      const description = String(body.description).trim();
      if (description.length < 5 || description.length > 600) {
        return res.status(400).json({ message: 'Description must be 5-600 characters.' });
      }
      patch.description = description;
    }
    if (body.inStock !== undefined) {
      patch.inStock = Boolean(body.inStock);
    }

    if (Object.keys(patch).length === 0) {
      return res.status(400).json({ message: 'No valid fields provided to update.' });
    }

    try {
      const saved = await upsertProductOverride(id, patch);
      return res.status(200).json({
        message: 'Product updated successfully.',
        item: { ...baseProduct, ...saved, id: baseProduct.id },
      });
    } catch (err) {
      if (err instanceof StorageConfigError) {
        return res.status(err.statusCode).json({ message: err.message, code: err.code });
      }
      console.error('[api/products PATCH]', err);
      return res.status(500).json({ message: 'Unable to update product.' });
    }
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');

  const merged = await getMergedProducts();
  const { id, category, search, sort } = req.query || {};

  if (id !== undefined && id !== '') {
    const numericId = Number.parseInt(id, 10);
    const product = merged.find((p) => p.id === numericId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }
    return res.status(200).json(product);
  }

  let results = [...merged];
  const categories = ['All', ...new Set(merged.map((p) => p.category))];

  if (category && category !== 'All') {
    results = results.filter(
      (item) => item.category.toLowerCase() === String(category).toLowerCase()
    );
  }

  if (search) {
    const q = String(search).trim().toLowerCase();
    results = results.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.color.toLowerCase().includes(q)
    );
  }

  if (sort === 'price-asc') {
    results.sort((a, b) => a.price - b.price);
  } else if (sort === 'price-desc') {
    results.sort((a, b) => b.price - a.price);
  } else if (sort === 'rating-desc') {
    results.sort((a, b) => b.rating - a.rating);
  }

  return res.status(200).json({ items: results, categories, total: results.length });
}
