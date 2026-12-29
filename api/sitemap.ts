/**
 * /sitemap.xml (rewritten here by vercel.json), built from live data so a new
 * course appears without a deploy. Reads with the public anon key, so it can
 * only list what a logged-out visitor can already see.
 */
const SITE = 'https://www.waraq.academy';
const STATIC_PATHS = [
    '/', '/marketplace', '/stages', '/teachers', '/apply/teacher', '/download',
    '/terms', '/privacy', '/refund-policy', '/certificate-policy',
];

interface Res { setHeader(name: string, value: string): void; status(code: number): { send(body: string): unknown } }
interface Stage { id: string; slug: string | null }
interface Subject { id: string; teacher_id: string | null; updated_at: string | null }

const entry = (path: string, lastmod?: string | null) =>
    `<url><loc>${SITE}${path}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ''}</url>`;

export default async function handler(_req: unknown, res: Res) {
    const base = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const key = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;

    const get = async <T>(path: string): Promise<T[]> => {
        const response = await fetch(`${base}/rest/v1/${path}`, { headers: { apikey: key!, Authorization: `Bearer ${key}` } });
        if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
        return response.json() as Promise<T[]>;
    };

    let entries = STATIC_PATHS.map((path) => entry(path));
    let maxAge = 300;
    try {
        if (!base || !key) throw new Error('Supabase env vars are missing');
        const [stages, subjects, lessons] = await Promise.all([
            get<Stage>('stages?is_active=eq.true&select=id,slug'),
            get<Subject>('subjects?is_active=eq.true&select=id,teacher_id,updated_at'),
            get<{ subject_id: string }>('lessons?is_published=eq.true&select=subject_id'),
        ]);
        // A course with no published lesson is an empty page: leave it out.
        const taught = new Set(lessons.map((l) => l.subject_id));
        const courses = subjects.filter((s) => taught.has(s.id));
        const teachers = [...new Set(courses.map((s) => s.teacher_id).filter(Boolean))];

        entries = entries.concat(
            stages.map((s) => entry(`/stages/${s.slug || s.id}`)),
            courses.map((s) => entry(`/course/${s.id}`, s.updated_at)),
            teachers.map((id) => entry(`/t/${id}`)),
        );
        maxAge = 3600;
    } catch (err) {
        // Still serve the fixed pages rather than an error.
        console.error('sitemap failed:', err);
    }

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', `public, s-maxage=${maxAge}, stale-while-revalidate=86400`);
    return res.status(200).send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`,
    );
}
