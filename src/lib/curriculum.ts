/**
 * Curriculum tags on a course: the school grade, the school subject, and which
 * textbook units it covers. Columns added by migration 119
 * (`subjects.grade`, `subjects.subject_key`, `subjects.textbook_units_ar/en`).
 *
 * `subject_key` is a fixed vocabulary so that "رياضيات", "الرياضيات" and "Math"
 * all filter as one thing. The course TITLE stays free text.
 *
 * Pure data and helpers: no React, no Supabase.
 */
import { GRADE_OPTIONS } from '@/lib/studentStages';

export const SCHOOL_SUBJECTS = [
    { key: 'math', ar: 'الرياضيات', en: 'Mathematics' },
    { key: 'arabic', ar: 'اللغة العربية', en: 'Arabic' },
    { key: 'english', ar: 'اللغة الإنجليزية', en: 'English' },
    { key: 'french', ar: 'اللغة الفرنسية', en: 'French' },
    { key: 'science', ar: 'العلوم', en: 'Science' },
    { key: 'physics', ar: 'الفيزياء', en: 'Physics' },
    { key: 'chemistry', ar: 'الكيمياء', en: 'Chemistry' },
    { key: 'biology', ar: 'علم الأحياء', en: 'Biology' },
    { key: 'social', ar: 'الدراسات الاجتماعية', en: 'Social studies' },
    { key: 'history', ar: 'التاريخ', en: 'History' },
    { key: 'geography', ar: 'الجغرافيا', en: 'Geography' },
    { key: 'religion', ar: 'التربية الدينية', en: 'Religious education' },
    { key: 'civics', ar: 'التربية الوطنية', en: 'Civics' },
    { key: 'philosophy', ar: 'الفلسفة', en: 'Philosophy' },
    { key: 'informatics', ar: 'المعلوماتية', en: 'Informatics' },
    { key: 'other', ar: 'مادة أخرى', en: 'Other' },
] as const;

export type SchoolSubjectKey = (typeof SCHOOL_SUBJECTS)[number]['key'];

/** Every grade, kindergarten (0) to 12, in order. */
export const ALL_GRADES = Object.values(GRADE_OPTIONS).flat().sort((a, b) => a.value - b.value);

export const gradeLabel = (grade: number | null | undefined) =>
    grade === null || grade === undefined ? null : ALL_GRADES.find((g) => g.value === grade) ?? null;

export const schoolSubjectLabel = (key: string | null | undefined) =>
    key ? SCHOOL_SUBJECTS.find((s) => s.key === key) ?? null : null;

export interface CurriculumTags {
    grade?: number | null;
    subject_key?: string | null;
    textbook_units_ar?: string | null;
    textbook_units_en?: string | null;
}

export interface CurriculumFormValue {
    grade: string;
    subject_key: string;
    textbook_units_ar: string;
    textbook_units_en: string;
}

export const EMPTY_CURRICULUM_FORM: CurriculumFormValue = { grade: '', subject_key: '', textbook_units_ar: '', textbook_units_en: '' };

export const curriculumFormFromRow = (row: CurriculumTags | null | undefined): CurriculumFormValue => ({
    grade: typeof row?.grade === 'number' ? String(row.grade) : '',
    subject_key: row?.subject_key || '',
    textbook_units_ar: row?.textbook_units_ar || '',
    textbook_units_en: row?.textbook_units_en || '',
});

/** The columns to write. Only call when migration 119 is applied. */
export const curriculumPayload = (form: CurriculumFormValue) => ({
    grade: form.grade === '' ? null : Number(form.grade),
    subject_key: form.subject_key || null,
    textbook_units_ar: form.textbook_units_ar.trim() || null,
    textbook_units_en: form.textbook_units_en.trim() || null,
});

/** Column list to append to a `subjects` select once migration 119 is applied. */
export const CURRICULUM_COLUMNS = 'grade, subject_key, textbook_units_ar, textbook_units_en';

export interface CurriculumFilterState {
    grade: number | 'all';
    subjectKey: string | 'all';
}

export const NO_CURRICULUM_FILTER: CurriculumFilterState = { grade: 'all', subjectKey: 'all' };

/** A course with no tag never matches a specific grade or subject filter. */
export function matchesCurriculum(course: CurriculumTags, filter: CurriculumFilterState): boolean {
    if (filter.grade !== 'all' && course.grade !== filter.grade) return false;
    if (filter.subjectKey !== 'all' && course.subject_key !== filter.subjectKey) return false;
    return true;
}

/** The grades and subjects actually present, so filters never offer an empty result. */
export function curriculumOptions(courses: CurriculumTags[]) {
    const grades = new Set<number>();
    const keys = new Set<string>();
    courses.forEach((c) => {
        if (typeof c.grade === 'number') grades.add(c.grade);
        if (c.subject_key) keys.add(c.subject_key);
    });
    return {
        grades: ALL_GRADES.filter((g) => grades.has(g.value)),
        subjects: SCHOOL_SUBJECTS.filter((s) => keys.has(s.key)),
    };
}
