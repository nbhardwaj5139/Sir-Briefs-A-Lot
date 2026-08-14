# SharePoint list — "Shift Logs"

Site: `https://atsautomation4.sharepoint.com/sites/MST-Sir-Briefs-A-Lot`
(the Sir-Briefs-A-Lot team's site; pinned as a channel tab)

The only list the system uses. Flow A writes one row per captured shift
log email; Flow C reads the newest row.

## Columns

| Column | Type | Notes |
|---|---|---|
| Title | Single line (built-in) | Set to the email subject |
| LogDate | Date (no time) | Capture date, Eastern — **not** the subject's date |
| Shift | Choice: `Nights` / `Days` | Derived from capture hour (≥12:00 → Days) |
| Location | Choice: `BrA` / `B44` / `B72` / `ATS` | Values match the schedule sheet's codes exactly |
| LogText | Multiple lines, **plain text** | Html-to-text of the email body |
| PostedBy | Single line | Sender's From address |

## Rules that keep it working

- Column names have no spaces — SharePoint freezes the internal name at
  creation (`Log Date` would be `Log_x0020_Date` in every filter query
  forever).
- `LogText` must stay plain text; rich text wraps everything in HTML.
- `Location` choice values must match the spreadsheet cell codes
  (`BrA`, not `BRUCE A`) character-for-character — OData `eq` filters
  fail silently (zero rows, no error) on any mismatch.
- Choice columns: "Can add values manually" should be **off**.

## Retired lists

`Shift Roster` and `Site Briefings` were built early and superseded —
the Office Script reads the live schedule directly, and summaries are
generated on demand rather than cached. Delete them (and their channel
tabs) to stop anyone maintaining a roster nothing reads.
