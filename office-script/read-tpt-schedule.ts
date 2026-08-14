// Office Script: "Read TPT Schedule"
// Attach to: U4 TPT Schedule Update.xlsx (MCR Schedules library, ATS-IA-NS site)
// Called from Power Automate via Excel Online (Business) → Run script.
//
// Unpivots the schedule cross-tab (people down rows, dates across columns,
// cells like "BrA Night") into one record per person per working day, and
// resolves who else shares each date+shift+location (crewmates).
//
// Parameters:
//   namesCsv  - semicolon-separated names to keep, e.g. "Bhardwaj, Nick".
//               Matching is case-insensitive and word-order-independent, so
//               "Bhardwaj, Nick" matches the sheet's "Nick Bhardwaj".
//               Empty string returns everyone.
//   fromIso   - window start, "yyyy-MM-dd". Anything unparseable disables
//               the date filter rather than erroring.
//   daysAhead - window length in days (default 7).
//
// NOTE: split on ";" not "," — display names contain commas.

interface Assignment {
  name: string;
  role: string;
  date: string;      // yyyy-MM-dd
  label: string;     // "Thu 14 Aug"
  location: string;  // BrA, B44, B72, ATS, ... ("—" on Off rows)
  shift: string;     // "Day" | "Night" | "Off"
  colleagues: string; // "A, B" / "on your own" / "—"
}

function main(
  workbook: ExcelScript.Workbook,
  namesCsv: string = "",
  fromIso: string = "",
  daysAhead: number = 7
): Assignment[] {
  const ROLE_COL = 0; // column A
  const NAME_COL = 2; // column C
  const NON_WORKING = ["vacation", "not avail", "notavail", "not available", "sick", "off", "asked", "holiday", "rd"];

  const sheet = workbook.getWorksheets()[0];
  const used = sheet.getUsedRange();
  if (!used) {
    return [];
  }

  const texts = used.getTexts();
  const values = used.getValues();
  const year = new Date().getUTCFullYear();

  // Find the date header row: first row with 5+ parseable dates from col D on.
  let headerRow = -1;
  const dateByCol: { [col: number]: string } = {};

  for (let r = 0; r < Math.min(texts.length, 40); r++) {
    const found: { [col: number]: string } = {};
    for (let c = 3; c < texts[r].length; c++) {
      const iso = toIso(values[r][c], texts[r][c], year);
      if (iso) {
        found[c] = iso;
      }
    }
    if (Object.keys(found).length >= 5) {
      headerRow = r;
      const cols = Object.keys(found);
      for (let i = 0; i < cols.length; i++) {
        dateByCol[Number(cols[i])] = found[Number(cols[i])];
      }
      break;
    }
  }

  if (headerRow === -1) {
    return [];
  }

  // Date window; tolerant of junk input.
  let lower = "";
  let upper = "";
  const cleanFrom = (fromIso || "").trim().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleanFrom)) {
    const d = new Date(cleanFrom + "T00:00:00Z");
    if (!isNaN(d.getTime())) {
      const days = Number(daysAhead);
      const span = (isNaN(days) || days <= 0) ? 7 : Math.floor(days);
      d.setUTCDate(d.getUTCDate() + span);
      lower = cleanFrom;
      upper = d.toISOString().slice(0, 10);
    }
  }

  // Pass 1: every working assignment in the window, all people.
  const all: Assignment[] = [];
  const dateCols = Object.keys(dateByCol);

  for (let r = headerRow + 1; r < texts.length; r++) {
    const rawName = (texts[r][NAME_COL] || "").trim();
    if (rawName.length === 0) {
      continue;
    }
    const name = rawName.replace(/[*]+$/, "").trim(); // strip footnote asterisks
    const role = (texts[r][ROLE_COL] || "").trim();

    for (let i = 0; i < dateCols.length; i++) {
      const col = Number(dateCols[i]);
      const date = dateByCol[col];
      if (lower.length > 0 && (date < lower || date >= upper)) {
        continue;
      }
      const cell = (texts[r][col] || "").trim();
      if (cell.length === 0) {
        continue;
      }
      if (NON_WORKING.indexOf(cell.toLowerCase()) !== -1) {
        continue;
      }
      const m = cell.match(/^(.*?)\s+(Day|Night)s?$/i);
      if (!m) {
        continue;
      }
      all.push({
        name: name,
        role: role,
        date: date,
        label: dayLabel(date),
        location: m[1].trim(),
        shift: /night/i.test(m[2]) ? "Night" : "Day",
        colleagues: ""
      });
    }
  }

  // Filter to requested people (semicolon-separated).
  const wanted: string[] = [];
  const parts = namesCsv.split(";");
  for (let i = 0; i < parts.length; i++) {
    const n = normalise(parts[i]);
    if (n.length > 0) {
      wanted.push(n);
    }
  }

  const mine: Assignment[] = [];
  for (let i = 0; i < all.length; i++) {
    if (wanted.length === 0) {
      mine.push(all[i]);
      continue;
    }
    for (let w = 0; w < wanted.length; w++) {
      if (sameperson(wanted[w], normalise(all[i].name))) {
        mine.push(all[i]);
        break;
      }
    }
  }

  // Pass 2: crewmates = same date + shift + location, different person.
  for (let i = 0; i < mine.length; i++) {
    const others: string[] = [];
    for (let j = 0; j < all.length; j++) {
      if (all[j].date === mine[i].date && all[j].shift === mine[i].shift && all[j].location === mine[i].location && all[j].name !== mine[i].name) {
        others.push(all[j].name);
      }
    }
    mine[i].colleagues = others.length > 0 ? others.join(", ") : "on your own";
  }

  // Fill the gaps — one "Off" row per windowed day with no shift, so days
  // off are visible in the table instead of silently skipped. Only when a
  // specific person asked and a valid window exists; an "everyone" query
  // would make off-days meaningless.
  if (wanted.length > 0 && lower.length > 0) {
    const have: { [date: string]: boolean } = {};
    for (let i = 0; i < mine.length; i++) {
      have[mine[i].date] = true;
    }
    const cursor = new Date(lower + "T00:00:00Z");
    const end = new Date(upper + "T00:00:00Z");
    while (cursor < end) {
      const iso = cursor.toISOString().slice(0, 10);
      if (!have[iso]) {
        mine.push({
          name: "",
          role: "",
          date: iso,
          label: dayLabel(iso),
          location: "—",
          shift: "Off",
          colleagues: "—"
        });
      }
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
  }

  mine.sort((a, b) => a.date < b.date ? -1 : (a.date > b.date ? 1 : 0));
  return mine;
}

