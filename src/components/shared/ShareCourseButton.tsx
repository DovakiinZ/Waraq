/**
 * Share a course: the phone's own share sheet where it exists, otherwise
 * WhatsApp, Telegram and copy-link. Teachers sell through chat groups, so the
 * link is the public `/course/:id` page, which chat apps unfurl into a card
 * (see api/course-preview.ts).
 */
import { Copy, MessageCircle, Send, Share2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button, type ButtonProps } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useLanguage } from '@/contexts/LanguageContext';

/** Always the public page: a teacher's or student's in-app URL needs a login. */
const courseShareUrl = (courseId: string) => `${window.location.origin}/course/${courseId}`;

export function ShareCourseButton({ courseId, title, variant = 'outline', size = 'sm', className }: {
    courseId: string;
    title: string;
    variant?: ButtonProps['variant'];
    size?: ButtonProps['size'];
    className?: string;
}) {
    const { t } = useLanguage();
    const url = courseShareUrl(courseId);
    const message = `${title}\n${t('على ورق أكاديمي', 'on Waraq Academy')}\n${url}`;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            toast.success(t('نُسخ رابط الدورة', 'Course link copied'));
        } catch {
            toast.error(t('تعذّر النسخ. انسخ الرابط يدوياً:', 'Could not copy. Copy the link by hand:'), { description: url });
        }
    };

    const label = <><Share2 className="w-4 h-4 me-2" />{t('مشاركة', 'Share')}</>;

    // On a phone the native sheet lists every chat app installed, so it beats a
    // fixed menu. On a desktop the system share box has no WhatsApp or Telegram,
    // so desktops get the menu.
    const touch = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (touch && typeof navigator.share === 'function') {
        return (
            <Button
                variant={variant}
                size={size}
                className={className}
                onClick={() => navigator.share({ title, text: `${title} — ${t('ورق أكاديمي', 'Waraq Academy')}`, url }).catch(() => { /* dismissed */ })}
            >
                {label}
            </Button>
        );
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant={variant} size={size} className={className}>{label}</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
                <DropdownMenuItem asChild>
                    <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="w-4 h-4 me-2" />{t('واتساب', 'WhatsApp')}
                    </a>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <a href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`} target="_blank" rel="noopener noreferrer">
                        <Send className="w-4 h-4 me-2" />{t('تيليغرام', 'Telegram')}
                    </a>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={copy}>
                    <Copy className="w-4 h-4 me-2" />{t('نسخ الرابط', 'Copy link')}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
