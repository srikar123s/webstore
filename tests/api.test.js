import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import healthHandler from '../api/health.js';
import productsHandler from '../api/products.js';
import registerHandler from '../api/register.js';
import loginHandler from '../api/login.js';
import ordersHandler from '../api/orders.js';
import orderHistoryHandler from '../api/orders/history.js';
import { productItems } from '../shared/products.js';
import { encodeSceneLayout, decodeSceneLayout } from '../src/utils/sceneSerializer.js';

function createMockRes() {
  const headers = {};
  return {
    statusCode: 200,
    headers,
    body: null,
    headersSent: false,
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(data) {
      this.body = data;
      this.headersSent = true;
      return this;
    },
    end(payload) {
      if (payload !== undefined && this.body === null) this.body = payload;
      this.headersSent = true;
      return this;
    },
  };
}

function createMockReq({ method = 'GET', query = {}, body = {}, headers = {} } = {}) {
  return {
    method,
    query,
    body,
    headers: { 'x-forwarded-for': '127.0.0.1', ...headers },
    socket: { remoteAddress: '127.0.0.1' },
  };
}

const TEST_DB_FILE = path.resolve(process.cwd(), 'data', 'local-db.json');

test.before(async () => {
  process.env.JWT_SECRET = 'test-secret-key-for-automated-tests-12345';
  delete process.env.DATABASE_URL;
  delete process.env.VERCEL;
  try {
    await fs.unlink(TEST_DB_FILE);
  } catch {
    // ignore if absent
  }
});

test.after(async () => {
  try {
    await fs.unlink(TEST_DB_FILE);
  } catch {
    // ignore if absent
  }
});