function dayLabel(iso: string): string {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const mons = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const d = new Date(iso + "T00:00:00Z");
  if (isNaN(d.getTime())) {
    return iso;
  }
  return days[d.getUTCDay()] + " " + d.getUTCDate() + " " + mons[d.getUTCMonth()];
}

// Handles real Excel date serials and text like "10-Aug".
// The sheet's date row carries no year; current year is assumed.
function toIso(value: string | number | boolean, text: string, year: number): string {
  if (typeof value === "number" && value > 20000 && value < 80000) {
    return new Date(Math.round((value - 25569) * 86400000)).toISOString().slice(0, 10);
  }
  const m = (text || "").trim().match(/^(\d{1,2})[-\s]([A-Za-z]{3})/);
  if (!m) {
    return "";
  }
  const months = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const mi = months.indexOf(m[2].toLowerCase());
  if (mi === -1) {
    return "";
  }
  return new Date(Date.UTC(year, mi, parseInt(m[1], 10))).toISOString().slice(0, 10);
}

function normalise(s: string): string {
  return s.toLowerCase().replace(/[*,]/g, " ").replace(/\s+/g, " ").trim();
}

// "Nick Bhardwaj" vs "Bhardwaj, Nick" → equal (order-independent tokens).
function sameperson(a: string, b: string): boolean {
  const ta = a.split(" ").filter(x => x.length > 0).sort().join(" ");
  const tb = b.split(" ").filter(x => x.length > 0).sort().join(" ");
  return ta === tb;
}
