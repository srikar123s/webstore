import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const DEV_EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');
let warnedDevSecret = false;

export class AuthConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'AuthConfigError';
    this.statusCode = 503;
    this.code = 'AUTH_NOT_CONFIGURED';
  }
}

export function isAuthConfigured() {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length >= 16) {
    return true;
  }
  return !process.env.VERCEL;
}

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return secret;
  }
  if (process.env.VERCEL) {
    throw new AuthConfigError(
      'Authentication is not configured on this deployment. Set a strong JWT_SECRET environment variable (at least 16 characters).'
    );
  }
  if (!warnedDevSecret) {
    warnedDevSecret = true;
    console.warn(
      '[auth] JWT_SECRET is not set; using an ephemeral local development secret. Tokens reset on server restart.'
    );
  }
  return DEV_EPHEMERAL_SECRET;
}

export function getAdminEmails() {
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminConfigured() {
  return getAdminEmails().length > 0;
}

export function isAdminEmail(email) {
  if (!email || typeof email !== 'string') return false;
  const admins = getAdminEmails();
  if (admins.length === 0) return false;
  return admins.includes(email.trim().toLowerCase());
}

export function signToken(user) {
  const secret = getJwtSecret();
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      name: user.name,
      isAdmin: isAdminEmail(user.email),
    },
    secret,
    { expiresIn: '2h' }
  );
}

export function verifyAuth(req, res) {
  const authHeader = req.headers?.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authentication required. Please sign in.' });
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ message: 'Authentication token missing.' });
    return null;
  }

  try {
    const secret = getJwtSecret();
    const decoded = jwt.verify(token, secret);
    return decoded;
  } catch (err) {
    if (err instanceof AuthConfigError) {
      res.status(err.statusCode).json({ message: err.message, code: err.code });
      return null;
    }
    res.status(401).json({ message: 'Invalid or expired session. Please sign in again.' });
    return null;
  }
}

export function verifyAdmin(req, res) {
  const decoded = verifyAuth(req, res);
  if (!decoded) return null;

  if (!isAdminConfigured()) {
    res.status(403).json({
      message: 'Admin access is not configured. Set ADMIN_EMAILS in your environment variables.',
      code: 'ADMIN_NOT_CONFIGURED',
    });
    return null;
  }

  if (!isAdminEmail(decoded.email)) {
    res.status(403).json({
      message: 'Admin access required to modify products.',
      code: 'FORBIDDEN',
    });
    return null;
  }

  return decoded;
}
