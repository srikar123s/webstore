import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Heart,
  ShoppingBag,
  Star,
  Ruler,
  Palette,
  Layers,
  Box,
  Share2,
  Copy,
  Check,
  Smartphone,
} from 'lucide-react';
import { productItems, getProductById } from '../../shared/products';
import { fetchProductById } from '../services/api';
import { formatPrice, buildArDeepLink } from '../utils/format';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';
import useIsMobile from '../hooks/useIsMobile';
import ModelViewerCard from '../components/ModelViewerCard';
import QRCodeCard from '../components/QRCodeCard';
import ProductCard from '../components/ProductCard';
import { setPageMeta, setJsonLd } from '../utils/seo';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState(() => getProductById(id));
  const [copiedLink, setCopiedLink] = useState(false);
  const isMobile = useIsMobile();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setProduct(getProductById(id));
    let active = true;
    fetchProductById(id)
      .then((data) => {
        if (active && data?.id) setProduct(data);
      })
      .catch(() => {
        // Keep shared catalog record if API is unreachable
      });
    return () => {
      active = false;
      setJsonLd('product-jsonld', null);
    };
  }, [id]);

  useEffect(() => {
    if (!product) return;
    setPageMeta({
      title: `${product.name} — 3D & AR Preview | AR Web Store`,
      description: product.description,
    });
    setJsonLd('product-jsonld', {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      image: `${window.location.origin}${product.imageSrc}`,
      category: product.category,
      color: product.color,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: product.price,
        availability:
          product.inStock === false
            ? 'https://schema.org/OutOfStock'
            : 'https://schema.org/InStock',
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        bestRating: 5,
        ratingCount: 12,
      },
    });
  }, [product]);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Product not found
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          The item you are looking for does not exist in our catalog.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
      </div>
    );
  }

  const saved = isInWishlist(product.id);
  const arUrl = buildArDeepLink(product.id);
  const similarProducts = productItems
    .filter((item) => item.category === product.category && item.id !== product.id)
    .slice(0, 3);

  const handleAddToCart = () => {
    addToCart(product, 1);
    showToast(`Added ${product.name} to cart`, 'success');
  };

  const handleToggleWishlist = () => {
    const added = toggleWishlist(product);
    showToast(
      added ? `Saved ${product.name} to wishlist` : `Removed ${product.name} from wishlist`,
      'info'
    );
  };

  const handleShareArLink = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.name} — AR Preview`,
          text: `View ${product.name} in 3D and AR`,
          url: arUrl,
        });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(arUrl);
      setCopiedLink(true);
      showToast('AR link copied to clipboard', 'info');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast('Could not copy link automatically', 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-6 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* 3D Interactive Viewport */}
        <div className="lg:col-span-7">
          <ModelViewerCard
            item={product}
            className="h-[360px] sm:h-[540px]"
          />
          <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
            {isMobile
              ? 'Drag to orbit, pinch to zoom, or tap View in your space to place in your room.'
              : <>Drag to orbit, scroll to zoom, or tap the <strong className="text-slate-700 dark:text-slate-200">i</strong> icon to inspect product hotspots.</>}
          </p>
        </div>

        {/* Details & Actions */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/70 dark:text-blue-300">
                {product.category}
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-medium text-slate-700 dark:text-slate-300">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {product.rating.toFixed(1)}
              </span>
            </div>

            <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              {product.name}
            </h1>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              {formatPrice(product.price)}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {product.description}
            </p>

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
              >
                <ShoppingBag className="h-4 w-4" />
                Add to Cart
              </button>
              <button
                type="button"
                onClick={handleToggleWishlist}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                  saved
                    ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
                {saved ? 'Saved' : 'Wishlist'}
              </button>
            </div>

            <Link
              to={`/multi-ar-mobile?ids=${product.id}`}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              <Layers className="h-4 w-4" />
              Stage in 3D Room Studio
            </Link>

            {/* Specifications */}
            <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-slate-200 pt-5 text-xs dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Palette className="h-3.5 w-3.5" />
                  Color
                </dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100">{product.color}</dd>
              </div>
              {product.dimensions && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                    <Ruler className="h-3.5 w-3.5" />
                    Dimensions
                  </dt>
                  <dd className="font-semibold text-slate-900 dark:text-slate-100">
                    {product.dimensions}
                  </dd>
                </div>
              )}
              {product.material && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500 dark:text-slate-400">Material</dt>
                  <dd className="text-right font-semibold text-slate-900 dark:text-slate-100">
                    {product.material}
                  </dd>
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <Box className="h-3.5 w-3.5" />
                  AR Formats
                </dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100">
                  {product.iOSSrc ? 'GLB (Android/Web) · USDZ (iOS)' : 'GLB (Android/WebXR)'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Desktop: QR code to hand off to phone. Mobile: direct AR hint + native share */}
          {isMobile ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex items-start gap-2.5 min-w-0">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Ready for direct AR
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Tap <strong className="text-slate-700 dark:text-slate-200">View in your space</strong> in the 3D viewer above.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleShareArLink}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 transition-colors"
              >
                {copiedLink ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : typeof navigator !== 'undefined' && navigator.share ? (
                  <Share2 className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                {copiedLink ? 'Copied' : 'Share'}
              </button>
            </div>
          ) : (
            <QRCodeCard
              url={arUrl}
              title={`Scan to view ${product.name} in AR`}
              subtitle="Open this link on your mobile camera to place this item in your room."
            />
          )}
        </div>
      </div>

      {/* Similar Products */}
      {similarProducts.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 font-display text-xl font-bold text-slate-900 dark:text-white">
            Similar in {product.category}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similarProducts.map((item) => (
              <ProductCard key={item.id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
