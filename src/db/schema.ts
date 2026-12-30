import {
  boolean,
  integer,
  jsonb,
  pgTable,
  real,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface ProductFaq {
  qHi: string;
  qEn: string;
  aHi: string;
  aEn: string;
}

export type ProductSpecs = Record<string, string | number | null>;

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('user'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const brands = pgTable('brands', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  country: text('country').default('India'),
  websiteUrl: text('website_url'),
  descriptionHi: text('description_hi'),
  descriptionEn: text('description_en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameHi: text('name_hi').notNull(),
  nameEn: text('name_en').notNull(),
  descriptionHi: text('description_hi'),
  descriptionEn: text('description_en'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  nameHi: text('name_hi').notNull(),
  nameEn: text('name_en').notNull(),
  brandId: integer('brand_id')
    .references(() => brands.id, { onDelete: 'restrict' })
    .notNull(),
  categoryId: integer('category_id')
    .references(() => categories.id, { onDelete: 'restrict' })
    .notNull(),
  modelNumber: text('model_number').notNull(),
  priceInr: integer('price_inr'),
  priceType: text('price_type').notNull().default('estimated'), // estimated | verified | unavailable
  priceSource: text('price_source'),
  priceUpdatedAt: timestamp('price_updated_at').defaultNow(),
  rating: real('rating'), // null until verified reviews exist
  reviewCount: integer('review_count').notNull().default(0),
  imageUrl: text('image_url'),
  galleryUrls: jsonb('gallery_urls').$type<string[]>().notNull().default([]),
  amazonUrl: text('amazon_url'),
  flipkartUrl: text('flipkart_url'),
  datasheetUrl: text('datasheet_url'),
  datasheetSource: text('datasheet_source'),
  isFeatured: boolean('is_featured').notNull().default(false),
  isLatest: boolean('is_latest').notNull().default(false),
  overviewHi: text('overview_hi'),
  overviewEn: text('overview_en'),
  keyFeaturesHi: jsonb('key_features_hi').$type<string[]>().notNull().default([]),
  keyFeaturesEn: jsonb('key_features_en').$type<string[]>().notNull().default([]),
  prosHi: jsonb('pros_hi').$type<string[]>().notNull().default([]),
  prosEn: jsonb('pros_en').$type<string[]>().notNull().default([]),
  consHi: jsonb('cons_hi').$type<string[]>().notNull().default([]),
  consEn: jsonb('cons_en').$type<string[]>().notNull().default([]),
  performanceInfoHi: text('performance_info_hi'),
  performanceInfoEn: text('performance_info_en'),
  warrantyInfoHi: text('warranty_info_hi'),
  warrantyInfoEn: text('warranty_info_en'),
  installationReqsHi: text('installation_reqs_hi'),
  installationReqsEn: text('installation_reqs_en'),
  whoShouldBuyHi: text('who_should_buy_hi'),
  whoShouldBuyEn: text('who_should_buy_en'),
  expertReviewHi: text('expert_review_hi'),
  expertReviewEn: text('expert_review_en'),
  faqs: jsonb('faqs').$type<ProductFaq[]>().notNull().default([]),
  specs: jsonb('specs').$type<ProductSpecs>().notNull().default({}),
  wattageNumeric: integer('wattage_numeric'),
  capacityKwNumeric: real('capacity_kw_numeric'),
  batteryAhNumeric: integer('battery_ah_numeric'),
  efficiencyNumeric: real('efficiency_numeric'),
  warrantyYearsNumeric: integer('warranty_years_numeric'),
  technologyTag: text('technology_tag'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const comparisons = pgTable('comparisons', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  titleHi: text('title_hi').notNull(),
  titleEn: text('title_en').notNull(),
  descriptionHi: text('description_hi'),
  descriptionEn: text('description_en'),
  productSlugs: jsonb('product_slugs').$type<string[]>().notNull().default([]),
  isPopular: boolean('is_popular').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const articles = pgTable('articles', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  type: text('type').notNull().default('guide'), // guide | news | review
  category: text('category').default('General'),
  titleHi: text('title_hi').notNull(),
  titleEn: text('title_en').notNull(),
  excerptHi: text('excerpt_hi'),
  excerptEn: text('excerpt_en'),
  contentHi: text('content_hi').notNull(),
  contentEn: text('content_en').notNull(),
  authorName: text('author_name').default('SolarCompare Editorial'),
  imageUrl: text('image_url'),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  isPublished: boolean('is_published').notNull().default(true),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
});

export const customerReviews = pgTable('customer_reviews', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id, { onDelete: 'cascade' })
    .notNull(),
  reviewerName: text('reviewer_name').notNull(),
  rating: integer('rating').notNull(),
  title: text('title').notNull(),
  comment: text('comment').notNull(),
  isVerified: boolean('is_verified').notNull().default(false),
  status: text('status').notNull().default('pending'), // pending | approved | rejected
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const dealerLeads = pgTable('dealer_leads', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').references(() => products.id, {
    onDelete: 'set null',
  }),
  productName: text('product_name'),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  city: text('city').notNull(),
  state: text('state').notNull(),
  monthlyBillInr: integer('monthly_bill_inr'),
  roofAreaSqft: integer('roof_area_sqft'),
  systemRequirement: text('system_requirement'),
  leadType: text('lead_type').notNull().default('installation_quote'), // dealer_price | installation_quote
  notes: text('notes'),
  status: text('status').notNull().default('new'), // new | contacted | qualified | closed
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
