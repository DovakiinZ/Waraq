/**
 * The super admin's daily summary: turns counts into email copy.
 * Pure (no Deno, no imports) so scripts/verify-digest.mts can run it under Node.
 */
export interface DigestData {
  students: number;
  teachers: number;
  applications: number;
  courses: number;
  lessons: number;
  orders: number;
  paid: { amount: number; currency: string }[];
  rejected: number;
  ratings: number;
  comments: number;
  certificates: number;
  /** Still waiting, however old. */
  pendingOrders: number;
  pendingApplications: number;
}

const LINES: [keyof DigestData, string, string][] = [
  ["students", "طلاب جدد", "New students"],
  ["teachers", "معلمون جدد", "New teachers"],
  ["applications", "طلبات تدريس جديدة", "New teacher applications"],
  ["courses", "مواد جديدة", "New courses"],
  ["lessons", "دروس جديدة", "New lessons"],
  ["orders", "طلبات شراء جديدة", "New orders"],
  ["rejected", "طلبات شراء مرفوضة", "Rejected orders"],
  ["ratings", "تقييمات", "Ratings"],
  ["comments", "تعليقات", "Comments"],
  ["certificates", "شهادات صادرة", "Certificates issued"],
];

/** null when nothing happened and nothing is waiting: no email that day. */
export function digestLines(d: DigestData): { ar: string[]; en: string[] } | null {
  const ar: string[] = [];
  const en: string[] = [];
  for (const [key, labelAr, labelEn] of LINES) {
    const n = d[key] as number;
    if (!n) continue;
    ar.push(`${labelAr}: ${n}`);
    en.push(`${labelEn}: ${n}`);
  }

  if (d.paid.length) {
    const totals = new Map<string, number>();
    for (const p of d.paid) totals.set(p.currency, (totals.get(p.currency) ?? 0) + Number(p.amount || 0));
    const sum = [...totals].map(([c, a]) => `${a.toLocaleString("en-US")} ${c}`).join(" + ");
    ar.push(`دفعات مؤكدة: ${d.paid.length} (${sum})`);
    en.push(`Confirmed payments: ${d.paid.length} (${sum})`);
  }

  if (d.pendingOrders) {
    ar.push(`بانتظار تأكيد المعلم: ${d.pendingOrders} طلب شراء`);
    en.push(`Waiting for a teacher to confirm: ${d.pendingOrders} order(s)`);
  }
  if (d.pendingApplications) {
    ar.push(`بانتظار مراجعتك: ${d.pendingApplications} طلب تدريس`);
    en.push(`Waiting for your review: ${d.pendingApplications} teacher application(s)`);
  }
  return ar.length ? { ar, en } : null;
}
