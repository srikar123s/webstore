import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Save, Loader2, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { productItems as fallbackCatalog } from '../../shared/products';
import { fetchProducts, updateProduct } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import BackendNotice from '../components/BackendNotice';

export default function AdminPage() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState(fallbackCatalog);
  const [drafts, setDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [savedId, setSavedId] = useState(null);

  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((data) => {
        if (active && Array.isArray(data?.items)) {
          setItems(data.items);
          const nextDrafts = {};
          data.items.forEach((item) => {
            nextDrafts[item.id] = {
              name: item.name,
              price: String(item.price),
              description: item.description,
              inStock: item.inStock !== false,
            };
          });
          setDrafts(nextDrafts);
        }
      })
      .catch(() => {
        const nextDrafts = {};
        fallbackCatalog.forEach((item) => {
          nextDrafts[item.id] = {
            name: item.name,
            price: String(item.price),
            description: item.description,
            inStock: true,
          };
        });
        if (active) setDrafts(nextDrafts);
      });
    return () => {
      active = false;
    };
  }, []);

  const updateDraft = (id, field, value) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || {}), [field]: value },
    }));
  };

  const handleSave = async (id) => {
    const draft = drafts[id];
    if (!draft) return;
    setSavingId(id);
    setSavedId(null);
    try {
      const res = await updateProduct(id, {
        name: draft.name,
        price: Number(draft.price),
        description: draft.description,
        inStock: draft.inStock,
      });
      setItems((prev) => prev.map((item) => (item.id === id ? res.item : item)));
      setSavedId(id);
      showToast(`Saved changes to ${res.item.name}`, 'success');
      setTimeout(() => setSavedId(null), 2000);
    } catch (err) {
      showToast(err.message || 'Could not update product', 'error');
    } finally {
      setSavingId(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-900 dark:text-white">
          Admin access required
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Only authorized store administrators can edit catalog products and prices.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <Link
            to="/profile"
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Back to Profile
          </Link>
          <Link
            to="/"
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Browse Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/profile"
            className="mb-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Profile
          </Link>
          <h1 className="flex items-center gap-2 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            Catalog Admin
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Update product names, prices, descriptions, and availability. Changes persist via the serverless API.
          </p>
        </div>
      </div>

      <BackendNotice context="catalog admin updates" />

      <div className="space-y-4">
        {items.map((item) => {
          const draft = drafts[item.id] || {
            name: item.name,
            price: String(item.price),
            description: item.description,
            inStock: item.inStock !== false,
          };
          const isSaving = savingId === item.id;
          const isSaved = savedId === item.id;

          return (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-col gap-4 sm:flex-row">
                <img
                  src={item.imageSrc}
                  alt={item.name}
                  className="h-20 w-20 shrink-0 rounded-xl bg-slate-100 object-contain p-2 dark:bg-slate-800"
                />
                <div className="flex-1 grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-6">
                    <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                      Name
                    </label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => updateDraft(item.id, 'name', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                      Price (INR)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={draft.price}
                      onChange={(e) => updateDraft(item.id, 'price', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                  <div className="sm:col-span-3 flex items-end">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200 w-full justify-center">
                      <input
                        type="checkbox"
                        checked={draft.inStock}
                        onChange={(e) => updateDraft(item.id, 'inStock', e.target.checked)}
                        className="accent-blue-600"
                      />
                      In Stock
                    </label>
                  </div>
                  <div className="sm:col-span-12">
                    <label className="mb-1 block text-xs font-medium text-slate-500 dark:text-slate-400">
                      Description
                    </label>
                    <textarea
                      rows={2}
                      value={draft.description}
                      onChange={(e) => updateDraft(item.id, 'description', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  ID #{item.id} · {item.category} · {item.iOSSrc ? 'GLB + USDZ' : 'GLB only'}
                </span>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => handleSave(item.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors"
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isSaved ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {isSaving ? 'Saving...' : isSaved ? 'Saved' : 'Save Changes'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
