// Keeping saved reviews honest as time passes.
//
// A review is kept so answers, sign-offs and the full AI review are not lost. But what it says was true
// when it was made: by the rules of that version of the Skeptic, against the history of that day. An old
// review must never keep blocking a plan with an objection today's checks would not raise. So:
//   1. Every review records the version of the matching rules that made it (ENGINE_VERSION).
//   2. When a draft made by older rules is opened (panel, sidebar, gate, Rovo), each open objection is
//      checked again with today's rules; one that no longer applies moves to the review's withdrawn list,
//      stops blocking, and the panel says why. Answered objections and rule findings are kept as they are.
//   3. A draft (from history, without AI) is cheap, so it is written again in the background when it was
//      made by older rules or is over DRAFT_MAX_DAYS old.
//   4. A full AI review is never replaced without someone asking (a new one needs Rovo). After
//      REVIEW_OLD_DAYS the panel says how old it is and offers Review again.
import { stillApplies, verdictFor } from './pipeline';
import { titleTerms } from './subject';

// Bump whenever a change to matching or checking could change which objections are raised.
// 1: before versions were recorded. 2: subject rule, ranking and carry-over check (30 Nov 2026).
// 3: owner workload judged against the team's normal load (5 Dec 2026).
export const ENGINE_VERSION = 3;
export const DRAFT_MAX_DAYS = 30;
export const REVIEW_OLD_DAYS = 90;
const DAY_MS = 86400000;

const ageDays = (review, now = Date.now()) => {
  const at = Date.parse(review?.createdAt || '');
  return Number.isFinite(at) ? Math.floor((now - at) / DAY_MS) : 0;
};

// The plan's subject without counting anything: the before-"for" rule needs only the title.
const subjectOf = (target) => ({ terms: titleTerms(target?.title || ''), own: titleTerms(target?.title || '', { own: true }), weights: {} });

// Re-check a review made by older rules. Returns { review, changed }; the review is a new object when
// anything changed, and the caller saves it.
export function refreshReview(review, target, { now = Date.now() } = {}) {
  if (!review || review.state !== 'active' || (review.engine || 1) >= ENGINE_VERSION) return { review, changed: false };
  // A full AI review is never changed silently: its objections were weighed by the reviewer, and a newer
  // wording or word check is not a reason to drop one. It shows its age instead (ageNote) and is fully
  // re-checked when someone chooses Review again (carry-over applies today's checks then).
  if (!review.draft) return { review: { ...review, engine: ENGINE_VERSION }, changed: true };
  const subject = subjectOf(target);
  const at = new Date(now).toISOString();
  const kept = [];
  const gone = [];
  for (const o of review.objections || []) {
    if (o.status !== 'open' || o.rule || stillApplies(o, { target, subject, fromDraft: !!review.draft })) kept.push(o);
    // Moved out of the objections (as dropped ones are), so nothing counts it as open or blocking.
    else gone.push({ id: o.id, claim: o.claim, severity: o.severity, sourceTitle: o.sourceTitle, at, reason: 'No longer applies: the Skeptic now checks objections more strictly than when this review was made.' });
  }
  const next = { ...review, objections: kept, withdrawn: [...(review.withdrawn || []), ...gone], engine: ENGINE_VERSION };
  if (gone.length) next.verdict = verdictFor(kept);
  return { review: next, changed: true };
}

// Should this draft be written again in the background?
export function draftIsStale(review, { now = Date.now() } = {}) {
  if (!review?.draft || review.state !== 'active') return false;
  return (review.madeWith || 1) < ENGINE_VERSION || ageDays(review, now) > DRAFT_MAX_DAYS;
}

// What the panel says about an old full review, or null.
export function ageNote(review, { now = Date.now() } = {}) {
  if (!review || review.draft || review.state !== 'active') return null;
  const days = ageDays(review, now);
  if (days <= REVIEW_OLD_DAYS) return null;
  const months = Math.round(days / 30);
  return `This review is ${months} months old. Your history has grown since; choose Review again for a current one. Answers given here are kept.`;
}
