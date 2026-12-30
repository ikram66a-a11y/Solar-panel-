import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import { and, desc, eq, ne } from 'drizzle-orm';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  articles,
  brands,
  categories,
  comparisons,
  customerReviews,
  dealerLeads,
  products,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  getAdminStats,
  getAllBrands,
  getAllCategoriesWithCounts,
  getProductBySlug,
  getProductsBySlugs,
  queryProducts,
  recalculateProductRating,
} from './src/db/queries.ts';
import {
  articleInputSchema,
  brandInputSchema,
  categoryInputSchema,
  comparisonInputSchema,
  escapeXml,
  leadInputSchema,
  productInputSchema,
  reviewInputSchema,
  sanitizeSlug,
} from './src/lib/validation.ts';
import { requireAdmin, type AuthRequest } from './src/middleware/auth.ts';

dotenv.config();

const PORT = Number(process.env['PORT'] ?? 3000);
const isProduction = process.env['NODE_ENV'] === 'production';
const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME[file.mimetype] ?? '.jpg';
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage: uploadStorage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME[file.mimetype]) {
      cb(new Error('Only JPG, PNG, and WEBP image files are allowed.'));
      return;
    }
    cb(null, true);
  },
});

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// Baseline security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Serve uploaded product images safely
app.use(
  '/uploads',
  express.static(UPLOADS_DIR, {
    fallthrough: false,
    dotfiles: 'deny',
    maxAge: '7d',
  }),
);

// Helper to ensure initial catalog is seeded lazily on first DB route hit
async function withSeed(
  _req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await ensureSeeded();
    next();
  } catch (error) {
    console.error('Database initialization error:', error);
    _res.status(503).json({ error: 'Database is temporarily unavailable.' });
  }
}

