import React, { useState, useEffect, useMemo } from 'react';
import api from '../utils/api';
import Spinner from '../components/Spinner';
import { Save, Search, Check, Plus, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';

const DEFAULT_KITCHEN_STRIPS = [
  {
    id: 'momos',
    label: 'Momos',
    title: 'Steam, Fried & Kurkure',
    caption: 'Hand-folded 10-piece momos—steamed, peri-peri tossed, or ultra-crunchy kurkure.',
    image: '/menu/items/441-chicken-kurkure-momos-10-pcs.jpg',
  },
  {
    id: 'sandwiches',
    label: 'Sandwiches',
    title: 'Grilled & Loaded Clubs',
    caption: 'Bombay masala, chipotle chicken, and melting cheese sandwiches toasted to order.',
    image: '/menu/items/451-chicken-club-sandwich.jpg',
  },
  {
    id: 'meals',
    label: 'Meals',
    title: 'Signature Burger Combos',
    caption: 'Herb Chilli or Classic Chicken burgers paired with salted fries and Minty Mojito.',
    image: '/menu/items/427-chicken-meal.jpg',
  },
  {
    id: 'shakes',
    label: 'Shakes',
    title: 'Thick Shakes & Cold Coffee',
    caption: 'Indulgent Oreo, KitKat, Strawberry shakes, and classic café-style cold coffee.',
    image: '/menu/items/424-oreo-shake.jpg',
  },
  {
    id: 'mocktails',
    label: 'Mocktails',
    title: 'Chilled Craft Coolers',
    caption: 'Minty Mojito, Green Apple, Ocean Breeze, Spicy Guava, and Thirsty Watermelon.',
    image: '/menu/items/417-minty-mojito.jpg',
  },
];

const SECTION_META = {
  disk: {
    title: 'Edit Disk Items',
    subtitle: 'Choose up to 8 signature dishes that appear on the rotating wooden disk.',
  },
  kitchen: {
    title: 'Edit Inside Our Kitchen',
    subtitle: 'Customize the photo strips, titles, captions, and food images in Inside Our Kitchen.',
  },
  categories: {
    title: 'Popular Categories',
    subtitle: 'Select which categories are highlighted in the Browse Menu / Popular Categories section.',
  },
  signatures: {
    title: 'Signature Creations',
    subtitle: 'Choose which products appear in the Signature Creations grid on the homepage.',
  },
};

export default function StorefrontEditor({ section = 'disk' }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [search, setSearch] = useState('');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [diskIds, setDiskIds] = useState([]);
  const [signatureIds, setSignatureIds] = useState([]);
  const [popularCatIds, setPopularCatIds] = useState([]);
  const [kitchenStrips, setKitchenStrips] = useState(DEFAULT_KITCHEN_STRIPS);

  useEffect(() => {
    setSearch('');
  }, [section]);

  useEffect(() => {
    async function loadAll() {
      try {
        const [setRes, prodRes, catRes] = await Promise.all([
          api.get('/settings'),
          api.get('/products'),
          api.get('/categories'),
        ]);
        if (prodRes.success && prodRes.products) setProducts(prodRes.products);
        if (catRes.success && catRes.categories) setCategories(catRes.categories);
        if (setRes.success && setRes.settings) {
          const s = setRes.settings;
          setDiskIds((s.diskProductIds || []).map(Number));
          setSignatureIds((s.signatureProductIds || []).map(Number));
          setPopularCatIds((s.popularCategoryIds || []).map(Number));
          if (Array.isArray(s.kitchenStrips) && s.kitchenStrips.length > 0) {
            setKitchenStrips(s.kitchenStrips);
          }
        }
      } catch (err) {
        console.error('Failed to load storefront settings:', err);
      } finally {
        setLoading(false);
      }
    }
    loadAll();

    async function refreshCatalog() {
      try {
        const [prodRes, catRes] = await Promise.all([api.get('/products'), api.get('/categories')]);
        if (prodRes.success && prodRes.products) setProducts(prodRes.products);
        if (catRes.success && catRes.categories) setCategories(catRes.categories);
      } catch (err) {
        console.warn('Catalog refresh error:', err);
      }
    }
    const interval = setInterval(refreshCatalog, 15000);
    const onFocus = () => refreshCatalog();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const showToast = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let payload = {};
      if (section === 'disk') payload = { diskProductIds: diskIds };
      if (section === 'kitchen') payload = { kitchenStrips };
      if (section === 'categories') payload = { popularCategoryIds: popularCatIds };
      if (section === 'signatures') payload = { signatureProductIds: signatureIds };

      const res = await api.put('/settings', payload);
      if (res.success) {
        showToast('success', 'Storefront section saved!');
      } else {
        showToast('error', res.message || 'Failed to save changes.');
      }
    } catch (err) {
      console.error('Error saving storefront section:', err);
      showToast('error', 'Failed to connect to backend.');
    } finally {
      setSaving(false);
    }
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.category?.name && p.category.name.toLowerCase().includes(q))
    );
  }, [products, search]);

  const toggleProductId = (id, list, setList, maxCount = null) => {
    const numId = Number(id);
    if (list.includes(numId)) {
      setList(list.filter((item) => item !== numId));
    } else {
      if (maxCount && list.length >= maxCount) {
        showToast('error', `Maximum ${maxCount} items allowed.`);
        return;
      }
      setList([...list, numId]);
    }
  };

  const toggleCategoryId = (id) => {
    const numId = Number(id);
    if (popularCatIds.includes(numId)) {
      setPopularCatIds(popularCatIds.filter((c) => c !== numId));
    } else {
      setPopularCatIds([...popularCatIds, numId]);
    }
  };

  const updateStrip = (idx, field, value) => {
    setKitchenStrips((prev) =>
      prev.map((strip, i) => (i === idx ? { ...strip, [field]: value } : strip))
    );
  };

  const addStrip = () => {
    setKitchenStrips((prev) => [
      ...prev,
      {
        id: `strip-${Date.now()}`,
        label: 'New Dish',
        title: 'Fresh From Kitchen',
        caption: 'Handcrafted fresh to order.',
        image: products[0]?.image || '/menu/meals.jpg',
      },
    ]);
  };

  const removeStrip = (idx) => {
    if (kitchenStrips.length <= 1) return;
    setKitchenStrips((prev) => prev.filter((_, i) => i !== idx));
  };

  if (loading) return <Spinner fullPage />;

  const meta = SECTION_META[section] || SECTION_META.disk;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl border border-primary/10 p-6 shadow-sm">
        <div>
          <h2 className="font-serif text-2xl font-bold text-adminDark">{meta.title}</h2>
          <p className="text-xs text-adminDark/60 mt-1">{meta.subtitle}</p>
        </div>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-2xl bg-adminDark text-background text-xs font-bold uppercase tracking-wider hover:bg-primary hover:text-adminDark transition-colors disabled:opacity-50 shrink-0"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2 p-4 rounded-2xl text-xs font-semibold border ${
            toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-red-50 text-red-700 border-red-200'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* 1. DISK ITEMS OR SIGNATURE CREATIONS */}
      {(section === 'disk' || section === 'signatures') && (
        <div className="bg-white rounded-3xl border border-primary/10 p-6 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <input
                type="text"
                placeholder="Search products or categories..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-10 pl-10 pr-4 rounded-2xl border border-primary/20 bg-background text-sm focus:border-primary focus:outline-none"
              />
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-adminDark/35" />
            </div>

            <div className="text-xs font-bold text-adminDark/70 bg-primary/10 px-4 py-2 rounded-full">
              {section === 'disk'
                ? `${diskIds.length} / 8 Disk Items Selected`
                : `${signatureIds.length} Signature Items Selected`}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[560px] overflow-y-auto pr-1">
            {filteredProducts.map((prod) => {
              const activeList = section === 'disk' ? diskIds : signatureIds;
              const setter = section === 'disk' ? setDiskIds : setSignatureIds;
              const maxLimit = section === 'disk' ? 8 : null;
              const isSelected = activeList.includes(Number(prod.id));

              return (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => toggleProductId(prod.id, activeList, setter, maxLimit)}
                  className={`flex items-center gap-3 p-3 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-primary/10 bg-background hover:border-primary/30'
                  }`}
                >
                  <img
                    src={prod.image || '/menu/meals.jpg'}
                    alt={prod.name}
                    className="h-12 w-12 rounded-xl object-cover shrink-0 bg-adminDark/5"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-adminDark truncate">{prod.name}</p>
                    <p className="text-[11px] text-adminDark/55 truncate">
                      {prod.category?.name} · ₹{Number(prod.price).toFixed(0)}
                    </p>
                  </div>
                  <div
                    className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? 'bg-adminDark border-adminDark text-primary'
                        : 'border-adminDark/20 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. POPULAR CATEGORIES */}
      {section === 'categories' && (
        <div className="bg-white rounded-3xl border border-primary/10 p-6 shadow-sm space-y-4">
          <div className="text-xs font-bold text-adminDark/70">
            Selected: {popularCatIds.length} categories
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((cat) => {
              const isSelected = popularCatIds.includes(Number(cat.id));
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => toggleCategoryId(cat.id)}
                  className={`flex items-center gap-3.5 p-3.5 rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'border-primary bg-primary/10 shadow-sm'
                      : 'border-primary/10 bg-background hover:border-primary/30'
                  }`}
                >
                  <img
                    src={cat.image || '/menu/meals.jpg'}
                    alt={cat.name}
                    className="h-14 w-14 rounded-xl object-cover shrink-0 bg-adminDark/5"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-adminDark truncate">{cat.name}</p>
                    <p className="text-[11px] text-adminDark/50">
                      {isSelected ? 'Shown in Popular Categories' : 'Click to feature'}
                    </p>
                  </div>
                  <div
                    className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 border ${
                      isSelected
                        ? 'bg-adminDark border-adminDark text-primary'
                        : 'border-adminDark/20 bg-white'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. INSIDE OUR KITCHEN STRIPS */}
      {section === 'kitchen' && (
        <div className="space-y-4">
          {kitchenStrips.map((strip, idx) => (
            <div
              key={strip.id || idx}
              className="bg-white rounded-3xl border border-primary/10 p-5 shadow-sm grid grid-cols-1 md:grid-cols-12 gap-5 items-center"
            >
              <div className="md:col-span-3">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-adminDark/5 border border-primary/10">
                  <img
                    src={strip.image || '/menu/meals.jpg'}
                    alt={strip.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>

              <div className="md:col-span-9 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary">
                    Strip #{idx + 1}
                  </span>
                  {kitchenStrips.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeStrip(idx)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-adminDark/50">
                      Tab Label
                    </label>
                    <input
                      type="text"
                      value={strip.label}
                      onChange={(e) => updateStrip(idx, 'label', e.target.value)}
                      className="mt-1 w-full h-10 px-3 rounded-xl border border-primary/20 bg-background text-sm focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-adminDark/50">
                      Heading Title
                    </label>
                    <input
                      type="text"
                      value={strip.title}
                      onChange={(e) => updateStrip(idx, 'title', e.target.value)}
                      className="mt-1 w-full h-10 px-3 rounded-xl border border-primary/20 bg-background text-sm focus:border-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-adminDark/50">
                    Caption
                  </label>
                  <input
                    type="text"
                    value={strip.caption}
                    onChange={(e) => updateStrip(idx, 'caption', e.target.value)}
                    className="mt-1 w-full h-10 px-3 rounded-xl border border-primary/20 bg-background text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-adminDark/50">
                      Image URL
                    </label>
                    <input
                      type="text"
                      value={strip.image}
                      onChange={(e) => updateStrip(idx, 'image', e.target.value)}
                      className="mt-1 w-full h-10 px-3 rounded-xl border border-primary/20 bg-background text-xs focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-adminDark/50">
                      Or Pick From Menu Item
                    </label>
                    <select
                      value=""
                      onChange={(e) => {
                        if (e.target.value) updateStrip(idx, 'image', e.target.value);
                      }}
                      className="mt-1 w-full h-10 px-3 rounded-xl border border-primary/20 bg-background text-xs focus:border-primary focus:outline-none"
                    >
                      <option value="">-- Select a product image --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.image || ''}>
                          {p.name} ({p.category?.name})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addStrip}
            className="inline-flex items-center gap-2 rounded-2xl border border-dashed border-primary/40 px-5 py-3 text-xs font-bold text-adminDark hover:bg-primary/10 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Kitchen Strip
          </button>
        </div>
      )}

      {/* Sticky Bottom Save Bar */}
      <div className="sticky bottom-4 z-20 flex items-center justify-between gap-4 bg-white/95 backdrop-blur-md border border-primary/20 rounded-2xl p-4 shadow-lg">
        <span className="text-xs font-semibold text-adminDark/70">
          {meta.title} — save to publish changes to the customer site
        </span>
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 h-10 px-6 rounded-xl bg-adminDark text-background text-xs font-bold uppercase tracking-wider hover:bg-primary hover:text-adminDark transition-colors disabled:opacity-50 shrink-0"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </div>
  );
}
