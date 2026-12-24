import { useEffect, useState, useMemo, lazy, Suspense } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal, Layers, ArrowRight, X, Loader2 } from 'lucide-react';
import { productItems as fallbackCatalog, categories as fallbackCategories, getProductById } from '../../shared/products';
import { fetchProducts } from '../services/api';
import ProductCard from '../components/ProductCard';

const ModelViewerCard = lazy(() => import('../components/ModelViewerCard'));

export default function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const arMode = searchParams.get('ar') === 'true';
  const modelId = searchParams.get('model');

  const [products, setProducts] = useState(fallbackCatalog);
  const [categories, setCategories] = useState(fallbackCategories);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('featured');

  // Hydrate catalog from serverless API in background (never blocks initial paint)
  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((data) => {
        if (active && Array.isArray(data?.items) && data.items.length > 0) {
          setProducts(data.items);
          if (Array.isArray(data.categories)) setCategories(data.categories);
        }
      })
      .catch(() => {
        // Fallback canonical catalog keeps the storefront fast & usable offline
      });
    return () => {
      active = false;
    };
  }, []);

  const arProduct = arMode && modelId ? getProductById(modelId) : null;

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (selectedCategory !== 'All') {
      list = list.filter((p) => p.category === selectedCategory);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.color.toLowerCase().includes(q)
      );
    }
    if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    if (sortBy === 'rating-desc') list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [products, selectedCategory, searchQuery, sortBy]);

  // Preserve QR deep-link AR mode: /?ar=true&model=ID
  if (arProduct) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
              AR Quick View
            </p>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {arProduct.name}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setSearchParams({})}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
            Exit AR View
          </button>
        </div>
        <p className="mb-3 text-xs text-slate-600 dark:text-slate-400">
          Tap <strong className="text-slate-900 dark:text-white">View in your space</strong> below to launch AR with your camera.
        </p>
        <Suspense
          fallback={
            <div className="flex h-[68vh] min-h-[420px] items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-slate-100 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              Loading AR viewer...
            </div>
          }
        >
          <ModelViewerCard
            item={arProduct}
            className="h-[68vh] min-h-[420px]"
          />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Compact Editorial Hero */}
      <section className="mb-8 flex flex-col gap-5 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 lg:flex-row lg:items-end lg:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="max-w-2xl space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-blue-600 dark:text-blue-400">
            Interactive 3D &amp; WebXR Catalog
          </p>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Preview furniture in your space before you buy.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Inspect every piece in interactive 3D with annotations and camera presets, launch AR via
            QR code on iOS or Android, or arrange multiple items together in the 3D Room Studio.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5 shrink-0">
          <Link
            to="/multi-ar-mobile"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            <Layers className="h-4 w-4" />
            Open 3D Room Studio
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, colors..."
              aria-label="Search products"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400 shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating-desc">Highest Rated</option>
            </select>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      {filteredProducts.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            No matching products
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try clearing your search query or switching to a different category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
              setSortBy('featured');
            }}
            className="mt-4 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((item) => (
            <ProductCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
