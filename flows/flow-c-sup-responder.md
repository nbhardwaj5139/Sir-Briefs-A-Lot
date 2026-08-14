# Flow C — Sup Responder

Power Automate name: **`When a new channel message is added -> Initialize variable`**
(rename to `Sir-Briefs-A-Lot - Sup` when convenient)
Environment: ATS Automation Tooling (tenant default)

Someone types `sup` in the Sir-Briefs-A-Lot channel → they get a private
Flow-bot DM: their next 7 days (day/shift/site/crewmates as an HTML
table) plus the most recent shift handover.

## Structure

```
When a new channel message is added   (Team: MST-Sir-Briefs-A-Lot / Channel: Sir-Briefs-A-Lot)
├─ Initialize variable  Digest (String, empty)     ← must sit outside the condition
└─ Condition (message contains "sup" AND sender is a human user)
   └─ True:
      ├─ Get user profile (V2)          ← who asked
      ├─ Run script                     ← their schedule + crewmates
      ├─ Get items                      ← newest log row
      ├─ Lines (Compose)                ← split log into lines, cut junk
      ├─ Filter array                   ← drop blank lines
      ├─ Clean Log (Compose)            ← rejoin
      ├─ Apply to each (script result)
      │  └─ Append to string variable Digest   ← one <tr> per shift
      └─ Post message in a chat or channel     ← private DM to asker
```

## Condition (two rows, And)

Row 1 — post contains sup (subject **or** body — the Posts-layout compose
box leads with the subject line, so that's where people type it):
- Left (fx): `toLower(concat(coalesce(triggerOutputs()?['body/subject'], ''), ' ', coalesce(triggerOutputs()?['body/body/content'], '')))`
- **contains** / `sup`

(Loose match by design — the channel is bot-only. Tighten if it ever
hosts real discussion, since any post containing "sup" fires the flow.)

Row 2 — sender is a human (stops the bot triggering on its own posts):
- Left (fx): `length(coalesce(triggerOutputs()?['body/from/user/id'], ''))`
- **is greater than** / `0`

## Get user profile (V2)

- User (UPN), fx: `triggerOutputs()?['body/from/user/id']`

## Run script (Excel Online Business)

| Setting | Value |
|---|---|
| Location | `https://atsautomation4.sharepoint.com/sites/ATS-IA-NS` |
| Document Library | `MCR Schedules` |
| File | `U4 TPT Schedule Update.xlsx` |
| Script | `Read TPT Schedule` |
| namesCsv | fx: `outputs('Get_user_profile_(V2)')?['body/displayName']` |
| fromIso | fx: `formatDateTime(convertFromUtc(utcNow(),'Eastern Standard Time'),'yyyy-MM-dd')` |
| daysAhead | `7` |

The script splits namesCsv on `;` so the display name's comma
(`Bhardwaj, Nick`) is safe.

## Get items (SharePoint → Shift Logs)

| Setting | Value |
|---|---|
| Order By | `LogDate desc,Created desc` (plain text, not fx) |
| Top Count | `1` |
| Filter Query | *(empty — single site; add `Location eq '...'` when multi-site)* |

## Lines (Compose)

Takes the newest log's text, keeps what's above the first quoted header
(`From:` — in a reply-all the new content is at the top), cuts the ATS
`Disclaimer` boilerplate, normalises CRLF, splits to lines:

```
split(replace(first(split(first(split(coalesce(first(body('Get_items')?['value'])?['LogText'], 'No log posted.'), 'From:')), 'Disclaimer')), decodeUriComponent('%0D'), ''), decodeUriComponent('%0A'))
```

## Filter array

- From (fx): `outputs('Lines')`
- Basic mode, one row: fx `length(trim(item()))` / **is greater than** / `0`

(Advanced-mode text entry kept double-escaping the `@` — pasted
`@and(...)` became `@@{and(...)}` and failed at runtime. Basic mode
sidesteps it.)

## Clean Log (Compose)

```
join(body('Filter_array'), decodeUriComponent('%0A'))
```

Reference is `outputs('Clean_Log')` — the space in the card name becomes
an underscore.

## Apply to each

- Input (fx): `body('Run_script')?['result']`
- Contains one action — Append to string variable `Digest`, Value (fx).
  Off-day rows (script emits `shift: "Off"` for gap days) render greyed:

```
concat('<tr', if(equals(items('Apply_to_each')?['shift'], 'Off'), ' style="color:#999999;font-style:italic"', ''), '><td>', items('Apply_to_each')?['label'], '</td><td>', items('Apply_to_each')?['shift'], '</td><td>', items('Apply_to_each')?['location'], '</td><td>', items('Apply_to_each')?['colleagues'], '</td></tr>')
```

  (Teams may strip inline styles; the `Off / — / —` cells still mark the
  gap if the grey doesn't render.)

## Post message in a chat or channel

| Setting | Value |
|---|---|
| Post as | Flow bot |
| Post in | Chat with Flow bot |
| Recipient | fx: `outputs('Get_user_profile_(V2)')?['body/mail']` |

Message (fx) — table + subject-line heading + received date + cleaned log,
guarded against an empty log (substring on '' throws):

```
concat('<p><b>Sup ', coalesce(outputs('Get_user_profile_(V2)')?['body/givenName'], 'there'), '</b> — your next 7 days:</p><table border="1" cellpadding="6" cellspacing="0"><tr><th align="left">Day</th><th align="left">Shift</th><th align="left">Where</th><th align="left">With</th></tr>', variables('Digest'), '</table><p><b>Most recent handover</b><br>', coalesce(first(body('Get_items')?['value'])?['Title'], 'Untitled log'), ' <i>(received ', coalesce(first(body('Get_items')?['value'])?['LogDate'], '?'), ')</i></p><p>', if(equals(length(outputs('Clean_Log')), 0), 'Log captured but no readable content.', replace(substring(outputs('Clean_Log'), 0, min(1500, length(outputs('Clean_Log')))), decodeUriComponent('%0A'), '<br>')), '</p>')
```

## Re-enabling the AI step (when Copilot Credits return)

1. Add **Run a prompt** (AI Builder) between `Clean Log` and
   `Apply to each`. Prompt: `Sir-Briefs-A-Lot`; input `ShiftLog` (fx):
   `outputs('Clean_Log')`.
2. In the Post message expression, replace the whole
   `if(equals(length(outputs('Clean_Log')), 0), ...)` block with the
   prompt's Text output:
   `body('Run_a_prompt')?['responsev2/predictionOutput/text']`
   (verify the exact path from the run's raw outputs on first run).
3. One AI call per `sup` (~0.2 credits, GPT-4.1 mini). The prompt already
   drops signatures/disclaimers, so the string-stripping in `Lines`
   becomes belt-and-braces rather than load-bearing.

## Behaviour notes

- The channel trigger polls (~3 min); replies are not instant.
- The `sup` message is publicly visible in the channel; only the reply is
  private. Channel notifications can be muted.
- Flow-bot DMs require the recipient to be a tenant member who has signed
  into Teams at least once; guests fail silently.
