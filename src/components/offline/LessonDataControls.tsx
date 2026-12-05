/**
 * The two connection controls in the lesson player's top bar:
 * "save for offline" and the low-data toggle.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, FolderCheck, Gauge, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { useLanguage } from '@/contexts/LanguageContext';
import { useLowData } from '@/hooks/useLowData';
import { supabase } from '@/lib/supabase';
import {
    getOfflineLesson,
    offlineSupported,
    onOfflineChange,
    saveLessonOffline,
    type OfflineSummary,
    type SaveOfflineInput,
} from '@/lib/offlineLessons';

/** The approved AI summary, if any. A missing one is normal, never an error. */
async function fetchApprovedSummary(lessonId: string): Promise<OfflineSummary | null> {
    try {
        const { data } = await supabase
            .from('lesson_summaries')
            .select('summary_ar, summary_en, key_points_ar, key_points_en, status')
            .eq('lesson_id', lessonId)
            .maybeSingle();
        const row = data as (OfflineSummary & { status: string }) | null;
        if (!row || row.status !== 'approved') return null;
        return {
            summary_ar: row.summary_ar,
            summary_en: row.summary_en,
            key_points_ar: row.key_points_ar,
            key_points_en: row.key_points_en,
        };
    } catch {
        return null;
    }
}

export function SaveOfflineButton({ lesson, disabled }: { lesson: SaveOfflineInput['lesson']; disabled?: boolean }) {
    const { t } = useLanguage();
    const [saved, setSaved] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        let alive = true;
        const check = () => getOfflineLesson(lesson.id).then((hit) => alive && setSaved(!!hit)).catch(() => {});
        check();
        const off = onOfflineChange(check);
        return () => { alive = false; off(); };
    }, [lesson.id]);

    if (!offlineSupported()) return null;

    const save = async () => {
        setSaving(true);
        try {
            const entry = await saveLessonOffline({ lesson, summary: await fetchApprovedSummary(lesson.id) });
            setSaved(true);
            const notes: string[] = [];
            if (entry.hasVideo) notes.push(t('الفيديو لا يُحفظ', 'the video is not saved'));
            if (entry.mediaSkipped > 0) notes.push(t(`تعذّر حفظ ${entry.mediaSkipped} من المرفقات`, `${entry.mediaSkipped} attachment(s) could not be saved`));
            toast.success(t('حُفظ الدرس على هذا الجهاز', 'Lesson saved on this device'), {
                description: [t('تجده في «دروسي المحفوظة» حتى بلا إنترنت', 'Find it under “Saved lessons”, even with no internet'), ...notes].join(' · '),
            });
        } catch (err) {
            console.error('Save for offline failed:', err);
            toast.error(t('تعذّر حفظ الدرس. قد تكون مساحة التخزين ممتلئة.', 'Could not save the lesson. Storage may be full.'));
        } finally {
            setSaving(false);
        }
    };

    if (saved) {
        return (
            <Button asChild size="sm" variant="ghost" className="text-xs gap-1.5 text-green-600">
                <Link to="/offline" title={t('محفوظ. افتح دروسي المحفوظة', 'Saved. Open saved lessons')} aria-label={t('محفوظ. افتح دروسي المحفوظة', 'Saved. Open saved lessons')}>
                    <FolderCheck className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">{t('محفوظ', 'Saved')}</span>
                </Link>
            </Button>
        );
    }

    return (
        <Button
            size="sm"
            variant="ghost"
            onClick={save}
            disabled={disabled || saving}
            className="text-xs gap-1.5"
            title={t('حفظ الدرس للقراءة بلا إنترنت', 'Save this lesson to read offline')}
            aria-label={t('حفظ الدرس للقراءة بلا إنترنت', 'Save this lesson to read offline')}
        >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
            <span className="hidden md:inline">{t('حفظ بلا إنترنت', 'Save offline')}</span>
        </Button>
    );
}

export function LowDataToggle() {
    const { t } = useLanguage();
    const { lowData, toggleLowData } = useLowData();
    return (
        <Button
            size="sm"
            variant={lowData ? 'secondary' : 'ghost'}
            onClick={() => {
                toggleLowData();
                toast(lowData
                    ? t('أُوقف وضع توفير البيانات', 'Low-data mode is off')
                    : t('وضع توفير البيانات: الصور والفيديو تُحمَّل عند الضغط فقط', 'Low-data mode: pictures and videos load only when tapped'));
            }}
            aria-pressed={lowData}
            className="text-xs gap-1.5"
            title={t('وضع توفير البيانات', 'Low-data mode')}
            aria-label={t('وضع توفير البيانات', 'Low-data mode')}
        >
            <Gauge className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('توفير البيانات', 'Low data')}</span>
        </Button>
    );
}
