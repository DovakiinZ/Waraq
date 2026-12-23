import { roleBasePath } from '@/config/nav';
import type { UserRole } from '@/types/database';

/**
 * The page a visitor was heading to before being asked to sign in or sign up,
 * carried in router state as `{ from: { pathname } }`.
 *
 * Returns null unless it is a page inside this role's own area, so a leftover
 * path from another role (or the onboarding screen itself) is never followed.
 */
export function returnPath(state: unknown, role: UserRole): string | null {
    const path = (state as { from?: { pathname?: unknown } } | null)?.from?.pathname;
    if (typeof path !== 'string') return null;
    if (!path.startsWith(`${roleBasePath[role]}/`)) return null;
    if (path === '/student/onboarding') return null;
    return path;
}
