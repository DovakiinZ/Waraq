/**
 * «دروسي المحفوظة» — lessons saved on this device, readable with no connection.
 *
 * Route `/offline` (list) and `/offline/lesson/:id` (reader). Both sit OUTSIDE
 * the auth guard on purpose: a Supabase session cannot refresh offline, so a
 * guarded route would send an offline student to the login form. The lessons
 * shown are only ones this browser saved, and sign-out clears them.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Sparkles, Trash2, WifiOff } from 'lucide-react';

import { A } from '@/components/arcade/theme';
import { ArcadeBrand, ArcadeButton, ArcadeCard, ArcadeEmpty, ArcadeLink, ArcadeSkeleton } from '@/components/arcade/primitives';
import { LessonContentRenderer } from '@/components/shared/LessonContentRenderer';
import { LowDataToggle } from '@/components/offline/LessonDataControls';
import { useLanguage } from '@/contexts/LanguageContext';
import { useOnline } from '@/hooks/useOnline';
import {
    getOfflineLesson,
    loadSavedMedia,
    listOfflineLessons,
    onOfflineChange,
    removeOfflineLesson,
    type OfflineLesson,
} from '@/lib/offlineLessons';

function Shell({ children }: { children: React.ReactNode }) {
    const { t, direction } = useLanguage();
    const online = useOnline();
    return (
        <div className="min-h-screen" dir={direction} style={{ background: A.bg, color: A.ink }}>
            <header className="border-b-2" style={{ borderColor: A.line, background: A.surface }}>
                <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
                    <ArcadeBrand to={online ? '/' : '/offline'} />
                    <div className="flex items-center gap-2">
                        <LowDataToggle />
                        {!online && (
                            <span className="flex items-center gap-1.5 border-2 px-2.5 py-1 text-xs font-bold" style={{ borderColor: A.line }}>
                                <WifiOff className="h-3.5 w-3.5" />
                                {t('بلا إنترنت', 'Offline')}
                            </span>
                        )}
                    </div>
                </div>
            </header>
            <main className="mx-auto max-w-3xl px-4 py-8">{children}</main>
        </div>
    );
}

function useSavedLessons() {
    const [lessons, setLessons] = useState<OfflineLesson[] | null>(null);
    const load = useCallback(() => {
        listOfflineLessons().then(setLessons).catch(() => setLessons([]));
    }, []);
    useEffect(() => {
        load();
        return onOfflineChange(load);
    }, [load]);
    return lessons;
}

export function OfflineLessons() {
    const { t, language } = useLanguage();
    const online = useOnline();
    const lessons = useSavedLessons();
    const savedOn = (iso: string) => new Date(iso).toLocaleDateString(language === 'ar' ? 'ar' : 'en', { day: 'numeric', month: 'long' });

    return (
        <Shell>
            <h1 className="text-2xl font-black">{t('دروسي المحفوظة', 'Saved lessons')}</h1>
            <p className="mt-2 text-sm font-medium" style={{ color: A.inkSoft }}>
                {t(
                    'هذه الدروس محفوظة على هذا الجهاز، وتفتح بلا إنترنت. الفيديو لا يُحفظ.',
                    'These lessons are saved on this device and open with no internet. Videos are not saved.',
                )}
            </p>

            <div className="mt-6 space-y-4">
                {online && lessons !== null && lessons.length > 0 && (
                    <Link to="/student/subjects" className="arc-link inline-flex text-sm font-bold">
                        {t('العودة إلى موادّي', 'Back to my courses')}
                    </Link>
                )}

                {lessons === null && [0, 1].map((i) => <ArcadeSkeleton key={i} className="h-24" />)}

                {lessons?.length === 0 && (
                    <ArcadeEmpty>
                        <p>{t('لا دروس محفوظة بعد.', 'No saved lessons yet.')}</p>
                        <p className="mt-1 font-medium">
                            {t('افتح أي درس واضغط «حفظ بلا إنترنت» وأنت متصل.', 'Open any lesson and tap “Save offline” while you are connected.')}
                        </p>
                        {online && (
                            <ArcadeLink to="/student/subjects" size="sm" className="mt-4">
                                {t('إلى موادّي', 'Go to my courses')}
                            </ArcadeLink>
                        )}
                    </ArcadeEmpty>
                )}

                {lessons?.map((entry) => (
                    <ArcadeCard key={entry.id} className="flex items-center gap-3 p-4">
                        <Link to={`/offline/lesson/${entry.id}`} className="arc-focus flex min-w-0 flex-1 items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center border-2" style={{ borderColor: A.line, background: A.accent, color: A.onAccent }}>
                                <BookOpen className="h-5 w-5" />
                            </span>
                            <span className="min-w-0">
                                <span className="block truncate text-base font-bold">{t(entry.lesson.title_ar, entry.lesson.title_en || entry.lesson.title_ar)}</span>
                                <span className="block truncate text-xs font-medium" style={{ color: A.inkSoft }}>
                                    {t(entry.subjectTitleAr, entry.subjectTitleEn || entry.subjectTitleAr)}
                                    {' · '}
                                    {t('حُفظ في', 'Saved on')} {savedOn(entry.savedAt)}
                                </span>
                            </span>
                        </Link>
                        <button
                            type="button"
                            onClick={() => removeOfflineLesson(entry.id)}
                            className="arc-focus shrink-0 border-2 p-2"
                            style={{ borderColor: A.line, color: A.inkSoft }}
                            aria-label={t('حذف الدرس المحفوظ', 'Remove saved lesson')}
                            title={t('حذف من هذا الجهاز', 'Remove from this device')}
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    </ArcadeCard>
                ))}
            </div>
        </Shell>
    );
}

export function OfflineLessonReader() {
    const { id } = useParams();
    const { t, language, direction } = useLanguage();
    const online = useOnline();
    const [entry, setEntry] = useState<OfflineLesson | null | undefined>(undefined);

    useEffect(() => {
        let alive = true;
        getOfflineLesson(id || '').then((hit) => alive && setEntry(hit)).catch(() => alive && setEntry(null));
        return () => { alive = false; };
    }, [id]);

    // Saved pictures and files, as blob URLs read from this device.
    const [media, setMedia] = useState<Map<string, string>>(new Map());
    useEffect(() => {
        if (!entry?.mediaUrls.length) return;
        let release = () => {};
        let alive = true;
        loadSavedMedia(entry.mediaUrls).then((loaded) => {
            if (!alive) return loaded.release();
            release = loaded.release;
            setMedia(loaded.map);
        });
        return () => { alive = false; release(); };
    }, [entry]);
    const offlineLesson = useMemo(() => entry && ({
        ...entry.lesson,
        blocks: entry.lesson.blocks.map((b) => (b.url && media.has(b.url) ? { ...b, url: media.get(b.url)! } : b)),
    }), [entry, media]);

    const Back = direction === 'rtl' ? ArrowRight : ArrowLeft;

    if (entry === undefined) {
        return <Shell><ArcadeSkeleton className="h-10 w-2/3" /><ArcadeSkeleton className="mt-6 h-64" /></Shell>;
    }

    if (entry === null) {
        return (
            <Shell>
                <ArcadeEmpty>
                    <p>{t('هذا الدرس غير محفوظ على هذا الجهاز.', 'This lesson is not saved on this device.')}</p>
                    <ArcadeLink to="/offline" size="sm" className="mt-4">{t('دروسي المحفوظة', 'Saved lessons')}</ArcadeLink>
                </ArcadeEmpty>
            </Shell>
        );
    }

    const { lesson, summary } = entry;
    // Same rule as the online summary card: English falls back to Arabic.
    const useEn = language === 'en' && (!!summary?.summary_en?.trim() || !!summary?.key_points_en?.length);
    const summaryText = (useEn ? summary?.summary_en : summary?.summary_ar) || '';
    const keyPoints = (useEn ? summary?.key_points_en : summary?.key_points_ar) || [];
    const hasContent = lesson.blocks.length > 0;

    return (
        <Shell>
            <Link to="/offline" className="arc-link inline-flex items-center gap-1.5 text-sm font-bold">
                <Back className="h-4 w-4" />
                {t('دروسي المحفوظة', 'Saved lessons')}
            </Link>
            <p className="mt-5 text-xs font-bold" style={{ color: A.inkSoft }}>
                {t(entry.subjectTitleAr, entry.subjectTitleEn || entry.subjectTitleAr)}
            </p>
            <h1 className="mt-1 text-2xl font-black">{t(lesson.title_ar, lesson.title_en || lesson.title_ar)}</h1>

            {(summaryText.trim() || keyPoints.length > 0) && (
                <ArcadeCard flat className="mt-6 p-4" style={{ background: A.wash }}>
                    <div dir={useEn ? 'ltr' : 'rtl'} lang={useEn ? 'en' : 'ar'}>
                        <h2 className="flex items-center gap-2 text-base font-bold">
                            <Sparkles className="h-4 w-4" />
                            {t('الملخص الذكي', 'AI summary')}
                        </h2>
                        {keyPoints.length > 0 && (
                            <ul className="mt-3 space-y-1.5">
                                {keyPoints.map((point, i) => (
                                    <li key={i} className="flex gap-2 text-sm"><span aria-hidden="true">•</span><span>{point}</span></li>
                                ))}
                            </ul>
                        )}
                        {summaryText.split(/\n\s*\n/).filter((p) => p.trim()).map((para, i) => (
                            <p key={i} className="mt-3 text-sm leading-relaxed" style={{ color: A.inkSoft }}>{para.trim()}</p>
                        ))}
                    </div>
                </ArcadeCard>
            )}

            <div className="mt-8">
                {hasContent ? (
                    <LessonContentRenderer lesson={offlineLesson || lesson} />
                ) : (
                    <ArcadeEmpty>{t('لا محتوى نصّي محفوظ لهذا الدرس.', 'No saved text content for this lesson.')}</ArcadeEmpty>
                )}
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3 border-t-2 pt-6" style={{ borderColor: A.line }}>
                {online && (
                    <ArcadeLink to={`/student/lesson/${lesson.id}`} size="sm">
                        {t('افتح الدرس كاملاً', 'Open the full lesson')}
                    </ArcadeLink>
                )}
                <ArcadeButton size="sm" variant="outline" onClick={() => removeOfflineLesson(entry.id).then(() => setEntry(null))}>
                    <Trash2 className="h-4 w-4" />
                    {t('حذف من هذا الجهاز', 'Remove from this device')}
                </ArcadeButton>
            </div>
        </Shell>
    );
}
