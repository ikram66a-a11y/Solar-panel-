import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { LogOut, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase.ts';
import { formatDate, formatInr } from '../lib/i18n.ts';
import { getSpecFieldsForCategory } from '../shared/specs.ts';
import type {
  ArticleDTO,
  BrandDTO,
  CategoryDTO,
  ComparisonDTO,
  CustomerReviewDTO,
  DealerLeadDTO,
  ProductDTO,
} from '../shared/types.ts';

interface AdminPageProps {
  onNavigate: (path: string) => void;
  onDataChanged: () => void;
}

type AdminTab =
  | 'overview'
  | 'products'
  | 'brands'
  | 'categories'
  | 'comparisons'
  | 'articles'
  | 'reviews'
  | 'leads';

interface ProductFormState {
  id?: number;
  slug: string;
  nameHi: string;
  nameEn: string;
  brandId: number;
  categoryId: number;
  modelNumber: string;
  priceInr: string;
  priceType: 'estimated' | 'verified' | 'unavailable';
  priceSource: string;
  imageUrl: string;
  amazonUrl: string;
  flipkartUrl: string;
  datasheetUrl: string;
  datasheetSource: string;
  isFeatured: boolean;
  isLatest: boolean;
  overviewHi: string;
  overviewEn: string;
  prosHiText: string;
  prosEnText: string;
  consHiText: string;
  consEnText: string;
  featuresHiText: string;
  featuresEnText: string;
  warrantyInfoHi: string;
  warrantyInfoEn: string;
  expertReviewHi: string;
  expertReviewEn: string;
  technologyTag: string;
  wattageNumeric: string;
  efficiencyNumeric: string;
  warrantyYearsNumeric: string;
  seoTitle: string;
  seoDescription: string;
  specs: Record<string, string>;
}

const emptyProductForm = (brandId = 1, categoryId = 1): ProductFormState => ({
  slug: '',
  nameHi: '',
  nameEn: '',
  brandId,
  categoryId,
  modelNumber: '',
  priceInr: '',
  priceType: 'estimated',
  priceSource: 'Indicative Indian market range',
  imageUrl: '',
  amazonUrl: '',
  flipkartUrl: '',
  datasheetUrl: '',
  datasheetSource: '',
  isFeatured: false,
  isLatest: true,
  overviewHi: '',
  overviewEn: '',
  prosHiText: '',
  prosEnText: '',
  consHiText: '',
  consEnText: '',
  featuresHiText: '',
  featuresEnText: '',
  warrantyInfoHi: '',
  warrantyInfoEn: '',
  expertReviewHi: '',
  expertReviewEn: '',
  technologyTag: '',
  wattageNumeric: '',
  efficiencyNumeric: '',
  warrantyYearsNumeric: '',
  seoTitle: '',
  seoDescription: '',
  specs: {},
});

const splitLines = (text: string) =>
  text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

export function AdminPage({ onNavigate, onDataChanged }: AdminPageProps) {
  const [fbUser, setFbUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<Record<string, number>>({});
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [brands, setBrands] = useState<BrandDTO[]>([]);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [comparisons, setComparisons] = useState<ComparisonDTO[]>([]);
  const [articles, setArticles] = useState<ArticleDTO[]>([]);
  const [reviews, setReviews] = useState<CustomerReviewDTO[]>([]);
  const [leads, setLeads] = useState<DealerLeadDTO[]>([]);
  const [toast, setToast] = useState('');

  // Modal / editor state
  const [productModal, setProductModal] = useState(false);
  const [productForm, setProductForm] = useState<ProductFormState>(emptyProductForm());
  const [uploading, setUploading] = useState(false);

  const [brandName, setBrandName] = useState('');
  const [brandSlug, setBrandSlug] = useState('');
  const [brandCountry, setBrandCountry] = useState('India');

  const [catSlug, setCatSlug] = useState('');
  const [catNameHi, setCatNameHi] = useState('');
  const [catNameEn, setCatNameEn] = useState('');

  const [cmpTitleHi, setCmpTitleHi] = useState('');
  const [cmpTitleEn, setCmpTitleEn] = useState('');
  const [cmpSlug, setCmpSlug] = useState('');
  const [cmpSelected, setCmpSelected] = useState<string[]>([]);

  const [articleModal, setArticleModal] = useState(false);
  const [artId, setArtId] = useState<number | undefined>();
  const [artType, setArtType] = useState<'guide' | 'news' | 'review'>('guide');
  const [artSlug, setArtSlug] = useState('');
  const [artTitleHi, setArtTitleHi] = useState('');
  const [artTitleEn, setArtTitleEn] = useState('');
  const [artExcerptEn, setArtExcerptEn] = useState('');
  const [artContentHi, setArtContentHi] = useState('');
  const [artContentEn, setArtContentEn] = useState('');

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFbUser(user);
      setAuthReady(true);
      setAuthError('');
      if (!user) {
        setIsAdmin(false);
        return;
      }
      try {
        const res = await authFetch('/api/admin/me');
        if (res.ok) {
          setIsAdmin(true);
        } else {
          setIsAdmin(false);
          setAuthError('Your Google account does not have admin access for SolarCompare India.');
        }
      } catch {
        setIsAdmin(false);
        setAuthError('Could not verify admin session.');
      }
    });
    return () => unsub();
  }, []);

  async function refreshAll() {
    const [statsRes, prodRes, brRes, catRes, cmpRes, artRes, revRes, leadRes] =
      await Promise.all([
        authFetch('/api/admin/stats'),
        fetch('/api/products?limit=100'),
        fetch('/api/brands'),
        fetch('/api/categories'),
        fetch('/api/comparisons'),
        authFetch('/api/admin/articles'),
        authFetch('/api/admin/reviews'),
        authFetch('/api/admin/leads'),
      ]);
    if (statsRes.ok) setStats(await statsRes.json());
    if (prodRes.ok) setProducts((await prodRes.json()).items ?? []);
    if (brRes.ok) setBrands((await brRes.json()).brands ?? []);
    if (catRes.ok) setCategories((await catRes.json()).categories ?? []);
    if (cmpRes.ok) setComparisons((await cmpRes.json()).comparisons ?? []);
    if (artRes.ok) setArticles((await artRes.json()).articles ?? []);
    if (revRes.ok) setReviews((await revRes.json()).reviews ?? []);
    if (leadRes.ok) setLeads((await leadRes.json()).leads ?? []);
  }

  useEffect(() => {
    if (isAdmin) {
      refreshAll();
    }
  }, [isAdmin]);

  async function handleSignIn() {
    setSigningIn(true);
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch {
      setAuthError('Google sign-in was cancelled or blocked.');
    } finally {
      setSigningIn(false);
    }
  }

  function openNewProduct() {
    setProductForm(emptyProductForm(brands[0]?.id ?? 1, categories[0]?.id ?? 1));
    setProductModal(true);
  }

  function openEditProduct(p: ProductDTO) {
    const specStrings: Record<string, string> = {};
    for (const [k, v] of Object.entries(p.specs ?? {})) {
      specStrings[k] = v === null || v === undefined ? '' : String(v);
    }
    setProductForm({
      id: p.id,
      slug: p.slug,
      nameHi: p.nameHi,
      nameEn: p.nameEn,
      brandId: p.brandId,
      categoryId: p.categoryId,
      modelNumber: p.modelNumber,
      priceInr: p.priceInr !== null ? String(p.priceInr) : '',
      priceType: p.priceType,
      priceSource: p.priceSource ?? '',
      imageUrl: p.imageUrl ?? '',
      amazonUrl: p.amazonUrl ?? '',
      flipkartUrl: p.flipkartUrl ?? '',
      datasheetUrl: p.datasheetUrl ?? '',
      datasheetSource: p.datasheetSource ?? '',
      isFeatured: p.isFeatured,
      isLatest: p.isLatest,
      overviewHi: p.overviewHi ?? '',
      overviewEn: p.overviewEn ?? '',
      prosHiText: (p.prosHi ?? []).join('\n'),
      prosEnText: (p.prosEn ?? []).join('\n'),
      consHiText: (p.consHi ?? []).join('\n'),
      consEnText: (p.consEn ?? []).join('\n'),
      featuresHiText: (p.keyFeaturesHi ?? []).join('\n'),
      featuresEnText: (p.keyFeaturesEn ?? []).join('\n'),
      warrantyInfoHi: p.warrantyInfoHi ?? '',
      warrantyInfoEn: p.warrantyInfoEn ?? '',
      expertReviewHi: p.expertReviewHi ?? '',
      expertReviewEn: p.expertReviewEn ?? '',
      technologyTag: p.technologyTag ?? '',
      wattageNumeric: p.wattageNumeric !== null ? String(p.wattageNumeric) : '',
      efficiencyNumeric: p.efficiencyNumeric !== null ? String(p.efficiencyNumeric) : '',
      warrantyYearsNumeric: p.warrantyYearsNumeric !== null ? String(p.warrantyYearsNumeric) : '',
      seoTitle: p.seoTitle ?? '',
      seoDescription: p.seoDescription ?? '',
      specs: specStrings,
    });
    setProductModal(true);
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await authFetch('/api/admin/upload', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Upload failed');
      setProductForm((prev) => ({ ...prev, imageUrl: json.url }));
      flash('Image uploaded successfully');
    } catch (err: unknown) {
      flash(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    const cleanedSpecs: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(productForm.specs)) {
      cleanedSpecs[k] = v.trim() === '' ? null : v.trim();
    }

    const payload = {
      slug: productForm.slug || productForm.nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      nameHi: productForm.nameHi,
      nameEn: productForm.nameEn,
      brandId: Number(productForm.brandId),
      categoryId: Number(productForm.categoryId),
      modelNumber: productForm.modelNumber,
      priceInr: productForm.priceType === 'unavailable' || !productForm.priceInr ? null : Number(productForm.priceInr),
      priceType: productForm.priceType,
      priceSource: productForm.priceSource || null,
      imageUrl: productForm.imageUrl || null,
      galleryUrls: productForm.imageUrl ? [productForm.imageUrl] : [],
      amazonUrl: productForm.amazonUrl || null,
      flipkartUrl: productForm.flipkartUrl || null,
      datasheetUrl: productForm.datasheetUrl || null,
      datasheetSource: productForm.datasheetSource || null,
      isFeatured: productForm.isFeatured,
      isLatest: productForm.isLatest,
      overviewHi: productForm.overviewHi || null,
      overviewEn: productForm.overviewEn || null,
      keyFeaturesHi: splitLines(productForm.featuresHiText),
      keyFeaturesEn: splitLines(productForm.featuresEnText),
      prosHi: splitLines(productForm.prosHiText),
      prosEn: splitLines(productForm.prosEnText),
      consHi: splitLines(productForm.consHiText),
      consEn: splitLines(productForm.consEnText),
      warrantyInfoHi: productForm.warrantyInfoHi || null,
      warrantyInfoEn: productForm.warrantyInfoEn || null,
      expertReviewHi: productForm.expertReviewHi || null,
      expertReviewEn: productForm.expertReviewEn || null,
      technologyTag: productForm.technologyTag || null,
      wattageNumeric: productForm.wattageNumeric ? Number(productForm.wattageNumeric) : null,
      efficiencyNumeric: productForm.efficiencyNumeric ? Number(productForm.efficiencyNumeric) : null,
      warrantyYearsNumeric: productForm.warrantyYearsNumeric ? Number(productForm.warrantyYearsNumeric) : null,
      seoTitle: productForm.seoTitle || null,
      seoDescription: productForm.seoDescription || null,
      specs: cleanedSpecs,
    };

    const url = productForm.id
      ? `/api/admin/products/${productForm.id}`
      : '/api/admin/products';
    const res = await authFetch(url, {
      method: productForm.id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    if (!res.ok) {
      flash(json.error || 'Could not save product');
      return;
    }
    setProductModal(false);
    await refreshAll();
    onDataChanged();
    flash(productForm.id ? 'Product updated' : 'Product added');
  }

  async function handleDeleteProduct(id: number) {
    const res = await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      await refreshAll();
      onDataChanged();
      flash('Product deleted');
    }
  }

  async function handleAddBrand(e: FormEvent) {
    e.preventDefault();
    const res = await authFetch('/api/admin/brands', {
      method: 'POST',
      body: JSON.stringify({
        name: brandName,
        slug: brandSlug || brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        country: brandCountry,
      }),
    });
    if (res.ok) {
      setBrandName('');
      setBrandSlug('');
      await refreshAll();
      onDataChanged();
      flash('Brand added');
    } else {
      flash('Could not add brand');
    }
  }

  async function handleAddCategory(e: FormEvent) {
    e.preventDefault();
    const res = await authFetch('/api/admin/categories', {
      method: 'POST',
      body: JSON.stringify({
        slug: catSlug || catNameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        nameHi: catNameHi,
        nameEn: catNameEn,
      }),
    });
    if (res.ok) {
      setCatSlug('');
      setCatNameHi('');
      setCatNameEn('');
      await refreshAll();
      onDataChanged();
      flash('Category added');
    } else {
      flash('Could not add category');
    }
  }

  async function handleAddComparison(e: FormEvent) {
    e.preventDefault();
    if (cmpSelected.length < 2 || cmpSelected.length > 4) {
      flash('Select between 2 and 4 products');
      return;
    }
    const res = await authFetch('/api/admin/comparisons', {
      method: 'POST',
      body: JSON.stringify({
        slug: cmpSlug || cmpTitleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        titleHi: cmpTitleHi,
        titleEn: cmpTitleEn,
        productSlugs: cmpSelected,
        isPopular: true,
      }),
    });
    if (res.ok) {
      setCmpSlug('');
      setCmpTitleHi('');
      setCmpTitleEn('');
      setCmpSelected([]);
      await refreshAll();
      onDataChanged();
      flash('Comparison created');
    } else {
      flash('Could not create comparison');
    }
  }

  async function handleSaveArticle(e: FormEvent) {
    e.preventDefault();
    const url = artId ? `/api/admin/articles/${artId}` : '/api/admin/articles';
    const res = await authFetch(url, {
      method: artId ? 'PUT' : 'POST',
      body: JSON.stringify({
        type: artType,
        slug: artSlug || artTitleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        titleHi: artTitleHi,
        titleEn: artTitleEn,
        excerptEn: artExcerptEn || null,
        excerptHi: artExcerptEn || null,
        contentHi: artContentHi,
        contentEn: artContentEn,
        isPublished: true,
      }),
    });
    if (res.ok) {
      setArticleModal(false);
      setArtId(undefined);
      await refreshAll();
      onDataChanged();
      flash('Article saved');
    } else {
      flash('Could not save article');
    }
  }

  async function handleUpdateReview(id: number, status: 'approved' | 'rejected', isVerified: boolean) {
    const res = await authFetch(`/api/admin/reviews/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, isVerified }),
    });
    if (res.ok) {
      await refreshAll();
      flash(`Review marked ${status}`);
    }
  }

  async function handleUpdateLead(id: number, status: string) {
    const res = await authFetch(`/api/admin/leads/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await refreshAll();
      flash('Lead status updated');
    }
  }

  if (!authReady) {
    return (
      <div className="max-w-md mx-auto py-20 text-center text-sm text-slate-500">
        Checking sign-in status...
      </div>
    );
  }

  if (!fbUser || !isAdmin) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-[#0B2545]">SolarCompare India Admin</h1>
          <p className="text-sm text-slate-600">
            Sign in with your authorized Google account to manage solar products, specifications, affiliate links, articles, reviews, and leads.
          </p>
          {authError && (
            <div className="p-3 text-xs text-red-700 bg-red-50 border border-red-200 rounded-md">
              {authError}
            </div>
          )}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={signingIn}
              onClick={handleSignIn}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#133B6B] rounded-md disabled:opacity-60"
            >
              {signingIn ? 'Signing in...' : 'Sign in with Google'}
            </button>
            {fbUser && (
              <button
                type="button"
                onClick={() => logOut()}
                className="w-full py-2 px-4 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                Sign out ({fbUser.email})
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="text-xs text-slate-500 hover:underline mt-2"
            >
              ← Back to SolarCompare India
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedCategorySlug =
    categories.find((c) => c.id === Number(productForm.categoryId))?.slug;
  const specFieldDefs = getSpecFieldsForCategory(selectedCategorySlug);

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'products', label: `Products (${products.length})` },
    { id: 'brands', label: `Brands (${brands.length})` },
    { id: 'categories', label: `Categories (${categories.length})` },
    { id: 'comparisons', label: `Comparisons (${comparisons.length})` },
    { id: 'articles', label: `Articles (${articles.length})` },
    { id: 'reviews', label: `Reviews (${reviews.length})` },
    { id: 'leads', label: `Leads (${leads.length})` },
  ];

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B2545]">Admin Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5">Signed in as {fbUser.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="px-3 py-2 text-xs font-semibold text-[#0B2545] bg-white border border-slate-300 rounded-md hover:bg-slate-50"
          >
            View Live Site
          </button>
          <button
            type="button"
            onClick={() => logOut()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3 text-sm font-medium text-[#15803D] bg-green-50 border border-green-200 rounded-md">
          {toast}
        </div>
      )}

      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto no-scrollbar">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 ${
              tab === item.id ? 'bg-white text-[#0B2545] shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
          {[
            ['Products', stats['products'] ?? products.length],
            ['Brands', stats['brands'] ?? brands.length],
            ['Categories', stats['categories'] ?? categories.length],
            ['Comparisons', stats['comparisons'] ?? comparisons.length],
            ['Articles', stats['articles'] ?? articles.length],
            ['Pending/Total Reviews', stats['reviews'] ?? reviews.length],
            ['Dealer Leads', stats['leads'] ?? leads.length],
          ].map(([label, val]) => (
            <div key={String(label)} className="bg-white border border-slate-200 rounded-lg p-5">
              <p className="text-xs text-slate-500">{label}</p>
              <p className="text-3xl font-bold text-[#0B2545] mt-1">{val}</p>
            </div>
          ))}
        </div>
      )}

      {/* Products */}
      {tab === 'products' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B2545]">Manage Solar Products</h2>
            <button
              type="button"
              onClick={openNewProduct}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md"
            >
              <Plus className="w-4 h-4" />
              Add Product
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[#F8FAFC] text-xs text-slate-600">
                <tr>
                  <th className="text-left py-3 px-4">Product</th>
                  <th className="text-left py-3 px-4">Category</th>
                  <th className="text-right py-3 px-4">Price</th>
                  <th className="text-left py-3 px-4">Type</th>
                  <th className="text-right py-3 px-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{p.nameEn}</p>
                      <p className="text-xs text-slate-500">{p.brandName} · {p.modelNumber}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 text-xs">{p.categoryNameEn}</td>
                    <td className="py-3 px-4 text-right font-semibold">{formatInr(p.priceInr, 'en')}</td>
                    <td className="py-3 px-4 text-xs capitalize text-slate-600">{p.priceType}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEditProduct(p)}
                        className="p-1.5 text-[#0B2545] hover:bg-slate-100 rounded mr-1"
                        title="Edit"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProduct(p.id)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Brands */}
      {tab === 'brands' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <form onSubmit={handleAddBrand} className="md:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-[#0B2545]">Add Brand</h2>
            <input required value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Brand name" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            <input value={brandSlug} onChange={(e) => setBrandSlug(e.target.value)} placeholder="slug (optional)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            <input value={brandCountry} onChange={(e) => setBrandCountry(e.target.value)} placeholder="Country" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md">Save Brand</button>
          </form>
          <div className="md:col-span-8 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {brands.map((b) => (
              <div key={b.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{b.name}</p>
                  <p className="text-xs text-slate-500">{b.slug} · {b.country}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await authFetch(`/api/admin/brands/${b.id}`, { method: 'DELETE' });
                    if (r.ok) { refreshAll(); flash('Brand deleted'); } else flash('Brand has linked products');
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Categories */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <form onSubmit={handleAddCategory} className="md:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-[#0B2545]">Add Category</h2>
            <input required value={catNameHi} onChange={(e) => setCatNameHi(e.target.value)} placeholder="Category Name (Hindi)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            <input required value={catNameEn} onChange={(e) => setCatNameEn(e.target.value)} placeholder="Category Name (English)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            <input value={catSlug} onChange={(e) => setCatSlug(e.target.value)} placeholder="slug (e.g. solar-cables)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md">Save Category</button>
          </form>
          <div className="md:col-span-8 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {categories.map((c) => (
              <div key={c.id} className="px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{c.nameHi} / {c.nameEn}</p>
                  <p className="text-xs text-slate-500">/{c.slug}/ · {c.productCount ?? 0} products</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await authFetch(`/api/admin/categories/${c.id}`, { method: 'DELETE' });
                    if (r.ok) { refreshAll(); flash('Category deleted'); } else flash('Category has linked products');
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Comparisons */}
      {tab === 'comparisons' && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <form onSubmit={handleAddComparison} className="md:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-3 h-fit">
            <h2 className="text-sm font-bold text-[#0B2545]">Create Curated Comparison</h2>
            <input required value={cmpTitleHi} onChange={(e) => setCmpTitleHi(e.target.value)} placeholder="Title (Hindi)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            <input required value={cmpTitleEn} onChange={(e) => setCmpTitleEn(e.target.value)} placeholder="Title (English)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            <input value={cmpSlug} onChange={(e) => setCmpSlug(e.target.value)} placeholder="SEO slug (e.g. 550w-vs-580w)" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md" />
            <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-md p-2 space-y-1 text-xs">
              {products.map((p) => {
                const checked = cmpSelected.includes(p.slug);
                return (
                  <label key={p.slug} className="flex items-center gap-2 py-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        setCmpSelected((prev) =>
                          prev.includes(p.slug)
                            ? prev.filter((s) => s !== p.slug)
                            : prev.length < 4
                              ? [...prev, p.slug]
                              : prev,
                        );
                      }}
                    />
                    <span className="truncate">{p.brandName} — {p.nameEn}</span>
                  </label>
                );
              })}
            </div>
            <button type="submit" className="w-full py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md">
              Create Comparison ({cmpSelected.length}/4)
            </button>
          </form>
          <div className="md:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
            {comparisons.map((c) => (
              <div key={c.id} className="px-4 py-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">{c.titleEn}</p>
                  <p className="text-xs text-slate-500">/compare/{c.slug}/ · {c.productSlugs.length} products</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await authFetch(`/api/admin/comparisons/${c.id}`, { method: 'DELETE' });
                    if (r.ok) { refreshAll(); flash('Deleted'); }
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Articles */}
      {tab === 'articles' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0B2545]">Buying Guides & News</h2>
            <button
              type="button"
              onClick={() => {
                setArtId(undefined);
                setArtType('guide');
                setArtSlug('');
                setArtTitleHi('');
                setArtTitleEn('');
                setArtExcerptEn('');
                setArtContentHi('');
                setArtContentEn('');
                setArticleModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#15803D] rounded-md"
            >
              <Plus className="w-4 h-4" /> Publish Article
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {articles.map((a) => (
              <div key={a.id} className="px-4 py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{a.titleEn}</p>
                  <p className="text-xs text-slate-500">{a.type} · /guides/{a.slug}/ · {formatDate(a.publishedAt, 'en')}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setArtId(a.id);
                      setArtType(a.type);
                      setArtSlug(a.slug);
                      setArtTitleHi(a.titleHi);
                      setArtTitleEn(a.titleEn);
                      setArtExcerptEn(a.excerptEn ?? '');
                      setArtContentHi(a.contentHi);
                      setArtContentEn(a.contentEn);
                      setArticleModal(true);
                    }}
                    className="p-1.5 text-[#0B2545] hover:bg-slate-100 rounded"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await authFetch(`/api/admin/articles/${a.id}`, { method: 'DELETE' });
                      if (r.ok) { refreshAll(); flash('Article deleted'); }
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Reviews */}
      {tab === 'reviews' && (
        <div className="bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          {reviews.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">No user-submitted reviews yet.</p>
          ) : (
            reviews.map((r) => (
              <div key={r.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {r.productNameEn} · {r.reviewerName} · {r.rating}/5 ★ · Status: {r.status}
                  </p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">{r.title}</p>
                  <p className="text-xs text-slate-600 mt-1">{r.comment}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleUpdateReview(r.id, 'approved', true)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-[#15803D] rounded"
                  >
                    Approve (Verified)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateReview(r.id, 'rejected', false)}
                    className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 rounded"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Leads */}
      {tab === 'leads' && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F8FAFC] text-xs text-slate-600">
              <tr>
                <th className="text-left py-3 px-4">Customer</th>
                <th className="text-left py-3 px-4">Location</th>
                <th className="text-left py-3 px-4">Requirement</th>
                <th className="text-left py-3 px-4">Type</th>
                <th className="text-left py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    No dealer or installation enquiries yet.
                  </td>
                </tr>
              ) : (
                leads.map((l) => (
                  <tr key={l.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{l.fullName}</p>
                      <p className="text-xs text-slate-500 tabular-nums">{l.phone}</p>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{l.city}, {l.state}</td>
                    <td className="py-3 px-4 text-xs text-slate-700">
                      {l.systemRequirement || '—'}
                      {l.productName && <span className="block text-slate-500">{l.productName}</span>}
                    </td>
                    <td className="py-3 px-4 text-xs capitalize">{l.leadType.replace('_', ' ')}</td>
                    <td className="py-3 px-4">
                      <select
                        value={l.status}
                        onChange={(e) => handleUpdateLead(l.id, e.target.value)}
                        className="px-2 py-1 text-xs border border-slate-300 rounded bg-white"
                      >
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="qualified">Qualified</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Structured Product Form Modal */}
      {productModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="w-full max-w-4xl bg-white rounded-lg shadow-xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-[#0B2545] text-white flex items-center justify-between">
              <h2 className="text-base font-bold">
                {productForm.id ? 'Edit Product' : 'Add New Solar Product'}
              </h2>
              <button type="button" onClick={() => setProductModal(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="p-6 overflow-y-auto space-y-5 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Name (Hindi) *</label>
                  <input required value={productForm.nameHi} onChange={(e) => setProductForm({ ...productForm, nameHi: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Name (English) *</label>
                  <input required value={productForm.nameEn} onChange={(e) => setProductForm({ ...productForm, nameEn: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">SEO Slug *</label>
                  <input required value={productForm.slug} onChange={(e) => setProductForm({ ...productForm, slug: e.target.value })} placeholder="waaree-550w-panel" className="w-full px-3 py-2 border border-slate-300 rounded" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Model Number *</label>
                  <input required value={productForm.modelNumber} onChange={(e) => setProductForm({ ...productForm, modelNumber: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Brand *</label>
                  <select value={productForm.brandId} onChange={(e) => setProductForm({ ...productForm, brandId: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded bg-white">
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Category *</label>
                  <select value={productForm.categoryId} onChange={(e) => setProductForm({ ...productForm, categoryId: Number(e.target.value) })} className="w-full px-3 py-2 border border-slate-300 rounded bg-white">
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.nameEn}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Price (INR ₹)</label>
                  <input type="number" value={productForm.priceInr} onChange={(e) => setProductForm({ ...productForm, priceInr: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Price Classification</label>
                  <select value={productForm.priceType} onChange={(e) => setProductForm({ ...productForm, priceType: e.target.value as 'estimated' | 'verified' | 'unavailable' })} className="w-full px-3 py-2 border border-slate-300 rounded bg-white">
                    <option value="estimated">Estimated Market Price</option>
                    <option value="verified">Verified Price</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <label className="block text-xs font-semibold mb-1">Image URL or Upload</label>
                  <div className="flex gap-2">
                    <input value={productForm.imageUrl} onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })} placeholder="/uploads/... or https://..." className="flex-1 px-3 py-2 border border-slate-300 rounded text-xs" />
                    <label className="inline-flex items-center gap-1 px-3 py-2 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded text-xs font-semibold cursor-pointer whitespace-nowrap">
                      <Upload className="w-3.5 h-3.5" />
                      {uploading ? '...' : 'Upload'}
                      <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleImageUpload} />
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Technology Tag</label>
                  <input value={productForm.technologyTag} onChange={(e) => setProductForm({ ...productForm, technologyTag: e.target.value })} placeholder="Mono PERC / TOPCon / Hybrid" className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Amazon Affiliate URL</label>
                  <input value={productForm.amazonUrl} onChange={(e) => setProductForm({ ...productForm, amazonUrl: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Flipkart Affiliate URL</label>
                  <input value={productForm.flipkartUrl} onChange={(e) => setProductForm({ ...productForm, flipkartUrl: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
                </div>
              </div>

              <div className="flex gap-6 text-xs font-medium">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={productForm.isFeatured} onChange={(e) => setProductForm({ ...productForm, isFeatured: e.target.checked })} />
                  Featured on Homepage
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={productForm.isLatest} onChange={(e) => setProductForm({ ...productForm, isLatest: e.target.checked })} />
                  Show in Latest Products
                </label>
              </div>

              {/* Dynamic Per-Category Spec Inputs */}
              <div className="pt-3 border-t border-slate-200">
                <h3 className="text-xs font-bold text-[#0B2545] mb-3">
                  Structured Specifications ({selectedCategorySlug})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {specFieldDefs.map((field) => (
                    <div key={field.key}>
                      <label className="block text-[11px] font-medium text-slate-600 mb-1">
                        {field.labelEn} {field.unit ? `(${field.unit})` : ''}
                      </label>
                      <input
                        value={productForm.specs[field.key] ?? ''}
                        onChange={(e) =>
                          setProductForm({
                            ...productForm,
                            specs: { ...productForm.specs, [field.key]: e.target.value },
                          })
                        }
                        placeholder={field.placeholder || 'Leave blank if unavailable'}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Filterable numeric fields */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Wattage (Filter)</label>
                  <input type="number" value={productForm.wattageNumeric} onChange={(e) => setProductForm({ ...productForm, wattageNumeric: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded tabular-nums" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Efficiency % (Filter)</label>
                  <input type="number" step="0.1" value={productForm.efficiencyNumeric} onChange={(e) => setProductForm({ ...productForm, efficiencyNumeric: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded tabular-nums" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Warranty Yrs (Filter)</label>
                  <input type="number" value={productForm.warrantyYearsNumeric} onChange={(e) => setProductForm({ ...productForm, warrantyYearsNumeric: e.target.value })} className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded tabular-nums" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Overview (Hindi)</label>
                  <textarea rows={2} value={productForm.overviewHi} onChange={(e) => setProductForm({ ...productForm, overviewHi: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Overview (English)</label>
                  <textarea rows={2} value={productForm.overviewEn} onChange={(e) => setProductForm({ ...productForm, overviewEn: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Pros (English, 1 per line)</label>
                  <textarea rows={2} value={productForm.prosEnText} onChange={(e) => setProductForm({ ...productForm, prosEnText: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Cons (English, 1 per line)</label>
                  <textarea rows={2} value={productForm.consEnText} onChange={(e) => setProductForm({ ...productForm, consEnText: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">SEO Title</label>
                  <input value={productForm.seoTitle} onChange={(e) => setProductForm({ ...productForm, seoTitle: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">SEO Description</label>
                  <input value={productForm.seoDescription} onChange={(e) => setProductForm({ ...productForm, seoDescription: e.target.value })} className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button type="button" onClick={() => setProductModal(false)} className="px-4 py-2 text-xs font-semibold bg-slate-100 rounded">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] rounded">Save Product</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Article Editor Modal */}
      {articleModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl bg-white rounded-lg shadow-xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-[#0B2545] text-white flex items-center justify-between">
              <h2 className="text-base font-bold">{artId ? 'Edit Article' : 'Publish Article'}</h2>
              <button type="button" onClick={() => setArticleModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveArticle} className="p-5 overflow-y-auto space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <select value={artType} onChange={(e) => setArtType(e.target.value as 'guide' | 'news' | 'review')} className="px-3 py-2 border border-slate-300 rounded bg-white">
                  <option value="guide">Buying Guide</option>
                  <option value="news">Solar News</option>
                  <option value="review">Review</option>
                </select>
                <input value={artSlug} onChange={(e) => setArtSlug(e.target.value)} placeholder="URL slug" className="px-3 py-2 border border-slate-300 rounded" />
              </div>
              <input required value={artTitleHi} onChange={(e) => setArtTitleHi(e.target.value)} placeholder="Title (Hindi)" className="w-full px-3 py-2 border border-slate-300 rounded" />
              <input required value={artTitleEn} onChange={(e) => setArtTitleEn(e.target.value)} placeholder="Title (English)" className="w-full px-3 py-2 border border-slate-300 rounded" />
              <input value={artExcerptEn} onChange={(e) => setArtExcerptEn(e.target.value)} placeholder="Short excerpt" className="w-full px-3 py-2 border border-slate-300 rounded" />
              <textarea required rows={4} value={artContentHi} onChange={(e) => setArtContentHi(e.target.value)} placeholder="Article content (Hindi)" className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
              <textarea required rows={4} value={artContentEn} onChange={(e) => setArtContentEn(e.target.value)} placeholder="Article content (English)" className="w-full px-3 py-2 border border-slate-300 rounded text-xs" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setArticleModal(false)} className="px-4 py-2 text-xs font-semibold bg-slate-100 rounded">Cancel</button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold text-white bg-[#15803D] rounded">Save Article</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
