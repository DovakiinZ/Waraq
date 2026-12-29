/**
 * Per-page <head> tags for a client-rendered app. Google renders JavaScript, so
 * setting these after mount is enough for search; chat-app crawlers do not, and
 * get index.html (or api/course-preview.ts for a course).
 *
 * The audience is Syria and Saudi Arabia on one Arabic URL per page. There are
 * no separate country pages, so there is deliberately no hreflang: descriptions
 * name both countries and use both countries' words for the school stages
 * (متوسط / إعدادي).
 *
 * Pure DOM code, no React.
 */
export const SITE_URL = 'https://www.waraq.academy';
export const SITE_NAME = { ar: 'ورق أكاديمي', en: 'Waraq Academy' };
const DEFAULT_IMAGE = `${SITE_URL}/brand/og-course.png`;

export interface SeoOptions {
    /** Page title without the site name; omit on the homepage. */
    title?: string;
    description: string;
    /** Canonical path, starting with "/". */
    path: string;
    language: 'ar' | 'en';
    noindex?: boolean;
    image?: string | null;
    jsonLd?: Record<string, unknown> | null;
}

export const trimDescription = (text: string) => {
    const clean = text.replace(/\s+/g, ' ').trim();
    return clean.length > 160 ? `${clean.slice(0, 157).trim()}…` : clean;
};

function upsert(selector: string, tag: 'meta' | 'link', attrs: Record<string, string>) {
    let el = document.head.querySelector(selector);
    if (!el) {
        el = document.createElement(tag);
        document.head.appendChild(el);
    }
    Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
}

const meta = (name: string, content: string) => upsert(`meta[name="${name}"]`, 'meta', { name, content });
const property = (prop: string, content: string) =>
    upsert(`meta[property="${prop}"]`, 'meta', { property: prop, content });

export function applySeo(o: SeoOptions) {
    const site = SITE_NAME[o.language];
    const title = o.title ? `${o.title} | ${site}` : 'ورق أكاديمي | Waraq Academy';
    const description = trimDescription(o.description);
    const url = `${SITE_URL}${o.path === '/' ? '/' : o.path.replace(/\/+$/, '')}`;
    const image = o.image || DEFAULT_IMAGE;

    document.title = title;
    meta('description', description);
    meta('robots', o.noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
    upsert('link[rel="canonical"]', 'link', { rel: 'canonical', href: url });
    property('og:title', title);
    property('og:description', description);
    property('og:url', url);
    property('og:image', image);
    meta('twitter:title', title);
    meta('twitter:description', description);
    meta('twitter:image', image);

    document.getElementById('page-jsonld')?.remove();
    if (o.jsonLd) {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.id = 'page-jsonld';
        script.textContent = JSON.stringify(o.jsonLd);
        document.head.appendChild(script);
    }
}
