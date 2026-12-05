<img src="brand/skeptic-logo.png" alt="The Skeptic" width="360">

# The Skeptic

**A Rovo agent and Forge app that argues against your plan using your organisation's own history, and holds the plan at the gate until the answers hold up.**

Built for Atlassian Codegeist 2026.

## For judges: try it in about 15 minutes

You need a Jira site with Rovo, where you are a Jira admin. The free developer site has no Rovo; a Forge demo site (`forge site provision`) or a Jira Standard or Premium trial does.

**[➜ Install The Skeptic](https://developer.atlassian.com/console/install/e20c9eb8-7d78-45ec-a500-9295580ccc32?signature=AYABeJCs7niEpe%2FfKh8DYVPchtoAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBIH4RMori4nvs08M1H7SrwgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDFX%2BDkZXzUpLdLDLtgIBEIA713KxxAbFuwkC%2FKDO8c2s28iWuhpn17IT0wlWYyU4cF2%2Bkx%2Bp5V1%2BKfMN%2F02uGwarBBnNtwNywIUYkAsAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgFor7BWxXNFL262ypxeG%2BCFAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMIaJBEQIzTNLzFblRAgEQgDtF8IBUPq2iqKYae7KmOSXVuq3uMxvOnsJ1rM8PYK8M4MoH1Gs7BLxGKQb27xLQ%2BkQ%2FWADOX10iqk0YxwAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAWYUBBAKzH45dwrOQSP1Mk8AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAwfsbx7eIFigPH0hIECARCAO0vjk72gc%2FuPt47qW9h%2Bs6g%2F8AOm28wy3mYM4uhfcjpfeFfgfE%2Brz4VV5yU3OaxX7Em4d4jiv75MLyTqAgAAAAAMAAAQAAAAAAAAAAAAAAAAAKVeyNsWSpNZcB6SwfvXIzv%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADIwU3VFQofJfP3YAnJqK2t7jOKiyn48R6IdK9SlAtXeCyp70g6cvmYAwVFFIuc3PPZ4aASF7wdmPKVlKwM1oZEs95o%3D&product=jira&product=confluence)** (Jira and Confluence, one link)

1. **Install** with the link above. Choose your site and **tick Confluence as well** (it is unticked by default). Installing takes a minute or two. If Jira first asks "What kind of work do you do?", pick any answer.
2. **Open the dashboard.** In Jira's left sidebar: **Apps → The Skeptic**.
3. **Load a demo company.** On the dashboard, click **Load Kestrel Freight**. The Skeptic creates a KF project and a KF Confluence space and fills them with five years of a logistics company's work: epics, incidents, risks, retros and decision records. It takes under four minutes; the dashboard follows along, then links three plans and says what each should show. Use those links: plan keys differ from site to site. Background reviews are on from the start; there is nothing to set up. If the dashboard already shows reviews (a fresh Forge demo site includes Atlassian's sample projects, which the Skeptic may review), load the demo from **App settings → Demo data** instead.
4. **Open "Add live chat to the mobile app".** The Skeptic panel (the apps button under the title) already holds a draft written from history, without AI, citing the abandoned live chat epic, its incident and its decision record.
5. **Run a full review.** Click **Review now** (in the panel, or in the work item sidebar under "The Skeptic"). Rovo chat opens with the Skeptic chosen and the plan as context, and starts by itself. The review lands in about 30 seconds (a critical objection citing decision DEC-014, a high one citing the open legal review of chat transcripts) and the panel updates by itself.
6. **Try to start it.** Move the plan to In Progress. The Skeptic moves it back within seconds and comments with what is still open.
7. **Answer the objections** in the panel: point to where the plan covers it, link an item that settles it, or accept the risk with a reason. A link that does not deal with the objection is refused, with the reason.
8. **Start again.** With nothing serious open, the move to In Progress stays.

Then try the other two plans: one should get exactly one objection, and "Night-time colour scheme for the driver app" nothing at all. Or write your own epic in KF that repeats a past mistake.

The settings page is under **Apps → The Skeptic → ⋯ → App settings**. Its **Health** tab shows each part's status and the last errors, and **Index and evaluation → Measure precision** runs the 40-plan labelled test on your site.

Every company relearns the same lessons. The live chat that failed because nobody staffed the evenings comes back two years later under a new product manager, and the retro that explained why is buried in Confluence. The Skeptic reads that history before you commit. It finds the abandoned epic, the decision record, the incident and the open risk. It objects with a citation for every point and says what would change its mind. Then it makes sure the objection is answered with substance before the plan can start.

## What it does

