// A brand-new, empty site (what a judge has after installing the app): load all five demo companies from
// the settings page, then check the Skeptic finds their history and reviews every judge plan as expected:
// several items against one plan, a single item against another, and nothing against the third.
import { createSite } from './fakesite.mjs';
import * as kestrel from '../src/lib/demo/kestrel.js';
import * as pinecrest from '../src/lib/demo/pinecrest.js';
import * as harbourvine from '../src/lib/demo/harbourvine.js';
import * as brightwell from '../src/lib/demo/brightwell.js';
import * as sunfield from '../src/lib/demo/sunfield.js';
import { itemCount } from '../src/lib/demo/builders.js';

const COMPANIES = [kestrel, pinecrest, harbourvine, brightwell, sunfield];
const site = createSite({ history: false, plans: false, extraTypes: [{ id: '10009', name: 'Incident', hierarchyLevel: 0 }, { id: '10010', name: 'Initiative', hierarchyLevel: 1 }] });
site.extraProjects = COMPANIES.map((d) => d.company.project).filter((k) => k !== 'KF');
site.spaces = COMPANIES.filter((d) => d.company.confluence).map((d) => d.company.project);
site.leadIsDefaultAssignee = true; // like a project whose default assignee is its lead
globalThis.__sim = { calls: [], respond: (...a) => site.respond(...a), noUser: false };
globalThis.__retryBaseMs = 1;
const app = await import('./.bundle.mjs');
const Q = globalThis.__queue;
Q.handler = app.jobs;
const KVS = globalThis.__kvs;
const STATUS = (id) => `demo:status:${id}`;

let passed = 0;
let failed = 0;
const section = (name) => console.log(`\n${name}`);
const check = (name, cond, detail) => {
  if (cond) {
    passed += 1;
    console.log(`  ok   ${name}`);
  } else {
    failed += 1;
    console.log(`  FAIL ${name}${detail !== undefined ? `\n       ${typeof detail === 'string' ? detail : JSON.stringify(detail).slice(0, 900)}` : ''}`);
  }
};
const R = (fn, payload, context) => app.handler({ call: { functionKey: fn }, payload: payload || {}, context });
const ADMIN = { accountId: 'u4', moduleKey: 'skeptic-admin' };
const fails = async (fn) => {
  try {
    await fn();
    return null;
  } catch (e) {
    return e.message;
  }
};
const settle = async () => {
  await Q.drain(20000);
  await Q.drainDelayed();
  await Q.drain(20000);
};
const ctxFor = (key) => {
  const i = site.byKey.get(key);
  return { accountId: 'u1', extension: { issue: { id: i.id, key: i.key } } };
};
const inProject = (key) => [...site.issues.values()].filter((i) => i.fields.project.key === key);
const sourcesOf = (review) => [...new Set(review.objections.map((o) => String(o.sourceTitle || '').replace(/^[A-Z][A-Z0-9_]+-\d+:\s*/, '')))];
const named = (src, list) => (list || []).some((s) => src === s || src.includes(s) || s.includes(src));

section('1. A new, empty site');
{
  await app.onInstalled();
  await Q.drain();
  const a = await R('getAdmin', {}, ADMIN);
  check('the site starts with no history', (KVS.get('idx:meta')?.docs || 0) === 0);
  check('the setup checklist points to the demo data', /load a demo company/.test(a.checklist.find((i) => i.id === 'index').detail), a.checklist[0]);
}

section('2. The demo data itself');
for (const d of COMPANIES) {
  const titles = [...d.epics.map((e) => e.summary), ...d.epics.flatMap((e) => e.tasks || []), ...d.incidents.map((x) => x.summary), ...d.risks.map((x) => x.summary), ...d.plans.map((p) => p.summary)];
  check(`${d.company.name}: over 100 work items, every title unique`, itemCount(d) > 100 && new Set(titles).size === titles.length, { items: itemCount(d), dupes: titles.length - new Set(titles).size });
  const years = new Set(JSON.stringify(d.epics).match(/20(2[1-6])/g));
  check(`${d.company.name}: history spans 2021 to 2026`, ['2021', '2022', '2023', '2024', '2025', '2026'].every((y) => years.has(y)), [...years]);
  check(`${d.company.name}: three judge plans (several, one, none)`, d.plans.map((p) => p.expect).sort().join() === 'none,one,several', d.plans.map((p) => p.expect));
  const known = new Set([...titles, ...d.pages.map((p) => p.title)]);
  const unknown = d.plans.flatMap((p) => p.sources || []).filter((s) => !known.has(s));
  check(`${d.company.name}: every expected source exists in its history`, unknown.length === 0, unknown);
}

