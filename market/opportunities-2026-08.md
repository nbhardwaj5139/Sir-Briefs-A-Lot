# Digital product opportunities for a PLC/controls background

Research snapshot, August 2026. Written against the profile evidenced by
this repo: PLC/controls programmer in nuclear service (ATS IA, Bruce A
Unit 4 TPT), who also ships working Microsoft 365 low-code tooling
(Power Automate, Office Script/TypeScript, SharePoint) for a shift crew,
and has already wired an LLM step into a production flow.

Two honest caveats up front:

- I have no privileged keyword-volume or sales data. What follows is
  triangulated from public pricing pages, one self-reported revenue
  figure, vendor/marketing content, and standards/regulatory drivers.
  Treat "people are paying for this" as *evidence a market exists*, not
  as a demand forecast.
- Most of the "2026 trends" content in this space is SEO written by the
  vendors selling into it. I've leaned on things with a price tag or a
  regulation behind them, because those are harder to fake.

---

## 1. What is demonstrably being paid for right now

| Category | Evidence of money | Competitive state |
|---|---|---|
| Subscription automation training | SolisPLC: ~$440K/yr on a 4-person team, $59/mo/seat, 10k+ learners; RealPars $50–60/mo | Crowded at the *general* level. Two well-funded incumbents own "learn PLC basics". |
| AI-assisted PLC code generation | PLC Copilot (commercial); Siemens TIA, Rockwell FactoryTalk, Beckhoff TwinCAT and Schneider all shipping copilots; Schneider claims 30–50% dev-time cuts | Incumbent land-grab in progress. Bad place to compete head-on. |
| Shift handover / digital logbook SaaS | $24–34/user/month published (Essentials/Premium tiers); Innovapptive, iFactory, Fabrico, Oxmaint all selling it; FDA 2026 QMS e-documentation rule forcing life-science plants off paper | Real, funded, enterprise-sold. Sold *top-down* to plants, not bottom-up to crews. |
| OT security compliance evidence | IEC 62443 + NIS2 + EU Cyber Resilience Act pushing certification demands down the supply chain — primes now asking suppliers for 62443-4-1 and -2-4 evidence | Consultancies serve the top. Small integrators are underserved and panicking. |
| Engineering document/checklist packs | Commissioning, FAT/SAT, inspection checklist packs sold on Gumroad and dedicated doc shops | Low barrier, low ceiling, but genuinely transacting. |
| Platform marketplaces | Ignition third-party modules: 70/30 split in the developer's favour; Microsoft AppSource for Power Platform solutions | Distribution handed to you, at the cost of platform lock-in. |

Adjacent signal: MCP became the default agent-to-software connector
during 2025–26 (~97M downloads by early 2026, adopted by OpenAI, Google
and Microsoft, not just Anthropic), and the industrial press is now
openly asking how to connect agents to PLCs via OPC UA / Modbus TCP /
EtherNet-IP. There is not yet a trusted, safety-aware answer.

---

## 2. Where the gaps are, ranked for this specific background

### A. Shift briefing / handover that lives inside the customer's own M365 tenant

