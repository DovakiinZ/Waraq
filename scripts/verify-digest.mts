import assert from 'node:assert/strict';
import { digestLines, type DigestData } from '../supabase/functions/_shared/digest.ts';

const none: DigestData = {
    students: 0, teachers: 0, applications: 0, courses: 0, lessons: 0, orders: 0, paid: [],
    rejected: 0, ratings: 0, comments: 0, certificates: 0, pendingOrders: 0, pendingApplications: 0,
};

assert.equal(digestLines(none), null, 'quiet day sends nothing');
assert.deepEqual(digestLines({ ...none, students: 3 })?.en, ['New students: 3']);
assert.equal(digestLines({ ...none, pendingApplications: 1 })?.ar.length, 1, 'waiting items alone still send');
const money = digestLines({
    ...none,
    paid: [{ amount: 25000, currency: 'SYP' }, { amount: 5000, currency: 'SYP' }, { amount: 10, currency: 'USD' }],
});
assert.deepEqual(money?.en, ['Confirmed payments: 3 (30,000 SYP + 10 USD)'], 'currencies are never added together');
console.log('digest: all checks passed');