test('all catalog assets exist in public/', async () => {
  assert.equal(productItems.length, 6);
  for (const item of productItems) {
    const glbPath = path.resolve(process.cwd(), 'public', item.modelSrc.replace(/^\//, ''));
    const imgPath = path.resolve(process.cwd(), 'public', item.imageSrc.replace(/^\//, ''));
    const glbStat = await fs.stat(glbPath);
    const imgStat = await fs.stat(imgPath);
    assert.ok(glbStat.size > 0, `GLB missing or empty: ${item.modelSrc}`);
    assert.ok(glbStat.size < 100 * 1024 * 1024, `GLB exceeds Vercel Hobby 100MB limit: ${item.modelSrc}`);
    assert.ok(imgStat.size > 0, `Thumbnail missing: ${item.imageSrc}`);
    if (item.iOSSrc) {
      assert.ok(item.iOSSrc.endsWith('.usdz'), `iOSSrc must be a real .usdz file: ${item.iOSSrc}`);
      const usdzPath = path.resolve(process.cwd(), 'public', item.iOSSrc.replace(/^\//, ''));
      const usdzStat = await fs.stat(usdzPath);
      assert.ok(usdzStat.size > 0, `USDZ missing or empty: ${item.iOSSrc}`);
    }
  }
});

test('GET /api/health returns healthy status', () => {
  const req = createMockReq({ method: 'GET' });
  const res = createMockRes();
  healthHandler(req, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.storage, 'local-file');
  assert.equal(res.body.authConfigured, true);
});

test('GET /api/products supports listing, filtering, sorting, and single lookup', async () => {
  // List all
  const listRes = createMockRes();
  await productsHandler(createMockReq(), listRes);
  assert.equal(listRes.statusCode, 200);
  assert.equal(listRes.body.items.length, 6);

  // Filter by category
  const filterRes = createMockRes();
  await productsHandler(createMockReq({ query: { category: 'Furniture' } }), filterRes);
  assert.equal(filterRes.statusCode, 200);
  assert.equal(filterRes.body.items.length, 3);

  // Sort by price ascending
  const sortRes = createMockRes();
  await productsHandler(createMockReq({ query: { sort: 'price-asc' } }), sortRes);
  assert.equal(sortRes.statusCode, 200);
  assert.ok(sortRes.body.items[0].price <= sortRes.body.items[1].price);

  // Single lookup
  const oneRes = createMockRes();
  await productsHandler(createMockReq({ query: { id: '1' } }), oneRes);
  assert.equal(oneRes.statusCode, 200);
  assert.equal(oneRes.body.name, 'Sheen Chair');

  // Missing product
  const missRes = createMockRes();
  await productsHandler(createMockReq({ query: { id: '999' } }), missRes);
  assert.equal(missRes.statusCode, 404);
});

test('room scene serializer encodes, decodes, and clamps coordinates safely', () => {
  const encoded = encodeSceneLayout([
    { productId: 1, x: -1.25, z: 0.75, scale: 1.2, rotDeg: 45 },
    { productId: 6, x: 99, z: -99, scale: 5, rotDeg: 180 },
  ]);
  const decoded = decodeSceneLayout(encoded);
  assert.equal(decoded.length, 2);
  assert.equal(decoded[0].productId, 1);
  assert.equal(decoded[0].x, -1.25);
  assert.equal(decoded[0].z, 0.75);
  assert.equal(decoded[0].scale, 1.2);
  assert.equal(decoded[0].rotDeg, 45);
  // Clamping out-of-bounds values
  assert.equal(decoded[1].x, 4.5);
  assert.equal(decoded[1].z, -4.5);
  assert.equal(decoded[1].scale, 2.0);
  // Invalid input returns empty array
  assert.deepEqual(decodeSceneLayout('garbage,input;bad'), []);
});

test('full auth + order creation + server-side price integrity + history flow', async () => {
  // Unauthenticated order creation is rejected with 401
  const unauthRes = createMockRes();
  await ordersHandler(createMockReq({ method: 'POST', body: { items: [{ id: 1, quantity: 1 }] } }), unauthRes);
  assert.equal(unauthRes.statusCode, 401);

  // Weak password rejected
  const weakRes = createMockRes();
  await registerHandler(
    createMockReq({
      method: 'POST',
      body: { name: 'Ada Lovelace', email: 'ada@example.com', password: '123' },
    }),
    weakRes
  );
  assert.equal(weakRes.statusCode, 400);

  // Register user
  const regRes = createMockRes();
  await registerHandler(
    createMockReq({
      method: 'POST',
      body: { name: 'Ada Lovelace', email: 'ada@example.com', password: 'strongpassword123' },
    }),
    regRes
  );
  assert.equal(regRes.statusCode, 201);
  assert.equal(regRes.body.user.email, 'ada@example.com');

  // Duplicate email rejected with 409
  const dupRes = createMockRes();
  await registerHandler(
    createMockReq({
      method: 'POST',
      body: { name: 'Ada Clone', email: 'ADA@example.com', password: 'strongpassword123' },
    }),
    dupRes
  );
  assert.equal(dupRes.statusCode, 409);

  // Bad password rejected with 401
  const badLogin = createMockRes();
  await loginHandler(
    createMockReq({
      method: 'POST',
      body: { email: 'ada@example.com', password: 'wrongpassword' },
    }),
    badLogin
  );
  assert.equal(badLogin.statusCode, 401);

  // Valid login
  const loginRes = createMockRes();
  await loginHandler(
    createMockReq({
      method: 'POST',
      body: { email: 'ada@example.com', password: 'strongpassword123' },
    }),
    loginRes
  );
  assert.equal(loginRes.statusCode, 200);
  assert.ok(loginRes.body.token);
  const authHeader = { authorization: `Bearer ${loginRes.body.token}` };

  // Create order attempting to spoof price = 1 -> server MUST ignore client price
  const orderRes = createMockRes();
  await ordersHandler(
    createMockReq({
      method: 'POST',
      headers: authHeader,
      body: {
        items: [{ id: 1, quantity: 2, price: 1 }],
        shipping: {
          name: 'Ada Lovelace',
          email: 'ada@example.com',
          address: '10 Analytical Way',
          city: 'London',
          state: 'Greater London',
          zip: 'SW1A 1AA',
        },
        paymentMethod: 'creditCard',
      },
    }),
    orderRes
  );
  assert.equal(orderRes.statusCode, 201);
  assert.equal(orderRes.body.order.totalAmount, 2500);
  assert.equal(orderRes.body.order.items[0].price, 1250);

  // Order history returns newly created order
  const histRes = createMockRes();
  await orderHistoryHandler(createMockReq({ method: 'GET', headers: authHeader }), histRes);
  assert.equal(histRes.statusCode, 200);
  assert.equal(histRes.body.length, 1);
  assert.equal(histRes.body[0].totalAmount, 2500);

  // Admin PATCH /api/products requires auth (401 without token)
  const patchUnauth = createMockRes();
  await productsHandler(
    createMockReq({ method: 'PATCH', query: { id: '1' }, body: { price: 1499 } }),
    patchUnauth
  );
  assert.equal(patchUnauth.statusCode, 401);

  // Admin PATCH /api/products fails closed (403) when ADMIN_EMAILS is unset
  delete process.env.ADMIN_EMAILS;
  const patchNoAdmins = createMockRes();
  await productsHandler(
    createMockReq({
      method: 'PATCH',
      headers: authHeader,
      query: { id: '1' },
      body: { price: 1499 },
    }),
    patchNoAdmins
  );
  assert.equal(patchNoAdmins.statusCode, 403);
  assert.equal(patchNoAdmins.body.code, 'ADMIN_NOT_CONFIGURED');

  // Regular signed-in customer is rejected (403 FORBIDDEN)
  process.env.ADMIN_EMAILS = 'admin@example.com';
  assert.equal(loginRes.body.user.isAdmin, false);
  const patchForbidden = createMockRes();
  await productsHandler(
    createMockReq({
      method: 'PATCH',
      headers: authHeader,
      query: { id: '1' },
      body: { price: 1 },
    }),
    patchForbidden
  );
  assert.equal(patchForbidden.statusCode, 403);
  assert.equal(patchForbidden.body.code, 'FORBIDDEN');

  // Authorized admin user can update price persistently and GET reflects it
  process.env.ADMIN_EMAILS = 'ada@example.com';
  const adminLogin = createMockRes();
  await loginHandler(
    createMockReq({
      method: 'POST',
      body: { email: 'ada@example.com', password: 'strongpassword123' },
    }),
    adminLogin
  );
  assert.equal(adminLogin.body.user.isAdmin, true);
  const patchRes = createMockRes();
  await productsHandler(
    createMockReq({
      method: 'PATCH',
      headers: { authorization: `Bearer ${adminLogin.body.token}` },
      query: { id: '1' },
      body: { price: 1499, inStock: true },
    }),
    patchRes
  );
  assert.equal(patchRes.statusCode, 200);
  assert.equal(patchRes.body.item.price, 1499);

  const afterGet = createMockRes();
  await productsHandler(createMockReq({ query: { id: '1' } }), afterGet);
  assert.equal(afterGet.statusCode, 200);
  assert.equal(afterGet.body.price, 1499);
  delete process.env.ADMIN_EMAILS;
});

test('Vercel env without DATABASE_URL returns honest 503 instead of fake persistence', async () => {
  process.env.VERCEL = '1';
  try {
    const healthRes = createMockRes();
    healthHandler(createMockReq(), healthRes);
    assert.equal(healthRes.body.storage, 'unconfigured');
    assert.equal(healthRes.body.persistentReady, false);

    const regRes = createMockRes();
    await registerHandler(
      createMockReq({
        method: 'POST',
        body: { name: 'Test User', email: 'v@example.com', password: 'password123' },
      }),
      regRes
    );
    assert.equal(regRes.statusCode, 503);
    assert.equal(regRes.body.code, 'DATABASE_NOT_CONFIGURED');
  } finally {
    delete process.env.VERCEL;
  }
});
