/**
 * Curriculum UI shared by the marketplaces, the course page and the teacher's
 * course form: tag chips, the grade/subject filter, and the form fields.
 */
import { useLanguage } from '@/contexts/LanguageContext';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    ALL_GRADES,
    SCHOOL_SUBJECTS,
    curriculumOptions,
    gradeLabel,
    schoolSubjectLabel,
    type CurriculumFilterState,
    type CurriculumFormValue,
    type CurriculumTags,
} from '@/lib/curriculum';

/** Grade, subject and unit chips. Renders nothing for an untagged course. */
export function CurriculumBadges({ course, className = '', tone = 'default' }: { course: CurriculumTags; className?: string; tone?: 'default' | 'onDark' }) {
    const { t } = useLanguage();
    const grade = gradeLabel(course.grade);
    const subject = schoolSubjectLabel(course.subject_key);
    const units = t(course.textbook_units_ar || '', course.textbook_units_en || course.textbook_units_ar || '');
    if (!grade && !subject && !units) return null;
    const chip = tone === 'onDark'
        ? 'border border-white/30 bg-white/10 text-white'
        : 'border border-border bg-secondary/40 text-foreground';
    return (
        <div className={`flex flex-wrap gap-1.5 ${className}`}>
            {grade && <span className={`px-2 py-0.5 text-[11px] font-semibold ${chip}`}>{t(grade.ar, grade.en)}</span>}
            {subject && <span className={`px-2 py-0.5 text-[11px] font-semibold ${chip}`}>{t(subject.ar, subject.en)}</span>}
            {units && <span className={`px-2 py-0.5 text-[11px] font-semibold ${chip}`}>{units}</span>}
        </div>
    );
}

/**
 * Two dropdowns: grade and school subject. Offers only values present in
 * `courses`, and renders nothing when no course is tagged yet, so an empty
 * catalogue does not show filters that can only return nothing.
 */
export function CurriculumFilter({ courses, value, onChange, className = '' }: {
    courses: CurriculumTags[];
    value: CurriculumFilterState;
    onChange: (next: CurriculumFilterState) => void;
    className?: string;
}) {
    const { t } = useLanguage();
    const { grades, subjects } = curriculumOptions(courses);
    if (grades.length === 0 && subjects.length === 0) return null;
    return (
        <div className={`flex flex-wrap gap-2 ${className}`}>
            {grades.length > 0 && (
                <Select value={String(value.grade)} onValueChange={(v) => onChange({ ...value, grade: v === 'all' ? 'all' : Number(v) })}>
                    <SelectTrigger className="h-10 w-auto min-w-[9.5rem] rounded-none border-2" aria-label={t('الصف', 'Grade')}>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t('كل الصفوف', 'All grades')}</SelectItem>
                        {grades.map((g) => <SelectItem key={g.value} value={String(g.value)}>{t(g.ar, g.en)}</SelectItem>)}
                    </SelectContent>
                </Select>
            )}
            {subjects.length > 0 && (
                <Select value={value.subjectKey} onValueChange={(v) => onChange({ ...value, subjectKey: v })}>
                    <SelectTrigger className="h-10 w-auto min-w-[9.5rem] rounded-none border-2" aria-label={t('المادة', 'Subject')}>
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">{t('كل الموادّ', 'All subjects')}</SelectItem>
                        {subjects.map((s) => <SelectItem key={s.key} value={s.key}>{t(s.ar, s.en)}</SelectItem>)}
                    </SelectContent>
                </Select>
            )}
        </div>
    );
}

const NONE = 'none';

/** Grade, school subject and textbook units, for the teacher's course form. */
export function CurriculumFields({ value, onChange }: { value: CurriculumFormValue; onChange: (next: CurriculumFormValue) => void }) {
    const { t } = useLanguage();
    return (
        <div className="space-y-3 rounded-md border border-border p-3">
            <div>
                <p className="text-sm font-semibold">{t('المنهاج', 'Curriculum')}</p>
                <p className="text-xs text-muted-foreground">
                    {t('يساعد الطالب على إيجاد دورتك حسب صفّه ومادّته. كلّها اختيارية.', 'Helps students find your course by grade and subject. All optional.')}
                </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label>{t('الصف', 'Grade')}</Label>
                    <Select value={value.grade === '' ? NONE : value.grade} onValueChange={(v) => onChange({ ...value, grade: v === NONE ? '' : v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NONE}>{t('غير محدّد', 'Not set')}</SelectItem>
                            {ALL_GRADES.map((g) => <SelectItem key={g.value} value={String(g.value)}>{t(g.ar, g.en)}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-1.5">
                    <Label>{t('المادة الدراسية', 'School subject')}</Label>
                    <Select value={value.subject_key || NONE} onValueChange={(v) => onChange({ ...value, subject_key: v === NONE ? '' : v })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value={NONE}>{t('غير محدّدة', 'Not set')}</SelectItem>
                            {SCHOOL_SUBJECTS.map((s) => <SelectItem key={s.key} value={s.key}>{t(s.ar, s.en)}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                    <Label>{t('وحدات الكتاب (بالعربية)', 'Textbook units (Arabic)')}</Label>
                    <Input dir="rtl" maxLength={80} value={value.textbook_units_ar} onChange={(e) => onChange({ ...value, textbook_units_ar: e.target.value })} placeholder={t('مثال: الوحدة الأولى والثانية', 'e.g. الوحدة الأولى والثانية')} />
                </div>
                <div className="space-y-1.5">
                    <Label>{t('وحدات الكتاب (بالإنجليزية)', 'Textbook units (English)')}</Label>
                    <Input dir="ltr" maxLength={80} value={value.textbook_units_en} onChange={(e) => onChange({ ...value, textbook_units_en: e.target.value })} placeholder="e.g. Units 1 and 2" />
                </div>
            </div>
        </div>
    );
}
