-- Rollback for 119_subject_curriculum_tags.sql. Drops the tags teachers entered.
drop index if exists public.subjects_grade_idx;
drop index if exists public.subjects_subject_key_idx;
alter table public.subjects
    drop constraint if exists subjects_grade_range,
    drop constraint if exists subjects_subject_key_known,
    drop constraint if exists subjects_textbook_units_length,
    drop column if exists grade,
    drop column if exists subject_key,
    drop column if exists textbook_units_ar,
    drop column if exists textbook_units_en;
notify pgrst, 'reload schema';
