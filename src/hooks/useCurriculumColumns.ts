import { useQuery } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import { STALE_TIMES } from '@/lib/queryConfig';

/**
 * Whether migration 119's curriculum columns exist on `subjects` yet.
 *
 * The web deploys independently of the database, and selecting or writing a
 * column that does not exist fails the whole request. Every curriculum read,
 * write and control is gated on this, so the app behaves exactly as before
 * until the migration is applied, and picks the feature up afterwards with no
 * redeploy. Once 119 is everywhere this hook can be deleted.
 */
export function useCurriculumColumns(): boolean {
    const { data } = useQuery({
        queryKey: ['schema', 'subjects-curriculum-columns'],
        queryFn: async () => {
            const { error } = await supabase.from('subjects').select('grade, subject_key').limit(1);
            return !error;
        },
        staleTime: STALE_TIMES.SEMI_STATIC,
    });
    return data === true;
}