// SEO: robots.txt
app.get('/robots.txt', (req, res) => {
  const baseUrl = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
  res
    .type('text/plain')
    .send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\n\nSitemap: ${baseUrl}/sitemap.xml\n`,
    );
});

// SEO: dynamic XML sitemap
app.get('/sitemap.xml', withSeed, async (req, res) => {
  try {
    const baseUrl = (
      process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`
    ).replace(/\/+$/, '');
    const [cats, prods, cmps, arts] = await Promise.all([
      db.select({ slug: categories.slug }).from(categories),
      db
        .select({
          slug: products.slug,
          catSlug: categories.slug,
          updatedAt: products.updatedAt,
        })
        .from(products)
        .innerJoin(categories, eq(products.categoryId, categories.id)),
      db.select({ slug: comparisons.slug }).from(comparisons),
      db
        .select({ slug: articles.slug, publishedAt: articles.publishedAt })
        .from(articles)
        .where(eq(articles.isPublished, true)),
    ]);

    const urls: Array<{ loc: string; lastmod?: string }> = [
      { loc: `${baseUrl}/` },
      { loc: `${baseUrl}/best-solar-panels-in-india/` },
      { loc: `${baseUrl}/compare/` },
      { loc: `${baseUrl}/calculators/` },
      { loc: `${baseUrl}/guides/` },
      ...cats.map((c) => ({ loc: `${baseUrl}/${c.slug}/` })),
      ...prods.map((p) => ({
        loc: `${baseUrl}/${p.catSlug}/${p.slug}/`,
        lastmod: p.updatedAt?.toISOString().slice(0, 10),
      })),
      ...cmps.map((c) => ({ loc: `${baseUrl}/compare/${c.slug}/` })),
      ...arts.map((a) => ({
        loc: `${baseUrl}/guides/${a.slug}/`,
        lastmod: a.publishedAt?.toISOString().slice(0, 10),
      })),
    ];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url><loc>${escapeXml(u.loc)}</loc>${
            u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''
          }</url>`,
      )
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  } catch (error) {
    console.error('Sitemap error:', error);
    res.status(500).send('Unable to generate sitemap');
  }
});

// ---- PUBLIC API ----

app.get('/api/home', withSeed, async (_req, res) => {
  try {
    const [
      cats,
      brandRows,
      featuredRes,
      latestRes,
      panelRes,
      inverterRes,
      batteryRes,
      cmpRows,
      articleRows,
    ] = await Promise.all([
      getAllCategoriesWithCounts(),
      getAllBrands(),
      queryProducts({ featured: true, limit: 8 }),
      queryProducts({ latest: true, limit: 8, sort: 'latest' }),
      queryProducts({ category: 'solar-panels', limit: 4, sort: 'efficiency_desc' }),
      queryProducts({ category: 'solar-inverters', limit: 4 }),
      queryProducts({ category: 'solar-batteries', limit: 4 }),
      db
        .select()
        .from(comparisons)
        .where(eq(comparisons.isPopular, true))
        .orderBy(desc(comparisons.id))
        .limit(6),
      db
        .select()
        .from(articles)
        .where(eq(articles.isPublished, true))
        .orderBy(desc(articles.publishedAt))
        .limit(6),
    ]);

    // Hydrate comparison previews
    const cmpSlugs = Array.from(
      new Set(cmpRows.flatMap((c) => c.productSlugs ?? [])),
    );
    const cmpProducts = await getProductsBySlugs(cmpSlugs);
    const prodMap = new Map(cmpProducts.map((p) => [p!.slug, p!]));
    const hydratedComparisons = cmpRows.map((c) => ({
      ...c,
      products: (c.productSlugs ?? [])
        .map((s) => prodMap.get(s))
        .filter(Boolean),
    }));

    res.json({
      categories: cats,
      brands: brandRows,
      featuredProducts: featuredRes.items,
      latestProducts: latestRes.items,
      bestPanels: panelRes.items,
      bestInverters: inverterRes.items,
      batteries: batteryRes.items,
      popularComparisons: hydratedComparisons,
      articles: articleRows,
    });
  } catch (error) {
    console.error('/api/home error:', error);
    res.status(500).json({ error: 'Failed to load homepage data.' });
  }
});

app.get('/api/categories', withSeed, async (_req, res) => {
  try {
    res.json({ categories: await getAllCategoriesWithCounts() });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load categories.' });
  }
});

app.get('/api/brands', withSeed, async (_req, res) => {
  try {
    res.json({ brands: await getAllBrands() });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load brands.' });
  }
});

app.get('/api/products', withSeed, async (req, res) => {
  try {
    const num = (v: unknown): number | undefined => {
      if (typeof v !== 'string' || !v.trim()) return undefined;
      const n = Number(v);
      return Number.isFinite(n) ? n : undefined;
    };
    const result = await queryProducts({
      q: typeof req.query['q'] === 'string' ? req.query['q'] : undefined,
      category:
        typeof req.query['category'] === 'string'
          ? req.query['category']
          : undefined,
      brand:
        typeof req.query['brand'] === 'string' ? req.query['brand'] : undefined,
      technology:
        typeof req.query['technology'] === 'string'
          ? req.query['technology']
          : undefined,
      minPrice: num(req.query['minPrice']),
      maxPrice: num(req.query['maxPrice']),
      minWatt: num(req.query['minWatt']),
      maxWatt: num(req.query['maxWatt']),
      minEfficiency: num(req.query['minEfficiency']),
      minWarranty: num(req.query['minWarranty']),
      minRating: num(req.query['minRating']),
      featured: req.query['featured'] === 'true',
      latest: req.query['latest'] === 'true',
      sort:
        typeof req.query['sort'] === 'string' ? req.query['sort'] : undefined,
      limit: num(req.query['limit']),
      offset: num(req.query['offset']),
    });
    res.json(result);
  } catch (error) {
    console.error('/api/products error:', error);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

app.get('/api/products/:slug', withSeed, async (req, res) => {
  try {
    const product = await getProductBySlug(String(req.params['slug']));
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const [reviews, relatedRes, cmpRows] = await Promise.all([
      db
        .select()
        .from(customerReviews)
        .where(
          and(
            eq(customerReviews.productId, product.id),
            eq(customerReviews.status, 'approved'),
          ),
        )
        .orderBy(desc(customerReviews.createdAt)),
      queryProducts({ category: product.categorySlug, limit: 6 }),
      db.select().from(comparisons).orderBy(desc(comparisons.id)).limit(20),
    ]);

    const related = relatedRes.items
      .filter((p) => p.slug !== product.slug)
      .slice(0, 4);
    const matchingComparisons = cmpRows.filter((c) =>
      (c.productSlugs ?? []).includes(product.slug),
    );

    res.json({
      product,
      reviews,
      related,
      comparisons: matchingComparisons,
    });
  } catch (error) {
    console.error('/api/products/:slug error:', error);
    res.status(500).json({ error: 'Failed to load product details.' });
  }
});

app.post('/api/products/:slug/reviews', withSeed, async (req, res) => {
  try {
    const product = await getProductBySlug(String(req.params['slug']));
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const parsed = reviewInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid review data.',
        details: parsed.error.flatten(),
      });
      return;
    }
    const [created] = await db
      .insert(customerReviews)
      .values({
        productId: product.id,
        reviewerName: parsed.data.reviewerName.trim(),
        rating: parsed.data.rating,
        title: parsed.data.title.trim(),
        comment: parsed.data.comment.trim(),
        isVerified: false,
        status: 'pending',
      })
      .returning();

    res.status(201).json({
      review: created,
      message: 'Review submitted for editorial moderation before publishing.',
    });
  } catch (error) {
    console.error('Review submit error:', error);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

app.get('/api/compare', withSeed, async (req, res) => {
  try {
    const raw =
      typeof req.query['slugs'] === 'string' ? req.query['slugs'] : '';
    const slugs = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);
    const items = await getProductsBySlugs(slugs);
    res.json({ products: items });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load comparison.' });
  }
});

app.get('/api/comparisons', withSeed, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(comparisons)
      .orderBy(desc(comparisons.isPopular), desc(comparisons.id));
    const allSlugs = Array.from(
      new Set(rows.flatMap((r) => r.productSlugs ?? [])),
    );
    const prods = await getProductsBySlugs(allSlugs);
    const map = new Map(prods.map((p) => [p!.slug, p!]));
    res.json({
      comparisons: rows.map((r) => ({
        ...r,
        products: (r.productSlugs ?? [])
          .map((s) => map.get(s))
          .filter(Boolean),
      })),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load comparisons.' });
  }
});

app.get('/api/comparisons/:slug', withSeed, async (req, res) => {
  try {
    const [row] = await db
      .select()
      .from(comparisons)
      .where(eq(comparisons.slug, String(req.params['slug'])))
      .limit(1);
    if (!row) {
      res.status(404).json({ error: 'Comparison not found.' });
      return;
    }
    const items = await getProductsBySlugs(row.productSlugs ?? []);
    res.json({ comparison: { ...row, products: items } });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load comparison.' });
  }
});

app.get('/api/articles', withSeed, async (req, res) => {
  try {
    const type =
      typeof req.query['type'] === 'string' ? req.query['type'] : undefined;
    const conds = [eq(articles.isPublished, true)];
    if (type && ['guide', 'news', 'review'].includes(type)) {
      conds.push(eq(articles.type, type));
    }
    const rows = await db
      .select()
      .from(articles)
      .where(and(...conds))
      .orderBy(desc(articles.publishedAt));
    res.json({ articles: rows });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load articles.' });
  }
});

app.get('/api/articles/:slug', withSeed, async (req, res) => {
  try {
    const [article] = await db
      .select()
      .from(articles)
      .where(
        and(
          eq(articles.slug, String(req.params['slug'])),
          eq(articles.isPublished, true),
        ),
      )
      .limit(1);
    if (!article) {
      res.status(404).json({ error: 'Article not found.' });
      return;
    }
    const more = await db
      .select()
      .from(articles)
      .where(
        and(eq(articles.isPublished, true), ne(articles.slug, article.slug)),
      )
      .orderBy(desc(articles.publishedAt))
      .limit(4);
    res.json({ article, related: more });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load article.' });
  }
});

app.post('/api/leads', withSeed, async (req, res) => {
  try {
    const parsed = leadInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please check your enquiry details.',
        details: parsed.error.flatten(),
      });
      return;
    }
    const [created] = await db
      .insert(dealerLeads)
      .values({
        productId: parsed.data.productId ?? null,
        productName: parsed.data.productName ?? null,
        fullName: parsed.data.fullName.trim(),
        phone: parsed.data.phone.trim(),
        email: parsed.data.email?.trim() || null,
        city: parsed.data.city.trim(),
        state: parsed.data.state.trim(),
        monthlyBillInr: parsed.data.monthlyBillInr ?? null,
        roofAreaSqft: parsed.data.roofAreaSqft ?? null,
        systemRequirement: parsed.data.systemRequirement ?? null,
        leadType: parsed.data.leadType,
        notes: parsed.data.notes ?? null,
        status: 'new',
      })
      .returning();

    res.status(201).json({ lead: created });
  } catch (error) {
    console.error('Lead submit error:', error);
    res.status(500).json({ error: 'Failed to save enquiry.' });
  }
});

// ---- PROTECTED ADMIN API ----

app.get('/api/admin/me', withSeed, requireAdmin, async (req: AuthRequest, res) => {
  res.json({ user: req.dbUser });
});

app.get('/api/admin/stats', withSeed, requireAdmin, async (_req, res) => {
  try {
    res.json(await getAdminStats());
  } catch (error) {
    res.status(500).json({ error: 'Failed to load dashboard stats.' });
  }
});

app.post(
  '/api/admin/upload',
  requireAdmin,
  (req, res, next) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err.message || 'Image upload failed.' });
        return;
      }
      next();
    });
  },
  (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No image file provided.' });
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, req.file.filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid upload path.' });
      return;
    }
    res.status(201).json({ url: `/uploads/${req.file.filename}` });
  },
);

// Admin Products CRUD
app.post('/api/admin/products', withSeed, requireAdmin, async (req, res) => {
  try {
    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed.',
        details: parsed.error.flatten(),
      });
      return;
    }
    const data = parsed.data;
    const slug = sanitizeSlug(data.slug || data.nameEn);
    const [created] = await db
      .insert(products)
      .values({
        ...data,
        slug,
        priceInr: data.priceType === 'unavailable' ? null : data.priceInr ?? null,
        priceUpdatedAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();
    res.status(201).json({ product: created });
  } catch (error: unknown) {
    console.error('Create product error:', error);
    res.status(400).json({
      error: 'Could not create product. Check that the slug is unique.',
    });
  }
});

app.put('/api/admin/products/:id', withSeed, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }
    const parsed = productInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed.',
        details: parsed.error.flatten(),
      });
      return;
    }
    const data = parsed.data;
    const slug = sanitizeSlug(data.slug || data.nameEn);
    const [updated] = await db
      .update(products)
      .set({
        ...data,
        slug,
        priceInr: data.priceType === 'unavailable' ? null : data.priceInr ?? null,
        priceUpdatedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ product: updated });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(400).json({ error: 'Could not update product.' });
  }
});

app.delete(
  '/api/admin/products/:id',
  withSeed,
  requireAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params['id']);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Invalid product ID.' });
        return;
      }
      await db.delete(products).where(eq(products.id, id));
      res.json({ deleted: true });
    } catch (error) {
      res.status(500).json({ error: 'Failed to delete product.' });
    }
  },
);

// Admin Brands CRUD
app.post('/api/admin/brands', withSeed, requireAdmin, async (req, res) => {
  try {
    const parsed = brandInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid brand payload.' });
      return;
    }
    const [created] = await db
      .insert(brands)
      .values({ ...parsed.data, slug: sanitizeSlug(parsed.data.slug) })
      .returning();
    res.status(201).json({ brand: created });
  } catch {
    res.status(400).json({ error: 'Could not create brand (duplicate slug?).' });
  }
});

app.delete('/api/admin/brands/:id', withSeed, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    await db.delete(brands).where(eq(brands.id, id));
    res.json({ deleted: true });
  } catch {
    res.status(400).json({
      error: 'Cannot delete a brand that still has linked products.',
    });
  }
});

// Admin Categories CRUD
app.post('/api/admin/categories', withSeed, requireAdmin, async (req, res) => {
  try {
    const parsed = categoryInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid category payload.' });
      return;
    }
    const [created] = await db
      .insert(categories)
      .values({ ...parsed.data, slug: sanitizeSlug(parsed.data.slug) })
      .returning();
    res.status(201).json({ category: created });
  } catch {
    res.status(400).json({ error: 'Could not create category.' });
  }
});

app.delete(
  '/api/admin/categories/:id',
  withSeed,
  requireAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params['id']);
      await db.delete(categories).where(eq(categories.id, id));
      res.json({ deleted: true });
    } catch {
      res.status(400).json({
        error: 'Cannot delete a category that still has products.',
      });
    }
  },
);

// Admin Articles CRUD
app.get('/api/admin/articles', withSeed, requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(articles)
      .orderBy(desc(articles.publishedAt));
    res.json({ articles: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load articles.' });
  }
});

app.post('/api/admin/articles', withSeed, requireAdmin, async (req, res) => {
  try {
    const parsed = articleInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid article payload.' });
      return;
    }
    const [created] = await db
      .insert(articles)
      .values({
        ...parsed.data,
        slug: sanitizeSlug(parsed.data.slug || parsed.data.titleEn),
        publishedAt: new Date(),
      })
      .returning();
    res.status(201).json({ article: created });
  } catch {
    res.status(400).json({ error: 'Could not create article.' });
  }
});

app.put('/api/admin/articles/:id', withSeed, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const parsed = articleInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid article payload.' });
      return;
    }
    const [updated] = await db
      .update(articles)
      .set({
        ...parsed.data,
        slug: sanitizeSlug(parsed.data.slug || parsed.data.titleEn),
      })
      .where(eq(articles.id, id))
      .returning();
    res.json({ article: updated });
  } catch {
    res.status(400).json({ error: 'Could not update article.' });
  }
});

app.delete(
  '/api/admin/articles/:id',
  withSeed,
  requireAdmin,
  async (req, res) => {
    try {
      await db.delete(articles).where(eq(articles.id, Number(req.params['id'])));
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete article.' });
    }
  },
);

// Admin Comparisons CRUD
app.post('/api/admin/comparisons', withSeed, requireAdmin, async (req, res) => {
  try {
    const parsed = comparisonInputSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Select 2 to 4 valid products.' });
      return;
    }
    const [created] = await db
      .insert(comparisons)
      .values({
        ...parsed.data,
        slug: sanitizeSlug(parsed.data.slug || parsed.data.titleEn),
      })
      .returning();
    res.status(201).json({ comparison: created });
  } catch {
    res.status(400).json({ error: 'Could not create comparison.' });
  }
});

app.delete(
  '/api/admin/comparisons/:id',
  withSeed,
  requireAdmin,
  async (req, res) => {
    try {
      await db
        .delete(comparisons)
        .where(eq(comparisons.id, Number(req.params['id'])));
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete comparison.' });
    }
  },
);

// Admin Reviews Moderation
app.get('/api/admin/reviews', withSeed, requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select({
        id: customerReviews.id,
        productId: customerReviews.productId,
        productNameEn: products.nameEn,
        productSlug: products.slug,
        reviewerName: customerReviews.reviewerName,
        rating: customerReviews.rating,
        title: customerReviews.title,
        comment: customerReviews.comment,
        isVerified: customerReviews.isVerified,
        status: customerReviews.status,
        createdAt: customerReviews.createdAt,
      })
      .from(customerReviews)
      .innerJoin(products, eq(customerReviews.productId, products.id))
      .orderBy(desc(customerReviews.createdAt));
    res.json({ reviews: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

app.patch(
  '/api/admin/reviews/:id',
  withSeed,
  requireAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params['id']);
      const status = req.body?.status;
      const isVerified = Boolean(req.body?.isVerified);
      if (!['pending', 'approved', 'rejected'].includes(status)) {
        res.status(400).json({ error: 'Invalid review status.' });
        return;
      }
      const [updated] = await db
        .update(customerReviews)
        .set({ status, isVerified })
        .where(eq(customerReviews.id, id))
        .returning();
      if (!updated) {
        res.status(404).json({ error: 'Review not found.' });
        return;
      }
      await recalculateProductRating(updated.productId);
      res.json({ review: updated });
    } catch {
      res.status(500).json({ error: 'Failed to update review.' });
    }
  },
);

app.delete(
  '/api/admin/reviews/:id',
  withSeed,
  requireAdmin,
  async (req, res) => {
    try {
      const id = Number(req.params['id']);
      const [deleted] = await db
        .delete(customerReviews)
        .where(eq(customerReviews.id, id))
        .returning();
      if (deleted) await recalculateProductRating(deleted.productId);
      res.json({ deleted: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete review.' });
    }
  },
);

// Admin Leads Management
app.get('/api/admin/leads', withSeed, requireAdmin, async (_req, res) => {
  try {
    const rows = await db
      .select()
      .from(dealerLeads)
      .orderBy(desc(dealerLeads.createdAt));
    res.json({ leads: rows });
  } catch {
    res.status(500).json({ error: 'Failed to load leads.' });
  }
});

app.patch('/api/admin/leads/:id', withSeed, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const status = req.body?.status;
    if (!['new', 'contacted', 'qualified', 'closed'].includes(status)) {
      res.status(400).json({ error: 'Invalid lead status.' });
      return;
    }
    const [updated] = await db
      .update(dealerLeads)
      .set({ status })
      .where(eq(dealerLeads.id, id))
      .returning();
    res.json({ lead: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update lead.' });
  }
});

app.delete('/api/admin/leads/:id', withSeed, requireAdmin, async (req, res) => {
  try {
    await db
      .delete(dealerLeads)
      .where(eq(dealerLeads.id, Number(req.params['id'])));
    res.json({ deleted: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete lead.' });
  }
});

// Unknown API routes return clean JSON 404
app.all('/api/*', (_req, res) => {
  res.status(404).json({ error: 'API route not found.' });
});

async function start() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SolarCompare India server running on http://0.0.0.0:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
