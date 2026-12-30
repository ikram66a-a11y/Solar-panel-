import { useEffect, useState } from 'react';
import { Filter, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { pickText } from '../lib/i18n.ts';
import type { BrandDTO, CategoryDTO, Language, ProductDTO } from '../shared/types.ts';

interface CatalogPageProps {
  lang: Language;
  initialCategory?: string;
  initialQuery?: string;
  initialBrand?: string;
  initialSort?: string;
  isBestPanelsPage?: boolean;
  categories: CategoryDTO[];
  brands: BrandDTO[];
  compareSlugs: Set<string>;
  onToggleCompare: (product: ProductDTO) => void;
  onNavigate: (path: string) => void;
}

export function CatalogPage({
  lang,
  initialCategory = 'all',
  initialQuery = '',
  initialBrand = 'all',
  initialSort = 'default',
  isBestPanelsPage = false,
  categories,
  brands,
  compareSlugs,
  onToggleCompare,
  onNavigate,
}: CatalogPageProps) {
  const [category, setCategory] = useState(isBestPanelsPage ? 'solar-panels' : initialCategory);
  const [brand, setBrand] = useState(initialBrand);
  const [technology, setTechnology] = useState('all');
  const [q, setQ] = useState(initialQuery);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [minWatt, setMinWatt] = useState('');
  const [minEfficiency, setMinEfficiency] = useState('');
  const [minWarranty, setMinWarranty] = useState('');
  const [sort, setSort] = useState(isBestPanelsPage ? 'efficiency_desc' : initialSort);
  const [items, setItems] = useState<ProductDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  useEffect(() => {
    setCategory(isBestPanelsPage ? 'solar-panels' : initialCategory);
    setBrand(initialBrand);
    setQ(initialQuery);
    setSort(isBestPanelsPage ? 'efficiency_desc' : initialSort);
  }, [initialCategory, initialBrand, initialQuery, initialSort, isBestPanelsPage]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const sp = new URLSearchParams();
        if (q.trim()) sp.set('q', q.trim());
        if (category && category !== 'all') sp.set('category', category);
        if (brand && brand !== 'all') sp.set('brand', brand);
        if (technology && technology !== 'all') sp.set('technology', technology);
        if (minPrice) sp.set('minPrice', minPrice);
        if (maxPrice) sp.set('maxPrice', maxPrice);
        if (minWatt) sp.set('minWatt', minWatt);
        if (minEfficiency) sp.set('minEfficiency', minEfficiency);
        if (minWarranty) sp.set('minWarranty', minWarranty);
        if (sort && sort !== 'default') sp.set('sort', sort);
        sp.set('limit', '60');

        const res = await fetch(`/api/products?${sp.toString()}`);
        if (!res.ok) throw new Error('Failed to load products');
        const json = await res.json();
        if (!cancelled) {
          setItems(json.items ?? []);
          setTotal(json.total ?? 0);
        }
      } catch {
        if (!cancelled) setError(lang === 'hi' ? 'उत्पाद लोड करने में समस्या हुई।' : 'Could not load products.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [q, category, brand, technology, minPrice, maxPrice, minWatt, minEfficiency, minWarranty, sort, lang]);

  function resetFilters() {
    setBrand('all');
    setTechnology('all');
    setQ('');
    setMinPrice('');
    setMaxPrice('');
    setMinWatt('');
    setMinEfficiency('');
    setMinWarranty('');
    if (!isBestPanelsPage) setCategory('all');
    setSort('default');
  }

  const activeCategoryObj = categories.find((c) => c.slug === category);
  const pageTitle = isBestPanelsPage
    ? lang === 'hi'
      ? 'भारत में बेहतरीन सोलर पैनल (दक्षता एवं कीमत अनुसार)'
      : 'Best Solar Panels in India'
    : activeCategoryObj
      ? pickText(lang, activeCategoryObj.nameHi, activeCategoryObj.nameEn)
      : lang === 'hi'
        ? 'सभी सोलर उत्पाद'
        : 'All Solar Products';

  const filterPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-[#0B2545]">
          {lang === 'hi' ? 'फ़िल्टर' : 'Filters'}
        </h2>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-medium text-[#15803D] hover:underline"
        >
          {lang === 'hi' ? 'रीसेट' : 'Reset'}
        </button>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {lang === 'hi' ? 'खोज शब्द' : 'Search'}
        </label>
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="550W, 3kW, 150Ah..."
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {lang === 'hi' ? 'श्रेणी' : 'Category'}
        </label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
        >
          <option value="all">{lang === 'hi' ? 'सभी श्रेणियां' : 'All Categories'}</option>
          {categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {pickText(lang, c.nameHi, c.nameEn)} ({c.productCount ?? 0})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {lang === 'hi' ? 'ब्रांड' : 'Brand'}
        </label>
        <select
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
        >
          <option value="all">{lang === 'hi' ? 'सभी ब्रांड्स' : 'All Brands'}</option>
          {brands.map((b) => (
            <option key={b.slug} value={b.slug}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {lang === 'hi' ? 'टेक्नोलॉजी' : 'Technology'}
        </label>
        <select
          value={technology}
          onChange={(e) => setTechnology(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
        >
          <option value="all">{lang === 'hi' ? 'सभी' : 'All'}</option>
          <option value="TOPCon">N-Type TOPCon</option>
          <option value="Mono PERC">Mono PERC</option>
          <option value="On-Grid">On-Grid</option>
          <option value="Off-Grid">Off-Grid</option>
          <option value="Hybrid">Hybrid</option>
          <option value="LiFePO4">LiFePO4 Lithium</option>
          <option value="Tubular">Tubular C10</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {lang === 'hi' ? 'कीमत सीमा (₹)' : 'Price Range (₹)'}
        </label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            value={minPrice}
            onChange={(e) => setMinPrice(e.target.value)}
            placeholder="Min"
            className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md tabular-nums"
          />
          <input
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder="Max"
            className="w-full px-2.5 py-2 text-xs border border-slate-300 rounded-md tabular-nums"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {lang === 'hi' ? 'न्यूनतम वाट क्षमता (W)' : 'Min Wattage (W)'}
        </label>
        <input
          type="number"
          min="0"
          value={minWatt}
          onChange={(e) => setMinWatt(e.target.value)}
          placeholder="e.g. 540"
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {lang === 'hi' ? 'न्यूनतम दक्षता (%)' : 'Min Efficiency (%)'}
        </label>
        <input
          type="number"
          min="0"
          max="100"
          step="0.5"
          value={minEfficiency}
          onChange={(e) => setMinEfficiency(e.target.value)}
          placeholder="e.g. 21"
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md tabular-nums"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {lang === 'hi' ? 'न्यूनतम वारंटी (वर्ष)' : 'Min Warranty (Years)'}
        </label>
        <select
          value={minWarranty}
          onChange={(e) => setMinWarranty(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
        >
          <option value="">{lang === 'hi' ? 'कोई भी' : 'Any'}</option>
          <option value="2">2+ Years</option>
          <option value="5">5+ Years</option>
          <option value="12">12+ Years</option>
          <option value="25">25+ Years</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <nav className="text-xs text-slate-500 mb-1.5">
            <button type="button" onClick={() => onNavigate('/')} className="hover:underline">
              {lang === 'hi' ? 'होम' : 'Home'}
            </button>{' '}
            / <span className="text-slate-700">{pageTitle}</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">{pageTitle}</h1>
          {activeCategoryObj && (
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              {pickText(lang, activeCategoryObj.descriptionHi, activeCategoryObj.descriptionEn)}
            </p>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowFiltersMobile((v) => !v)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-300 bg-white rounded-md"
          >
            <Filter className="w-4 h-4" />
            <span>{lang === 'hi' ? 'फ़िल्टर' : 'Filters'}</span>
          </button>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
            className="px-3 py-2 text-xs font-medium border border-slate-300 bg-white rounded-md"
          >
            <option value="default">{lang === 'hi' ? 'क्रम: प्रमुख' : 'Sort: Featured'}</option>
            <option value="price_asc">{lang === 'hi' ? 'कीमत: कम से अधिक' : 'Price: Low to High'}</option>
            <option value="price_desc">{lang === 'hi' ? 'कीमत: अधिक से कम' : 'Price: High to Low'}</option>
            <option value="efficiency_desc">{lang === 'hi' ? 'दक्षता: उच्चतम' : 'Efficiency: High to Low'}</option>
            <option value="watt_desc">{lang === 'hi' ? 'वाट क्षमता: अधिक' : 'Wattage: High to Low'}</option>
            <option value="latest">{lang === 'hi' ? 'नवीनतम' : 'Latest'}</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside className="hidden lg:block lg:col-span-3 bg-white border border-slate-200 rounded-lg p-5 sticky top-20">
          {filterPanel}
        </aside>

        {showFiltersMobile && (
          <div className="fixed inset-0 z-50 lg:hidden bg-slate-900/50 flex justify-end">
            <div className="w-80 max-w-full bg-white h-full p-5 overflow-y-auto shadow-xl">
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={() => setShowFiltersMobile(false)}
                  className="p-1.5 rounded-md hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {filterPanel}
            </div>
          </div>
        )}

        <div className="lg:col-span-9">
          <p className="text-xs text-slate-600 mb-4 tabular-nums">
            {loading
              ? lang === 'hi'
                ? 'उत्पाद खोजे जा रहे हैं...'
                : 'Loading products...'
              : lang === 'hi'
                ? `${total} उत्पाद मिले`
                : `${total} products found`}
          </p>

          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-700 mb-4">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-80 bg-white border border-slate-200 rounded-lg animate-pulse"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-12 text-center">
              <p className="text-base font-semibold text-slate-900">
                {lang === 'hi' ? 'कोई मिलता-जुलता उत्पाद नहीं मिला' : 'No matching products found'}
              </p>
              <p className="text-sm text-slate-500 mt-1">
                {lang === 'hi'
                  ? 'फ़िल्टर हटाकर या अलग खोज शब्द से पुनः प्रयास करें।'
                  : 'Try clearing some filters or searching with a different wattage/brand.'}
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md"
              >
                {lang === 'hi' ? 'सभी फ़िल्टर रीसेट करें' : 'Reset all filters'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {items.map((p) => (
                <ProductCard
                  key={p.slug}
                  product={p}
                  lang={lang}
                  isCompared={compareSlugs.has(p.slug)}
                  onToggleCompare={onToggleCompare}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