- **Reviews plans on its own.** When an epic (or any epic-level plan type) is created or its text changes, a free, deterministic radar checks it against an index of the organisation's history. If it finds evidence-backed concerns, the Skeptic writes a cited draft review straight away, with no AI and nothing to set up. **Review now** in the panel turns it into a full AI review in Rovo chat. One switch, on the dashboard or the settings page, turns background reviews on or off.
- **Cites everything.** Each objection quotes one past plan, incident, risk, Confluence page or earlier Skeptic verdict. Code drops any objection whose source was not in the evidence, whose claim does not match its source, or whose numbers the source does not contain.
- **Severity is computed, not guessed.** The agent scores impact, likelihood, reversibility and existing mitigation. Code combines those with the age of the evidence and what the Skeptic has learned, and rates each objection low, medium, high or critical.
- **Three independent passes, majority vote.** An objection survives only if most passes raise it. A lone objection becomes a "worth asking" question instead.
- **An advocate pass.** If the plan already deals with an objection, and the quoted sentence really is in the plan, the objection moves to "already covered".
- **Exact rules.** Freeze windows, open blockers and overloaded owners are checked by code. An owner counts as overloaded only when they carry more than the limit *and* clearly more than others on the same project, so a site where everyone has hundreds of open items does not flag every plan.
- **A layered gate.** Answers are graded, and empty or generic ones get one rebuttal. A second weak answer escalates the objection. What an objection needs depends on its severity:
  - **Low:** the author resolves it.
  - **Medium:** proof is needed: linked evidence, a mitigation task with an owner and due date, a plan change, or the sentence in the plan that already covers it.
  - **High and critical:** accepting the risk needs sign-off from a named approver who is not the plan's author.

  A plan cannot start until someone has asked for a full review (a draft from history is not enough) and its serious
  objections are answered. The Skeptic enforces this itself, with no workflow changes: a plan moved out of To Do too early
  is moved straight back, with a comment saying what is missing. The optional workflow validator blocks the move before it
  happens.
