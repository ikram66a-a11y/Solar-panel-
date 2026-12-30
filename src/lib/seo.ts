export interface SeoPayload {
  title: string;
  description: string;
  canonicalPath?: string;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

const JSON_LD_ID = 'solarcompare-jsonld';

export function applySeo({ title, description, canonicalPath, jsonLd }: SeoPayload) {
  document.title = title;

  const setMeta = (selector: string, attr: string, value: string) => {
    let el = document.querySelector<HTMLMetaElement>(selector);
    if (!el) {
      el = document.createElement('meta');
      if (selector.startsWith('meta[name=')) {
        el.setAttribute('name', attr);
      } else {
        el.setAttribute('property', attr);
      }
      document.head.appendChild(el);
    }
    el.setAttribute('content', value);
  };

  setMeta('meta[name="description"]', 'description', description);
  setMeta('meta[property="og:title"]', 'og:title', title);
  setMeta('meta[property="og:description"]', 'og:description', description);
  setMeta('meta[name="twitter:title"]', 'twitter:title', title);
  setMeta('meta[name="twitter:description"]', 'twitter:description', description);

  const canonicalUrl = `${window.location.origin}${canonicalPath ?? window.location.pathname}`;
  let canonicalEl = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', canonicalUrl);

  const existing = document.getElementById(JSON_LD_ID);
  if (existing) existing.remove();
  if (jsonLd) {
    const script = document.createElement('script');
    script.id = JSON_LD_ID;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);
  }
}