section(`3. Load ${kestrel.company.name}`);
{
  site.noProjectCreate = true;
  check('a project that does not exist and cannot be created is refused with what to do', /Create an empty project with key NOPE/.test((await fails(() => R('loadDemo', { company: 'kestrel', projectKey: 'NOPE' }, ADMIN))) || ''));
  site.noProjectCreate = false;
  check('an unknown company is refused, naming all five', /Kestrel Freight, Pinecrest Apps, Harbour & Vine, Brightwell Learning, Sunfield Energy/.test((await fails(() => R('loadDemo', { company: 'acme', projectKey: 'KF' }, ADMIN))) || ''));
  check('loading is admin-only', /Only a Jira admin/.test((await fails(() => R('loadDemo', { company: 'kestrel', projectKey: 'KF' }, { accountId: 'u1', moduleKey: 'skeptic-panel' }))) || ''));
  const r = await R('loadDemo', { company: 'kestrel', projectKey: 'KF', spaceKey: 'KF' }, ADMIN);
  check('loading starts in the background and says how long it takes', r.status.state === 'running' && /about five minutes/.test(r.message), r);
  await settle();
  const st = (await R('getDemo', {}, ADMIN)).kestrel;
  check('it finishes, with the demo plans listed', st.state === 'done' && st.plans.livechat && st.plans.honesty && st.plans.voice, st);
  const kf = inProject('KF');
  check('every history item, task and plan is created', kf.length === itemCount(kestrel), { have: kf.length, want: itemCount(kestrel) });
  const chat = kf.find((i) => i.fields.summary === 'In-app live chat for customers');
  check('abandoned history is moved to Done', chat.fields.status.statusCategory.key === 'done' && chat.fields.labels.includes('abandoned'));
  check('its comment says why it stopped', JSON.stringify(site.comments.filter((c) => c.issue === chat.key)).includes('cannot staff evening chat'));
  const vendor = kf.find((i) => i.fields.summary === 'Shortlist chat widget vendors');
  check('tasks are created under their epic', vendor?.fields.parent?.key === chat.key && vendor.fields.issuetype.name === 'Task', vendor?.fields.parent);
  check('tasks of finished epics are Done, and never marked abandoned', vendor.fields.status.statusCategory.key === 'done' && !vendor.fields.labels.includes('abandoned'));
  check('in-progress history is In Progress', kf.find((i) => i.fields.summary === 'Depot capacity forecasting').fields.status.statusCategory.key === 'indeterminate');
  check('demo items are created unassigned, not piled on the project lead', kf.every((i) => !i.fields.assignee), kf.filter((i) => i.fields.assignee).length);
  check('incidents use the Bug type and are Done', kf.filter((i) => i.fields.issuetype.name === 'Bug').every((i) => i.fields.status.statusCategory.key === 'done'));
  check('the Confluence retro and decision pages are created', kestrel.pages.every((p) => [...site.pages.values()].some((x) => x.title === p.title)));
  check('the history is indexed', (KVS.get('idx:meta')?.docs || 0) >= kf.length + kestrel.pages.length - 2, KVS.get('idx:meta'));
  const radar = KVS.get(`radar:${site.byKey.get(st.plans.livechat).id}`);
  check('the radar rates the live chat plan high, once the history is in', radar?.level === 'high', radar);
  const again = await R('loadDemo', { company: 'kestrel', projectKey: 'KF', spaceKey: 'KF' }, ADMIN);
  await settle();
  const st2 = (await R('getDemo', {}, ADMIN)).kestrel;
  check('loading again creates nothing twice', st2.created === 0 && st2.existing === kf.length && inProject('KF').length === kf.length, [again.message, st2]);
  const lost = kf.find((i) => i.fields.summary === 'Drone delivery pilot');
  lost.fields.status = { name: 'To Do', statusCategory: { key: 'new' } };
  const commentsBefore = site.comments.length;
  await R('loadDemo', { company: 'kestrel', projectKey: 'KF', spaceKey: 'KF' }, ADMIN);
  await settle();
  check('loading again repairs an item left in the wrong status, without repeating comments', lost.fields.status.statusCategory.key === 'done' && site.comments.length === commentsBefore, [lost.fields.status, site.comments.length - commentsBefore]);
  site.noSpaceCreate = true;
  const noSpace = await R('loadDemo', { company: 'kestrel', projectKey: 'KF', spaceKey: 'ZZ' }, ADMIN);
  site.noSpaceCreate = false;
  check('a space that is missing and cannot be created is reported, not fatal', /ZZ Confluence space could not be created/.test(noSpace.message), noSpace.message);
  await settle();
}

