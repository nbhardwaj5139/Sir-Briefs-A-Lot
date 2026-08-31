# Sir-Briefs-A-Lot

A Teams bot for ATS IA Nuclear Service programmers. Type `sup` in the
Sir-Briefs-A-Lot channel and it DMs you — privately — your next 7 days of
shifts, where you're working, who's on with you, and the most recent shift
handover log.

Built entirely on Microsoft 365: Power Automate + an Office Script + a
SharePoint list. No custom hosting, no app registrations.

## How it works

```
Shift log email (reply-all chain, ~5am/5pm daily)
        │
        ▼
[Flow A: Log Capture]  ── files body/date/shift into ──►  SharePoint list "Shift Logs"
                                                                   │
"sup" posted in channel                                            │
        │                                                          │
        ▼                                                          │
[Flow C: Sup Responder]                                            │
   ├─ Get user profile (who asked)                                 │
   ├─ Run Office Script on U4 TPT Schedule Update.xlsx             │
   │    └─ returns their next-7-day assignments + crewmates        │
   ├─ Get newest row from "Shift Logs" ◄───────────────────────────┘
   ├─ Strip email headers/disclaimer from the log text
   └─ DM the asker: HTML table of shifts + handover text
```

The **schedule spreadsheet is the single source of truth** — the script
reads the live cross-tab directly (45 people, dates across columns,
`BrA Night`-style cells). There is no duplicate roster to maintain.

## Components

| Piece | Where it lives | Source in this repo |
|---|---|---|
| `Read TPT Schedule` Office Script | Attached via Excel Online (owner's OneDrive) | `office-script/read-tpt-schedule.ts` |
| Flow A — Log Capture | Power Automate, env "ATS Automation Tooling" | `flows/flow-a-log-capture.md` |
| Flow C — Sup Responder | Power Automate, same env | `flows/flow-c-sup-responder.md` |
| `Sir-Briefs-A-Lot` AI prompt | AI hub → Prompts (currently unplugged — see below) | `ai-prompt/sir-briefs-a-lot-prompt.md` |
| `Shift Logs` list schema | SharePoint site MST-Sir-Briefs-A-Lot | `sharepoint/shift-logs-list.md` |
| Flow D — Welcome DM | Power Automate, same env | (`When a new team member is added` fires once per member with a **single** user object as the body — loop over `createArray(triggerOutputs()?['body'])`, Get user profile via `items('Apply_to_each')?['id']`, Flow-bot DM with usage instructions) |

## Current status (v1, 2026-08-14)

- Working end to end for the Bruce A / Unit 4 TPT crew.
- The AI summarisation step is **built and tested but not wired in** —
  the shared default environment ran out of Copilot/AI Builder credits.
  Until credits return, the DM shows the cleaned raw log text instead of
  a 3-bullet summary. Re-adding it is a five-minute job (see
  `flows/flow-c-sup-responder.md`, "Re-enabling the AI step").

## Known limitations / next steps

1. **Credits** — re-add `Run a prompt` after `Clean Log` when the
   environment has Copilot Credits again. This also makes all the
   signature/disclaimer string-stripping redundant.
2. **Single site** — log lookup takes the newest log regardless of
   location. Fine while only Unit 4 posts logs; add a `Location eq ...`
   filter to Get items when a second site joins.
3. **Owner-bound connections** — every connection runs as
   nbhardwaj@atsautomation.com. Password rotation or role change kills
   the flows. Move to a service account before wider rollout.
4. **Name matching** — the script matches Teams display names
   (`Bhardwaj, Nick`) to sheet names (`Nick Bhardwaj`) by
   order-independent token comparison. A middle initial or nickname on
   either side breaks the match for that person.
5. **Trigger latency** — the Teams channel trigger polls (~3 min).
   `sup` is not instant; tell new users.
6. **Year rollover** — the sheet's date row has no year; the script
   assumes the current year. Dec→Jan week spans will mislabel.

---

## Also in this repo

`workout-app/` — **VoiceLift**, an unrelated side project: a voice-logged
workout tracker that parses spoken sets ("bench press 185 for 8"), coaches the
next set against your own history, and charts progressive overload. Static
HTML/JS, no dependencies. See `workout-app/README.md`.
