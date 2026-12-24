import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Layers, ExternalLink, Share2, Check, Copy } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import useIsMobile from '../hooks/useIsMobile';
import { productItems } from '../../shared/products';
import { buildMultiArLink } from '../utils/format';
import QRCodeCard from '../components/QRCodeCard';
import ModelViewerCard from '../components/ModelViewerCard';

export default function MultiArHubPage() {
  const location = useLocation();
  const { wishlist: storedWishlist } = useWishlist();
  const { showToast } = useToast();
  const isMobile = useIsMobile();
  const [copied, setCopied] = useState(false);

  const activeItems =
    location.state?.wishlist?.length > 0
      ? location.state.wishlist
      : storedWishlist.length > 0
      ? storedWishlist
      : productItems.slice(0, 3);

  const isFallback =
    !(location.state?.wishlist?.length > 0) && storedWishlist.length === 0;

  const ids = activeItems.map((item) => item.id);
  const multiArUrl = buildMultiArLink(ids);

  const handleShareMultiAr = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Multi-Object AR Room',
          text: `Open ${activeItems.length} saved items in AR`,
          url: multiArUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(multiArUrl);
      setCopied(true);
      showToast('Multi-AR link copied to clipboard', 'info');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Could not copy link automatically', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/wishlist"
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Wishlist
          </Link>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Multi-Object AR Hub
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isFallback
              ? 'Your wishlist is empty, so we pre-loaded 3 featured items for preview.'
              : `Arrange all ${activeItems.length} saved items together in your room.`}
          </p>
        </div>

        <Link
          to={`/multi-ar-mobile?ids=${ids.join(',')}`}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
        >
          <Layers className="h-4 w-4" />
          Launch 3D Room Studio
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-4">
          {isMobile ? (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3 dark:border-slate-800 dark:bg-slate-900/70">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Open directly on this device
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                No QR scan needed — launch the multi-object studio right here or share the link.
              </p>
              <div className="flex gap-2">
                <Link
                  to={`/multi-ar-mobile?ids=${ids.join(',')}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Layers className="h-3.5 w-3.5" />
                  Launch Studio
                </Link>
                <button
                  type="button"
                  onClick={handleShareMultiAr}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : typeof navigator !== 'undefined' && navigator.share ? (
                    <Share2 className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Copied' : 'Share'}
                </button>
              </div>
            </div>
          ) : (
            <QRCodeCard
              url={multiArUrl}
              title="Scan to Open Multi-AR on Mobile"
              subtitle="Uses your live deployment URL automatically — no tunnel or ngrok needed."
              size={180}
            />
          )}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs text-slate-600 space-y-2 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <p className="font-semibold text-slate-900 dark:text-white">How it works</p>
            <ul className="list-disc pl-4 space-y-1">
              <li>On WebXR-capable Android phones, tap <strong>Start AR</strong> to place items on real surfaces.</li>
              <li>On desktop or iOS browsers, arrange the exact same 3D models on an interactive room floor grid.</li>
              <li>Drag to reposition, adjust scale/rotation, and watch for live collision warnings (&lt; 0.5m).</li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {activeItems.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <ModelViewerCard
                  item={item}
                  compact
                  className="h-64 rounded-none border-0 border-b border-slate-200 dark:border-slate-800"
                />
                <div className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                      {item.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.category}</p>
                  </div>
                  <Link
                    to={`/product/${item.id}`}
                    className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
                  >
                    Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
