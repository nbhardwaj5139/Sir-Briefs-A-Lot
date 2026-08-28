# Scope: turning Sir-Briefs-A-Lot v1 into a per-site installable product

Companion to `opportunities-2026-08.md`, option A. This is the
engineering scope only — what stands between "works for Bruce A Unit 4"
and "a second organisation can install it without you in the room."

The premise from the market doc: the value is that it runs entirely
inside the customer's own M365 tenant, so there is no external SaaS for a
regulated site's security team to review. Every decision below protects
that property. The moment this needs custom hosting, the product loses
the only advantage the funded incumbents can't copy.

---

## 1. What is actually site-specific today

I went through the script and both flow docs. Everything below is a
literal that a second customer would have to change, and today every one
of them is buried inside a flow action or a script constant.

### Office Script (`read-tpt-schedule.ts`)

| Line | Hardcoded | Why it breaks elsewhere |
|---|---|---|
| 36–37 | `ROLE_COL = 0`, `NAME_COL = 2` | Another crew's sheet puts names in B, or has no role column |
| 40 | `getWorksheets()[0]` | Any workbook with a cover sheet or a tab per month |
| 38 | `NON_WORKING` vocabulary | `rd`, `asked` are local dialect; elsewhere it's `AL`, `LIEU`, `TRG` |
| 56 | date scan starts at column D (`c = 3`) | Sheets with dates from column B |
| 62 | header row needs ≥5 parseable dates | A 4-day-week sheet, or a sheet with merged header cells |
| 116 | `/^(.*?)\s+(Day|Night)s?$/i` | `BrA D`, `12h Days`, `N`, or colour-coded cells with no text at all |
| 48, 211 | year assumed from `new Date()` | Already a known Dec→Jan bug (README limitation 6); becomes a support call once you have customers |

### Flow A (log capture)

Subject filter `Unit 4 Programmer Shift Log`; the `shift log` contains
test; `Location` literal `BrA`; `Eastern Standard Time` in two
expressions; the `Disclaimer` split, which is ATS's own email footer;
and the `From:` split, which assumes an English Outlook reply header.

### Flow C (sup responder)

Site URL `.../sites/ATS-IA-NS`; library `MCR Schedules`; file
`U4 TPT Schedule Update.xlsx`; script name `Read TPT Schedule`; the
trigger's team/channel binding; `Eastern Standard Time`; the `sup`
keyword; `daysAhead = 7`; the 1500-character log truncation; and the
empty `Filter Query` that makes the log lookup single-site.

### SharePoint

The `Location` choice column is `BrA / B44 / B72 / ATS` — and per the
list doc, those values must match the spreadsheet's cell codes
character-for-character or OData filters return zero rows *with no
error*. That silent-failure mode is fine when you built both sides; it
is a nightmare to support remotely.

**Count: ~25 site-specific literals across four artefacts, none of them
in one place.** That is the whole job.

---

## 2. Target architecture

One Power Platform **solution**, with every literal above promoted to an
**environment variable**, plus a schedule-mapping config held as JSON.

```
Solution: Sir-Briefs-A-Lot
├─ Environment variables  ── set once at import, per customer
│    sba_SiteUrl, sba_ScheduleLibrary, sba_ScheduleFile,
│    sba_Timezone, sba_TriggerKeyword, sba_DaysAhead,
│    sba_LocationCode, sba_LogSubjectFilter, sba_FooterMarkers,
│    sba_ScheduleMapping (JSON — see below)
├─ Connection references  ── replaces owner-bound connections
│    Outlook, SharePoint, Teams, Excel Online, Office 365 Users
├─ Flow A — Log Capture
├─ Flow C — Sup Responder
├─ Flow D — Welcome DM
└─ Flow E — Health Check (new; see §5)
```

`sba_ScheduleMapping`, passed into the script as one more parameter so
the parser stops guessing:

```json
{
  "sheet": "Schedule",
  "nameCol": 2,
  "roleCol": 0,
  "firstDateCol": 3,
  "minDatesInHeaderRow": 5,
  "cellPattern": "^(?<location>.*?)\\s+(?<shift>Day|Night)s?$",
  "nonWorking": ["vacation", "sick", "rd", "asked"],
  "scheduleYear": 2026
}
```

Two decisions worth making deliberately:

**Solutions need Dataverse.** A managed solution imports only into a
Dataverse-enabled environment. Most tenants have one, but "we need a
Dataverse environment" is exactly the kind of sentence that summons the
licensing conversation you were trying to avoid. The fallback is the
legacy per-flow **Export package (.zip)**, which needs no Dataverse but
gives you no environment variables, no connection references, and no
versioning — so the config has to live in a SharePoint `Settings` list
that each flow reads on every run instead. **Recommendation: build the
solution, but keep the config in a SharePoint list rather than only in
environment variables.** That way the same codebase installs either way,
and you can quote the zip route to customers who balk at Dataverse.

**Do not migrate the data to Dataverse.** SharePoint lists keep this on
standard connectors. Dataverse pushes every user into a premium licence
and kills the "you already own everything this needs" pitch.

---

## 3. Work breakdown

Hours are solo evenings-and-weekends estimates, and they assume you
already know Power Platform — which the flow docs make obvious you do.

### Phase 1 — De-hardcode (35 h)

- Add a `configJson` parameter to the script; replace the seven constants
  in §1 with parsed values, keeping today's values as defaults so Bruce A
  keeps working unchanged. (12 h)
- Fix the year assumption properly: take `scheduleYear` from config, and
  when a date row goes backwards month-over-month, roll the year forward.
  This is the Dec→Jan bug and it is a genuine correctness fix, not just
  productization. (5 h)
