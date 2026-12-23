import { Link } from 'react-router-dom';
import { Heart, Trash2, ShoppingBag, Layers } from 'lucide-react';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../utils/format';

export default function WishlistPage() {
  const { wishlist, removeFromWishlist } = useWishlist();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  if (wishlist.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
          <Heart className="h-7 w-7" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
          Your wishlist is empty
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Save products you love to compare them together in Multi-Object AR.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Explore Catalog
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Your Wishlist
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {wishlist.length} saved {wishlist.length === 1 ? 'item' : 'items'} ready for multi-AR preview.
          </p>
        </div>
        <Link
          to="/multi-ar"
          state={{ wishlist }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
        >
          <Layers className="h-4 w-4" />
          View All in AR
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {wishlist.map((item) => (
          <div
            key={item.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          >
            <Link
              to={`/product/${item.id}`}
              className="flex aspect-[4/3] items-center justify-center bg-slate-100 p-5 dark:bg-slate-800/70"
            >
              <img
                src={item.imageSrc}
                alt={item.name}
                className="h-full w-full object-contain"
              />
            </Link>
            <div className="flex flex-1 flex-col p-4">
              <Link
                to={`/product/${item.id}`}
                className="font-display text-base font-semibold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
              >
                {item.name}
              </Link>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {item.category} · {item.color}
              </p>
              <p className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                {formatPrice(item.price)}
              </p>
              <div className="mt-auto flex items-center gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    addToCart(item, 1);
                    showToast(`Added ${item.name} to cart`, 'success');
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Add to Cart
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeFromWishlist(item.id);
                    showToast(`Removed ${item.name} from wishlist`, 'info');
                  }}
                  aria-label={`Remove ${item.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:hover:bg-red-950/60 dark:hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