section('4. Load the other four companies, each into its own project');
check(
  'another company cannot be loaded into a project that holds Kestrel Freight',
  /KF already holds Kestrel Freight's demo data\. Load Pinecrest Apps into its own empty project \(suggested key PA\)/.test((await fails(() => R('loadDemo', { company: 'pinecrest', projectKey: 'KF' }, ADMIN))) || ''),
);
for (const d of COMPANIES.slice(1)) {
  const id = d.company.id;
  const key = d.company.project;
  const r = await R('loadDemo', { company: id, projectKey: key, spaceKey: d.company.confluence ? key : '' }, ADMIN);
  check(`${d.company.name}: loading starts${d.company.confluence ? ' with its space' : ', needing no Confluence space'}`, r.status.state === 'running' && (d.company.confluence ? r.message.includes(`the ${key} space`) : !/space/.test(r.message.replace(`Loading ${d.company.name} into ${key}`, ''))), r.message);
  await settle();
  const st = (await R('getDemo', {}, ADMIN))[id];
  check(`${d.company.name}: finishes with its three plans`, st.state === 'done' && d.plans.every((p) => st.plans[p.key]), st);
  const items = inProject(key);
  check(`${d.company.name}: all ${itemCount(d)} work items are created`, items.length === itemCount(d), items.length);
  const planType = items.filter((i) => i.fields.labels.includes('plan')).map((i) => i.fields.issuetype.name);
  check(`${d.company.name}: plans use the ${d.company.planType} type`, planType.length === 3 && planType.every((t) => t === d.company.planType), planType);
  check(`${d.company.name}: incidents use the ${d.company.incidentType} type`, d.incidents.every((x) => items.find((i) => i.fields.summary === x.summary)?.fields.issuetype.name === d.company.incidentType));
  const withParent = items.filter((i) => i.fields.parent?.key);
  check(`${d.company.name}: every task sits under its epic`, withParent.length === d.epics.reduce((n, e) => n + (e.tasks || []).length, 0), withParent.length);
  if (d.company.confluence) check(`${d.company.name}: its Confluence pages are created`, d.pages.every((p) => [...site.pages.values()].some((x) => x.title === p.title)));
}
check('all five companies are indexed together', (KVS.get('idx:meta')?.docs || 0) >= COMPANIES.reduce((n, d) => n + itemCount(d) + d.pages.length, 0) - 10, KVS.get('idx:meta'));