- Create the `Settings` SharePoint list; replace the literals in Flows A
  and C with lookups. (10 h)
- Replace the ATS `Disclaimer` / `From:` string surgery with a
  configurable `sba_FooterMarkers` list. (4 h)
- Regression-test against the real Bruce A sheet before and after — the
  output must be byte-identical. (4 h)

### Phase 2 — Package (30 h)

- Rebuild both flows inside a solution with connection references. This
  also closes README limitation 3 (owner-bound connections): the install
  runbook tells the customer to authenticate as *their* service account,
  and password rotation stops being your problem. (12 h)
- Rename Flow C from `When a new channel message is added -> Initialize
  variable` to something a stranger can identify. (0.5 h)
- Write the install runbook: prerequisites, list provisioning, script
  attachment, connection auth, variable values, smoke test. Assume the
  reader is a competent IT generalist, not you. (10 h)
- Test a clean import into a second environment you have never touched.
  This is the step that finds everything you forgot. Budget for it to
  fail twice. (8 h)

### Phase 3 — Multi-tenancy correctness (20 h)

- Add the `Location eq '...'` filter to Flow C's Get items (README
  limitation 2), sourced from `sba_LocationCode`. (3 h)
- Make `Location` a lookup to a site list rather than a hardcoded choice
  column, and validate at install that its values match the sheet's
  codes — turning today's silent zero-row failure into a loud one. (6 h)
- Replace both `Eastern Standard Time` literals with `sba_Timezone`. (2 h)
- Handle the guest-user case in Flow D and Flow C: Flow-bot DMs fail
  silently for guests, which will read as "the bot is broken" to a
  customer. Detect and post a channel reply instead. (5 h)
- Tighten the `sup` condition. Today it matches any post containing the
  substring `sup` — fine in a bot-only channel, a support ticket the
  first time a customer puts the bot in a channel where someone types
  "supervisor". Word-boundary match, keyword from config. (4 h)

### Phase 4 — Install wizard (30 h, the differentiated part)

The schedule sheet is the real barrier: every crew's cross-tab is
different, and asking customers to conform to your template throws away
the "no duplicate roster to maintain" property that makes v1 good.

Instead, a one-time mapping helper: read the top-left ~30×15 block of
the customer's workbook, send it to a model, have it emit the
`sba_ScheduleMapping` JSON, then show the installer a parsed preview of
three real people's weeks to confirm before saving. You have already
built and tuned an AI Builder prompt in this repo, so this is the same
technique applied to install rather than runtime — and unlike the
runtime summary, it runs *once per site*, so credit cost is negligible.

This is also the demo. "Point it at your existing schedule and it
figures out the layout" is what makes a buyer lean forward.

### Phase 5 — Supportability (20 h)

You cannot open the customer's tenant. Everything you would normally
debug by looking must report itself.

- Flow E — Health Check: nightly run that verifies the schedule file
  resolves, the parser returns rows, the Settings list is complete, and
  the log list has a row from the last 24 h; DM the site admin on
  failure. (10 h)
- Stamp a version string into the DM footer so you know what a customer
  is running when they mail you. (2 h)
- A `sup diag` keyword that returns config + last-run status to the
  asker, redacted of anything sensitive. (5 h)
- Known-issues doc written from the pitfalls already captured in the
  flow docs — the fx-chip trap, the `convertFromUtc` receipt-time
  failure, the advanced-mode `@` double-escaping. Those hard-won notes
  are support content; don't leave them only in this repo. (3 h)

**Total: ~135 h.** At 8–10 h a week around a shift rotation, call it
4–5 months to a defensible v2. Phases 1–3 alone (~85 h) get you to
"installable by a friendly second site with you on a call," which is the
right target for customer #1 and #2 — do not build Phase 4 before
someone has actually said yes.

---

## 4. What not to build

- **A web UI.** Every hour spent on an admin portal is an hour not spent
  on the parser, and it reintroduces hosting.
- **Multi-tenant SaaS.** It inverts the entire value proposition.
- **A scheduling module.** The schedule is the customer's, in their
  format, and staying read-only is why this installs in weeks.
- **Runtime AI on the critical path.** Keep the AI summary optional and
  degradable — the repo already proves it degrades gracefully to cleaned
  raw text, and the seeded AI Builder credits disappear in Nov 2026.
  A product that stops working when a credit allocation lapses is a
  product that generates refund requests.

## 5. Commercial notes that change the build

- **Per-site pricing needs a site count, not a seat count.** Nothing in
  the current design counts anything. If you ever want usage-based
  pricing, the Health Check flow is where that telemetry would live —
  and telemetry leaving a nuclear tenant is itself a security review.
  Recommendation: don't collect any. Price per site on the honour
  system and keep the "nothing leaves your tenant" claim absolute.
- **Premium connector audit before you quote.** Confirm which of the
  current actions are standard vs premium in the customer's licence
  tier. Quoting a price and then discovering the customer needs
  per-user premium licences is the fastest way to lose the deal.
- **IP ownership first.** As flagged in the market doc: this was built
  on company time for a company crew. Phase 1 is harmless refactoring
  either way; Phase 2 onward is building a product. Get the ownership
  question answered in writing before Phase 2, not after Phase 5.

## 6. Kill criteria

Stop after Phase 1 if, in the 15 buyer conversations from the market
doc, nobody names shift handover as a top-three annoyance unprompted.
The refactor is worth doing regardless — it fixes a real Dec→Jan bug and
removes the owner-bound single point of failure — so Phase 1 is not
wasted effort even if the product idea dies.
