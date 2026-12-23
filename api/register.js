import bcrypt from 'bcryptjs';
import { applyCors } from './_lib/cors.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import {
  findUserByEmail,
  createUser,
  StorageConfigError,
} from './_lib/store.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const limit = await checkRateLimit(req, 'register', { max: 15, windowMs: 60_000 });
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    return res.status(429).json({ message: 'Too many registration attempts. Please try again shortly.' });
  }

  try {
    const { name, email, password } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ message: 'Please enter your full name (at least 2 characters).' });
    }
    if (name.trim().length > 100) {
      return res.status(400).json({ message: 'Name is too long (maximum 100 characters).' });
    }
    if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address.' });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long.' });
    }
    if (password.length > 128) {
      return res.status(400).json({ message: 'Password is too long.' });
    }

    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({ name, email, passwordHash });

    return res.status(201).json({
      message: 'Account created successfully.',
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (err) {
    if (err instanceof StorageConfigError) {
      return res.status(err.statusCode).json({ message: err.message, code: err.code });
    }
    if (err?.code === '23505') {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    console.error('[api/register]', err);
    return res.status(500).json({ message: 'Unable to complete registration. Please try again.' });
  }
}