section('5. Every judge plan, with all five companies on one site');
const status = await R('getDemo', {}, ADMIN);
// A decision record the Skeptic wrote for KF-28 earlier, as on a live site. It must never count as
// evidence for another plan.
const record = site.addPage({
  title: `Decision: ${status.kestrel.plans.livechat} Add live chat to the mobile app (2026-11-14)`,
  html: '<p>The team decided to go ahead after answering or accepting every objection the Skeptic raised from this organisation\'s history.</p><h2>Objections and answers</h2><ul><li>Support could not staff evening chat: the support team now covers evenings. Accepted by the support lead.</li><li>Chat transcripts hold personal data: the legal review is closed.</li></ul>',
});
await app.jobs({ body: { type: 'index-page', id: record.id } });
for (const d of COMPANIES)
  for (const p of d.plans) {
    const key = status[d.company.id].plans[p.key];
    const label = `${d.company.name}, "${p.summary}"`;
    // Background reviews are on by default with no automation rule: a flagged plan already has a draft.
    const auto = KVS.get(`review:${site.byKey.get(key).id}`);
    if (p.expect === 'none') check(`${label}: no background review, as nothing argues against it`, !auto, auto && sourcesOf(auto));
    else check(`${label}: a cited draft review was written in the background, with nobody asking`, !!auto && auto.draft && auto.objections.length >= 1 && sourcesOf(auto).every((s) => named(s, p.sources)), auto && { srcs: sourcesOf(auto), draft: auto.draft });
    const v = await R('draftReview', {}, ctxFor(key));
    const srcs = sourcesOf(v.review);
    if (p.expect === 'several') {
      check(`${label}: several history items argue against it`, srcs.length >= 2 && srcs.filter((s) => named(s, p.sources)).length >= 2, { srcs, dropped: v.review.dropReasons });
      check(`${label}: every item cited is one it should be`, srcs.every((s) => named(s, p.sources)), srcs);
    } else if (p.expect === 'one') check(`${label}: exactly one item argues against it, the right one`, srcs.length === 1 && named(srcs[0], p.sources), srcs);
    else check(`${label}: nothing objects to it`, v.review.objections.length === 0, srcs);
    const cited = v.review.objections.filter((o) => String(o.docId || '').startsWith('i')).map((o) => String(o.sourceTitle || '').match(/^([A-Z][A-Z0-9_]+)-\d+:/)?.[1]).filter(Boolean);
    check(`${label}: cites only its own company`, cited.every((k) => k === d.company.project), cited);
    const radar = KVS.get(`radar:${site.byKey.get(key).id}`);
    const want = p.expect === 'several' ? ['high'] : p.expect === 'one' ? ['medium', 'high'] : ['low'];
    check(`${label}: the radar rates it ${want.join(' or ')}`, want.includes(radar?.level), radar && { level: radar.level, score: radar.score, reasons: radar.reasons });
  }

{
  const onprem = await app.findEvidence({ planKey: status.pinecrest.plans.onprem }, { accountId: 'u1' });
  check('a decision record the Skeptic wrote for another plan is never offered as evidence', !(onprem.confluencePages || []).some((p) => /^Decision: KF-/.test(p.title)), (onprem.confluencePages || []).map((p) => p.title));
  const own = await app.findEvidence({ planKey: status.kestrel.plans.livechat }, { accountId: 'u1' });
  check('...nor for the plan it was written for, so the Skeptic never quotes itself', !(own.confluencePages || []).some((p) => /^Decision: KF-/.test(p.title)), (own.confluencePages || []).map((p) => p.title));
}

section('5b. One switch for background reviews, on the dashboard');
{
  const DASH = { accountId: 'u4', moduleKey: 'skeptic-dashboard' };
  site.me = 'u1';
  check('someone who is not a Jira admin cannot flip it', /Only a Jira admin/.test((await fails(() => R('setBackground', { on: false }, { accountId: 'u1', moduleKey: 'skeptic-dashboard' }))) || ''));
  check('...and sees no switch on the dashboard', (await R('getInsights', {}, { accountId: 'u1', moduleKey: 'skeptic-dashboard' })).canAdmin === false);
  site.me = 'u4';
  check('a Jira admin sees the switch, on by default, in draft mode (no automation rule)', await R('getInsights', {}, DASH).then((d) => d.canAdmin === true && d.background === true && d.backgroundMode === 'draft'));
  const st = await R('getDemo', {}, ADMIN);
  const tablets = site.byKey.get(st.harbourvine.plans.tablets);
  const pumps = site.byKey.get(st.sunfield.plans.pumps);
  const off = await R('setBackground', { on: false }, DASH);
  check('switched off', off.background === false && KVS.get('config:settings').autoReview === false);
  // Two flagged plans lose their reviews (as on a site where the plans were flagged before the switch).
  for (const i of [tablets, pumps]) {
    KVS.delete(`review:${i.id}`);
    KVS.set(`radar:${i.id}`, { ...KVS.get(`radar:${i.id}`), reviewed: false });
  }
  await app.jobs({ body: { type: 'prep', id: tablets.id, reason: 'edited', owner: 'u4' } });
  check('while it is off, a flagged plan gets no review by itself', !KVS.get(`review:${tablets.id}`) && KVS.get(`radar:${tablets.id}`)?.level === 'high', KVS.get(`radar:${tablets.id}`)?.level);
  const on = await R('setBackground', { on: true }, DASH);
  await settle();
  check('switching it on drafts every flagged plan that has no review yet', on.background === true && !!KVS.get(`review:${tablets.id}`)?.draft && !!KVS.get(`review:${pumps.id}`)?.draft, [!!KVS.get(`review:${tablets.id}`), !!KVS.get(`review:${pumps.id}`)]);
  check('...citing only the right history', sourcesOf(KVS.get(`review:${tablets.id}`)).every((s) => named(s, harbourvine.plans.find((p) => p.key === 'tablets').sources)), sourcesOf(KVS.get(`review:${tablets.id}`)));
  const dash = await R('getInsights', {}, DASH);
  check('the dashboard lists plans with only a draft as waiting for a full review, not as waiting on answers', dash.needsFullReview.some((x) => x.key === tablets.key) && !dash.gated.some((x) => x.key === tablets.key), { needs: dash.needsFullReview.map((x) => x.key), gated: dash.gated.map((x) => x.key) });
  check('the review time counts full reviews only; drafts are timed on their own', dash.timing.draftSamples >= 1 && dash.timing.readySamples === 0, dash.timing);
  const said = site.comments.filter((c) => c.issue === tablets.key).map((c) => c.text).join(' ');
  check('the draft comment says a full review is needed before the plan can start', /Before the plan can start, choose Full review in Rovo chat/.test(said) && !/Nothing here stops/.test(said));
  site.me = 'u1';
}

