import { getProductById } from '../shared/products.js';
import { applyCors } from './_lib/cors.js';
import { verifyAuth } from './_lib/auth.js';
import { createOrder, StorageConfigError } from './_lib/store.js';

const ALLOWED_PAYMENT_METHODS = new Set(['creditCard', 'paypal', 'cod']);

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const decoded = verifyAuth(req, res);
  if (!decoded) return;

  try {
    const { items, shipping = {}, paymentMethod = 'creditCard' } = req.body || {};

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty.' });
    }
    if (items.length > 50) {
      return res.status(400).json({ message: 'Too many line items in a single order.' });
    }

    // Recompute prices and totals server-side from canonical catalog
    const normalizedItems = [];
    let totalAmount = 0;

    for (const entry of items) {
      const product = getProductById(entry?.id);
      if (!product) {
        return res.status(400).json({ message: `Invalid product in cart (id: ${entry?.id}).` });
      }
      const quantity = Number.parseInt(entry?.quantity, 10);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        return res.status(400).json({ message: `Invalid quantity for ${product.name}.` });
      }
      const lineTotal = product.price * quantity;
      totalAmount += lineTotal;
      normalizedItems.push({
        id: product.id,
        name: product.name,
        category: product.category,
        imageSrc: product.imageSrc,
        price: product.price,
        quantity,
      });
    }

    const cleanShipping = {
      name: String(shipping.name || decoded.name || '').trim().slice(0, 120),
      email: String(shipping.email || decoded.email || '').trim().slice(0, 200),
      address: String(shipping.address || '').trim().slice(0, 240),
      city: String(shipping.city || '').trim().slice(0, 100),
      state: String(shipping.state || '').trim().slice(0, 100),
      zip: String(shipping.zip || '').trim().slice(0, 20),
    };

    if (!cleanShipping.name || !cleanShipping.address || !cleanShipping.city || !cleanShipping.zip) {
      return res.status(400).json({ message: 'Please complete all required shipping fields.' });
    }

    const method = ALLOWED_PAYMENT_METHODS.has(paymentMethod) ? paymentMethod : 'creditCard';

    const order = await createOrder({
      userId: decoded.id,
      items: normalizedItems,
      shipping: cleanShipping,
      paymentMethod: method,
      totalAmount,
    });

    return res.status(201).json({
      message: 'Order placed successfully.',
      order,
    });
  } catch (err) {
    if (err instanceof StorageConfigError) {
      return res.status(err.statusCode).json({ message: err.message, code: err.code });
    }
    console.error('[api/orders]', err);
    return res.status(500).json({ message: 'Unable to create order. Please try again.' });
  }
}
