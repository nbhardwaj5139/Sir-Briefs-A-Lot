# Flow A — Log Capture

Power Automate name: **`Sir-Briefs-A-Lot`** (Automated cloud flow)
Environment: ATS Automation Tooling (tenant default)

Watches the owner's inbox for the daily programmer shift log emails
(sent ~5am/5pm as a reply-all chain) and files each one as a row in the
**Shift Logs** SharePoint list.

## Structure

```
When a new email arrives (V3)
└─ Condition (subject contains "shift log")
   └─ True:
      ├─ Html to text
      └─ Create item  →  Shift Logs
```

## Trigger — When a new email arrives (V3)

| Setting | Value |
|---|---|
| Folder | Inbox |
| Subject Filter | `Unit 4 Programmer Shift Log` |

## Condition

Replies are captured too (crews reply-all to the same thread), so the
condition matches on content, not prefix:

- Left (fx): `toLower(triggerOutputs()?['body/subject'])`
- Operator: **contains**
- Right (literal): `shift log`

## Html to text

- Content: trigger's `Body`

## Create item (SharePoint → Shift Logs)

| Field | Value |
|---|---|
| Title | fx: `triggerOutputs()?['body/subject']` |
| LogText | dynamic content: *The plain text content* (Html to text output) |
| PostedBy | dynamic content: *From* |
| Location Value | literal: `BrA` (single-site for now) |
| LogDate | fx below |
| Shift Value | fx below |

LogDate — capture time in Eastern, not the subject's date (reply chains
keep the original subject forever):

```
formatDateTime(convertFromUtc(utcNow(),'Eastern Standard Time'),'yyyy-MM-dd')
```

Shift Value — logs land ~5pm (day shift's log) or ~5am (night shift's):

```
if(greaterOrEquals(int(formatDateTime(convertFromUtc(utcNow(),'Eastern Standard Time'),'HH')),12),'Days','Nights')
```

> Gotcha: `convertFromUtc` on the trigger's `receivedDateTime` fails —
> the value arrives as `...+00:00` which the function rejects. `utcNow()`
> is within minutes of receipt and always parses; use it.

## Pitfalls learned the hard way

- Expressions must be entered via the **fx** panel so they render as a
  chip. Pasted as plain text they are passed literally, with no warning.
- A flow with a trigger and no actions cannot be saved at all.
- The condition-builder's right-hand box is typed text; comparing an
  expression to the *string* `"true"` silently never matches. Prefer
  string operators (contains / does not start with) over boolean maths.
