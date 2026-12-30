import { useCallback, useEffect, useMemo, useState } from 'react';
import { EnquiryModal } from './components/EnquiryModal.tsx';
import { Layout } from './components/Layout.tsx';
import { applySeo } from './lib/seo.ts';
import { AdminPage } from './pages/AdminPage.tsx';
import { CalculatorsPage } from './pages/CalculatorsPage.tsx';
import { CatalogPage } from './pages/CatalogPage.tsx';
import { ComparePage } from './pages/ComparePage.tsx';
import { GuidesPage } from './pages/GuidesPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import type {
  ArticleDTO,
  BrandDTO,
  CategoryDTO,
  ComparisonDTO,
  Language,
  ProductDTO,
} from './shared/types.ts';

interface HomeData {
  categories: CategoryDTO[];
  brands: BrandDTO[];
  featuredProducts: ProductDTO[];
  latestProducts: ProductDTO[];
  bestPanels: ProductDTO[];
  bestInverters: ProductDTO[];
  batteries: ProductDTO[];
  popularComparisons: ComparisonDTO[];
  articles: ArticleDTO[];
}

const COMPARE_STORAGE_KEY = 'solarcompare_selected_slugs';
const LANG_STORAGE_KEY = 'solarcompare_lang';

function parseLocation() {
  const pathname = window.location.pathname || '/';
  const search = new URLSearchParams(window.location.search);
  return { pathname, search };
}

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) === 'en' ? 'en' : 'hi';
    } catch {
      return 'hi';
    }
  });

  const [route, setRoute] = useState(() => parseLocation());
  const [homeData, setHomeData] = useState<HomeData>({
    categories: [],
    brands: [],
    featuredProducts: [],
    latestProducts: [],
    bestPanels: [],
    bestInverters: [],
    batteries: [],
    popularComparisons: [],
    articles: [],
  });
  const [allProducts, setAllProducts] = useState<ProductDTO[]>([]);
  const [bootLoading, setBootLoading] = useState(true);
  const [bootError, setBootError] = useState('');

  const [compareItems, setCompareItems] = useState<ProductDTO[]>([]);
  const [leadModal, setLeadModal] = useState<{
    open: boolean;
    leadType: 'dealer_price' | 'installation_quote';
    productId?: number | null;
    productName?: string | null;
  }>({ open: false, leadType: 'installation_quote' });

  const handleLangChange = useCallback((next: Language) => {
    setLang(next);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage quota errors
    }
    document.documentElement.lang = next;
  }, []);

  const loadInitialData = useCallback(async () => {
    setBootError('');
    try {
      const [hRes, pRes] = await Promise.all([
        fetch('/api/home'),
        fetch('/api/products?limit=100'),
      ]);
      if (!hRes.ok || !pRes.ok) throw new Error('API error');
      const hJson: HomeData = await hRes.json();
      const pJson = await pRes.json();
      const items: ProductDTO[] = pJson.items ?? [];
      setHomeData(hJson);
      setAllProducts(items);

      // Restore compare items from localStorage UI preference
      try {
        const saved = JSON.parse(localStorage.getItem(COMPARE_STORAGE_KEY) || '[]') as string[];
        if (Array.isArray(saved) && saved.length > 0) {
          const restored = saved
            .map((s) => items.find((p) => p.slug === s))
            .filter(Boolean) as ProductDTO[];
          setCompareItems(restored.slice(0, 4));
        }
      } catch {
        // ignore invalid storage
      }
    } catch {
      setBootError(
        lang === 'hi'
          ? 'डेटाबेस से डेटा लोड नहीं हो सका। कृपया पेज रीफ़्रेश करें।'
          : 'Unable to load catalog data. Please refresh.',
      );
    } finally {
      setBootLoading(false);
    }
  }, [lang]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    const onPop = () => setRoute(parseLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, '', path);
    setRoute(parseLocation());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const syncCompareItems = useCallback((items: ProductDTO[]) => {
    const limited = items.slice(0, 4);
    setCompareItems(limited);
    try {
      localStorage.setItem(
        COMPARE_STORAGE_KEY,
        JSON.stringify(limited.map((i) => i.slug)),
      );
    } catch {
      // ignore
    }
  }, []);

  const toggleCompare = useCallback(
    (product: ProductDTO) => {
      setCompareItems((prev) => {
        const exists = prev.some((p) => p.slug === product.slug);
        const next = exists
          ? prev.filter((p) => p.slug !== product.slug)
          : prev.length >= 4
            ? prev
            : [...prev, product];
        try {
          localStorage.setItem(
            COMPARE_STORAGE_KEY,
            JSON.stringify(next.map((i) => i.slug)),
          );
        } catch {
          // ignore
        }
        return next;
      });
    },
    [],
  );

  const compareSlugs = useMemo(
    () => new Set(compareItems.map((p) => p.slug)),
    [compareItems],
  );

  const categorySlugsSet = useMemo(
    () => new Set(homeData.categories.map((c) => c.slug)),
    [homeData.categories],
  );

  // Clean URL path segments for SEO routing
  const segments = route.pathname.split('/').filter(Boolean);

  // Default route SEO tags (product, compare, article pages override dynamically)
  useEffect(() => {
    if (segments.length === 0) {
      applySeo({
        title: 'SolarCompare India – सोलर पैनल, इन्वर्टर और बैटरी की तुलना',
        description:
          'Compare solar panels, inverters, batteries, water pumps, and rooftop solar systems in India with official specs, calculators, and buying guides.',
        canonicalPath: '/',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'WebSite',
          name: 'SolarCompare India',
          url: window.location.origin,
          inLanguage: ['hi', 'en'],
        },
      });
    } else if (segments[0] === 'best-solar-panels-in-india') {
      applySeo({
        title: 'Best Solar Panels in India – Specs & Price Comparison | SolarCompare',
        description:
          'Compare top Mono PERC and N-Type TOPCon solar panels in India by efficiency, wattage, warranty, and indicative market price.',
        canonicalPath: '/best-solar-panels-in-india/',
      });
    } else if (segments[0] === 'calculators') {
      applySeo({
        title: 'Solar Calculators India – Size, Bill, Generation & Battery Backup',
        description:
          'Interactive calculators for Indian rooftop solar system sizing, panel quantity, monthly bill offset, generation, battery backup, and benchmark cost.',
        canonicalPath: '/calculators/',
      });
    }
  }, [route.pathname]);

  function renderMain() {
    if (bootLoading) {
      return (
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
          <div className="h-80 bg-white border border-slate-200 rounded-lg animate-pulse" />
        </div>
      );
    }

    if (bootError) {
      return (
        <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
          <p className="text-base font-semibold text-red-700">{bootError}</p>
          <button
            type="button"
            onClick={loadInitialData}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#15803D] rounded-md"
          >
            {lang === 'hi' ? 'पुनः प्रयास करें' : 'Retry'}
          </button>
        </div>
      );
    }

    // /admin/
    if (segments[0] === 'admin') {
      return <AdminPage onNavigate={navigate} onDataChanged={loadInitialData} />;
    }

    // /compare/ or /compare/:slug/
    if (segments[0] === 'compare') {
      const qSlugs = (route.search.get('slugs') || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      return (
        <ComparePage
          lang={lang}
          compareSlug={segments[1] ?? null}
          querySlugs={qSlugs}
          allProducts={allProducts}
          curatedComparisons={homeData.popularComparisons}
          onNavigate={navigate}
          onSyncCompareItems={syncCompareItems}
          onOpenLead={(leadType, product) =>
            setLeadModal({
              open: true,
              leadType,
              productId: product?.id ?? null,
              productName: product?.nameEn ?? null,
            })
          }
        />
      );
    }

    // /calculators/
    if (segments[0] === 'calculators') {
      return (
        <CalculatorsPage
          lang={lang}
          onOpenQuote={(reqName) =>
            setLeadModal({
              open: true,
              leadType: 'installation_quote',
              productName: reqName,
            })
          }
        />
      );
    }

    // /guides/ or /guides/:slug/
    if (segments[0] === 'guides') {
      return (
        <GuidesPage
          lang={lang}
          articleSlug={segments[1] ?? null}
          onNavigate={navigate}
        />
      );
    }

    // /best-solar-panels-in-india/
    if (segments[0] === 'best-solar-panels-in-india') {
      return (
        <CatalogPage
          lang={lang}
          isBestPanelsPage
          categories={homeData.categories}
          brands={homeData.brands}
          compareSlugs={compareSlugs}
          onToggleCompare={toggleCompare}
          onNavigate={navigate}
        />
      );
    }

    // /catalog/
    if (segments[0] === 'catalog') {
      return (
        <CatalogPage
          lang={lang}
          initialCategory={route.search.get('category') || 'all'}
          initialQuery={route.search.get('q') || ''}
          initialBrand={route.search.get('brand') || 'all'}
          initialSort={route.search.get('sort') || 'default'}
          categories={homeData.categories}
          brands={homeData.brands}
          compareSlugs={compareSlugs}
          onToggleCompare={toggleCompare}
          onNavigate={navigate}
        />
      );
    }

    // /:categorySlug/:productSlug/ (SEO product detail route)
    if (
      segments.length === 2 &&
      (categorySlugsSet.has(segments[0]) ||
        ['solar-panels', 'solar-inverter', 'solar-inverters', 'solar-batteries', 'solar-systems', 'solar-water-pumps', 'solar-lights', 'solar-generators'].includes(segments[0]))
    ) {
      return (
        <ProductDetailPage
          slug={segments[1]}
          lang={lang}
          compareSlugs={compareSlugs}
          onToggleCompare={toggleCompare}
          onNavigate={navigate}
          onOpenLead={(leadType, product) =>
            setLeadModal({
              open: true,
              leadType,
              productId: product.id,
              productName: product.nameEn,
            })
          }
        />
      );
    }

    // /:categorySlug/ (SEO category landing page)
    if (segments.length === 1 && categorySlugsSet.has(segments[0])) {
      return (
        <CatalogPage
          lang={lang}
          initialCategory={segments[0]}
          categories={homeData.categories}
          brands={homeData.brands}
          compareSlugs={compareSlugs}
          onToggleCompare={toggleCompare}
          onNavigate={navigate}
        />
      );
    }

    // Homepage /
    return (
      <HomePage
        lang={lang}
        featuredProducts={homeData.featuredProducts}
        latestProducts={homeData.latestProducts}
        bestPanels={homeData.bestPanels}
        bestInverters={homeData.bestInverters}
        batteries={homeData.batteries}
        popularComparisons={homeData.popularComparisons}
        articles={homeData.articles}
        brands={homeData.brands}
        categories={homeData.categories}
        compareSlugs={compareSlugs}
        onToggleCompare={toggleCompare}
        onNavigate={navigate}
        onOpenQuote={(productName) =>
          setLeadModal({
            open: true,
            leadType: 'installation_quote',
            productName: productName ?? null,
          })
        }
      />
    );
  }

  return (
    <Layout
      lang={lang}
      onLangChange={handleLangChange}
      currentPath={route.pathname}
      onNavigate={navigate}
      categories={homeData.categories}
      searchQuery={route.search.get('q') || ''}
      onSearchSubmit={(q) =>
        navigate(q ? `/catalog/?q=${encodeURIComponent(q)}` : '/catalog/')
      }
      compareItems={compareItems}
      onRemoveCompare={(slug) =>
        syncCompareItems(compareItems.filter((p) => p.slug !== slug))
      }
      onClearCompare={() => syncCompareItems([])}
      onOpenQuote={() =>
        setLeadModal({ open: true, leadType: 'installation_quote' })
      }
    >
      {renderMain()}
      <EnquiryModal
        open={leadModal.open}
        onClose={() => setLeadModal((m) => ({ ...m, open: false }))}
        lang={lang}
        leadType={leadModal.leadType}
        productId={leadModal.productId}
        productName={leadModal.productName}
      />
    </Layout>
  );
}
