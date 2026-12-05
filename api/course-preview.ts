/**
 * Link preview for a shared course.
 *
 * The site is a client-rendered SPA, so WhatsApp, Telegram, Facebook and
 * LinkedIn — which do not run JavaScript — would unfurl every `/course/:id`
 * link as the generic homepage card. vercel.json sends those crawlers (matched
 * by User-Agent) here instead; real visitors never reach this function and get
 * the app as usual.
 *
 * Returns a tiny HTML page whose Open Graph tags describe the course: title,
 * teacher, price, lesson count and cover image. Reads with the public anon key,
 * so it can only see what a logged-out visitor already sees.
 */
const BOT_FALLBACK_TITLE = 'ورق أكاديمي | Waraq Academy';
const BOT_FALLBACK_DESC = 'منصّة سورية لدروس المدرسة. ورقة بعد ورقة.. نكبر.';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const esc = (value: string) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const CURRENCY: Record<string, string> = { SYP: 'ل.س', USD: '$', SAR: 'ر.س' };

function page(opts: { url: string; title: string; description: string; image: string }) {
    const { url, title, description, image } = opts;
    return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ورق أكاديمي">
<meta property="og:locale" content="ar_SY">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
</head>
<body>
<h1>${esc(title)}</h1>
<p>${esc(description)}</p>
<p><a href="${esc(url)}">${esc(url)}</a></p>
</body>
</html>`;
}

interface Req { headers?: Record<string, string | undefined>; query?: Record<string, string | string[] | undefined> }
interface Res { setHeader(name: string, value: string): void; status(code: number): { send(body: string): unknown } }
interface Row { full_name?: string }

export default async function handler(req: Req, res: Res) {
    const host = req.headers?.['x-forwarded-host'] || req.headers?.host || 'www.waraq.academy';
    const origin = `https://${host}`;
    const id = String(req.query?.id || '');
    const url = UUID.test(id) ? `${origin}/course/${id}` : `${origin}/marketplace`;
    const fallbackImage = `${origin}/brand/og-course.png`;

    const send = (title: string, description: string, image: string, maxAge: number) => {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', `public, s-maxage=${maxAge}, stale-while-revalidate=86400`);
        return res.status(200).send(page({ url, title, description, image }));
    };

    const base = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
    if (!UUID.test(id) || !base || !key) return send(BOT_FALLBACK_TITLE, BOT_FALLBACK_DESC, fallbackImage, 300);

    const get = async (path: string) => {
        const response = await fetch(`${base}/rest/v1/${path}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
        if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
        return response.json();
    };

    try {
        const [course] = await get(
            `subjects?id=eq.${id}&is_active=eq.true&select=title_ar,description_ar,teaser_ar,cover_image_url,is_paid,price_amount,price_currency,teacher_id,stage:stages(title_ar)`,
        );
        if (!course) return send(BOT_FALLBACK_TITLE, BOT_FALLBACK_DESC, fallbackImage, 300);

        // Both are decoration: a failure here must not lose the card.
        const [teacher, lessons] = await Promise.all([
            course.teacher_id
                ? get(`profiles?id=eq.${course.teacher_id}&select=full_name`).then((rows: Row[]) => rows[0]).catch(() => null)
                : null,
            get(`lessons?subject_id=eq.${id}&is_published=eq.true&select=id`).catch(() => []),
        ]);

        // Same rule as the app (src/lib/price.ts): free means is_paid is not true.
        const price = course.is_paid === true && Number(course.price_amount) > 0
            ? `${Number(course.price_amount).toLocaleString('en-US')} ${CURRENCY[course.price_currency] || course.price_currency || ''}`.trim()
            : 'مجاني';
        const facts = [
            teacher?.full_name ? `المعلّم: ${teacher.full_name}` : null,
            course.stage?.title_ar || null,
            lessons.length > 0 ? `${lessons.length} ${lessons.length === 1 ? 'درس' : 'دروس'}` : null,
            price,
        ].filter(Boolean).join(' · ');
        const blurb = String(course.teaser_ar || course.description_ar || '').replace(/\s+/g, ' ').trim().slice(0, 140);

        return send(
            `${String(course.title_ar).trim()} | ورق أكاديمي`,
            blurb ? `${facts} — ${blurb}` : facts,
            course.cover_image_url || fallbackImage,
            600,
        );
    } catch (err) {
        console.error('course-preview failed:', err);
        return send(BOT_FALLBACK_TITLE, BOT_FALLBACK_DESC, fallbackImage, 60);
    }
}
