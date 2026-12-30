import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from 'drizzle-orm';
import { db } from './index.ts';
import {
  articles,
  brands,
  categories,
  comparisons,
  customerReviews,
  dealerLeads,
  products,
} from './schema.ts';

const productProjection = {
  id: products.id,
  slug: products.slug,
  nameHi: products.nameHi,
  nameEn: products.nameEn,
  brandId: products.brandId,
  categoryId: products.categoryId,
  brandName: brands.name,
  brandSlug: brands.slug,
  categorySlug: categories.slug,
  categoryNameHi: categories.nameHi,
  categoryNameEn: categories.nameEn,
  modelNumber: products.modelNumber,
  priceInr: products.priceInr,
  priceType: products.priceType,
  priceSource: products.priceSource,
  priceUpdatedAt: products.priceUpdatedAt,
  rating: products.rating,
  reviewCount: products.reviewCount,
  imageUrl: products.imageUrl,
  galleryUrls: products.galleryUrls,
  amazonUrl: products.amazonUrl,
  flipkartUrl: products.flipkartUrl,
  datasheetUrl: products.datasheetUrl,
  datasheetSource: products.datasheetSource,
  isFeatured: products.isFeatured,
  isLatest: products.isLatest,
  overviewHi: products.overviewHi,
  overviewEn: products.overviewEn,
  keyFeaturesHi: products.keyFeaturesHi,
  keyFeaturesEn: products.keyFeaturesEn,
  prosHi: products.prosHi,
  prosEn: products.prosEn,
  consHi: products.consHi,
  consEn: products.consEn,
  performanceInfoHi: products.performanceInfoHi,
  performanceInfoEn: products.performanceInfoEn,
  warrantyInfoHi: products.warrantyInfoHi,
  warrantyInfoEn: products.warrantyInfoEn,
  installationReqsHi: products.installationReqsHi,
  installationReqsEn: products.installationReqsEn,
  whoShouldBuyHi: products.whoShouldBuyHi,
  whoShouldBuyEn: products.whoShouldBuyEn,
  expertReviewHi: products.expertReviewHi,
  expertReviewEn: products.expertReviewEn,
  faqs: products.faqs,
  specs: products.specs,
  wattageNumeric: products.wattageNumeric,
  capacityKwNumeric: products.capacityKwNumeric,
  batteryAhNumeric: products.batteryAhNumeric,
  efficiencyNumeric: products.efficiencyNumeric,
  warrantyYearsNumeric: products.warrantyYearsNumeric,
  technologyTag: products.technologyTag,
  seoTitle: products.seoTitle,
  seoDescription: products.seoDescription,
  createdAt: products.createdAt,
  updatedAt: products.updatedAt,
};

export interface ProductQueryParams {
  q?: string;
  category?: string;
  brand?: string;
  technology?: string;
  minPrice?: number;
  maxPrice?: number;
  minWatt?: number;
  maxWatt?: number;
  minEfficiency?: number;
  minWarranty?: number;
  minRating?: number;
  featured?: boolean;
  latest?: boolean;
  sort?: string;
  limit?: number;
  offset?: number;
}

