// Diagnose the 40-plan precision test: run it on a site like a judge's (all five demo companies loaded;
// KFONLY=1 for Kestrel Freight alone) and print every objection that does not cite a labelled source,
// every missed plan, and (SHOW=f06,f07) the full evidence for chosen plans.
//   npm run build:test && node test/diag-eval.mjs
import { createSite } from './fakesite.mjs';
import * as kestrel from '../src/lib/demo/kestrel.js';
import * as pinecrest from '../src/lib/demo/pinecrest.js';
import * as harbourvine from '../src/lib/demo/harbourvine.js';
import * as brightwell from '../src/lib/demo/brightwell.js';
import * as sunfield from '../src/lib/demo/sunfield.js';
import { evalPlans } from '../src/lib/evalset.js';
const { text: T } = await import('./.pipeline.mjs');
const COMPANIES = [kestrel, pinecrest, harbourvine, brightwell, sunfield];
const site = process.env.KFONLY ? createSite() : createSite({ history: false, plans: false, extraTypes: [{ id: '10009', name: 'Incident', hierarchyLevel: 0 }, { id: '10010', name: 'Initiative', hierarchyLevel: 1 }] });
site.extraProjects = COMPANIES.map((d) => d.company.project).filter((k) => k !== 'KF');
site.spaces = COMPANIES.filter((d) => d.company.confluence).map((d) => d.company.project);
site.leadIsDefaultAssignee = true;
globalThis.__sim = { calls: [], respond: (...a) => site.respond(...a), noUser: false };
globalThis.__retryBaseMs = 1;
const app = await import('./.bundle.mjs');
const Q = globalThis.__queue; Q.handler = app.jobs; const KVS = globalThis.__kvs;
const R = (fn, payload, context) => app.handler({ call: { functionKey: fn }, payload: payload || {}, context });
const ADMIN = { accountId: 'u4', moduleKey: 'skeptic-admin' };
const settle = async () => { await Q.drain(20000); await Q.drainDelayed(); await Q.drain(20000); };
await app.onInstalled(); await settle();
const only = process.argv[2];
for (const d of (process.env.KFONLY ? [] : COMPANIES)) { if (only && d.company.project !== 'KF' && only === 'kf') continue; await R('loadDemo', { company: d.company.id, projectKey: d.company.project, spaceKey: d.company.confluence ? d.company.project : '' }, ADMIN).catch(e=>console.log('load', d.company.project, e.message)); await settle(); }
for (const k of [...KVS.keys()]) if (k.startsWith('subj:')) KVS.delete(k); // the test runs minutes after loading
await R('startEvaluation', { projectKey: 'KF' }, ADMIN); await settle(); await settle();
const res = await R('getEvaluation', {}, ADMIN);
const r = res.result; console.log('precision', r.precision, 'recall', r.recall, 'ff', r.falseFlags, 'objs', r.objections, 'correct', r.correctObjections);
const st = KVS.get('eval:status');
const strip=(t)=>String(t||'').replace(/^[A-Z][A-Z0-9_]+-\d+:\s*/,'');
const all=[...site.issues.values()].filter(i=>!i.fields.labels.includes('skeptic-eval'));
const docText=(i)=>`${i.fields.summary} ${typeof i.fields.description==='string'?i.fields.description:JSON.stringify(i.fields.description||'')}`;
const sets=all.map(i=>({p:i.fields.project.key,s:new Set([...T.tokens(docText(i)),...T.bigrams(docText(i))])}));
const df=(t,proj)=>{const pool=proj?sets.filter(x=>x.p===proj):sets;return (pool.filter(x=>x.s.has(t)).length/pool.length*100).toFixed(1)};
for (const p of evalPlans) {
  const ref = st.plans[p.id]; const rv = KVS.get(`review:${ref.id}`);
  if (!rv) continue;
  if (p.expect==='flag' && !(rv.objections||[]).some(o=>['medium','high','critical'].includes(o.severity))) console.log('MISS', p.id, p.summary);
  const serious = (rv.objections||[]).filter(o=>['medium','high','critical'].includes(o.severity) && o.sourceKind!=='check');
  for (const o of serious){
    const ok = p.expect==='flag' && ((p.sources||[]).includes(strip(o.sourceTitle))||(p.sources||[]).includes(o.sourceTitle));
    const src=[...site.issues.values()].find(i=>`${i.key}: ${i.fields.summary}`===o.sourceTitle||i.fields.summary===strip(o.sourceTitle));
    const stext = src?docText(src):strip(o.sourceTitle);
    const ptext = `${p.summary} ${p.text.join(' ')}`;
    const A=new Set([...T.tokens(ptext),...T.bigrams(ptext)]), B=new Set([...T.tokens(stext),...T.bigrams(stext)]);
    const shared=[...A].filter(x=>B.has(x));
    const tA=new Set([...T.tokens(p.summary)]), tB=new Set(T.tokens(strip(o.sourceTitle)));
    const titleShared=[...tA].filter(x=>tB.has(x));
    console.log(`${ok?'GOOD':'BAD '} ${p.id} "${p.summary}" <- "${strip(o.sourceTitle)}" [${src?.fields.project.key||'page'}]\n      shared: ${shared.map(t=>`${t}(${df(t,'KF')}%)`).join(' ')}\n      titles share: ${titleShared.join(',')||'-'}`);
  }
}
for (const id of (process.env.SHOW||'').split(',').filter(Boolean)) {
  const p = evalPlans.find(x=>x.id===id); const ref = st.plans[id];
  const ev = [...KVS.entries()].find(([k,v])=>k.startsWith('evidence:')&&new RegExp('\\b'+ref.key+'\\b').test(String(v?.agentView?.plan?.ref||'')))?.[1];
  console.log('\n==',id,p.summary,'expect',p.sources); console.log(' subject', JSON.stringify(ev?.subject));
  const rv = KVS.get(`review:${ref.id}`); for (const o of rv.objections) console.log('  obj', o.severity, o.sourceTitle);
  for (const l of ['pastPlans','incidents','confluencePages','openRisks']) for (const x of ev?.agentView?.[l]||[]) console.log('  ', l, x.title, 'mt', x.matchedTerms, 'rel', x.relevance);
}
