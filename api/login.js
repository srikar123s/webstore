import bcrypt from 'bcryptjs';
import { applyCors } from './_lib/cors.js';
import { checkRateLimit } from './_lib/rateLimit.js';
import { signToken, isAdminEmail, AuthConfigError } from './_lib/auth.js';
import { findUserByEmail, StorageConfigError } from './_lib/store.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    return res.status(405).json({ message: 'Method not allowed' });
  }

  const limit = await checkRateLimit(req, 'login', { max: 20, windowMs: 60_000 });
  if (!limit.allowed) {
    res.setHeader('Retry-After', String(limit.retryAfterSec));
    return res.status(429).json({ message: 'Too many sign-in attempts. Please wait a moment.' });
  }

  try {
    const { email, password } = req.body || {};
    if (!email || !password || typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        isAdmin: isAdminEmail(user.email),
      },
    });
  } catch (err) {
    if (err instanceof StorageConfigError || err instanceof AuthConfigError) {
      return res.status(err.statusCode).json({ message: err.message, code: err.code });
    }
    console.error('[api/login]', err);
    return res.status(500).json({ message: 'Unable to sign in right now. Please try again.' });
  }
}
