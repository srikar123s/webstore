import { applyCors } from '../_lib/cors.js';
import { verifyAuth } from '../_lib/auth.js';
import { getOrdersByUserId, StorageConfigError } from '../_lib/store.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'GET') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const decoded = verifyAuth(req, res);
  if (!decoded) return;

  try {
    const orders = await getOrdersByUserId(decoded.id);
    return res.status(200).json(orders);
  } catch (err) {
    if (err instanceof StorageConfigError) {
      return res.status(err.statusCode).json({ message: err.message, code: err.code });
    }
    console.error('[api/orders/history]', err);
    return res.status(500).json({ message: 'Unable to fetch order history.' });
  }
}
