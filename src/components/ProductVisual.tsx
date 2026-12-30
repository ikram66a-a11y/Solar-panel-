import { useState } from 'react';
import { BatteryCharging, Cpu, Droplets, Lightbulb, Sun, Zap, Home } from 'lucide-react';

interface ProductVisualProps {
  src: string | null | undefined;
  alt: string;
  categorySlug?: string;
  className?: string;
}

function getCategoryIcon(slug?: string) {
  switch (slug) {
    case 'solar-inverters':
      return Cpu;
    case 'solar-batteries':
      return BatteryCharging;
    case 'solar-water-pumps':
      return Droplets;
    case 'solar-lights':
      return Lightbulb;
    case 'solar-generators':
      return Zap;
    case 'solar-systems':
      return Home;
    default:
      return Sun;
  }
}

export function ProductVisual({ src, alt, categorySlug, className = '' }: ProductVisualProps) {
  const [failed, setFailed] = useState(false);
  const Icon = getCategoryIcon(categorySlug);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-slate-50 to-sky-50 text-[#0B2545]/70 px-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Icon className="w-10 h-10 mb-2 stroke-[1.5]" />
        <span className="text-xs font-medium text-slate-600 line-clamp-2 max-w-[200px]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
