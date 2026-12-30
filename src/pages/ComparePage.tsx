import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Plus, X } from 'lucide-react';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { formatInr, getPriceTypeLabel, isExternalHttpUrl, pickText } from '../lib/i18n.ts';
import { applySeo } from '../lib/seo.ts';
import { getSpecFieldsForCategory } from '../shared/specs.ts';
import type { ComparisonDTO, Language, ProductDTO } from '../shared/types.ts';

interface ComparePageProps {
  lang: Language;
  compareSlug?: string | null;
  querySlugs: string[];
  allProducts: ProductDTO[];
  curatedComparisons: ComparisonDTO[];
  onNavigate: (path: string) => void;
  onSyncCompareItems: (items: ProductDTO[]) => void;
  onOpenLead: (leadType: 'dealer_price' | 'installation_quote', product?: ProductDTO) => void;
}

export function ComparePage({
  lang,
  compareSlug,
  querySlugs,
  allProducts,
  curatedComparisons,
  onNavigate,
  onSyncCompareItems,
  onOpenLead,
}: ComparePageProps) {
  const [selectedProducts, setSelectedProducts] = useState<ProductDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pickerValue, setPickerValue] = useState('');
  const [pageHeading, setPageHeading] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        if (compareSlug) {
          const res = await fetch(`/api/comparisons/${encodeURIComponent(compareSlug)}`);
          if (res.ok) {
            const json = await res.json();
            const items: ProductDTO[] = json.comparison?.products ?? [];
            if (!cancelled) {
              setSelectedProducts(items);
              setPageHeading(
                pickText(lang, json.comparison?.titleHi, json.comparison?.titleEn),
              );
              onSyncCompareItems(items);
              applySeo({
                title: `${json.comparison?.titleEn} | SolarCompare India`,
                description: (json.comparison?.descriptionEn || '').slice(0, 160),
                canonicalPath: `/compare/${compareSlug}/`,
              });
            }
            return;
          }
        }

        const slugsToLoad =
          querySlugs.length > 0
            ? querySlugs
            : ['waaree-bi-55-550w-bifacial', 'adani-shine-580w-topcon-bifacial', 'vikram-solar-hypersol-600w-topcon'];

        const res = await fetch(
          `/api/compare?slugs=${encodeURIComponent(slugsToLoad.join(','))}`,
        );
        if (res.ok) {
          const json = await res.json();
          const items: ProductDTO[] = json.products ?? [];
          if (!cancelled) {
            setSelectedProducts(items);
            setPageHeading('');
            onSyncCompareItems(items);
            applySeo({
              title:
                items.length >= 2
                  ? `${items.map((p) => p.brandName).join(' vs ')} | SolarCompare India`
                  : 'Compare Solar Products Side by Side | SolarCompare India',
              description:
                'Compare 2 to 4 solar panels, inverters, or batteries side by side using datasheet specifications and indicative Indian prices.',
              canonicalPath: '/compare/',
            });
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [compareSlug, querySlugs.join(','), lang]);

  function updateSlugsUrl(nextItems: ProductDTO[]) {
    setSelectedProducts(nextItems);
    onSyncCompareItems(nextItems);
    const qs = nextItems.map((p) => p.slug).join(',');
    const nextUrl = qs ? `/compare/?slugs=${qs}` : '/compare/';
    window.history.replaceState({}, '', nextUrl);
  }

  function handleAddProduct(slug: string) {
    if (!slug || selectedProducts.length >= 4) return;
    if (selectedProducts.some((p) => p.slug === slug)) return;
    const found = allProducts.find((p) => p.slug === slug);
    if (!found) return;
    updateSlugsUrl([...selectedProducts, found]);
    setPickerValue('');
  }

  function handleRemoveProduct(slug: string) {
    updateSlugsUrl(selectedProducts.filter((p) => p.slug !== slug));
  }

  function handleCopyLink() {
    const shareUrl = `${window.location.origin}/compare/?slugs=${selectedProducts
      .map((p) => p.slug)
      .join(',')}`;
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  // Merge specification field definitions from selected products' categories
  const specRows = useMemo(() => {
    const seen = new Set<string>();
    const defs: Array<{ key: string; labelHi: string; labelEn: string; unit?: string }> = [];
    for (const p of selectedProducts) {
      for (const f of getSpecFieldsForCategory(p.categorySlug)) {
        if (!seen.has(f.key)) {
          seen.add(f.key);
          defs.push(f);
        }
      }
    }
    return defs.map((def) => {
      const vals = selectedProducts.map((p) => {
        const raw = p.specs?.[def.key];
        if (raw === null || raw === undefined || String(raw).trim() === '') return null;
        const s = String(raw);
        return def.unit && !s.includes(def.unit) ? `${s} ${def.unit}` : s;
      });
      const distinct = new Set(vals.map((v) => v ?? '__missing__'));
      const isDifferent = selectedProducts.length > 1 && distinct.size > 1;
      return { ...def, vals, isDifferent };
    });
  }, [selectedProducts]);

  const visibleRows = onlyDiff ? specRows.filter((r) => r.isDifferent) : specRows;
  const availableToAdd = allProducts.filter(
    (p) => !selectedProducts.some((s) => s.slug === p.slug),
  );

  const priceDistinct =
    selectedProducts.length > 1 &&
    new Set(selectedProducts.map((p) => p.priceInr ?? -1)).size > 1;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <nav className="text-xs text-slate-500 mb-1.5">
            <button type="button" onClick={() => onNavigate('/')} className="hover:underline">
              {lang === 'hi' ? 'होम' : 'Home'}
            </button>{' '}
            / <span className="text-slate-700">{lang === 'hi' ? 'तुलना' : 'Compare'}</span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">
            {pageHeading ||
              (lang === 'hi'
                ? 'सोलर उत्पाद तुलना इंजन (2–4 उत्पाद)'
                : 'Solar Product Comparison Engine')}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {lang === 'hi'
              ? 'कीमत, दक्षता, वाट क्षमता, वोल्टेज, वज़न और वारंटी का सीधा अंतर देखें।'
              : 'Compare actual database specifications side by side with automatic difference highlighting.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setOnlyDiff((v) => !v)}
            className={`px-3 py-2 text-xs font-semibold rounded-md border transition-colors ${
              onlyDiff
                ? 'bg-[#0B2545] text-white border-[#0B2545]'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
            }`}
          >
            {lang === 'hi' ? 'केवल अंतर दिखाएं' : 'Show differences only'}
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>
              {copied
                ? lang === 'hi'
                  ? 'लिंक कॉपी हुआ'
                  : 'Link copied'
                : lang === 'hi'
                  ? 'शेयर लिंक कॉपी करें'
                  : 'Copy share link'}
            </span>
          </button>
        </div>
      </div>

      {/* Curated Comparison Quick Switch */}
      {curatedComparisons.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="text-xs font-medium text-slate-500 shrink-0">
            {lang === 'hi' ? 'लोकप्रिय तुलना:' : 'Popular:'}
          </span>
          {curatedComparisons.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => onNavigate(`/compare/${c.slug}/`)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 transition-colors ${
                compareSlug === c.slug
                  ? 'bg-[#0B2545] text-white border-[#0B2545]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#0B2545]'
              }`}
            >
              {pickText(lang, c.titleHi, c.titleEn)}
            </button>
          ))}
        </div>
      )}

      {/* Main Comparison Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {loading ? (
          <div className="h-96 animate-pulse bg-slate-50" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-[#F8FAFC] align-top">
                  <th className="w-52 p-4 text-left text-xs font-bold text-slate-600 sticky left-0 bg-[#F8FAFC] z-10 border-r border-slate-200">
                    {lang === 'hi' ? 'तुलना मानदंड' : 'Specification'}
                  </th>
                  {selectedProducts.map((p) => (
                    <th
                      key={p.slug}
                      className="p-4 text-left border-r border-slate-100 last:border-r-0 min-w-[210px] align-top"
                    >
                      <div className="flex justify-end mb-2">
                        <button
                          type="button"
                          onClick={() => handleRemoveProduct(p.slug)}
                          aria-label={`Remove ${p.nameEn}`}
                          className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/${p.categorySlug}/${p.slug}/`)}
                        className="block w-full text-left group"
                      >
                        <div className="aspect-[4/3] w-full rounded bg-white border border-slate-100 overflow-hidden mb-3">
                          <ProductVisual
                            src={p.imageUrl}
                            alt={p.nameEn}
                            categorySlug={p.categorySlug}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 font-medium">{p.brandName}</p>
                        <p className="text-sm font-bold text-[#0B2545] group-hover:underline line-clamp-2 mt-0.5">
                          {pickText(lang, p.nameHi, p.nameEn)}
                        </p>
                      </button>
                    </th>
                  ))}

                  {selectedProducts.length < 4 && (
                    <th className="p-4 min-w-[200px] align-middle bg-slate-50/70">
                      <div className="border border-dashed border-slate-300 rounded-md p-4 text-center space-y-2.5">
                        <Plus className="w-5 h-5 text-slate-400 mx-auto" />
                        <p className="text-xs font-medium text-slate-600">
                          {lang === 'hi' ? 'उत्पाद जोड़ें (अधिकतम 4)' : 'Add product (max 4)'}
                        </p>
                        <select
                          value={pickerValue}
                          onChange={(e) => handleAddProduct(e.target.value)}
                          className="w-full px-2 py-2 text-xs border border-slate-300 rounded bg-white text-slate-800"
                        >
                          <option value="">
                            {lang === 'hi' ? 'उत्पाद चुनें...' : 'Select product...'}
                          </option>
                          {availableToAdd.map((item) => (
                            <option key={item.slug} value={item.slug}>
                              {item.brandName} — {item.nameEn}
                            </option>
                          ))}
                        </select>
                      </div>
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-200 tabular-nums">
                {/* Base rows */}
                <tr className={priceDistinct ? 'bg-amber-50/60' : 'bg-white'}>
                  <th className="p-3.5 px-4 text-left font-semibold text-slate-700 sticky left-0 bg-inherit border-r border-slate-200">
                    {lang === 'hi' ? 'कीमत (₹)' : 'Price (₹)'}
                  </th>
                  {selectedProducts.map((p) => (
                    <td key={p.slug} className="p-3.5 px-4 border-r border-slate-100">
                      <p className="text-base font-bold text-[#0B2545]">
                        {formatInr(p.priceInr, lang)}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {getPriceTypeLabel(p.priceType, lang)}
                      </p>
                    </td>
                  ))}
                  {selectedProducts.length < 4 && <td />}
                </tr>

                <tr className="bg-[#F8FAFC]">
                  <th className="p-3.5 px-4 text-left font-medium text-slate-700 sticky left-0 bg-[#F8FAFC] border-r border-slate-200">
                    {lang === 'hi' ? 'मॉडल नंबर' : 'Model Number'}
                  </th>
                  {selectedProducts.map((p) => (
                    <td key={p.slug} className="p-3.5 px-4 text-slate-800 border-r border-slate-100 text-xs">
                      {p.modelNumber}
                    </td>
                  ))}
                  {selectedProducts.length < 4 && <td />}
                </tr>

                <tr className="bg-white">
                  <th className="p-3.5 px-4 text-left font-medium text-slate-700 sticky left-0 bg-white border-r border-slate-200">
                    {lang === 'hi' ? 'ग्राहक रेटिंग' : 'Rating'}
                  </th>
                  {selectedProducts.map((p) => (
                    <td key={p.slug} className="p-3.5 px-4 border-r border-slate-100 text-xs">
                      {p.rating !== null && p.reviewCount > 0
                        ? `${p.rating.toFixed(1)} / 5 (${p.reviewCount})`
                        : lang === 'hi'
                          ? 'अभी उपलब्ध नहीं'
                          : 'No verified reviews'}
                    </td>
                  ))}
                  {selectedProducts.length < 4 && <td />}
                </tr>

                {/* Dynamic Spec Rows */}
                {visibleRows.map((row, idx) => (
                  <tr
                    key={row.key}
                    className={
                      row.isDifferent
                        ? 'bg-amber-50/60'
                        : idx % 2 === 0
                          ? 'bg-[#F8FAFC]'
                          : 'bg-white'
                    }
                  >
                    <th className="p-3.5 px-4 text-left font-medium text-slate-700 sticky left-0 bg-inherit border-r border-slate-200">
                      <span>{lang === 'hi' ? row.labelHi : row.labelEn}</span>
                      {row.isDifferent && (
                        <span className="block text-[10px] font-semibold text-amber-800 mt-0.5">
                          {lang === 'hi' ? 'अंतर है' : 'Differs'}
                        </span>
                      )}
                    </th>
                    {row.vals.map((val, i) => (
                      <td
                        key={`${row.key}-${i}`}
                        className={`p-3.5 px-4 border-r border-slate-100 ${
                          row.isDifferent ? 'font-semibold text-slate-900' : 'text-slate-700'
                        }`}
                      >
                        {val ?? (
                          <span className="text-slate-400 italic text-xs font-normal">
                            {lang === 'hi' ? 'उपलब्ध नहीं' : 'Not available'}
                          </span>
                        )}
                      </td>
                    ))}
                    {selectedProducts.length < 4 && <td />}
                  </tr>
                ))}

                {/* Action Row */}
                <tr className="bg-white">
                  <th className="p-4 text-left font-semibold text-slate-700 sticky left-0 bg-white border-r border-slate-200">
                    {lang === 'hi' ? 'खरीद / पूछताछ' : 'Actions'}
                  </th>
                  {selectedProducts.map((p) => (
                    <td key={p.slug} className="p-4 border-r border-slate-100 space-y-2">
                      {isExternalHttpUrl(p.amazonUrl) && (
                        <a
                          href={p.amazonUrl!}
                          target="_blank"
                          rel="noopener noreferrer sponsored nofollow"
                          className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded"
                        >
                          Amazon <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {isExternalHttpUrl(p.flipkartUrl) && (
                        <a
                          href={p.flipkartUrl!}
                          target="_blank"
                          rel="noopener noreferrer sponsored nofollow"
                          className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B2545] hover:bg-[#133B6B] rounded"
                        >
                          Flipkart <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenLead('dealer_price', p)}
                        className="w-full px-3 py-1.5 text-xs font-semibold text-[#0B2545] bg-slate-100 hover:bg-slate-200 rounded"
                      >
                        {lang === 'hi' ? 'डीलर कीमत' : 'Dealer Price'}
                      </button>
                    </td>
                  ))}
                  {selectedProducts.length < 4 && <td />}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">
        {lang === 'hi'
          ? 'हल्के पीले रंग में चिह्नित पंक्तियां चयनित उत्पादों के बीच तकनीकी अंतर दर्शाती हैं।'
          : 'Rows shaded in warm amber highlight specifications that differ across the selected products.'}
      </p>
    </div>
  );
}
