import { z } from 'zod';

export function isSafeUrl(val: string | null | undefined, allowRelative = false): boolean {
  if (!val || !val.trim()) return true;
  const trimmed = val.trim();
  if (allowRelative && (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/'))) {
    return !trimmed.includes('..');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function sanitizeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 120);
}

export function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const optionalUrl = z
  .string()
  .max(500)
  .nullable()
  .optional()
  .refine((v) => isSafeUrl(v, false), 'Must be a valid http/https URL');

const optionalImageUrl = z
  .string()
  .max(500)
  .nullable()
  .optional()
  .refine((v) => isSafeUrl(v, true), 'Must be a valid http/https or uploaded image path');

export const faqItemSchema = z.object({
  qHi: z.string().max(400),
  qEn: z.string().max(400),
  aHi: z.string().max(1500),
  aEn: z.string().max(1500),
});

export const productInputSchema = z.object({
  slug: z.string().min(2).max(120),
  nameHi: z.string().min(2).max(200),
  nameEn: z.string().min(2).max(200),
  brandId: z.coerce.number().int().positive(),
  categoryId: z.coerce.number().int().positive(),
  modelNumber: z.string().min(1).max(120),
  priceInr: z.coerce.number().int().nonnegative().max(100000000).nullable().optional(),
  priceType: z.enum(['estimated', 'verified', 'unavailable']).default('estimated'),
  priceSource: z.string().max(240).nullable().optional(),
  imageUrl: optionalImageUrl,
  galleryUrls: z.array(z.string().max(500).refine((v) => isSafeUrl(v, true))).max(12).optional().default([]),
  amazonUrl: optionalUrl,
  flipkartUrl: optionalUrl,
  datasheetUrl: optionalUrl,
  datasheetSource: z.string().max(240).nullable().optional(),
  isFeatured: z.boolean().optional().default(false),
  isLatest: z.boolean().optional().default(false),
  overviewHi: z.string().max(3000).nullable().optional(),
  overviewEn: z.string().max(3000).nullable().optional(),
  keyFeaturesHi: z.array(z.string().max(300)).max(20).optional().default([]),
  keyFeaturesEn: z.array(z.string().max(300)).max(20).optional().default([]),
  prosHi: z.array(z.string().max(300)).max(20).optional().default([]),
  prosEn: z.array(z.string().max(300)).max(20).optional().default([]),
  consHi: z.array(z.string().max(300)).max(20).optional().default([]),
  consEn: z.array(z.string().max(300)).max(20).optional().default([]),
  performanceInfoHi: z.string().max(2000).nullable().optional(),
  performanceInfoEn: z.string().max(2000).nullable().optional(),
  warrantyInfoHi: z.string().max(1500).nullable().optional(),
  warrantyInfoEn: z.string().max(1500).nullable().optional(),
  installationReqsHi: z.string().max(1500).nullable().optional(),
  installationReqsEn: z.string().max(1500).nullable().optional(),
  whoShouldBuyHi: z.string().max(1500).nullable().optional(),
  whoShouldBuyEn: z.string().max(1500).nullable().optional(),
  expertReviewHi: z.string().max(4000).nullable().optional(),
  expertReviewEn: z.string().max(4000).nullable().optional(),
  faqs: z.array(faqItemSchema).max(15).optional().default([]),
  specs: z.record(z.string(), z.union([z.string().max(300), z.number(), z.null()])).optional().default({}),
  wattageNumeric: z.coerce.number().int().nonnegative().nullable().optional(),
  capacityKwNumeric: z.coerce.number().nonnegative().nullable().optional(),
  batteryAhNumeric: z.coerce.number().int().nonnegative().nullable().optional(),
  efficiencyNumeric: z.coerce.number().nonnegative().max(100).nullable().optional(),
  warrantyYearsNumeric: z.coerce.number().int().nonnegative().max(50).nullable().optional(),
  technologyTag: z.string().max(80).nullable().optional(),
  seoTitle: z.string().max(180).nullable().optional(),
  seoDescription: z.string().max(320).nullable().optional(),
});

export const brandInputSchema = z.object({
  name: z.string().min(1).max(120),
  slug: z.string().min(1).max(100),
  country: z.string().max(80).nullable().optional(),
  websiteUrl: optionalUrl,
  descriptionHi: z.string().max(600).nullable().optional(),
  descriptionEn: z.string().max(600).nullable().optional(),
});

export const categoryInputSchema = z.object({
  slug: z.string().min(1).max(100),
  nameHi: z.string().min(1).max(100),
  nameEn: z.string().min(1).max(100),
  descriptionHi: z.string().max(500).nullable().optional(),
  descriptionEn: z.string().max(500).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(999).optional().default(0),
});

export const articleInputSchema = z.object({
  slug: z.string().min(2).max(120),
  type: z.enum(['guide', 'news', 'review']).default('guide'),
  category: z.string().max(80).nullable().optional(),
  titleHi: z.string().min(2).max(220),
  titleEn: z.string().min(2).max(220),
  excerptHi: z.string().max(500).nullable().optional(),
  excerptEn: z.string().max(500).nullable().optional(),
  contentHi: z.string().min(5).max(30000),
  contentEn: z.string().min(5).max(30000),
  authorName: z.string().max(120).nullable().optional(),
  imageUrl: optionalImageUrl,
  seoTitle: z.string().max(180).nullable().optional(),
  seoDescription: z.string().max(320).nullable().optional(),
  isPublished: z.boolean().optional().default(true),
});

export const comparisonInputSchema = z.object({
  slug: z.string().min(2).max(140),
  titleHi: z.string().min(2).max(200),
  titleEn: z.string().min(2).max(200),
  descriptionHi: z.string().max(500).nullable().optional(),
  descriptionEn: z.string().max(500).nullable().optional(),
  productSlugs: z.array(z.string().min(1).max(120)).min(2).max(4),
  isPopular: z.boolean().optional().default(true),
});

export const reviewInputSchema = z.object({
  reviewerName: z.string().min(2).max(100),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().min(2).max(160),
  comment: z.string().min(10).max(2000),
});

export const leadInputSchema = z.object({
  productId: z.coerce.number().int().positive().nullable().optional(),
  productName: z.string().max(200).nullable().optional(),
  fullName: z.string().min(2).max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{10,16}$/, 'Enter a valid Indian phone number'),
  email: z.string().email().max(160).nullable().optional().or(z.literal('')),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  monthlyBillInr: z.coerce.number().int().nonnegative().max(10000000).nullable().optional(),
  roofAreaSqft: z.coerce.number().int().nonnegative().max(1000000).nullable().optional(),
  systemRequirement: z.string().max(120).nullable().optional(),
  leadType: z.enum(['dealer_price', 'installation_quote']).default('installation_quote'),
  notes: z.string().max(1000).nullable().optional(),
});