section(`6. ${pinecrest.company.name}: matching in different words`);
{
  const st = (await R('getDemo', {}, ADMIN)).pinecrest;
  const drift = await app.findEvidence({ planKey: st.plans.onprem, searchTerms: 'live chat, chat support, support staffing, evening cover' }, { accountId: 'u1' });
  const own = (drift.pastPlans || []).find((p) => /Self-hosted/.test(p.title));
  const candRefs = (drift.candidateObjections || []).map((c) => c.ref);
  check('when the agent searches with terms from an earlier plan, the plan\'s own precedent is still a candidate', own && candRefs.includes(own.ref), candRefs);
  check('and the other company\'s live chat is not offered as a candidate', !(drift.pastPlans || []).filter((p) => /live chat/i.test(p.title)).some((p) => candRefs.includes(p.ref)), candRefs);
  const pk = st.plans.offline;
  const posted = site.comments.filter((c) => c.issue === pk && /Skeptic/.test(c.text));
  check('a review comment on a demo plan never mentions the app account that created it', posted.length > 0 && posted.every((c) => !/"mention"/.test(c.text) && !/app-skeptic/.test(c.text)), posted.map((c) => c.text.slice(0, 120)));
}

section('7. Failures are shown, not hidden');
{
  const types = globalThis.__sim.respond;
  globalThis.__sim.respond = (product, path, opts, who) => (String(path).includes('createmeta') ? { status: 500, body: { errorMessages: ['down'] } } : types(product, path, opts, who));
  await R('loadDemo', { company: 'pinecrest', projectKey: 'PA' }, ADMIN);
  await Q.drain(50).catch(() => null);
  globalThis.__sim.respond = types;
  const st = (await R('getDemo', {}, ADMIN)).pinecrest;
  check('a failed load says so, with the reason', st.state === 'failed' && /issue types/.test(st.error), st);
}

section('8. A project that refuses parent links still gets every task');
{
  const fresh = createSite({ history: false, plans: false, extraTypes: [{ id: '10009', name: 'Incident', hierarchyLevel: 0 }, { id: '10010', name: 'Initiative', hierarchyLevel: 1 }] });
  fresh.extraProjects = ['SE'];
  globalThis.__sim.respond = (product, path, opts, who) => {
    const body = typeof opts?.body === 'string' ? JSON.parse(opts.body) : opts?.body || {};
    if (String(path) === '/rest/api/3/issue/bulk' && (body.issueUpdates || []).some((u) => u.fields.parent))
      return { status: 400, body: { issues: [], errors: body.issueUpdates.map((_, j) => ({ failedElementNumber: j, elementErrors: { errors: { parent: 'Parent not allowed' } } })) } };
    return fresh.respond(product, path, opts, who);
  };
  await R('loadDemo', { company: 'sunfield', projectKey: 'SE' }, ADMIN);
  await settle();
  globalThis.__sim.respond = (...a) => site.respond(...a);
  const st = (await R('getDemo', {}, ADMIN)).sunfield;
  const se = [...fresh.issues.values()].filter((i) => i.fields.project.key === 'SE');
  check('the load finishes and creates every item, tasks without the link', st.state === 'done' && se.length === itemCount(sunfield), { state: st.state, error: st.error, have: se.length, want: itemCount(sunfield) });
}