**The gap.** Every handover product listed above is a hosted SaaS sold
to a plant manager for $24–34/user/month. In a nuclear station, a
pharma site, or a defence supplier, that price is not the obstacle —
the obstacle is that a new external SaaS touching operational data
triggers a cyber review, a vendor assessment, a data-residency
question, and 6–18 months of procurement. So the crews that most need
structured handover (40% of plant incidents happen at shift transitions,
per the vendors' own pitch) are exactly the crews that can't buy it.

**Why it fits you.** You already built the answer and it is sitting in
this repo. Sir-Briefs-A-Lot runs on Power Automate + Office Script +
SharePoint. **No custom hosting, no app registrations.** That sentence
is not a limitation — it is the entire value proposition to a regulated
buyer. The data never leaves the tenant, so there is nothing for the
security team to review. You are also the buyer: you know what an
outage crew actually needs at 5am, which the enterprise vendors guess at.

**Shape of the product.** A packaged Power Platform solution + install
guide + support, sold per site rather than per seat (regulated sites
hate per-seat counting). Realistically $2–8k per site as a one-time
package with an annual support/update fee, sold to integrators and
service contractors who deploy it across their own crews. The known
limitations already listed in this repo's README — owner-bound
connections, single-site log lookup, name matching, year rollover —
are precisely the hardening backlog.

**Risks.** Power Platform licensing (premium connectors) can bite the
customer; check what tier your flows actually require before quoting.
Microsoft could ship something similar into Teams/Viva. And a
"template you install" business has weaker recurring revenue than SaaS
unless you attach real support.

### B. Verification for AI-generated PLC logic — not another generator

**The gap.** Four major vendors are racing to *generate* ladder and
structured text. Nobody credible is selling the layer that checks it.
The trade press has already noticed — there is a live discussion
framed as "Copilot wrote that rung: a review framework for AI-generated
PLC logic". Generation is where the vendors will win; review against
*a customer's own standards* is where they won't go, because that
content is site-specific and unglamorous.

**Shape of the product.** A CLI/desktop linter that eats L5X / TIA
exports and reports: naming-convention conformance, duplicate OTEs,
orphaned and unused tags, undocumented rungs, forced I/O left in,
retained-memory misuse, deviations from a site standard file, and a
signed diff report suitable for attaching to a change package. Sold
per seat (~$150–400/yr) or per site to QA departments and integrators.

**Why it fits you.** Nuclear service is the highest-assurance corner of
this industry. "I verify control logic for a living in an environment
where the paperwork is the product" is a credibility position that a
generic AI startup cannot buy. You also already write TypeScript, and
L5X/SCL parsing is exactly that kind of work.

**Risks.** Vendor absorption is the real one — Rockwell could fold
basic checks into Studio 5000. Mitigate by anchoring on *customer-
specific standard conformance* and audit artefacts, which vendors
consistently decline to own.

### C. Vertical training for regulated controls work

**The gap.** SolisPLC and RealPars own "learn PLC programming". Nobody
owns "how to get controls work executed inside a nuclear station's work
control and QA process" — outage planning, work packages, procedure
adherence, configuration control, foreign material exclusion, the
difference between what you'd do in a food plant and what will get your
badge pulled at a station. The audience is small; the willingness to
pay per head is high because employers pay it, and there is essentially
zero competition.

**Realistic ceiling.** A $300–1,500 course to a few hundred people is
$20–150k, not a company. Best treated as a high-margin side product and
an authority-builder that feeds A and B, not as the main bet.

### D. Document and evidence packs (the cheap validator)

CRA/NIS2/62443 pressure is now reaching small integrators who have no
compliance function. A well-made "62443-4-1 evidence pack for small
integrators" or "controls FAT/SAT/IQ-OQ-PQ template set" sells for
$50–300 on Gumroad-class channels. Low ceiling, but it is the cheapest
possible way to find out whether you can reach this audience at all
before you spend six months building software for them.

### E. Industrial MCP — build it, don't sell it (yet)

An MCP server exposing read-only historian/OPC UA context to an agent
("what tripped B-pump last night, and what did the last three handover
logs say about it") is directly downstream of both this repo and the
2026 agent wave. But the money is not there yet, and the safety story
is unsolved. Open-source it as distribution and reputation; monetize
the *guardrail and audit* layer that a regulated site would need before
letting an agent anywhere near process data.

### F. Ignition module — good economics, wrong starting point

70/30 in the developer's favour, on a platform with a real installed
base and a vetted marketplace. But it needs Java/Jython, and it serves
an SI audience you don't currently have. File it as a later channel for
whatever B becomes, not a first move.

---

## 3. What to avoid

- **Another general PLC course.** Two funded incumbents, subscription
  pricing, thousands of learners each, and a mountain of free YouTube.
- **A generic CMMS or downtime-tracking app.** Fully saturated, and
  every MES vendor gives it away as a loss leader.
- **Head-on AI code generation.** You'd be competing with Siemens,
  Rockwell, Beckhoff and Schneider on their own IDEs.
- **Anything requiring OT network access, sold into nuclear.** The
  security review will outlive the product.

---

## 4. Recommendation

Strongest single bet: **A**, because you have a working v1, you are your
own first customer, and the "runs in your own tenant, nothing to
security-review" angle is a durable advantage the funded incumbents
structurally cannot copy without abandoning their SaaS model.

Sequence I'd run:

1. **Weeks 1–4 — validate the audience cheaply (D).** Ship one document
   pack aimed at controls people in regulated plants. The goal is not
   revenue; it is finding out whether you can get 200 of these people
   into an email list. If you can't sell them a $79 template pack, you
   won't sell them $5k software.
2. **Weeks 2–8 — talk to 15 buyers.** Other ATS sites, competing service
   contractors, station supervisors. Ask what they'd pay to stop doing
   handover by reply-all email. Do not demo; ask.
3. **Weeks 6–16 — harden A into something installable.** Service
   account instead of owner-bound connections, multi-site log filtering,
   a documented installer, and licensing clarity. The README's
   limitation list is the roadmap.
4. **In parallel — start B as an open-source linter.** Low cost, builds
   the authority that makes 1–3 easier, and converts to a paid product
   the moment someone asks for a site-standard config.

Two conflicts of interest to settle before step 3: Sir-Briefs-A-Lot was
built on company time for a company crew, so **ownership of the IP is an
employment question, not a technical one** — get that answered in
writing before commercialising it. And selling to your employer's
competitors while employed is its own conversation. Neither is a reason
not to proceed; both are reasons to proceed with the paperwork done.

---

## Sources

- SolisPLC revenue/team size — https://getlatka.com/companies/solisplc.com (self-reported)
- SolisPLC and RealPars pricing — https://www.solisplc.com/for-individuals, https://plcprogramming.io/blog/realpars-alternative-plc-training-review
- AI PLC copilots and vendor moves — https://plccopilot.com/blogs/ai-for-plc-programming, https://www.mesengineer.com/2026/07/17/copilot-wrote-that-rung-a-review-framework-for-ai-generated-plc-logic/
- Shift handover pricing and market — https://www.fabrico.io/blog/best-shift-handover-software/, https://ifactoryapp.com/shift-logbook/, https://www.innovapptive.com/product/operations-suite/shift-handover
- IEC 62443 / CRA / NIS2 supply-chain pressure — https://shieldworkz.com/blogs/your-iec-62443-based-risk-assessment-to-do-list-for-2026, https://blog.aristacyber.io/iec-62443-ot-cybersecurity-standard-explained
- MCP adoption and industrial connection — https://www.controldesign.com/connections/data-acquisition-monitoring/article/55398258/what-is-mcp-and-how-does-it-connect-ai-to-plcs, https://tooldirectory.ai/blog/state-of-mcp-servers-2026
- Ignition third-party module program — https://inductiveautomation.com/news/new-marketplace-opens-development-opportunities
- Template marketplace economics — https://insightraider.com/en/answers/where-to-sell-digital-templates
