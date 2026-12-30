import { Check, GitCompareArrows, Star } from 'lucide-react';
import { formatInr, getPriceTypeLabel, pickText, T } from '../lib/i18n.ts';
import type { Language, ProductDTO } from '../shared/types.ts';
import { ProductVisual } from './ProductVisual.tsx';

interface ProductCardProps {
  product: ProductDTO;
  lang: Language;
  isCompared: boolean;
  onToggleCompare: (product: ProductDTO) => void;
  onNavigate: (path: string) => void;
}

function getKeySpecSummary(product: ProductDTO): string {
  const parts: string[] = [];
  if (product.wattageNumeric && product.categorySlug === 'solar-panels') {
    parts.push(`${product.wattageNumeric}W`);
  }
  if (product.specs?.['rated_capacity']) {
    parts.push(String(product.specs['rated_capacity']));
  }
  if (product.specs?.['capacity_ah']) {
    parts.push(`${product.specs['capacity_ah']}Ah`);
  }
  if (product.specs?.['system_capacity']) {
    parts.push(String(product.specs['system_capacity']));
  }
  if (product.specs?.['pump_hp']) {
    parts.push(String(product.specs['pump_hp']));
  }
  if (product.specs?.['led_wattage']) {
    parts.push(String(product.specs['led_wattage']));
  }
  if (product.specs?.['output_power']) {
    parts.push(String(product.specs['output_power']));
  }
  if (product.efficiencyNumeric) {
    parts.push(`${product.efficiencyNumeric}% Eff.`);
  }
  if (product.technologyTag) {
    parts.push(product.technologyTag);
  }
  return parts.slice(0, 3).join(' · ');
}

export function ProductCard({
  product,
  lang,
  isCompared,
  onToggleCompare,
  onNavigate,
}: ProductCardProps) {
  const t = T[lang];
  const title = pickText(lang, product.nameHi, product.nameEn);
  const href = `/${product.categorySlug}/${product.slug}/`;
  const specSummary = getKeySpecSummary(product);

  return (
    <article className="group flex flex-col bg-white border border-slate-200 rounded-lg overflow-hidden transition-all duration-200 hover:shadow-md hover:-translate-y-0.5">
      <a
        href={href}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(href);
        }}
        className="relative aspect-[4/3] w-full bg-[#F4F6F9] overflow-hidden block"
      >
        <ProductVisual
          src={product.imageUrl}
          alt={title}
          categorySlug={product.categorySlug}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </a>

      <div className="flex flex-col flex-1 p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1.5">
          <span className="truncate font-medium text-slate-600">{product.brandName}</span>
          {product.rating !== null && product.reviewCount > 0 ? (
            <span className="flex items-center gap-1 tabular-nums text-slate-700 font-medium shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
          ) : (
            <span className="text-slate-400 shrink-0 text-[11px]">{product.modelNumber.split(' ')[0]}</span>
          )}
        </div>

        <a
          href={href}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(href);
          }}
          className="text-[15px] font-semibold text-slate-900 leading-snug line-clamp-2 hover:text-[#0B2545] transition-colors min-h-[2.6em]"
        >
          {title}
        </a>

        {specSummary && (
          <p className="mt-2 text-xs text-slate-600 tabular-nums truncate">
            {specSummary}
          </p>
        )}

        <div className="mt-auto pt-4 border-t border-slate-100">
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <span className="text-lg font-bold text-[#0B2545] tabular-nums">
              {formatInr(product.priceInr, lang)}
            </span>
            <span className="text-[11px] text-slate-500 truncate">
              {getPriceTypeLabel(product.priceType, lang)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onNavigate(href)}
              className="px-3 py-2 text-xs font-semibold text-white bg-[#15803D] hover:bg-[#166534] rounded-md transition-colors whitespace-nowrap"
            >
              {t.viewDetails}
            </button>
            <button
              type="button"
              onClick={() => onToggleCompare(product)}
              className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                isCompared
                  ? 'bg-[#0B2545] text-white border-[#0B2545]'
                  : 'bg-white text-[#0B2545] border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isCompared ? <Check className="w-3.5 h-3.5" /> : <GitCompareArrows className="w-3.5 h-3.5" />}
              <span>{isCompared ? t.addedCompare : t.addToCompare}</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
