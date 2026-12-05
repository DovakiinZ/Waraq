-- 119: curriculum tags on a course (subjects).
--
-- Lets a student filter the marketplace by school grade and school subject,
-- and lets a teacher say which textbook units a course covers.
--
--   grade              0 (kindergarten) .. 12, same values as profiles.grade
--   subject_key        fixed vocabulary, see src/lib/curriculum.ts (SCHOOL_SUBJECTS)
--   textbook_units_*   short free text, e.g. «الوحدة الأولى والثانية»
--
-- All four are nullable and nothing reads them server-side, so this is purely
-- additive: no policy, RPC or trigger changes. Existing table-level grants on
-- `subjects` cover the new columns. Safe to re-run.
--
-- The web client detects these columns at runtime (useCurriculumColumns), so it
-- can be deployed before or after this file is applied.

alter table public.subjects
    add column if not exists grade smallint,
    add column if not exists subject_key text,
    add column if not exists textbook_units_ar text,
    add column if not exists textbook_units_en text;

do $$
begin
    if not exists (select 1 from pg_constraint where conname = 'subjects_grade_range') then
        alter table public.subjects
            add constraint subjects_grade_range check (grade is null or grade between 0 and 12);
    end if;
    if not exists (select 1 from pg_constraint where conname = 'subjects_subject_key_known') then
        alter table public.subjects
            add constraint subjects_subject_key_known check (
                subject_key is null or subject_key in (
                    'math', 'arabic', 'english', 'french', 'science', 'physics', 'chemistry',
                    'biology', 'social', 'history', 'geography', 'religion', 'civics',
                    'philosophy', 'informatics', 'other'
                )
            );
    end if;
    if not exists (select 1 from pg_constraint where conname = 'subjects_textbook_units_length') then
        alter table public.subjects
            add constraint subjects_textbook_units_length check (
                char_length(coalesce(textbook_units_ar, '')) <= 80
                and char_length(coalesce(textbook_units_en, '')) <= 80
            );
    end if;
end $$;

create index if not exists subjects_grade_idx on public.subjects (grade) where grade is not null;
create index if not exists subjects_subject_key_idx on public.subjects (subject_key) where subject_key is not null;

-- PostgREST caches the schema; without this the new columns 404 until restart.
notify pgrst, 'reload schema';
