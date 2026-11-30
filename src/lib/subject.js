// What a plan is about, as opposed to who it is for.
//
// A plan title mixes its subject ("live chat", "weekend pickup slots") with who it is for ("business
// customers"). Sharing the audience says nothing: "Invoice emails sent twice to business customers" is not
// a precedent for "Weekend pickup slots for business customers". So a past item only counts against a plan
// in a draft (written without AI) when it shares the plan's subject:
//   - the subject is the title before "for" or "between"; after it comes the audience;
//   - an item from another project needs two of the plan's own subject words, or one of its phrases;
//     synonyms count as the same idea there, not as extra evidence;
//   - when several items qualify, the ones that share the subject most closely come first, weighted by how
//     rare each shared word is in the project (counted by Jira) and whether it is in the item's title.
// Rarity ranks; it never rules a word out. A topic the team keeps retrying is common in its history, and
// that is exactly when the history matters most.
import { approxCount } from './profile';
import { appClient } from './http';
import { kvs } from '@forge/kvs';
import { jqlString, matchedTerms, safeTerm, STOP, stem, synonymsFor, tokens, words, WEAK } from './text';

// Below this many work items a project has too little history to weigh words by rarity.
const MIN_ITEMS = 30;
// Counts are cached for a few minutes: enough for a burst of reviews (the 40-plan test), short enough that
// a project still filling up (a demo loading, comments arriving after their items) is soon counted again.
const FRESH = { value: 5, unit: 'MINUTES' };
const FRESH_MS = 5 * 60 * 1000;

// Words that never name a subject on their own, whatever the history says.
const NEVER = new Set(['add', 'new', 'make', 'use', 'let', 'get', 'allow', 'enable', 'improv', 'support', 'better', 'second', 'attempt', 'again', 'version', 'phase', 'pilot', 'plan', 'project', 'option', 'way', 'daily', 'weekly', 'monthly', 'yearly', 'annual', 'quarterly', 'today', 'year', 'month', 'week', 'day'].map(stem));

const keep = (w) => {
  const t = tokens(w);
  return t.length === 1 && !STOP.has(w) && !NEVER.has(t[0]) && !WEAK.has(t[0]);
};

// The part of a title that names its subject. Titles put who a plan is for after "for" or "between":
// "Live chat | for business customers", "Weekend pickup slots | for business customers", "In-app messaging
// | between customers and drivers". What comes after still helps the search, but it is the audience: an
// item that shares only the audience is not about the plan. A title with nothing before "for" is used whole.
export function subjectPart(title) {
  const head = String(title || '').split(/\s+(?:for|between)\s+/i)[0];
  return words(head).some(keep) ? head : String(title || '');
}

// The title's candidate subject terms: content words of its subject part, adjacent pairs of them, and
// listed synonyms.
export function titleTerms(title, { own = false } = {}) {
  const raw = words(subjectPart(title));
  const kept = raw.filter(keep);
  const pairs = [];
  for (let i = 0; i < raw.length - 1; i += 1) if (keep(raw[i]) && keep(raw[i + 1])) pairs.push(`${raw[i]} ${raw[i + 1]}`);
  const mine = [...new Set([...pairs, ...kept])];
  return own ? mine : [...new Set([...mine, ...synonymsFor([subjectPart(title)], 8)])].slice(0, 14);
}

// Keyed by the exact term, never its stem: "chatting" and "chat" share a stem but not a count.
const cacheKey = (projectKey, term) => `subj:${projectKey}:${safeTerm(String(term).replace(/\s+/g, '_'))}`;

// { judged, terms, own, weights } for a plan: its subject terms (with synonyms), the title's own ones, and
// how rare each is in the project. Without a project or enough history, every term weighs the same.
export async function planSubject(target, c = appClient()) {
  const projectKey = target?.projectKey;
  const terms = titleTerms(target?.title || '');
  const own = titleTerms(target?.title || '', { own: true });
  const flat = { judged: false, terms, own, weights: {} };
  if (!projectKey || target?.type === 'page' || !terms.length) return flat;
  // "labels not in" alone would drop every item with no labels, so empty labels are allowed explicitly.
  const base = `project = "${jqlString(projectKey)}" AND (labels is EMPTY OR labels not in (skeptic-eval))`;
  // The project's size is counted fresh every time; term counts are cached against it, so they refresh as
  // soon as history grows (a demo still loading, say) and never describe an older, smaller project.
  const total = await approxCount(c, base);
  if (!Number.isFinite(total) || total < MIN_ITEMS) return flat;
  const count = async (term) => {
    const key = `${cacheKey(projectKey, term)}:${total}`.slice(0, 100);
    // Expired keys can linger in storage, so freshness is checked here rather than trusted to the TTL.
    const cached = await kvs.get(key).catch(() => null);
    if (Number.isFinite(cached?.n) && Date.now() - cached.at < FRESH_MS) return cached.n;
    const n = await approxCount(c, `${base} AND text ~ "\\"${jqlString(term)}\\""`);
    if (Number.isFinite(n)) await kvs.set(key, { n, at: Date.now() }, { ttl: FRESH }).catch(() => {});
    return n;
  };
  const counts = await Promise.all(terms.map(count));
  // Rarer terms say more: the usual inverse document frequency.
  const weights = Object.fromEntries(terms.map((t, i) => [t, Math.round(Math.log((total + 1) / ((Number.isFinite(counts[i]) ? counts[i] : 0) + 1)) * 100) / 100]));
  return { judged: true, total, terms, own, weights };
}

// Does an item share the plan's subject? An item from the plan's own project needs one subject term (a
// listed synonym counts: "self-hosted" is "on-premise"). Work items from another project share less
// context, so they need two of the title's own words, or one of its phrases; synonyms count as the same
// idea there, not as extra evidence: "offline" (with its synonym "no signal") does not make another
// team's "offline editing" about map caching.
export function sharesSubject(itemText, subject, { otherProject = false } = {}) {
  if (!subject?.terms?.length) return true;
  if (!otherProject) return matchedTerms(itemText, subject.terms).length > 0;
  const hit = matchedTerms(itemText, subject.own);
  return hit.some((t) => /\s/.test(t)) || new Set(hit.flatMap((t) => tokens(t))).size >= 2;
}

// How strongly an item shares the plan's subject: the rarity of each subject term it contains.
// The plan's own words count in full and its listed synonyms at half, so a synonym never outweighs what
// the plan actually says. A term in the item's title counts in full, one only in its body at half: the
// title says what the item is about, a body mentions things in passing ("Chat transcript storage design"
// as one task of the live chat epic does not make that epic about transcripts).
export function subjectScore(itemTitle, itemBody, subject) {
  if (!subject?.terms?.length) return 0;
  const own = new Set(subject.own || []);
  const inTitle = new Set(matchedTerms(itemTitle, subject.terms));
  return matchedTerms(`${itemTitle}\n${itemBody}`, subject.terms).reduce(
    (sum, t) => sum + (subject.weights?.[t] || 1) * (own.has(t) ? 1 : 0.5) * (inTitle.has(t) ? 1 : 0.5),
    0,
  );
}
