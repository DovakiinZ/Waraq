import { useEffect } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { applySeo, type SeoOptions } from '@/lib/seo';

/** Pass null when another component owns this page's tags. */
export function useSeo(options: Omit<SeoOptions, 'language'> | null) {
    const { language } = useLanguage();
    const key = options ? JSON.stringify(options) : null;
    useEffect(() => {
        if (key) applySeo({ ...(JSON.parse(key) as SeoOptions), language });
    }, [key, language]);
}
