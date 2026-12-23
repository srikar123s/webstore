import fs from 'node:fs/promises';
import path from 'node:path';
import pg from 'pg';

const { Pool } = pg;

export class StorageConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'StorageConfigError';
    this.statusCode = 503;
    this.code = 'DATABASE_NOT_CONFIGURED';
  }
}

export function getStorageMode() {
  if (process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0) {
    return 'postgres';
  }
  if (!process.env.VERCEL) {
    return 'local-file';
  }
  return 'unconfigured';
}

// ---------- PostgreSQL adapter (Neon / Supabase / standard Postgres) ----------
let pgPool = null;
let pgSchemaReady = null;

function getPool() {
  if (!pgPool) {
    const useSsl = process.env.DATABASE_SSL !== 'false';
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 15_000,
      connectionTimeoutMillis: 8_000,
      ssl: useSsl ? { rejectUnauthorized: false } : false,
    });
  }
  return pgPool;
}

async function ensurePgSchema() {
  if (!pgSchemaReady) {
    pgSchemaReady = (async () => {
      const pool = getPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          name VARCHAR(120) NOT NULL,
          email VARCHAR(255) UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS orders (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          items JSONB NOT NULL,
          shipping JSONB NOT NULL,
          payment_method VARCHAR(32) NOT NULL DEFAULT 'creditCard',
          total_amount NUMERIC(12, 2) NOT NULL,
          status VARCHAR(32) NOT NULL DEFAULT 'Confirmed',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS product_overrides (
          product_id INTEGER PRIMARY KEY,
          data JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
      `);
    })().catch((err) => {
      pgSchemaReady = null;
      throw err;
    });
  }
  return pgSchemaReady;
}

// ---------- Local JSON file adapter (local development only) ----------
const LOCAL_DB_PATH = path.resolve(process.cwd(), 'data', 'local-db.json');

async function readLocalDb() {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      nextUserId: parsed.nextUserId || 1,
      nextOrderId: parsed.nextOrderId || 1,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      productOverrides:
        parsed.productOverrides && typeof parsed.productOverrides === 'object'
          ? parsed.productOverrides
          : {},
    };
  } catch (err) {
    if (err.code === 'ENOENT') {
      return { nextUserId: 1, nextOrderId: 1, users: [], orders: [], productOverrides: {} };
    }
    throw err;
  }
}

async function writeLocalDb(db) {
  await fs.mkdir(path.dirname(LOCAL_DB_PATH), { recursive: true });
  await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function assertConfigured() {
  const mode = getStorageMode();
  if (mode === 'unconfigured') {
    throw new StorageConfigError(
      'Persistent database is not configured on this deployment. Add a free-tier Neon or Supabase PostgreSQL DATABASE_URL in Vercel Project Settings.'
    );
  }
  return mode;
}

// ---------- Public repository API ----------
export async function findUserByEmail(email) {
  const mode = assertConfigured();
  const normalized = email.trim().toLowerCase();

  if (mode === 'postgres') {
    await ensurePgSchema();
    const { rows } = await getPool().query(
      'SELECT id, name, email, password_hash AS "passwordHash", created_at AS "createdAt" FROM users WHERE LOWER(email) = $1 LIMIT 1',
      [normalized]
    );
    return rows[0] || null;
  }

  const db = await readLocalDb();
  return db.users.find((u) => u.email.toLowerCase() === normalized) || null;
}

export async function createUser({ name, email, passwordHash }) {
  const mode = assertConfigured();
  const cleanName = name.trim();
  const normalized = email.trim().toLowerCase();

  if (mode === 'postgres') {
    await ensurePgSchema();
    const { rows } = await getPool().query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, created_at AS "createdAt"',
      [cleanName, normalized, passwordHash]
    );
    return rows[0];
  }

  const db = await readLocalDb();
  const user = {
    id: db.nextUserId++,
    name: cleanName,
    email: normalized,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  db.users.push(user);
  await writeLocalDb(db);
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt };
}

export async function createOrder({ userId, items, shipping, paymentMethod, totalAmount }) {
  const mode = assertConfigured();

  if (mode === 'postgres') {
    await ensurePgSchema();
    const { rows } = await getPool().query(
      `INSERT INTO orders (user_id, items, shipping, payment_method, total_amount, status)
       VALUES ($1, $2::jsonb, $3::jsonb, $4, $5, 'Confirmed')
       RETURNING id AS "orderId", user_id AS "userId", items, shipping, payment_method AS "paymentMethod", total_amount::float AS "totalAmount", status, created_at AS "date"`,
      [userId, JSON.stringify(items), JSON.stringify(shipping), paymentMethod, totalAmount]
    );
    return rows[0];
  }

  const db = await readLocalDb();
  const order = {
    orderId: db.nextOrderId++,
    userId,
    items,
    shipping,
    paymentMethod,
    totalAmount,
    status: 'Confirmed',
    date: new Date().toISOString(),
  };
  db.orders.push(order);
  await writeLocalDb(db);
  return order;
}

export async function getOrdersByUserId(userId) {
  const mode = assertConfigured();

  if (mode === 'postgres') {
    await ensurePgSchema();
    const { rows } = await getPool().query(
      `SELECT id AS "orderId", user_id AS "userId", items, shipping, payment_method AS "paymentMethod", total_amount::float AS "totalAmount", status, created_at AS "date"
       FROM orders
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return rows;
  }

  const db = await readLocalDb();
  return db.orders
    .filter((o) => Number(o.userId) === Number(userId))
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

// ---------- Admin product catalog overrides ----------
export async function getProductOverrides() {
  const mode = getStorageMode();
  if (mode === 'unconfigured') return {};

  if (mode === 'postgres') {
    await ensurePgSchema();
    const { rows } = await getPool().query('SELECT product_id, data FROM product_overrides');
    const out = {};
    for (const row of rows) {
      out[row.product_id] = row.data;
    }
    return out;
  }

  const db = await readLocalDb();
  return db.productOverrides || {};
}

export async function upsertProductOverride(productId, patch) {
  const mode = assertConfigured();
  const id = Number.parseInt(productId, 10);

  if (mode === 'postgres') {
    await ensurePgSchema();
    const { rows } = await getPool().query(
      `INSERT INTO product_overrides (product_id, data, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (product_id) DO UPDATE SET data = product_overrides.data || $2::jsonb, updated_at = NOW()
       RETURNING product_id, data`,
      [id, JSON.stringify(patch)]
    );
    return rows[0]?.data || patch;
  }

  const db = await readLocalDb();
  const existing = db.productOverrides?.[id] || {};
  db.productOverrides = {
    ...(db.productOverrides || {}),
    [id]: { ...existing, ...patch },
  };
  await writeLocalDb(db);
  return db.productOverrides[id];
}
