import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  ChevronDown,
  ExternalLink,
  GitCompareArrows,
  Star,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { ProductVisual } from '../components/ProductVisual.tsx';
import {
  formatDate,
  formatInr,
  getPriceTypeLabel,
  isExternalHttpUrl,
  pickText,
  T,
} from '../lib/i18n.ts';
import { applySeo } from '../lib/seo.ts';
import { getSpecFieldsForCategory } from '../shared/specs.ts';
import type {
  ComparisonDTO,
  CustomerReviewDTO,
  Language,
  ProductDTO,
} from '../shared/types.ts';

interface ProductDetailPageProps {
  slug: string;
  lang: Language;
  compareSlugs: Set<string>;
  onToggleCompare: (product: ProductDTO) => void;
  onNavigate: (path: string) => void;
  onOpenLead: (leadType: 'dealer_price' | 'installation_quote', product: ProductDTO) => void;
}

export function ProductDetailPage({
  slug,
  lang,
  compareSlugs,
  onToggleCompare,
  onNavigate,
  onOpenLead,
}: ProductDetailPageProps) {
  const t = T[lang];
  const [product, setProduct] = useState<ProductDTO | null>(null);
  const [reviews, setReviews] = useState<CustomerReviewDTO[]>([]);
  const [related, setRelated] = useState<ProductDTO[]>([]);
  const [comparisons, setComparisons] = useState<ComparisonDTO[]>([]);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  // Review submission state
  const [revName, setRevName] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [revSending, setRevSending] = useState(false);
  const [revMessage, setRevMessage] = useState('');
  const [revError, setRevError] = useState('');

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(slug)}`);
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        if (!res.ok) throw new Error('Failed to load product');
        const json = await res.json();
        if (!cancelled) {
          const p: ProductDTO = json.product;
          setProduct(p);
          setReviews(json.reviews ?? []);
          setRelated(json.related ?? []);
          setComparisons(json.comparisons ?? []);
          setActiveImage(p.imageUrl ?? p.galleryUrls?.[0] ?? null);

          const title = p.seoTitle || `${p.nameEn} Price & Specs | SolarCompare India`;
          const desc =
            p.seoDescription ||
            p.overviewEn ||
            `View detailed specifications, pros, cons, and comparisons for ${p.nameEn}.`;
          applySeo({
            title,
            description: desc.slice(0, 160),
            canonicalPath: `/${p.categorySlug}/${p.slug}/`,
            jsonLd: [
              {
                '@context': 'https://schema.org',
                '@type': 'Product',
                name: p.nameEn,
                sku: p.modelNumber,
                brand: { '@type': 'Brand', name: p.brandName },
                description: (p.overviewEn || '').slice(0, 300),
                ...(p.priceInr
                  ? {
                      offers: {
                        '@type': 'Offer',
                        priceCurrency: 'INR',
                        price: String(p.priceInr),
                        availability: 'https://schema.org/InStock',
                      },
                    }
                  : {}),
                ...(p.rating && p.reviewCount > 0
                  ? {
                      aggregateRating: {
                        '@type': 'AggregateRating',
                        ratingValue: String(p.rating),
                        reviewCount: String(p.reviewCount),
                      },
                    }
                  : {}),
              },
              {
                '@context': 'https://schema.org',
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: 'Home', item: window.location.origin },
                  {
                    '@type': 'ListItem',
                    position: 2,
                    name: p.categoryNameEn,
                    item: `${window.location.origin}/${p.categorySlug}/`,
                  },
                  {
                    '@type': 'ListItem',
                    position: 3,
                    name: p.nameEn,
                    item: `${window.location.origin}/${p.categorySlug}/${p.slug}/`,
                  },
                ],
              },
            ],
          });
        }
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    setRevError('');
    setRevMessage('');
    setRevSending(true);
    try {
      const res = await fetch(`/api/products/${encodeURIComponent(slug)}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewerName: revName,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setRevError(json.error || 'Could not submit review.');
      } else {
        setRevMessage(
          lang === 'hi'
            ? 'आपकी समीक्षा जांच (moderation) के लिए भेज दी गई है। स्वीकृति के बाद यह यहां दिखेगी।'
            : 'Thank you. Your review has been submitted for editorial verification before publishing.',
        );
        setRevName('');
        setRevTitle('');
        setRevComment('');
      }
    } catch {
      setRevError(lang === 'hi' ? 'नेटवर्क त्रुटि।' : 'Network error.');
    } finally {
      setRevSending(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10">
        <div className="h-96 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-16 text-center">
        <h1 className="text-2xl font-bold text-[#0B2545]">
          {lang === 'hi' ? 'उत्पाद नहीं मिला' : 'Product not found'}
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('/catalog/')}
          className="mt-4 px-5 py-2 text-sm font-semibold text-white bg-[#15803D] rounded-md"
        >
          {lang === 'hi' ? 'सभी उत्पाद देखें' : 'Browse all products'}
        </button>
      </div>
    );
  }

  const title = pickText(lang, product.nameHi, product.nameEn);
  const overview = pickText(lang, product.overviewHi, product.overviewEn);
  const features = lang === 'hi' && product.keyFeaturesHi.length ? product.keyFeaturesHi : product.keyFeaturesEn;
  const pros = lang === 'hi' && product.prosHi.length ? product.prosHi : product.prosEn;
  const cons = lang === 'hi' && product.consHi.length ? product.consHi : product.consEn;
  const perf = pickText(lang, product.performanceInfoHi, product.performanceInfoEn);
  const warranty = pickText(lang, product.warrantyInfoHi, product.warrantyInfoEn);
  const install = pickText(lang, product.installationReqsHi, product.installationReqsEn);
  const whoBuy = pickText(lang, product.whoShouldBuyHi, product.whoShouldBuyEn);
  const expertRev = pickText(lang, product.expertReviewHi, product.expertReviewEn);
  const specFields = getSpecFieldsForCategory(product.categorySlug);
  const gallery = Array.from(
    new Set([product.imageUrl, ...(product.galleryUrls ?? [])].filter(Boolean) as string[]),
  );
  const isCompared = compareSlugs.has(product.slug);

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Breadcrumbs */}
      <nav className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
        <button type="button" onClick={() => onNavigate('/')} className="hover:underline">
          {lang === 'hi' ? 'होम' : 'Home'}
        </button>
        <span>/</span>
        <button
          type="button"
          onClick={() => onNavigate(`/${product.categorySlug}/`)}
          className="hover:underline"
        >
          {pickText(lang, product.categoryNameHi, product.categoryNameEn)}
        </button>
        <span>/</span>
        <span className="text-slate-800 truncate max-w-md">{title}</span>
      </nav>

      {/* 3-Column Desktop Product Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Gallery */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-4 lg:sticky lg:top-20">
          <div className="aspect-[4/3] w-full rounded-md overflow-hidden bg-[#F4F6F9]">
            <ProductVisual
              src={activeImage}
              alt={title}
              categorySlug={product.categorySlug}
              className="w-full h-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-2">
              {gallery.map((imgUrl) => (
                <button
                  key={imgUrl}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  className={`aspect-square rounded overflow-hidden border-2 ${
                    activeImage === imgUrl ? 'border-[#0B2545]' : 'border-transparent'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
          {product.datasheetSource && (
            <p className="mt-3 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
              {lang === 'hi' ? 'तकनीकी स्रोत: ' : 'Tech Source: '}
              {product.datasheetSource}
            </p>
          )}
        </div>

        {/* Center: Details & Highlights */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-5">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {product.brandName} · {product.modelNumber}
            </p>
            <h1 className="text-2xl font-bold text-[#0B2545] mt-1 leading-snug">{title}</h1>

            <div className="mt-2 flex items-center gap-3 text-xs text-slate-600 tabular-nums">
              {product.rating !== null && product.reviewCount > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                  {product.rating.toFixed(1)} ({product.reviewCount}{' '}
                  {lang === 'hi' ? 'समीक्षाएं' : 'reviews'})
                </span>
              ) : (
                <span>
                  {lang === 'hi'
                    ? 'अभी कोई सत्यापित ग्राहक रेटिंग उपलब्ध नहीं'
                    : 'No verified customer rating yet'}
                </span>
              )}
            </div>
          </div>

          {overview && (
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-1.5">
                {lang === 'hi' ? 'उत्पाद अवलोकन' : 'Product Overview'}
              </h2>
              <p className="text-sm text-slate-700 leading-relaxed">{overview}</p>
            </div>
          )}

          {features.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-slate-900 mb-2">
                {lang === 'hi' ? 'मुख्य विशेषताएं' : 'Key Features'}
              </h2>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {features.map((feat, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#15803D] font-bold">•</span>
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isExternalHttpUrl(product.datasheetUrl) && (
            <a
              href={product.datasheetUrl!}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2545] hover:underline"
            >
              <span>{lang === 'hi' ? 'निर्माता वेबसाइट / डेटाशीट देखें' : 'Official Manufacturer Catalog / Datasheet'}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Right: Price, Affiliate & Dealer Actions */}
        <aside className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-5 space-y-4 lg:sticky lg:top-20">
          <div>
            <p className="text-xs text-slate-500">
              {getPriceTypeLabel(product.priceType, lang)}
            </p>
            <p className="text-3xl font-bold text-[#0B2545] tabular-nums mt-0.5">
              {formatInr(product.priceInr, lang)}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {lang === 'hi' ? 'अंतिम अपडेट: ' : 'Updated: '}
              {formatDate(product.priceUpdatedAt, lang)}
            </p>
            {product.priceSource && (
              <p className="text-[11px] text-slate-500 mt-0.5">{product.priceSource}</p>
            )}
          </div>

          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            {isExternalHttpUrl(product.amazonUrl) && (
              <a
                href={product.amazonUrl!}
                target="_blank"
                rel="noopener noreferrer sponsored nofollow"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors"
              >
                <span>{lang === 'hi' ? 'Amazon पर देखें' : 'Buy on Amazon'}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            {isExternalHttpUrl(product.flipkartUrl) && (
              <a
                href={product.flipkartUrl!}
                target="_blank"
                rel="noopener noreferrer sponsored nofollow"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#133B6B] rounded-md transition-colors"
              >
                <span>{lang === 'hi' ? 'Flipkart पर देखें' : 'Buy on Flipkart'}</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            <button
              type="button"
              onClick={() => onOpenLead('dealer_price', product)}
              className="w-full px-4 py-2.5 text-sm font-semibold text-[#0B2545] bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              {lang === 'hi' ? 'डीलर कीमत जांचें' : 'Check Dealer Price'}
            </button>

            <button
              type="button"
              onClick={() => onOpenLead('installation_quote', product)}
              className="w-full px-4 py-2.5 text-sm font-semibold text-[#15803D] border border-[#15803D] bg-white hover:bg-green-50 rounded-md transition-colors"
            >
              {lang === 'hi' ? 'इंस्टॉलेशन कोटेशन लें' : 'Get Installation Quote'}
            </button>

            <button
              type="button"
              onClick={() => onToggleCompare(product)}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold rounded-md border transition-colors ${
                isCompared
                  ? 'bg-[#0B2545] text-white border-[#0B2545]'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isCompared ? <Check className="w-4 h-4" /> : <GitCompareArrows className="w-4 h-4" />}
              <span>{isCompared ? t.addedCompare : t.addToCompare}</span>
            </button>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
            {t.affiliateDisclosure}
          </p>
        </aside>
      </section>

      {/* Detailed Specification Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-lg font-bold text-[#0B2545]">
            {lang === 'hi' ? 'विस्तृत तकनीकी स्पेसिफिकेशन' : 'Detailed Specifications'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-200">
              {specFields.map((field, idx) => {
                const rawVal = product.specs?.[field.key];
                const hasVal = rawVal !== null && rawVal !== undefined && String(rawVal).trim() !== '';
                return (
                  <tr
                    key={field.key}
                    className={idx % 2 === 0 ? 'bg-[#F8FAFC]' : 'bg-white'}
                  >
                    <th className="w-1/2 sm:w-2/5 text-left py-3 px-5 font-medium text-slate-700">
                      {lang === 'hi' ? field.labelHi : field.labelEn}
                    </th>
                    <td className="py-3 px-5 text-slate-900 tabular-nums">
                      {hasVal ? (
                        <span>
                          {String(rawVal)}
                          {field.unit && !String(rawVal).includes(field.unit) ? ` ${field.unit}` : ''}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-xs">
                          {lang === 'hi' ? 'स्रोत में उपलब्ध नहीं' : 'Not available in source'}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Pros & Cons */}
      {(pros.length > 0 || cons.length > 0) && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-base font-bold text-[#15803D] mb-3">
              {lang === 'hi' ? 'फायदे (Pros)' : 'Pros'}
            </h2>
            <ul className="space-y-2 text-sm text-slate-700">
              {pros.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-[#15803D] font-bold">+</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-base font-bold text-red-700 mb-3">
              {lang === 'hi' ? 'कमियां (Cons)' : 'Cons'}
            </h2>
            <ul className="space-y-2 text-sm text-slate-700">
              {cons.map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="text-red-700 font-bold">−</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Performance, Warranty, Installation, Who Should Buy */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-base font-bold text-[#0B2545] mb-2">
            {lang === 'hi' ? 'प्रदर्शन जानकारी' : 'Performance Information'}
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            {perf || (lang === 'hi' ? 'स्रोत में अतिरिक्त फील्ड डेटा उपलब्ध नहीं।' : 'Additional field performance notes unavailable in source.')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-base font-bold text-[#0B2545] mb-2">
            {lang === 'hi' ? 'वारंटी जानकारी' : 'Warranty Information'}
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            {warranty || (lang === 'hi' ? 'आधिकारिक वारंटी कार्ड की पुष्टि करें।' : 'Verify exact terms on manufacturer warranty card.')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-base font-bold text-[#0B2545] mb-2">
            {lang === 'hi' ? 'इंस्टॉलेशन आवश्यकताएं' : 'Installation Requirements'}
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            {install || (lang === 'hi' ? 'प्रमाणित सोलर इंस्टॉलर से साइट सर्वे कराएं।' : 'Site survey by a certified solar installer recommended.')}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h2 className="text-base font-bold text-[#0B2545] mb-2">
            {lang === 'hi' ? 'यह उत्पाद किसे खरीदना चाहिए?' : 'Who Should Buy This Product?'}
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed">
            {whoBuy || (lang === 'hi' ? 'अपने बिजली लोड और छत के अनुसार चयन करें।' : 'Choose based on roof space, outage frequency, and load profile.')}
          </p>
        </div>
      </section>

      {/* Expert Editorial Review */}
      {expertRev && (
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <h2 className="text-lg font-bold text-[#0B2545] mb-2">
            {lang === 'hi' ? 'एक्सपर्ट समीक्षा (Editorial Review)' : 'Expert Review'}
          </h2>
          <p className="text-sm text-slate-700 leading-relaxed max-w-4xl">{expertRev}</p>
        </section>
      )}

      {/* Honest Customer Reviews + Submission Form */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#0B2545]">
            {lang === 'hi' ? 'ग्राहक समीक्षाएं' : 'Customer Reviews'}
          </h2>
          <span className="text-xs text-slate-500">
            {lang === 'hi'
              ? 'सत्यापन के बिना कोई नकली समीक्षा प्रकाशित नहीं की जाती'
              : 'All user reviews undergo moderation before publishing'}
          </span>
        </div>

        {reviews.length === 0 ? (
          <p className="text-sm text-slate-600 bg-[#F8FAFC] border border-slate-100 rounded-md p-4">
            {lang === 'hi'
              ? 'इस उत्पाद के लिए अभी तक कोई प्रकाशित ग्राहक समीक्षा उपलब्ध नहीं है। यदि आप इसका उपयोग कर रहे हैं तो नीचे अपना अनुभव साझा करें।'
              : 'No published customer reviews yet for this product. Share your genuine experience below.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reviews.map((r) => (
              <div key={r.id} className="py-4">
                <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                  <span className="font-semibold text-slate-900">{r.reviewerName}</span>
                  <span>·</span>
                  <span className="tabular-nums">{r.rating}/5 ★</span>
                  <span>·</span>
                  <span>{r.isVerified ? (lang === 'hi' ? 'सत्यापित' : 'Verified') : (lang === 'hi' ? 'उपयोगकर्ता समीक्षा' : 'User submitted')}</span>
                  <span>·</span>
                  <span>{formatDate(r.createdAt, lang)}</span>
                </div>
                <p className="text-sm font-semibold text-slate-900">{r.title}</p>
                <p className="text-sm text-slate-700 mt-1">{r.comment}</p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleReviewSubmit} className="pt-4 border-t border-slate-200 space-y-3 max-w-xl">
          <h3 className="text-sm font-bold text-[#0B2545]">
            {lang === 'hi' ? 'अपनी समीक्षा लिखें' : 'Write a Review'}
          </h3>
          {revMessage && (
            <p className="text-xs text-[#15803D] bg-green-50 border border-green-200 rounded p-2.5">
              {revMessage}
            </p>
          )}
          {revError && (
            <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded p-2.5">
              {revError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder={lang === 'hi' ? 'आपका नाम' : 'Your Name'}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md"
            />
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5 Stars
                </option>
              ))}
            </select>
          </div>
          <input
            required
            value={revTitle}
            onChange={(e) => setRevTitle(e.target.value)}
            placeholder={lang === 'hi' ? 'समीक्षा शीर्षक' : 'Review headline'}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
          <textarea
            required
            minLength={10}
            rows={3}
            value={revComment}
            onChange={(e) => setRevComment(e.target.value)}
            placeholder={lang === 'hi' ? 'अपना वास्तविक अनुभव साझा करें...' : 'Share your genuine usage experience...'}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md"
          />
          <button
            type="submit"
            disabled={revSending}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md disabled:opacity-60"
          >
            {revSending ? '...' : lang === 'hi' ? 'समीक्षा भेजें' : 'Submit Review'}
          </button>
        </form>
      </section>

      {/* FAQs */}
      {product.faqs && product.faqs.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-200">
          <div className="px-5 py-4">
            <h2 className="text-lg font-bold text-[#0B2545]">
              {lang === 'hi' ? 'अक्सर पूछे जाने वाले प्रश्न (FAQ)' : 'Frequently Asked Questions'}
            </h2>
          </div>
          {product.faqs.map((faq, idx) => (
            <div key={idx}>
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full px-5 py-4 flex items-center justify-between text-left text-sm font-semibold text-slate-900 hover:bg-slate-50"
              >
                <span>{pickText(lang, faq.qHi, faq.qEn)}</span>
                <ChevronDown
                  className={`w-4 h-4 text-slate-500 transition-transform ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="px-5 pb-4 text-sm text-slate-700 leading-relaxed">
                  {pickText(lang, faq.aHi, faq.aEn)}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Similar Comparisons */}
      {comparisons.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-[#0B2545] mb-4">
            {lang === 'hi' ? 'इस उत्पाद की तुलनाएं' : 'Similar Product Comparisons'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {comparisons.map((cmp) => (
              <button
                key={cmp.slug}
                type="button"
                onClick={() => onNavigate(`/compare/${cmp.slug}/`)}
                className="bg-white border border-slate-200 rounded-lg p-4 text-left hover:border-[#0B2545] transition-colors"
              >
                <p className="text-sm font-semibold text-[#0B2545]">
                  {pickText(lang, cmp.titleHi, cmp.titleEn)}
                </p>
                <p className="text-xs text-[#15803D] font-medium mt-1">
                  {lang === 'hi' ? 'तुलना देखें →' : 'Compare side by side →'}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Related Products */}
      {related.length > 0 && (
        <section>
          <h2 className="text-lg font-bold text-[#0B2545] mb-4">
            {lang === 'hi' ? 'संबंधित उत्पाद' : 'Related Products'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {related.map((p) => (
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
      )}
    </div>
  );
}
