import { Link, useLocation } from 'react-router-dom';
import { WifiOff } from 'lucide-react';

import { useLanguage } from '@/contexts/LanguageContext';
import { useOnline } from '@/hooks/useOnline';

/**
 * Shown on every page while the browser has no connection. Its one job is to
 * point at the lessons that still work: the saved ones.
 */
export function OfflineBanner() {
    const { t } = useLanguage();
    const online = useOnline();
    const { pathname } = useLocation();
    if (online || pathname.startsWith('/offline')) return null;
    return (
        <div
            role="status"
            className="fixed inset-x-0 bottom-0 z-[60] flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t-2 px-4 py-2.5 text-sm font-bold"
            style={{ background: 'var(--arc-band)', color: 'var(--arc-on-ink)', borderColor: 'var(--arc-accent)' }}
        >
            <span className="flex items-center gap-2">
                <WifiOff className="h-4 w-4" />
                {t('لا يوجد اتصال بالإنترنت.', 'You are offline.')}
            </span>
            <Link to="/offline" className="underline underline-offset-4" style={{ color: 'var(--arc-accent)' }}>
                {t('افتح دروسي المحفوظة', 'Open my saved lessons')}
            </Link>
        </div>
    );
}
