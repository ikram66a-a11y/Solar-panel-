import type { Language } from '../shared/types.ts';

export function formatInr(amount: number | null | undefined, lang: Language = 'hi'): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return lang === 'hi' ? 'कीमत उपलब्ध नहीं' : 'Price unavailable';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDate(iso: string | null | undefined, lang: Language = 'hi'): string {
  if (!iso) return lang === 'hi' ? 'अद्यतन तिथि उपलब्ध नहीं' : 'Not available';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function pickText(
  lang: Language,
  hi: string | null | undefined,
  en: string | null | undefined,
): string {
  if (lang === 'hi') return hi?.trim() || en?.trim() || '';
  return en?.trim() || hi?.trim() || '';
}

export function getPriceTypeLabel(
  type: 'estimated' | 'verified' | 'unavailable',
  lang: Language,
): string {
  if (type === 'verified') return lang === 'hi' ? 'सत्यापित कीमत' : 'Verified price';
  if (type === 'estimated') return lang === 'hi' ? 'अनुमानित बाज़ार कीमत' : 'Estimated price';
  return lang === 'hi' ? 'कीमत उपलब्ध नहीं' : 'Price unavailable';
}

export function isExternalHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const T = {
  hi: {
    brand: 'SolarCompare India',
    navCatalog: 'उत्पाद',
    navCompare: 'तुलना',
    navCalculators: 'कैलकुलेटर',
    navGuides: 'गाइड व न्यूज़',
    navAdmin: 'एडमिन',
    getQuote: 'कोटेशन लें',
    searchPlaceholder: 'खोजें: 550W पैनल, 3kW इन्वर्टर, 150Ah बैटरी, Waaree, Luminous...',
    searchBtn: 'खोजें',
    viewDetails: 'पूरी जानकारी',
    addToCompare: 'तुलना में जोड़ें',
    addedCompare: 'तुलना में जुड़ा',
    compareNow: 'अभी तुलना करें',
    clearAll: 'साफ़ करें',
    bestPanelsTitle: 'भारत के बेहतरीन सोलर पैनल',
    bestInvertersTitle: 'बेहतरीन सोलर इन्वर्टर',
    featuredTitle: 'प्रमुख सोलर उत्पाद',
    latestTitle: 'नवीनतम सोलर उत्पाद',
    popularComparisonsTitle: 'लोकप्रिय सोलर तुलनाएं',
    batteryComparisonTitle: 'सोलर बैटरी तुलना (ट्यूबलर बनाम लिथियम)',
    newsGuidesTitle: 'ताज़ा सोलर न्यूज़ और खरीदारी गाइड',
    brandsTitle: 'लोकप्रिय सोलर ब्रांड्स',
    viewAll: 'सभी देखें',
    notAvailable: 'उपलब्ध नहीं',
    affiliateDisclosure:
      'अस्वीकरण: कुछ बाहरी खरीद लिंक (Amazon/Flipkart) एफ़िलिएट लिंक हो सकते हैं। इससे आपके लिए कीमत नहीं बदलती। प्रदर्शित कीमतें व स्पेसिफिकेशन आधिकारिक डेटाशीट और बाज़ार आकलन पर आधारित हैं।',
    priceDisclaimer:
      'दिखाई गई अनुमानित कीमतें लाइव ई-कॉमर्स कीमत नहीं हैं। अंतिम कीमत के लिए विक्रेता या डीलर से पुष्टि करें।',
  },
  en: {
    brand: 'SolarCompare India',
    navCatalog: 'Products',
    navCompare: 'Compare',
    navCalculators: 'Calculators',
    navGuides: 'Guides & News',
    navAdmin: 'Admin',
    getQuote: 'Get Quote',
    searchPlaceholder: 'Search 550W panel, 3kW inverter, 150Ah battery, Waaree, Luminous...',
    searchBtn: 'Search',
    viewDetails: 'View Details',
    addToCompare: 'Compare',
    addedCompare: 'Added',
    compareNow: 'Compare Now',
    clearAll: 'Clear',
    bestPanelsTitle: 'Best Solar Panels in India',
    bestInvertersTitle: 'Best Solar Inverters',
    featuredTitle: 'Featured Solar Products',
    latestTitle: 'Latest Solar Products',
    popularComparisonsTitle: 'Popular Solar Comparisons',
    batteryComparisonTitle: 'Solar Battery Comparison (Tubular vs Lithium)',
    newsGuidesTitle: 'Latest Solar News & Buying Guides',
    brandsTitle: 'Popular Solar Brands',
    viewAll: 'View all',
    notAvailable: 'Not available',
    affiliateDisclosure:
      'Disclosure: Some outbound purchase buttons (Amazon/Flipkart) may be affiliate links at no extra cost to you. Specifications reflect manufacturer public series data; always verify exact SKU datasheets before purchase.',
    priceDisclaimer:
      'Estimated prices are indicative market ranges, not live retail prices. Confirm final quotes with dealers or stores.',
  },
} as const;
