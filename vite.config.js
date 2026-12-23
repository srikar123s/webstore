import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import healthHandler from './api/health.js';
import productsHandler from './api/products.js';
import registerHandler from './api/register.js';
import loginHandler from './api/login.js';
import ordersHandler from './api/orders.js';
import orderHistoryHandler from './api/orders/history.js';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function attachResponseHelpers(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (data) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(data));
    return res;
  };
  return res;
}

function localApiPlugin() {
  return {
    name: 'local-vercel-api',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith('/api/')) {
          return next();
        }

        const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
        const pathname = urlObj.pathname.replace(/\/+$/, '');
        const query = Object.fromEntries(urlObj.searchParams.entries());

        let handler = null;
        if (pathname === '/api/health') {
          handler = healthHandler;
        } else if (pathname === '/api/products') {
          handler = productsHandler;
        } else if (pathname.startsWith('/api/products/')) {
          query.id = pathname.slice('/api/products/'.length);
          handler = productsHandler;
        } else if (pathname === '/api/register') {
          handler = registerHandler;
        } else if (pathname === '/api/login') {
          handler = loginHandler;
        } else if (pathname === '/api/orders') {
          handler = ordersHandler;
        } else if (pathname === '/api/orders/history') {
          handler = orderHistoryHandler;
        }

        if (!handler) {
          attachResponseHelpers(res);
          return res.status(404).json({ message: 'API endpoint not found' });
        }

        req.query = query;
        if (['POST', 'PUT', 'PATCH'].includes(req.method || '')) {
          try {
            req.body = await readJsonBody(req);
          } catch {
            attachResponseHelpers(res);
            return res.status(413).json({ message: 'Request body too large' });
          }
        }

        attachResponseHelpers(res);
        try {
          await handler(req, res);
        } catch (err) {
          console.error('[local-api]', err);
          if (!res.headersSent) {
            res.status(500).json({ message: 'Internal server error' });
          }
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localApiPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          three: ['three'],
          'model-viewer': ['@google/model-viewer'],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
