import { useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Star, Box, Image as ImageIcon } from 'lucide-react';
import { formatPrice } from '../utils/format';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useToast } from '../context/ToastContext';

const InlineModelPreview = lazy(() => import('./ModelViewerCard'));

export default function ProductCard({ item }) {
  const [show3D, setShow3D] = useState(false);
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();
  const saved = isInWishlist(item.id);

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWishlist(item);
    showToast(
      added ? `Saved ${item.name} to wishlist` : `Removed ${item.name} from wishlist`,
      'info'
    );
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(item, 1);
    showToast(`Added ${item.name} to cart`, 'success');
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all hover:border-slate-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      {/* Visual Stage */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100 dark:bg-slate-800/70">
        {show3D ? (
          <Suspense
            fallback={
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                Loading 3D preview...
              </div>
            }
          >
            <InlineModelPreview item={item} compact className="h-full w-full rounded-none border-0" />
          </Suspense>
        ) : (
          <Link to={`/product/${item.id}`} className="block h-full w-full p-6">
            <img
              src={item.imageSrc}
              alt={item.name}
              loading="lazy"
              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
            />
          </Link>
        )}

        {/* Top badges */}
        {!show3D && (
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5">
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur dark:bg-slate-900/90 dark:text-slate-200">
              {item.category}
            </span>
          </div>
        )}

        {/* Wishlist toggle */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={saved ? `Remove ${item.name} from wishlist` : `Save ${item.name} to wishlist`}
          className={`absolute right-3 top-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur transition-colors ${
            saved
              ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950/90 dark:text-rose-400'
              : 'border-slate-200/80 bg-white/90 text-slate-600 hover:text-rose-600 dark:border-slate-700 dark:bg-slate-900/85 dark:text-slate-300'
          }`}
        >
          <Heart className={`h-4 w-4 ${saved ? 'fill-current' : ''}`} />
        </button>

        {/* Toggle 3D / Photo */}
        <button
          type="button"
          onClick={() => setShow3D((prev) => !prev)}
          className="absolute bottom-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white/95 px-2.5 py-1.5 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {show3D ? (
            <>
              <ImageIcon className="h-3.5 w-3.5" />
              Photo
            </>
          ) : (
            <>
              <Box className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              Preview 3D
            </>
          )}
        </button>
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <Link
            to={`/product/${item.id}`}
            className="font-display text-base font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400 transition-colors"
          >
            {item.name}
          </Link>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            {item.rating.toFixed(1)}
          </span>
        </div>

        <p className="mt-1 line-clamp-2 text-sm text-slate-500 dark:text-slate-400">
          {item.description}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <div>
            <p className="text-base font-bold text-slate-900 dark:text-white">
              {formatPrice(item.price)}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.color}</p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleAddToCart}
              aria-label={`Add ${item.name} to cart`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200 transition-colors"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add
            </button>
            <Link
              to={`/product/${item.id}`}
              className="inline-flex h-9 items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 transition-colors"
            >
              Inspect
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
