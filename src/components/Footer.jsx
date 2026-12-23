import { Link } from 'react-router-dom';
import { Box } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2 text-slate-900 dark:text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white">
                <Box className="h-4 w-4" />
              </span>
              <span className="font-display text-base font-bold">AR Web Store</span>
            </Link>
            <p className="mt-3 max-w-md text-sm text-slate-600 dark:text-slate-400">
              Photorealistic 3D furniture and decor catalog with single-product and multi-object
              augmented reality powered by Google Model Viewer, Three.js, and WebXR.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <Link to="/" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Product Catalog
                </Link>
              </li>
              <li>
                <Link to="/multi-ar-mobile" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  3D Room &amp; Multi-AR Studio
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Saved Wishlist
                </Link>
              </li>
              <li>
                <Link to="/cart" className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-slate-200">
              AR Compatibility
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>WebXR (Chrome on Android)</li>
              <li>Scene Viewer (Android GLB)</li>
              <li>Quick Look (iOS USDZ)</li>
              <li>Interactive 3D (All Browsers)</li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} AR Web Store. Deployed on Vercel.</p>
          <p>Built with React, Vite, Three.js, WebXR &amp; Serverless Functions.</p>
        </div>
      </div>
    </footer>
  );
}