- **A risk ledger that remembers.** It records who accepted which risk, when, and who signed it off. When a new incident matches an accepted risk, the Skeptic flags it, and its track record learns from it.
- **Never an empty panel.** Code picks the strongest precedents and the sentence in each that says why it ended. The agent gets them as candidates to confirm or reject. With no AI at all, the same candidates make a labelled draft review in seconds: on the 40-plan labelled set, with all five demo companies' history on the site, drafts alone reach 97% precision and 94% recall, with no false flag on any of the 22 harmless plans. A past item counts only when it shares the plan's subject (the title before "for"), not just its audience ("business customers"). If an automation run never replies, a draft is saved instead of a spinner.
- **Reviews stay current.** Every review records which version of the matching rules made it. A draft from history (code, no AI) made by older rules, or over 30 days old, is checked again when anyone opens it or the gate looks at it: an objection today's rules would not raise stops blocking at once, the panel says why, and the draft is rewritten in the background. Answers are kept. A full AI review is never changed without someone asking; after 90 days the panel says how old it is and offers Review again, and the daily sweep flags new evidence.
- **Seen where people look.** A status line in the work item sidebar ("2 blocking · 3 open"), a live open count on the Confluence byline, one-click answers on every objection card, the source's own words under each claim, comments laid out as a coloured panel with a table, and a gate message that names what blocks the plan.
- **Works on any site.** It detects plan and incident issue types (including Jira Service Management's), works without Confluence, and is honest on near-empty sites. Synonyms link different words for the same idea ("on premise" and "self-hosted"), and text in any language is indexed. It re-reviews only the sections that changed. The tests run a second, differently shaped site to prove it.
- **Easy to set up and to trust.** Background reviews work out of the box with one on/off switch. A setup checklist, an optional automation rule for full AI reviews without chat, a health tab with the last errors, job retries and review timings, "Measure precision" from the admin page, and a nightly index check.
- **Private by design.** Evidence is always re-read with the asking person's permissions, and every review is re-checked against the viewer's: an objection citing an item you can't see is shown redacted, keeping its severity. Background comments give counts only, and review comments name sources only within the plan's own project. All AI runs through Rovo; nothing leaves Atlassian.
- **Ready for coding agents.** The Skeptic's MCP tools include `gate-status` ("can this plan start?") and `respond-to-objection`.

## The numbers on the dashboard

1. **Review ready time:** the median time from request to saved review.
2. **Author time:** the median time an author spends responding.
3. **Measured precision:** measured on a labelled set of 40 plans ([`eval/`](eval/)), from the admin page or a script, and live, from how teams actually resolved objections.

## Try it (for judges)

1. **Install** the Skeptic from the installation link, on Jira (and on Confluence for the demo companies that use it).
2. **Load a demo company.** Create an empty Jira project with the suggested key and, for companies with Confluence, an
   empty space. Open **Apps → Manage apps → The Skeptic settings → Demo data**, choose a company and select **Load**.
   After about five minutes the tab lists its three demo plans. Each company has years of history (2021 to 2026, over
   100 work items: epics with their tasks, incidents and open risks), and its three plans are made for judging: one that
   **several** history items argue against, one that **a single** item argues against, and one **nothing** should object to.

   | Company | Shape | Several items against | One item against | Nothing against |
   |---|---|---|---|---|
   | **Kestrel Freight** (`KF`) | logistics; Epics, Bugs, Confluence | Add live chat to the mobile app | Voice booking for pickups through smart speakers | Night-time colour scheme for the driver app |
   | **Pinecrest Apps** (`PA`) | notes app; Initiatives, Incidents, no Confluence | Work offline on mobile and sync when back online | On-premise version for banks (matched in different words) | Keyboard shortcuts cheat sheet |
   | **Harbour & Vine** (`HV`) | restaurants; Epics, Bugs, Confluence | Self-order tablets at every table | Open a delivery-only kitchen brand for late-night orders | Allergen icons on the printed menus |
   | **Brightwell Learning** (`BL`) | online courses; Epics, Bugs, Confluence | Webcam proctoring for online exams | SMS reminders before every live lecture | Bookmarks inside lecture videos |
   | **Sunfield Energy** (`SE`) | pay-as-you-go solar; Initiatives, Incidents, no Confluence | Let customers pay their monthly bill with airtime | Solar water pumps for farmers | Referral bonus for customers who bring a neighbour |

   All five can sit on one site: each plan is argued against only with its own company's history.
3. **Review a plan.** Open a demo plan and the **Skeptic** panel. The plans that history argues against already have a
   cited draft review, written in the background. **Review now** asks the Skeptic agent in Rovo chat for the full review.
   Answer an objection, then try moving the plan to In Progress.
4. **Optional:** the workflow validator *Skeptic objections resolved* on the transition out of To Do, and full AI
   reviews without chat through the automation rule in [`automation/`](automation/).

Rovo must be on for the site to use the agent. Everything else, including drafts, the gate and the dashboard, works
without it.

## Run it (for developers)

```
npm install
npm test          # 687 checks in six suites, no Atlassian site needed
forge deploy
forge install --upgrade   # Jira, then Confluence
```

To release: `forge deploy -e production`, then in the developer console open **Distribution**, set it to **Sharing**,
and copy the installation link. Demo history can also be loaded from a script: `npm run seed` (Kestrel Freight), or
with `$env:SKEPTIC_DEMO="pinecrest"` for Pinecrest Apps.

## Layout

| Path | What it is |
| --- | --- |
| `src/index.js` | Every Forge entry point: Rovo actions, UI resolvers, gate, events, queue, web trigger |
| `src/lib/hindex.js` | The history index (inverted index in Forge KVS, race-free postings) |
| `src/lib/evidence.js` | Index-first evidence search with live fallback and permission re-check |
| `src/lib/pipeline.js` | Citation check, advocate pass, assumption grounding, majority vote |
| `src/lib/severity.js` | Severity from factors, recency and learned weights |
| `src/lib/rules.js` | Freeze windows, blockers, owner load |
| `src/lib/responses.js` | The layered gate: proof types, grading, approvals, overrides |
| `src/lib/grading.js` | The answer grader and rebuttals |
| `src/lib/ledger.js` | Risk ledger and incident matching |
| `src/lib/jobs.js` | Queue jobs: backfill, background pre-review, incidents, timeouts |
| `src/lib/profile.js` | Site profile: plan types, incident types, Confluence, history density |
| `src/lib/candidates.js` | Candidate objections for the agent, and drafts written without AI |
| `src/lib/privacy.js` | Per-viewer redaction of reviews |
| `src/lib/health.js` | Errors, last-seen markers and job counters for the health tab |
| `src/lib/evaluation.js` | Scoring against the labelled set (shared by the app, the script and the tests) |
| `src/prompts/skeptic.md` | The agent's instructions |
| `src/frontend/` | Issue panel, sidebar glance, Confluence byline, dashboard, admin page (UI Kit) |
| `eval/` | 40 labelled plans, live seeding and scoring |
| `src/lib/demo/` | The five demo companies and the in-app loader |
| `automation/` | The Jira automation rule for background reviews, and how to import it |
| `seed/` | Scripts that load the demo companies from your computer |
| `test/` | A fake Atlassian site that behaves like real Jira (strict JQL, permissions); `sim` end-to-end, `ui` screen journeys, `stress` robustness and scale, `features` the newer features, `second-site` a different site, `demo-load` all five demo companies and their judge plans on an empty site |

## Privacy and terms

The Skeptic keeps everything in your site's Forge storage and uses only Rovo for AI. See [PRIVACY.md](PRIVACY.md) and [TERMS.md](TERMS.md). Licensed under MIT ([LICENSE](LICENSE)).