section('9. A site that does not allow unassigned work');
{
  const strict = createSite({ history: false, plans: false, extraTypes: [{ id: '10009', name: 'Incident', hierarchyLevel: 0 }, { id: '10010', name: 'Initiative', hierarchyLevel: 1 }] });
  strict.extraProjects = ['SE'];
  strict.noUnassigned = true;
  strict.leadIsDefaultAssignee = true;
  globalThis.__sim.respond = (...a) => strict.respond(...a);
  await R('loadDemo', { company: 'sunfield', projectKey: 'SE' }, ADMIN);
  await settle();
  globalThis.__sim.respond = (...a) => site.respond(...a);
  const st = (await R('getDemo', {}, ADMIN)).sunfield;
  const se = [...strict.issues.values()].filter((i) => i.fields.project.key === 'SE');
  check('the load falls back to the default assignee and still creates every item', st.state === 'done' && se.length === itemCount(sunfield), { state: st.state, error: st.error, have: se.length });
}

section('10. Several loads asked for at once run one company at a time, in small batches');
{
  const busy = createSite({ history: false, plans: false, extraTypes: [{ id: '10009', name: 'Incident', hierarchyLevel: 0 }, { id: '10010', name: 'Initiative', hierarchyLevel: 1 }] });
  busy.extraProjects = ['HV', 'BL'];
  busy.spaces = ['HV', 'BL'];
  globalThis.__sim.respond = (...a) => busy.respond(...a);
  const before = Q.pushed.length;
  // Harbour & Vine is mid-load (on Forge, jobs run side by side) when Brightwell is asked for.
  await R('loadDemo', { company: 'harbourvine', projectKey: 'HV', spaceKey: 'HV' }, ADMIN);
  const hvJob = Q.pending.splice(0);
  KVS.set(STATUS('harbourvine'), { ...KVS.get(STATUS('harbourvine')), step: 'Creating work items', updatedAt: new Date().toISOString() });
  await R('loadDemo', { company: 'brightwell', projectKey: 'BL', spaceKey: 'BL' }, ADMIN);
  await Q.drain(20000);
  const waiting = (await R('getDemo', {}, ADMIN)).brightwell;
  check('the second load waits for the first, and says so', waiting.state === 'running' && /Waiting for Harbour & Vine to finish loading/.test(waiting.step || ''), waiting);
  Q.pending.push(...hvJob);
  for (let i = 0; i < 4; i += 1) await settle();
  const both = await R('getDemo', {}, ADMIN);
  check('then both finish', both.harbourvine.state === 'done' && both.brightwell.state === 'done', [both.harbourvine.state, both.brightwell.state, both.brightwell.step]);
  const jobs = Q.pushed.slice(before).map((e) => e.body);
  const finishes = jobs.filter((b) => b.type === 'demo-finish');
  check('follow-ups go ten items to a job, not one job per item', finishes.length > 0 && finishes.every((b) => (b.items || []).length <= 10) && finishes.length <= Math.ceil((itemCount(harbourvine) + itemCount(brightwell)) / 10) + 2, finishes.length);
  check('and each batch is indexed in one job', jobs.filter((b) => b.type === 'index-issues').length === finishes.length && !jobs.some((b) => b.type === 'index-issue'));
  globalThis.__sim.respond = (...a) => site.respond(...a);
}

