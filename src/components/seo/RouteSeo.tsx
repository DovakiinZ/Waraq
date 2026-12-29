import { matchPath, useLocation } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useSeo } from '@/hooks/useSeo';

/** [title ar, title en, description ar, description en] */
type Copy = [string, string, string, string];

const HOME: Copy = [
    '',
    '',
    'ورق أكاديمي: دروس مدرسية أونلاين لطلاب سوريا والسعودية، للمرحلة الابتدائية والمتوسطة (الإعدادية) والثانوية، يقدّمها معلّمون مع اختبارات وشهادات.',
    'Waraq Academy: online school lessons for students in Syria and Saudi Arabia, primary, middle and secondary, taught by teachers, with quizzes and certificates.',
];

const COURSES: Copy = [
    'دورات المواد المدرسية أونلاين',
    'Online school courses',
    'تصفّح دورات الرياضيات والعلوم واللغات وغيرها لطلاب المدارس في سوريا والسعودية، حسب المرحلة والصف، مع دروس وتمارين واختبارات.',
    'Browse math, science, language and other school courses for students in Syria and Saudi Arabia, by stage and grade.',
];

/** Indexable pages with fixed copy. Key = path, value = [copy, canonical path]. */
const PAGES: Record<string, [Copy, string?]> = {
    '/': [HOME],
    '/marketplace': [COURSES],
    '/subjects': [COURSES, '/marketplace'],
    '/stages': [[
        'المراحل الدراسية: ابتدائي ومتوسط وثانوي',
        'School stages: primary, middle and secondary',
        'اختر مرحلتك: الابتدائية أو المتوسطة (الإعدادية) أو الثانوية، وتعلّم أونلاين من سوريا أو السعودية.',
        'Choose your stage, primary, middle or secondary, and study online from Syria or Saudi Arabia.',
    ]],
    '/teachers': [[
        'المعلّمون',
        'Teachers',
        'تعرّف على معلّمي ورق أكاديمي ودوراتهم في المواد المدرسية لطلاب سوريا والسعودية.',
        'Meet the Waraq Academy teachers and their school courses for students in Syria and Saudi Arabia.',
    ]],
    '/apply/teacher': [[
        'علّم معنا أونلاين',
        'Teach online with us',
        'هل أنت معلّم في سوريا أو السعودية؟ أنشئ دورتك المدرسية وقدّمها أونلاين على ورق أكاديمي.',
        'Are you a teacher in Syria or Saudi Arabia? Build your school course and teach online on Waraq Academy.',
    ]],
    '/register': [['إنشاء حساب طالب', 'Create a student account', 'أنشئ حسابك في ورق أكاديمي وابدأ دروس مرحلتك الدراسية.', 'Create your Waraq Academy account and start the lessons for your stage.']],
    '/download': [['تطبيق أندرويد', 'Android app', 'حمّل تطبيق ورق أكاديمي لأندرويد، مع حفظ الدروس للمتابعة بلا إنترنت.', 'Download the Waraq Academy Android app and save lessons to study offline.']],
    '/plans': [['الخطط', 'Plans', 'خطط الاشتراك في ورق أكاديمي.', 'Waraq Academy subscription plans.']],
    '/guide': [['دليل الاستخدام', 'Guide', 'كيف تستخدم ورق أكاديمي.', 'How to use Waraq Academy.']],
    '/terms': [['شروط الاستخدام', 'Terms of use', 'شروط استخدام ورق أكاديمي.', 'Waraq Academy terms of use.']],
    '/privacy': [['سياسة الخصوصية', 'Privacy policy', 'سياسة الخصوصية في ورق أكاديمي.', 'Waraq Academy privacy policy.']],
    '/refund-policy': [['سياسة الاسترداد', 'Refund policy', 'سياسة استرداد المبالغ في ورق أكاديمي.', 'Waraq Academy refund policy.']],
    '/certificate-policy': [['سياسة الشهادات', 'Certificate policy', 'سياسة الشهادات في ورق أكاديمي.', 'Waraq Academy certificate policy.']],
};

/** These pages build their own tags from their data (see useSeo callers). */
const SELF_MANAGED = ['/course/:id', '/t/:id', '/stages/:stageId'];

/**
 * Head tags for every route without data of its own. Anything not listed above
 * (dashboards, auth, landing variants, 404) is noindex.
 */
export function RouteSeo() {
    const { pathname } = useLocation();
    const { t } = useLanguage();
    const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;

    const owned = SELF_MANAGED.some((pattern) => matchPath(pattern, path));
    // The stage-scoped subject page is the same course as /course/:id.
    const nested = matchPath('/stages/:stageId/:subjectId', path);
    const page = PAGES[nested ? '/marketplace' : path];
    const [copy, canonical] = page ?? [HOME, undefined];
    const [titleAr, titleEn, descriptionAr, descriptionEn] = copy;

    useSeo(owned ? null : {
        title: t(titleAr, titleEn) || undefined,
        description: t(descriptionAr, descriptionEn),
        path: nested ? `/course/${nested.params.subjectId}` : canonical ?? path,
        noindex: !page,
    });
    return null;
}
