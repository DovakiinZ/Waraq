/**
 * Lessons saved on this device for reading without a connection.
 *
 * - The lesson (text blocks, sections, the approved AI summary) is stored in
 *   IndexedDB. localStorage is too small and is already used by the query cache.
 * - Pictures and attached files are stored with the Cache API under
 *   MEDIA_CACHE; `public/sw.js` answers requests for them from that cache.
 * - Videos are NOT saved: they are YouTube embeds or large files.
 *
 * Saved lessons are read by `/offline`, which sits outside the auth guard on
 * purpose — a Supabase session cannot refresh without a connection, so a
 * guarded page would bounce an offline student to the login form.
 * `clearOfflineLessons()` runs on sign-out so one account's lessons do not
 * stay readable for the next person using the browser.
 *
 * No React, no Supabase imports: callers pass the data in.
 */
import type { Lesson, LessonBlock, LessonSection } from '@/types/database';

const DB_NAME = 'waraq-offline';
const STORE = 'lessons';
export const MEDIA_CACHE = 'waraq-offline-media';
/** Skip any single file larger than this when saving. */
const MAX_FILE_BYTES = 25 * 1024 * 1024;
const CHANGE_EVENT = 'waraq-offline-changed';

export interface OfflineSummary {
    summary_ar: string | null;
    summary_en: string | null;
    key_points_ar: string[] | null;
    key_points_en: string[] | null;
}

export interface OfflineLesson {
    id: string;
    savedAt: string;
    subjectId: string;
    subjectTitleAr: string;
    subjectTitleEn: string | null;
    lesson: Lesson & { sections: LessonSection[]; blocks: LessonBlock[] };
    summary: OfflineSummary | null;
    /** URLs stored in MEDIA_CACHE for this lesson, so removing it can clean up. */
    mediaUrls: string[];
    /** Pictures or files that could not be stored (too large, blocked, offline). */
    mediaSkipped: number;
    hasVideo: boolean;
}

export const offlineSupported = () =>
    typeof indexedDB !== 'undefined' && typeof caches !== 'undefined';

function openDb(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB_NAME, 1);
        request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains(STORE)) {
                request.result.createObjectStore(STORE, { keyPath: 'id' });
            }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
    const db = await openDb();
    try {
        return await new Promise<T>((resolve, reject) => {
            const tx = db.transaction(STORE, mode);
            const request = work(tx.objectStore(STORE));
            tx.oncomplete = () => resolve(request.result);
            tx.onerror = () => reject(tx.error);
            tx.onabort = () => reject(tx.error);
        });
    } finally {
        db.close();
    }
}

const announce = () => window.dispatchEvent(new Event(CHANGE_EVENT));

export function onOfflineChange(listener: () => void) {
    window.addEventListener(CHANGE_EVENT, listener);
    return () => window.removeEventListener(CHANGE_EVENT, listener);
}

/** Picture and file URLs worth keeping; videos are left out on purpose. */
export function collectMediaUrls(blocks: LessonBlock[], coverUrl?: string | null): string[] {
    const urls = blocks
        .filter((b) => b.is_published !== false && (b.type === 'image' || b.type === 'file') && b.url)
        .map((b) => b.url as string);
    if (coverUrl) urls.push(coverUrl);
    return [...new Set(urls.filter((u) => /^https?:\/\//i.test(u)))];
}

async function cacheMedia(urls: string[]): Promise<{ stored: string[]; skipped: number }> {
    const cache = await caches.open(MEDIA_CACHE);
    const stored: string[] = [];
    let skipped = 0;
    for (const url of urls) {
        try {
            // A CORS fetch gives a real response whose size we can check. Supabase
            // Storage allows it. Other hosts may not, so fall back to an opaque
            // (no-cors) response, which can still be cached and shown.
            let response: Response;
            try {
                response = await fetch(url, { mode: 'cors', credentials: 'omit' });
            } catch {
                response = await fetch(url, { mode: 'no-cors', credentials: 'omit' });
            }
            if (response.type !== 'opaque') {
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const size = Number(response.headers.get('content-length') || 0);
                if (size > MAX_FILE_BYTES) throw new Error('too large');
            }
            await cache.put(url, response);
            stored.push(url);
        } catch {
            skipped += 1;
        }
    }
    return { stored, skipped };
}

export interface SaveOfflineInput {
    lesson: Lesson & {
        sections?: LessonSection[];
        blocks?: LessonBlock[];
        subject?: { title_ar: string; title_en: string | null } | null;
    };
    summary: OfflineSummary | null;
}

export async function saveLessonOffline({ lesson, summary }: SaveOfflineInput): Promise<OfflineLesson> {
    const blocks = (lesson.blocks || []).filter((b) => b.is_published !== false);
    const sections = lesson.sections || [];
    const { stored, skipped } = await cacheMedia(collectMediaUrls(blocks));
    // Keep only what the reader needs. Video URLs are bearer links, so they are
    // not copied into a second, unguarded store.
    const { subject, ...rest } = lesson;
    const entry: OfflineLesson = {
        id: lesson.id,
        savedAt: new Date().toISOString(),
        subjectId: lesson.subject_id,
        subjectTitleAr: subject?.title_ar || '',
        subjectTitleEn: subject?.title_en || null,
        lesson: {
            ...(rest as Lesson),
            video_url: null,
            full_video_url: null,
            preview_video_url: null,
            sections,
            blocks: blocks.map((b) => (b.type === 'video' ? { ...b, url: null } : b)),
        } as OfflineLesson['lesson'],
        summary,
        mediaUrls: stored,
        mediaSkipped: skipped,
        hasVideo: blocks.some((b) => b.type === 'video') || !!lesson.video_url || !!lesson.full_video_url,
    };
    await run('readwrite', (store) => store.put(entry));
    announce();
    return entry;
}

export async function getOfflineLesson(id: string): Promise<OfflineLesson | null> {
    if (!offlineSupported()) return null;
    return (await run<OfflineLesson | undefined>('readonly', (store) => store.get(id))) ?? null;
}

export async function listOfflineLessons(): Promise<OfflineLesson[]> {
    if (!offlineSupported()) return [];
    const all = await run<OfflineLesson[]>('readonly', (store) => store.getAll());
    return all.sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export async function removeOfflineLesson(id: string): Promise<void> {
    const entry = await getOfflineLesson(id);
    await run('readwrite', (store) => store.delete(id));
    if (entry?.mediaUrls.length) {
        // A picture shared by two saved lessons must survive removing one.
        const others = new Set((await listOfflineLessons()).flatMap((l) => l.mediaUrls));
        const cache = await caches.open(MEDIA_CACHE);
        await Promise.all(entry.mediaUrls.filter((u) => !others.has(u)).map((u) => cache.delete(u)));
    }
    announce();
}

export async function clearOfflineLessons(): Promise<void> {
    if (!offlineSupported()) return;
    try {
        await run('readwrite', (store) => store.clear());
        await caches.delete(MEDIA_CACHE);
    } catch {
        // Best effort: sign-out must not fail because storage is unavailable.
    }
    announce();
}