export async function queryProducts(params: ProductQueryParams = {}) {
  try {
    const conditions: SQL[] = [];

    if (params.q && params.q.trim()) {
      const term = `%${params.q.trim()}%`;
      conditions.push(
        or(
          ilike(products.nameEn, term),
          ilike(products.nameHi, term),
          ilike(products.modelNumber, term),
          ilike(brands.name, term),
          ilike(categories.nameEn, term),
          ilike(products.technologyTag, term),
        )!,
      );
    }

    if (params.category && params.category !== 'all') {
      conditions.push(eq(categories.slug, params.category));
    }
    if (params.brand && params.brand !== 'all') {
      conditions.push(eq(brands.slug, params.brand));
    }
    if (params.technology && params.technology !== 'all') {
      conditions.push(ilike(products.technologyTag, `%${params.technology}%`));
    }
    if (params.minPrice !== undefined && Number.isFinite(params.minPrice)) {
      conditions.push(gte(products.priceInr, params.minPrice));
    }
    if (params.maxPrice !== undefined && Number.isFinite(params.maxPrice)) {
      conditions.push(lte(products.priceInr, params.maxPrice));
    }
    if (params.minWatt !== undefined && Number.isFinite(params.minWatt)) {
      conditions.push(gte(products.wattageNumeric, params.minWatt));
    }
    if (params.maxWatt !== undefined && Number.isFinite(params.maxWatt)) {
      conditions.push(lte(products.wattageNumeric, params.maxWatt));
    }
    if (params.minEfficiency !== undefined && Number.isFinite(params.minEfficiency)) {
      conditions.push(gte(products.efficiencyNumeric, params.minEfficiency));
    }
    if (params.minWarranty !== undefined && Number.isFinite(params.minWarranty)) {
      conditions.push(gte(products.warrantyYearsNumeric, params.minWarranty));
    }
    if (params.minRating !== undefined && Number.isFinite(params.minRating)) {
      conditions.push(gte(products.rating, params.minRating));
    }
    if (params.featured) conditions.push(eq(products.isFeatured, true));
    if (params.latest) conditions.push(eq(products.isLatest, true));

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    let orderBy;
    switch (params.sort) {
      case 'price_asc':
        orderBy = asc(products.priceInr);
        break;
      case 'price_desc':
        orderBy = desc(products.priceInr);
        break;
      case 'efficiency_desc':
        orderBy = desc(products.efficiencyNumeric);
        break;
      case 'watt_desc':
        orderBy = desc(products.wattageNumeric);
        break;
      case 'latest':
        orderBy = desc(products.createdAt);
        break;
      default:
        orderBy = [desc(products.isFeatured), desc(products.updatedAt)];
    }

    const limit = Math.min(Math.max(params.limit ?? 50, 1), 100);
    const offset = Math.max(params.offset ?? 0, 0);

    const rows = await db
      .select(productProjection)
      .from(products)
      .innerJoin(brands, eq(products.brandId, brands.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(whereClause)
      .orderBy(...(Array.isArray(orderBy) ? orderBy : [orderBy]))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(products)
      .innerJoin(brands, eq(products.brandId, brands.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(whereClause);

    return { items: rows, total };
  } catch (error) {
    console.error('queryProducts failed:', error);
    throw new Error('Failed to load products.', { cause: error });
  }
}

export async function getProductBySlug(slug: string) {
  try {
    const rows = await db
      .select(productProjection)
      .from(products)
      .innerJoin(brands, eq(products.brandId, brands.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(eq(products.slug, slug))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('getProductBySlug failed:', error);
    throw new Error('Failed to load product.', { cause: error });
  }
}

export async function getProductsBySlugs(slugs: string[]) {
  if (slugs.length === 0) return [];
  try {
    const rows = await db
      .select(productProjection)
      .from(products)
      .innerJoin(brands, eq(products.brandId, brands.id))
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .where(inArray(products.slug, slugs));
    const map = new Map(rows.map((r) => [r.slug, r]));
    return slugs.map((s) => map.get(s)).filter(Boolean);
  } catch (error) {
    console.error('getProductsBySlugs failed:', error);
    throw new Error('Failed to load comparison products.', { cause: error });
  }
}

export async function recalculateProductRating(productId: number) {
  const [agg] = await db
    .select({
      avgRating: sql<number | null>`avg(${customerReviews.rating})::real`,
      cnt: sql<number>`count(*)::int`,
    })
    .from(customerReviews)
    .where(
      and(
        eq(customerReviews.productId, productId),
        eq(customerReviews.status, 'approved'),
      ),
    );
  await db
    .update(products)
    .set({
      rating: agg?.cnt ? Number(agg.avgRating?.toFixed(1)) : null,
      reviewCount: agg?.cnt ?? 0,
      updatedAt: new Date(),
    })
    .where(eq(products.id, productId));
}

export async function getAllCategoriesWithCounts() {
  try {
    return await db
      .select({
        id: categories.id,
        slug: categories.slug,
        nameHi: categories.nameHi,
        nameEn: categories.nameEn,
        descriptionHi: categories.descriptionHi,
        descriptionEn: categories.descriptionEn,
        sortOrder: categories.sortOrder,
        productCount: sql<number>`count(${products.id})::int`,
      })
      .from(categories)
      .leftJoin(products, eq(products.categoryId, categories.id))
      .groupBy(categories.id)
      .orderBy(asc(categories.sortOrder), asc(categories.nameEn));
  } catch (error) {
    console.error('getAllCategoriesWithCounts failed:', error);
    throw new Error('Failed to load categories.', { cause: error });
  }
}

export async function getAllBrands() {
  try {
    return await db.select().from(brands).orderBy(asc(brands.name));
  } catch (error) {
    console.error('getAllBrands failed:', error);
    throw new Error('Failed to load brands.', { cause: error });
  }
}

export async function getAdminStats() {
  try {
    const [[p], [b], [c], [a], [l], [r], [cmp]] = await Promise.all([
      db.select({ n: sql<number>`count(*)::int` }).from(products),
      db.select({ n: sql<number>`count(*)::int` }).from(brands),
      db.select({ n: sql<number>`count(*)::int` }).from(categories),
      db.select({ n: sql<number>`count(*)::int` }).from(articles),
      db.select({ n: sql<number>`count(*)::int` }).from(dealerLeads),
      db.select({ n: sql<number>`count(*)::int` }).from(customerReviews),
      db.select({ n: sql<number>`count(*)::int` }).from(comparisons),
    ]);
    return {
      products: p?.n ?? 0,
      brands: b?.n ?? 0,
      categories: c?.n ?? 0,
      articles: a?.n ?? 0,
      leads: l?.n ?? 0,
      reviews: r?.n ?? 0,
      comparisons: cmp?.n ?? 0,
    };
  } catch (error) {
    console.error('getAdminStats failed:', error);
    throw new Error('Failed to load stats.', { cause: error });
  }
}
