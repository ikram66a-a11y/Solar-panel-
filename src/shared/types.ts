import type { ProductFaq, ProductSpecs } from '../db/schema.ts';

export type Language = 'hi' | 'en';

export interface BrandDTO {
  id: number;
  name: string;
  slug: string;
  country: string | null;
  websiteUrl: string | null;
  descriptionHi: string | null;
  descriptionEn: string | null;
}

export interface CategoryDTO {
  id: number;
  slug: string;
  nameHi: string;
  nameEn: string;
  descriptionHi: string | null;
  descriptionEn: string | null;
  sortOrder: number;
  productCount?: number;
}

export interface ProductDTO {
  id: number;
  slug: string;
  nameHi: string;
  nameEn: string;
  brandId: number;
  categoryId: number;
  brandName: string;
  brandSlug: string;
  categorySlug: string;
  categoryNameHi: string;
  categoryNameEn: string;
  modelNumber: string;
  priceInr: number | null;
  priceType: 'estimated' | 'verified' | 'unavailable';
  priceSource: string | null;
  priceUpdatedAt: string | null;
  rating: number | null;
  reviewCount: number;
  imageUrl: string | null;
  galleryUrls: string[];
  amazonUrl: string | null;
  flipkartUrl: string | null;
  datasheetUrl: string | null;
  datasheetSource: string | null;
  isFeatured: boolean;
  isLatest: boolean;
  overviewHi: string | null;
  overviewEn: string | null;
  keyFeaturesHi: string[];
  keyFeaturesEn: string[];
  prosHi: string[];
  prosEn: string[];
  consHi: string[];
  consEn: string[];
  performanceInfoHi: string | null;
  performanceInfoEn: string | null;
  warrantyInfoHi: string | null;
  warrantyInfoEn: string | null;
  installationReqsHi: string | null;
  installationReqsEn: string | null;
  whoShouldBuyHi: string | null;
  whoShouldBuyEn: string | null;
  expertReviewHi: string | null;
  expertReviewEn: string | null;
  faqs: ProductFaq[];
  specs: ProductSpecs;
  wattageNumeric: number | null;
  capacityKwNumeric: number | null;
  batteryAhNumeric: number | null;
  efficiencyNumeric: number | null;
  warrantyYearsNumeric: number | null;
  technologyTag: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ComparisonDTO {
  id: number;
  slug: string;
  titleHi: string;
  titleEn: string;
  descriptionHi: string | null;
  descriptionEn: string | null;
  productSlugs: string[];
  isPopular: boolean;
  products?: ProductDTO[];
}

export interface ArticleDTO {
  id: number;
  slug: string;
  type: 'guide' | 'news' | 'review';
  category: string | null;
  titleHi: string;
  titleEn: string;
  excerptHi: string | null;
  excerptEn: string | null;
  contentHi: string;
  contentEn: string;
  authorName: string | null;
  imageUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  isPublished: boolean;
  publishedAt: string;
}

export interface CustomerReviewDTO {
  id: number;
  productId: number;
  productNameEn?: string;
  productSlug?: string;
  reviewerName: string;
  rating: number;
  title: string;
  comment: string;
  isVerified: boolean;
  status: string;
  createdAt: string;
}

export interface DealerLeadDTO {
  id: number;
  productId: number | null;
  productName: string | null;
  fullName: string;
  phone: string;
  email: string | null;
  city: string;
  state: string;
  monthlyBillInr: number | null;
  roofAreaSqft: number | null;
  systemRequirement: string | null;
  leadType: string;
  notes: string | null;
  status: string;
  createdAt: string;
}
