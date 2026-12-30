import { useState } from 'react';
import {
  ArrowRight,
  Calculator,
  ChevronRight,
  GitCompareArrows,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { formatDate, formatInr, pickText, T } from '../lib/i18n.ts';
import type {
  ArticleDTO,
  BrandDTO,
  CategoryDTO,
  ComparisonDTO,
  Language,
  ProductDTO,
} from '../shared/types.ts';

interface HomePageProps {
  lang: Language;
  featuredProducts: ProductDTO[];
  latestProducts: ProductDTO[];
  bestPanels: ProductDTO[];
  bestInverters: ProductDTO[];
  batteries: ProductDTO[];
  popularComparisons: ComparisonDTO[];
  articles: ArticleDTO[];
  brands: BrandDTO[];
  categories: CategoryDTO[];
  compareSlugs: Set<string>;
  onToggleCompare: (product: ProductDTO) => void;
  onNavigate: (path: string) => void;
  onOpenQuote: (productName?: string) => void;
}

const HERO_IMAGE = '/src/assets/images/hero_rooftop_solar_1798589151696.jpg';

export function HomePage({
  lang,
  featuredProducts,
  latestProducts,
  bestPanels,
  bestInverters,
  batteries,
  popularComparisons,
  articles,
  brands,
  categories,
  compareSlugs,
  onToggleCompare,
  onNavigate,
  onOpenQuote,
}: HomePageProps) {
  const t = T[lang];
  const [monthlyBill, setMonthlyBill] = useState(3500);
  const tariff = 7.5; // ₹/unit indicative average
  const estimatedUnitsPerMonth = monthlyBill / tariff;
  const recommendedKw = Math.max(1, Math.round((estimatedUnitsPerMonth / 120) * 2) / 2);
  const estPanels550w = Math.ceil((recommendedKw * 1000) / 550);
  const estSystemCost = recommendedKw <= 3 ? recommendedKw * 62000 : recommendedKw * 56000;
  const estSubsidy = recommendedKw >= 3 ? 78000 : recommendedKw >= 2 ? 60000 : 30000;

  return (
    <div className="space-y-12">
      {/* Split Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-semibold text-[#15803D] mb-2">
              {lang === 'hi'
                ? 'भारत का सोलर उत्पाद जानकारी एवं तुलना पोर्टल'
                : 'Independent Solar Research for India'}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#0B2545] leading-tight tracking-tight [text-wrap:balance]">
              {lang === 'hi'
                ? 'सही सोलर पैनल, इन्वर्टर और बैटरी की सीधी तुलना करें'
                : 'Compare Solar Panels, Inverters & Batteries Built for India'}
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-xl">
              {lang === 'hi'
                ? 'आधिकारिक डेटाशीट स्पेसिफिकेशन, अनुमानित भारतीय कीमत (₹), 2–4 उत्पादों का साइड-बाय-साइड अंतर, और निष्पक्ष खरीदारी गाइड एक ही जगह।'
                : 'Inspect datasheet-aligned specifications, indicative Indian pricing (₹), side-by-side 2–4 product comparisons, and transparent ROI calculators.'}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/compare/550w-vs-580w-vs-600w-solar-panel/')}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <GitCompareArrows className="w-4 h-4" />
                <span>{lang === 'hi' ? '550W vs 580W vs 600W तुलना' : 'Compare 550W vs 580W vs 600W'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/calculators/')}
                className="px-5 py-2.5 text-sm font-semibold text-[#0B2545] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <Calculator className="w-4 h-4" />
                <span>{lang === 'hi' ? 'सोलर कैलकुलेटर' : 'Solar Calculator'}</span>
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600 tabular-nums">
              <span>{categories.length} {lang === 'hi' ? 'श्रेणियां' : 'Categories'}</span>
              <span aria-hidden="true">·</span>
              <span>{brands.length}+ {lang === 'hi' ? 'भारतीय ब्रांड्स' : 'Indian Brands'}</span>
              <span aria-hidden="true">·</span>
              <span>{lang === 'hi' ? 'कोई नकली समीक्षा नहीं' : 'Zero Fake Reviews'}</span>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-lg overflow-hidden border border-slate-200 min-h-[260px] lg:min-h-[380px] bg-slate-100">
            <ProductVisual
              src={HERO_IMAGE}
              alt="Modern residential rooftop solar installation in India"
              categorySlug="solar-systems"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>
      </section>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-14">
        {/* 1. Featured Solar Products */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#0B2545]">{t.featuredTitle}</h2>
              <p className="text-xs text-slate-500 mt-1">{t.priceDisclaimer}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/catalog/')}
              className="text-sm font-semibold text-[#15803D] hover:text-[#166534] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              {t.viewAll}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredProducts.slice(0, 8).map((p) => (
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
        </section>

        {/* 2. Popular Solar Comparisons */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#0B2545]">
              {t.popularComparisonsTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/compare/')}
              className="text-sm font-semibold text-[#15803D] hover:text-[#166534] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              {t.viewAll}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {popularComparisons.slice(0, 4).map((cmp) => (
              <article
                key={cmp.slug}
                className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col hover:shadow-md transition-shadow"
              >
                <div className="grid grid-cols-3 gap-2 mb-4">
                  {(cmp.products ?? []).slice(0, 3).map((prod) => (
                    <div
                      key={prod.slug}
                      className="border border-slate-100 rounded-md p-2 bg-[#F8FAFC] text-center"
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden rounded mb-1.5 bg-white">
                        <ProductVisual
                          src={prod.imageUrl}
                          alt={prod.nameEn}
                          categorySlug={prod.categorySlug}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-slate-800 line-clamp-1">
                        {prod.brandName}
                      </p>
                      <p className="text-[11px] text-slate-500 tabular-nums">
                        {formatInr(prod.priceInr, lang)}
                      </p>
                    </div>
                  ))}
                </div>
                <h3 className="text-base font-semibold text-[#0B2545]">
                  {pickText(lang, cmp.titleHi, cmp.titleEn)}
                </h3>
                <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                  {pickText(lang, cmp.descriptionHi, cmp.descriptionEn)}
                </p>
                <div className="mt-auto pt-4">
                  <button
                    type="button"
                    onClick={() => onNavigate(`/compare/${cmp.slug}/`)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D] hover:text-[#166534]"
                  >
                    <span>{lang === 'hi' ? 'साइड-बाय-साइड तुलना देखें' : 'View side-by-side comparison'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 3. Best Solar Panels & 4. Best Solar Inverters */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <div className="flex items-end justify-between mb-4">
              <h2 className="text-xl font-bold text-[#0B2545]">{t.bestPanelsTitle}</h2>
              <button
                type="button"
                onClick={() => onNavigate('/best-solar-panels-in-india/')}
                className="text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap"
              >
                {t.viewAll}
              </button>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
              {bestPanels.slice(0, 4).map((p) => (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => onNavigate(`/${p.categorySlug}/${p.slug}/`)}
                  className="w-full p-4 flex items-center gap-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="w-20 h-16 rounded overflow-hidden bg-slate-100 shrink-0">
                    <ProductVisual
                      src={p.imageUrl}
                      alt={p.nameEn}
                      categorySlug={p.categorySlug}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-500">{p.brandName}</p>
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {pickText(lang, p.nameHi, p.nameEn)}
                    </p>
                    <p className="text-xs text-slate-600 tabular-nums mt-0.5">
                      {p.wattageNumeric ?? '—'}W · {p.efficiencyNumeric ?? '—'}% Eff. · {p.technologyTag ?? 'PV'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#0B2545] tabular-nums">
                      {formatInr(p.priceInr, lang)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {lang === 'hi' ? 'अनुमानित' : 'Est.'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-end justify-between mb-4">
              <h2 className="text-xl font-bold text-[#0B2545]">{t.bestInvertersTitle}</h2>
              <button
                type="button"
                onClick={() => onNavigate('/solar-inverters/')}
                className="text-xs font-semibold text-[#15803D] hover:underline whitespace-nowrap"
              >
                {t.viewAll}
              </button>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
              {bestInverters.slice(0, 4).map((p) => (
                <button
                  key={p.slug}
                  type="button"
                  onClick={() => onNavigate(`/${p.categorySlug}/${p.slug}/`)}
                  className="w-full p-4 flex items-center gap-4 text-left hover:bg-slate-50 transition-colors"
                >
                  <div className="w-20 h-16 rounded overflow-hidden bg-slate-100 shrink-0">
                    <ProductVisual
                      src={p.imageUrl}
                      alt={p.nameEn}
                      categorySlug={p.categorySlug}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-slate-500">{p.brandName}</p>
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {pickText(lang, p.nameHi, p.nameEn)}
                    </p>
                    <p className="text-xs text-slate-600 tabular-nums mt-0.5">
                      {p.specs?.['rated_capacity'] ?? '—'} · {p.technologyTag ?? 'MPPT'} · {p.efficiencyNumeric ?? '—'}%
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-[#0B2545] tabular-nums">
                      {formatInr(p.priceInr, lang)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {lang === 'hi' ? 'अनुमानित' : 'Est.'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Solar Battery Comparison Table */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#0B2545]">
              {t.batteryComparisonTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/compare/exide-150ah-vs-luminous-200ah-vs-lifepo4/')}
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              {lang === 'hi' ? 'विस्तृत तुलना खोलें →' : 'Open full comparison →'}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F4F6F9] text-slate-600 text-xs">
                <tr>
                  <th className="text-left py-3 px-5 font-semibold">
                    {lang === 'hi' ? 'मॉडल' : 'Model'}
                  </th>
                  <th className="text-left py-3 px-4 font-semibold">
                    {lang === 'hi' ? 'प्रकार' : 'Technology'}
                  </th>
                  <th className="text-right py-3 px-4 font-semibold">
                    {lang === 'hi' ? 'क्षमता' : 'Capacity'}
                  </th>
                  <th className="text-left py-3 px-4 font-semibold">
                    {lang === 'hi' ? 'साइकिल लाइफ' : 'Cycle Life'}
                  </th>
                  <th className="text-right py-3 px-4 font-semibold">
                    {lang === 'hi' ? 'वज़न' : 'Weight'}
                  </th>
                  <th className="text-right py-3 px-5 font-semibold">
                    {lang === 'hi' ? 'अनुमानित कीमत' : 'Est. Price'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {batteries.map((b) => (
                  <tr
                    key={b.slug}
                    onClick={() => onNavigate(`/${b.categorySlug}/${b.slug}/`)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-5 font-semibold text-[#0B2545]">
                      {pickText(lang, b.nameHi, b.nameEn)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {b.specs?.['battery_type'] ?? '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-medium text-slate-800">
                      {b.specs?.['capacity_ah'] ? `${b.specs['capacity_ah']}Ah / ${b.specs['voltage'] ?? ''}` : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 text-xs">
                      {b.specs?.['cycle_life'] ?? '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-700">
                      {b.specs?.['weight'] ? `${b.specs['weight']} kg` : '—'}
                    </td>
                    <td className="py-3.5 px-5 text-right font-bold text-[#0B2545]">
                      {formatInr(b.priceInr, lang)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. Interactive Solar System Price Calculator Preview */}
        <section className="bg-[#0B2545] text-white rounded-lg p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6">
              <h2 className="text-xl sm:text-2xl font-bold">
                {lang === 'hi'
                  ? 'त्वरित सोलर सिस्टम कीमत कैलकुलेटर'
                  : 'Quick Solar System Price Calculator'}
              </h2>
              <p className="text-sm text-slate-300 mt-2 max-w-lg">
                {lang === 'hi'
                  ? 'अपना औसत मासिक बिजली बिल चुनें और जानें कि आपके घर के लिए कितना बड़ा सोलर सिस्टम उपयुक्त हो सकता है।'
                  : 'Slide your average monthly electricity bill to estimate a suitable rooftop system size, panel count, and indicative budget.'}
              </p>

              <div className="mt-6">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-slate-200">
                    {lang === 'hi' ? 'मासिक बिजली बिल (₹)' : 'Monthly Electricity Bill (₹)'}
                  </span>
                  <span className="font-bold text-lg text-[#4ADE80] tabular-nums">
                    {formatInr(monthlyBill, lang)}
                  </span>
                </div>
                <input
                  type="range"
                  min="1000"
                  max="15000"
                  step="500"
                  value={monthlyBill}
                  onChange={(e) => setMonthlyBill(Number(e.target.value))}
                  className="w-full accent-[#22C55E] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-400 mt-1 tabular-nums">
                  <span>₹1,000</span>
                  <span>₹7,500</span>
                  <span>₹15,000</span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/calculators/')}
                  className="px-4 py-2 text-xs font-semibold bg-white text-[#0B2545] hover:bg-slate-100 rounded-md"
                >
                  {lang === 'hi' ? 'सभी 6 कैलकुलेटर खोलें' : 'Open all 6 calculators'}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenQuote(`${recommendedKw}kW Recommended System`)}
                  className="px-4 py-2 text-xs font-semibold bg-[#15803D] hover:bg-[#166534] text-white rounded-md"
                >
                  {lang === 'hi' ? 'मुफ़्त इंस्टॉलेशन कोटेशन' : 'Get Installation Quote'}
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-2 gap-4 tabular-nums">
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">
                  {lang === 'hi' ? 'सुझाया गया सिस्टम आकार' : 'Estimated System Size'}
                </p>
                <p className="text-2xl font-bold mt-1">{recommendedKw} kW</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">
                  {lang === 'hi' ? '550W पैनल संख्या' : 'Approx. 550W Panels'}
                </p>
                <p className="text-2xl font-bold mt-1">{estPanels550w}</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">
                  {lang === 'hi' ? 'अनुमानित कीमत (सब्सिडी पूर्व)' : 'Est. Pre-Subsidy Cost'}
                </p>
                <p className="text-2xl font-bold mt-1">{formatInr(estSystemCost, lang)}</p>
              </div>
              <div className="bg-white/10 rounded-md p-4">
                <p className="text-xs text-slate-300">
                  {lang === 'hi' ? 'संभावित PM सूर्य घर सब्सिडी' : 'Benchmark Subsidy (DCR)'}
                </p>
                <p className="text-2xl font-bold text-[#4ADE80] mt-1">
                  {formatInr(estSubsidy, lang)}
                </p>
              </div>
              <p className="col-span-2 text-[11px] text-slate-300 leading-relaxed">
                {lang === 'hi'
                  ? 'मान्यता: औसत टैरिफ ₹7.5/यूनिट और ~120 यूनिट/माह/kW। यह केवल अनुमानित गणना है, गारंटीकृत उत्पादन नहीं।'
                  : 'Assumes avg. ₹7.5/unit tariff and ~120 units/month/kW. Indicative estimate only, not guaranteed performance.'}
              </p>
            </div>
          </div>
        </section>

        {/* 7. Latest Solar Products */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#0B2545]">{t.latestTitle}</h2>
            <button
              type="button"
              onClick={() => onNavigate('/catalog/?sort=latest')}
              className="text-sm font-semibold text-[#15803D] hover:text-[#166534] inline-flex items-center gap-1"
            >
              {t.viewAll}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {latestProducts.slice(0, 4).map((p) => (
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
        </section>

        {/* 8. Latest Solar News & Buying Guides */}
        <section>
          <div className="flex items-end justify-between gap-4 mb-5">
            <h2 className="text-xl sm:text-2xl font-bold text-[#0B2545]">{t.newsGuidesTitle}</h2>
            <button
              type="button"
              onClick={() => onNavigate('/guides/')}
              className="text-sm font-semibold text-[#15803D] hover:text-[#166534] inline-flex items-center gap-1"
            >
              {t.viewAll}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {articles.slice(0, 4).map((art) => (
              <article
                key={art.slug}
                onClick={() => onNavigate(`/guides/${art.slug}/`)}
                className="bg-white border border-slate-200 rounded-lg overflow-hidden cursor-pointer hover:shadow-md transition-shadow flex flex-col"
              >
                <div className="aspect-[16/10] bg-slate-100 overflow-hidden">
                  <ProductVisual
                    src={art.imageUrl}
                    alt={art.titleEn}
                    categorySlug="solar-systems"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <p className="text-[11px] text-slate-500 mb-1">
                    {art.type === 'news'
                      ? lang === 'hi'
                        ? 'सोलर न्यूज़'
                        : 'Solar News'
                      : lang === 'hi'
                        ? 'खरीदारी गाइड'
                        : 'Buying Guide'}{' '}
                    · {formatDate(art.publishedAt, lang)}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 line-clamp-2 leading-snug">
                    {pickText(lang, art.titleHi, art.titleEn)}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                    {pickText(lang, art.excerptHi, art.excerptEn)}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 9. Popular Brands */}
        <section>
          <h2 className="text-xl sm:text-2xl font-bold text-[#0B2545] mb-5">{t.brandsTitle}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {brands.map((brand) => (
              <button
                key={brand.slug}
                type="button"
                onClick={() => onNavigate(`/catalog/?brand=${brand.slug}`)}
                className="bg-white border border-slate-200 rounded-md px-4 py-4 text-center hover:border-[#0B2545] hover:shadow-sm transition-all"
              >
                <p className="text-sm font-semibold text-[#0B2545]">{brand.name}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{brand.country ?? 'India'}</p>
              </button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