section('11. On a brand-new site, Load demo creates the project and space itself');
{
  const blank = createSite({ history: false, plans: false, extraTypes: [{ id: '10009', name: 'Incident', hierarchyLevel: 0 }, { id: '10010', name: 'Initiative', hierarchyLevel: 1 }] });
  blank.extraProjects = [];
  blank.spaces = [];
  blank.me = 'u4';
  globalThis.__sim.respond = (...a) => blank.respond(...a);
  // From the dashboard (not the settings page), by a Jira admin, with no keys typed: the company's own keys.
  const r = await R('loadDemo', { company: 'harbourvine' }, { accountId: 'u4', moduleKey: 'skeptic-dashboard' });
  const made = blank.created || [];
  check('a missing project is created, with the admin as its lead', made.some((x) => x.type === 'project' && x.key === 'HV' && x.leadAccountId === 'u4' && x.projectTypeKey === 'software'), made);
  check('a missing Confluence space is created', made.some((x) => x.type === 'space' && x.key === 'HV'), made);
  check('the message says what was created', /Created the HV project/.test(r.message) && /Created the HV Confluence space/.test(r.message), r.message);
  for (let i = 0; i < 3; i += 1) await settle();
  const st = (await R('getDemo', {}, { accountId: 'u4', moduleKey: 'skeptic-dashboard' })).harbourvine;
  check('and the demo loads into them', st.state === 'done' && st.pages > 0, { state: st.state, error: st.error, pages: st.pages });
  const again = await R('loadDemo', { company: 'harbourvine' }, { accountId: 'u4', moduleKey: 'skeptic-dashboard' });
  check('loading again reuses them, creating nothing new', (blank.created || []).length === made.length && !/Created/.test(again.message), again.message);

  const noSpace = createSite({ history: false, plans: false, extraTypes: [{ id: '10009', name: 'Incident', hierarchyLevel: 0 }, { id: '10010', name: 'Initiative', hierarchyLevel: 1 }] });
  noSpace.extraProjects = [];
  noSpace.spaces = [];
  noSpace.noSpaceCreate = true;
  noSpace.me = 'u4';
  globalThis.__sim.respond = (...a) => noSpace.respond(...a);
  const r2 = await R('loadDemo', { company: 'brightwell' }, ADMIN);
  check('if the space cannot be created, the demo still loads, without the pages, and says so', /could not be created, so the pages are left out/.test(r2.message), r2.message);

  const noProject = createSite({ history: false, plans: false });
  noProject.extraProjects = [];
  noProject.noProjectCreate = true;
  noProject.me = 'u4';
  globalThis.__sim.respond = (...a) => noProject.respond(...a);
  const e = await R('loadDemo', { company: 'sunfield' }, ADMIN).catch((err) => err);
  check('if the project cannot be created, the reason is given with the manual fallback', /Could not create project SE.*Create an empty project with key SE/s.test(String(e?.message || e)), String(e?.message || e));

  // A stale or missing personal consent (seen live after an upgrade added permissions): every write as the
  // admin fails with NEEDS_AUTHENTICATION. The app creates the project and space itself, so no consent loop.
  const authErr = () => Object.assign(new Error('NEEDS_AUTHENTICATION_ERR: Authentication Required'), { status: 401 });
  const stale = createSite({ history: false, plans: false, extraTypes: [{ id: '10009', name: 'Incident', hierarchyLevel: 0 }, { id: '10010', name: 'Initiative', hierarchyLevel: 1 }] });
  stale.extraProjects = [];
  stale.spaces = [];
  stale.me = 'u4';
  globalThis.__sim.respond = (product, path, opts, who) => {
    if (who === 'user' && opts?.method === 'POST') throw authErr();
    return stale.respond(product, path, opts, who);
  };
  const r3 = await R('loadDemo', { company: 'harbourvine' }, { accountId: 'u4', moduleKey: 'skeptic-dashboard' });
  check('with no personal consent, the app still creates the project and space and loads', /Created the HV project/.test(r3.message) && /Created the HV Confluence space/.test(r3.message), r3.message);
  globalThis.__sim.respond = (product, path, opts, who) => {
    if (who === 'user' && opts?.method === 'POST') throw authErr();
    if (who === 'app' && opts?.method === 'POST' && String(path).endsWith('/rest/api/3/project')) return { status: 403, body: { errorMessages: ['No permission.'] } };
    return noProject.respond(product, path, opts, who);
  };
  noProject.noProjectCreate = false;
  const e3 = await R('loadDemo', { company: 'sunfield' }, ADMIN).catch((err) => err);
  check('if neither the app nor the admin can create it, the admin gets the manual fallback, not a consent screen', /Create an empty project with key SE/.test(String(e3?.message || e3)) && !/NEEDS_AUTHENTICATION/.test(String(e3?.message || e3)), String(e3?.message || e3));

  globalThis.__sim.respond = (...a) => blank.respond(...a);
  blank.me = 'u1';
  const e2 = await R('loadDemo', { company: 'kestrel' }, { accountId: 'u1', moduleKey: 'skeptic-dashboard' }).catch((err) => err);
  check('someone who is not a Jira admin cannot load a demo from the dashboard', /Only a Jira admin/.test(String(e2?.message || e2)), String(e2?.message || e2));
  globalThis.__sim.respond = (...a) => site.respond(...a);
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
