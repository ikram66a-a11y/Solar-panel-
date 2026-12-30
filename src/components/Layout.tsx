import { useState, type FormEvent, type ReactNode } from 'react';
import { GitCompareArrows, Menu, Search, X } from 'lucide-react';
import { pickText, T } from '../lib/i18n.ts';
import type { CategoryDTO, Language, ProductDTO } from '../shared/types.ts';

interface LayoutProps {
  children: ReactNode;
  lang: Language;
  onLangChange: (lang: Language) => void;
  currentPath: string;
  onNavigate: (path: string) => void;
  categories: CategoryDTO[];
  searchQuery: string;
  onSearchSubmit: (q: string) => void;
  compareItems: ProductDTO[];
  onRemoveCompare: (slug: string) => void;
  onClearCompare: () => void;
  onOpenQuote: () => void;
}

export function Layout({
  children,
  lang,
  onLangChange,
  currentPath,
  onNavigate,
  categories,
  searchQuery,
  onSearchSubmit,
  compareItems,
  onRemoveCompare,
  onClearCompare,
  onOpenQuote,
}: LayoutProps) {
  const t = T[lang];
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    onSearchSubmit(localQuery.trim());
  }

  function navClick(path: string) {
    setMobileMenuOpen(false);
    onNavigate(path);
  }

  const navItems = [
    { path: '/catalog/', label: t.navCatalog },
    { path: '/compare/', label: t.navCompare },
    { path: '/calculators/', label: t.navCalculators },
    { path: '/guides/', label: t.navGuides },
    { path: '/admin/', label: t.navAdmin },
  ];

  const isAdminRoute = currentPath.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      {/* Strict 3-Zone Navy Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0B2545] text-white border-b border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              navClick('/');
            }}
            className="text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            SolarCompare India
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-200">
            {navItems.map((item) => {
              const active =
                item.path === '/'
                  ? currentPath === '/'
                  : currentPath.startsWith(item.path.replace(/\/$/, ''));
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => {
                    e.preventDefault();
                    navClick(item.path);
                  }}
                  className={`whitespace-nowrap shrink-0 transition-colors border-b-2 py-1 ${
                    active
                      ? 'text-white border-[#22C55E]'
                      : 'border-transparent hover:text-white hover:border-white/40'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (+ mobile hamburger) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenQuote}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {t.getQuote}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle Menu"
              className="md:hidden p-2 rounded-md text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#071931] border-t border-white/10 px-4 py-3 space-y-1">
            {navItems.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  navClick(item.path);
                }}
                className="block py-2.5 px-3 text-sm font-medium text-slate-100 rounded-md hover:bg-white/10"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenQuote();
              }}
              className="w-full mt-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md"
            >
              {t.getQuote}
            </button>
          </div>
        )}
      </header>

      {/* Workspace Toolbar: Search, Category Nav & Language Toggle */}
      {!isAdminRoute && (
        <div className="bg-white border-b border-slate-200">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center gap-3">
            <form onSubmit={handleSearch} className="flex-1 flex items-center gap-2 max-w-2xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={localQuery}
                  onChange={(e) => setLocalQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B2545]/25 focus:border-[#0B2545]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#133B6B] rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {t.searchBtn}
              </button>
            </form>

            <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
              <div
                className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
                role="group"
                aria-label="Language toggle"
              >
                <button
                  type="button"
                  onClick={() => onLangChange('hi')}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                    lang === 'hi' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  हिन्दी
                </button>
                <button
                  type="button"
                  onClick={() => onLangChange('en')}
                  className={`px-3 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                    lang === 'en' ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  EN
                </button>
              </div>
            </div>
          </div>

          {/* Horizontal Category Strip */}
          <div className="border-t border-slate-100 bg-white">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 flex items-center gap-5 overflow-x-auto no-scrollbar py-2.5 text-[13px] font-medium text-slate-700">
              <a
                href="/best-solar-panels-in-india/"
                onClick={(e) => {
                  e.preventDefault();
                  navClick('/best-solar-panels-in-india/');
                }}
                className={`whitespace-nowrap shrink-0 hover:text-[#15803D] transition-colors ${
                  currentPath.startsWith('/best-solar-panels-in-india') ? 'text-[#15803D] font-semibold' : ''
                }`}
              >
                {lang === 'hi' ? 'टॉप सोलर पैनल' : 'Best Panels'}
              </a>
              {categories.map((cat) => {
                const path = `/${cat.slug}/`;
                const active = currentPath.startsWith(path);
                return (
                  <a
                    key={cat.slug}
                    href={path}
                    onClick={(e) => {
                      e.preventDefault();
                      navClick(path);
                    }}
                    className={`whitespace-nowrap shrink-0 hover:text-[#0B2545] transition-colors ${
                      active ? 'text-[#0B2545] font-semibold underline underline-offset-4' : ''
                    }`}
                  >
                    {pickText(lang, cat.nameHi, cat.nameEn)}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${compareItems.length > 0 && !isAdminRoute ? 'pb-24' : ''}`}>
        {children}
      </main>

      {/* Clean Footer */}
      <footer className="bg-[#0B2545] text-slate-300 mt-14 border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <p className="text-lg font-bold text-white tracking-tight">SolarCompare India</p>
            <p className="text-sm text-slate-300 mt-2 max-w-md leading-relaxed">
              {lang === 'hi'
                ? 'भारत के घरों, दुकानों और किसानों के लिए सोलर पैनल, इन्वर्टर, बैटरी और सिस्टम की निष्पक्ष जानकारी एवं तुलना मंच।'
                : 'Independent solar product research, datasheet specifications, calculators, and side-by-side comparisons tailored for India.'}
            </p>
            <p className="text-xs text-slate-400 mt-4 max-w-lg leading-relaxed">
              {t.affiliateDisclosure}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">
              {lang === 'hi' ? 'मुख्य श्रेणियां' : 'Categories'}
            </h3>
            <ul className="space-y-2 text-sm">
              {categories.slice(0, 6).map((cat) => (
                <li key={cat.slug}>
                  <a
                    href={`/${cat.slug}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      navClick(`/${cat.slug}/`);
                    }}
                    className="hover:text-white transition-colors"
                  >
                    {pickText(lang, cat.nameHi, cat.nameEn)}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-3">
              {lang === 'hi' ? 'उपयोगी टूल्स' : 'Tools & Resources'}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="/compare/"
                  onClick={(e) => {
                    e.preventDefault();
                    navClick('/compare/');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {lang === 'hi' ? 'उत्पाद तुलना इंजन' : 'Comparison Engine'}
                </a>
              </li>
              <li>
                <a
                  href="/calculators/"
                  onClick={(e) => {
                    e.preventDefault();
                    navClick('/calculators/');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {lang === 'hi' ? 'सोलर कैलकुलेटर' : 'Solar Calculators'}
                </a>
              </li>
              <li>
                <a
                  href="/guides/"
                  onClick={(e) => {
                    e.preventDefault();
                    navClick('/guides/');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {lang === 'hi' ? 'खरीदारी गाइड व न्यूज़' : 'Buying Guides & News'}
                </a>
              </li>
              <li>
                <a href="/sitemap.xml" className="hover:text-white transition-colors">
                  XML Sitemap
                </a>
              </li>
              <li>
                <a
                  href="/admin/"
                  onClick={(e) => {
                    e.preventDefault();
                    navClick('/admin/');
                  }}
                  className="hover:text-white transition-colors"
                >
                  {t.navAdmin}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
            <span>© {new Date().getFullYear()} SolarCompare India. All rights reserved.</span>
            <span>{lang === 'hi' ? 'कीमतें भारतीय रुपये (₹) में' : 'Prices shown in Indian Rupees (₹)'}</span>
          </div>
        </div>
      </footer>

      {/* Compact Bottom Compare Tray (only rendered when items added) */}
      {compareItems.length > 0 && !isAdminRoute && !currentPath.startsWith('/compare') && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-[#0B2545] text-white border-t border-white/15 shadow-lg">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <GitCompareArrows className="w-4 h-4 text-[#22C55E] shrink-0" />
              <span className="text-xs font-semibold shrink-0 tabular-nums">
                {compareItems.length}/4
              </span>
              {compareItems.map((item) => (
                <span
                  key={item.slug}
                  className="inline-flex items-center gap-1.5 bg-white/10 px-2.5 py-1 rounded text-xs whitespace-nowrap shrink-0"
                >
                  <span className="max-w-[140px] truncate">{item.brandName} {item.modelNumber.split(' ')[0]}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveCompare(item.slug)}
                    aria-label={`Remove ${item.nameEn}`}
                    className="hover:text-red-300"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClearCompare}
                className="hidden sm:inline text-xs text-slate-300 hover:text-white px-2 py-1"
              >
                {t.clearAll}
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigate(`/compare/?slugs=${compareItems.map((i) => i.slug).join(',')}`)
                }
                className="px-4 py-1.5 text-xs font-semibold bg-[#15803D] hover:bg-[#166534] text-white rounded-md whitespace-nowrap"
              >
                {t.compareNow}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
