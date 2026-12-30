import { useEffect, useState } from 'react';
import { ProductVisual } from '../components/ProductVisual.tsx';
import { formatDate, pickText } from '../lib/i18n.ts';
import { applySeo } from '../lib/seo.ts';
import type { ArticleDTO, Language } from '../shared/types.ts';

interface GuidesPageProps {
  lang: Language;
  articleSlug?: string | null;
  onNavigate: (path: string) => void;
}

export function GuidesPage({ lang, articleSlug, onNavigate }: GuidesPageProps) {
  const [articles, setArticles] = useState<ArticleDTO[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'guide' | 'news' | 'review'>('all');
  const [activeArticle, setActiveArticle] = useState<ArticleDTO | null>(null);
  const [related, setRelated] = useState<ArticleDTO[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        if (articleSlug) {
          const res = await fetch(`/api/articles/${encodeURIComponent(articleSlug)}`);
          if (res.ok) {
            const json = await res.json();
            if (!cancelled) {
              setActiveArticle(json.article);
              setRelated(json.related ?? []);
              applySeo({
                title: json.article.seoTitle || `${json.article.titleEn} | SolarCompare India`,
                description: (json.article.seoDescription || json.article.excerptEn || '').slice(0, 160),
                canonicalPath: `/guides/${articleSlug}/`,
                jsonLd: {
                  '@context': 'https://schema.org',
                  '@type': 'Article',
                  headline: json.article.titleEn,
                  datePublished: json.article.publishedAt,
                  author: { '@type': 'Organization', name: json.article.authorName || 'SolarCompare India' },
                },
              });
            }
          }
        } else {
          setActiveArticle(null);
          const qs = filterType !== 'all' ? `?type=${filterType}` : '';
          const res = await fetch(`/api/articles${qs}`);
          if (res.ok) {
            const json = await res.json();
            if (!cancelled) setArticles(json.articles ?? []);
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
  }, [articleSlug, filterType]);

  if (articleSlug && loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-80 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (articleSlug && activeArticle) {
    const paragraphs = pickText(lang, activeArticle.contentHi, activeArticle.contentEn).split(/\n\n+/);
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <nav className="text-xs text-slate-500">
          <button type="button" onClick={() => onNavigate('/')} className="hover:underline">
            {lang === 'hi' ? 'होम' : 'Home'}
          </button>{' '}
          /{' '}
          <button type="button" onClick={() => onNavigate('/guides/')} className="hover:underline">
            {lang === 'hi' ? 'गाइड व न्यूज़' : 'Guides & News'}
          </button>
        </nav>

        <article className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {activeArticle.imageUrl && (
            <div className="aspect-[16/8] w-full bg-slate-100">
              <ProductVisual
                src={activeArticle.imageUrl}
                alt={activeArticle.titleEn}
                categorySlug="solar-systems"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div className="p-6 sm:p-8 space-y-4">
            <p className="text-xs text-slate-500">
              {activeArticle.category || activeArticle.type} · {activeArticle.authorName || 'SolarCompare Editorial'} ·{' '}
              {formatDate(activeArticle.publishedAt, lang)}
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545] leading-snug">
              {pickText(lang, activeArticle.titleHi, activeArticle.titleEn)}
            </h1>
            <div className="pt-4 border-t border-slate-100 space-y-4 text-[15px] text-slate-700 leading-relaxed max-w-[68ch]">
              {paragraphs.map((p, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {p}
                </p>
              ))}
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <section>
            <h2 className="text-lg font-bold text-[#0B2545] mb-4">
              {lang === 'hi' ? 'अन्य उपयोगी लेख' : 'More Guides & News'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => onNavigate(`/guides/${item.slug}/`)}
                  className="bg-white border border-slate-200 rounded-lg p-4 text-left hover:border-[#0B2545]"
                >
                  <p className="text-xs text-slate-500">{formatDate(item.publishedAt, lang)}</p>
                  <p className="text-sm font-semibold text-[#0B2545] mt-1">
                    {pickText(lang, item.titleHi, item.titleEn)}
                  </p>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2545]">
            {lang === 'hi' ? 'सोलर खरीदारी गाइड, समीक्षाएं और न्यूज़' : 'Solar Buying Guides, Reviews & News'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {lang === 'hi'
              ? 'सब्सिडी नियम, पैनल तकनीक और बैटरी चयन की सरल हिंदी व अंग्रेज़ी जानकारी।'
              : 'Practical guides on Indian rooftop subsidies, panel technologies, and battery selection.'}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg shrink-0">
          {(['all', 'guide', 'news', 'review'] as const).map((tp) => (
            <button
              key={tp}
              type="button"
              onClick={() => setFilterType(tp)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md capitalize ${
                filterType === tp ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600'
              }`}
            >
              {tp === 'all'
                ? lang === 'hi'
                  ? 'सभी'
                  : 'All'
                : tp === 'guide'
                  ? lang === 'hi'
                    ? 'गाइड'
                    : 'Guides'
                  : tp === 'news'
                    ? lang === 'hi'
                      ? 'न्यूज़'
                      : 'News'
                    : lang === 'hi'
                      ? 'रिव्यू'
                      : 'Reviews'}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 bg-white border border-slate-200 rounded-lg animate-pulse" />
          ))}
        </div>
      ) : articles.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-12 text-center text-sm text-slate-600">
          {lang === 'hi' ? 'इस श्रेणी में अभी कोई लेख उपलब्ध नहीं है।' : 'No published articles in this filter yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {articles.map((art) => (
            <article
              key={art.slug}
              onClick={() => onNavigate(`/guides/${art.slug}/`)}
              className="bg-white border border-slate-200 rounded-lg overflow-hidden cursor-pointer hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="aspect-[16/10] bg-slate-100">
                <ProductVisual
                  src={art.imageUrl}
                  alt={art.titleEn}
                  categorySlug="solar-systems"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <p className="text-xs text-slate-500 mb-1.5">
                  {art.category || art.type} · {formatDate(art.publishedAt, lang)}
                </p>
                <h2 className="text-base font-bold text-[#0B2545] leading-snug line-clamp-2">
                  {pickText(lang, art.titleHi, art.titleEn)}
                </h2>
                <p className="text-sm text-slate-600 mt-2 line-clamp-3">
                  {pickText(lang, art.excerptHi, art.excerptEn)}
                </p>
                <span className="mt-auto pt-4 text-xs font-semibold text-[#15803D]">
                  {lang === 'hi' ? 'पूरा लेख पढ़ें →' : 'Read full article →'}
                </span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
