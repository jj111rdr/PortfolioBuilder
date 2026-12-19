// Date formatting helpers for display.

// The backend saves times with DateTime.UtcNow, but SQL `datetime` columns
// don't remember the "UTC" part — so the JSON arrives as "2026-12-08T20:20:31"
// with no "Z". JavaScript would read that as LOCAL time (5 hours off in
// Pakistan). If there's no timezone marker, we add "Z" = "this is UTC".
function parseUtc(value) {
  if (!value) return null;
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasZone ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "2026-12-08T20:20:31" -> e.g. "9 Dec 2026, 1:20 am" — in the viewer's own
 *  timezone and date format (toLocaleString follows the browser's settings). */
export function formatDateTime(value) {
  const date = parseUtc(value);
  return date
    ? date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })
    : "—";
}

/** "1980-05-01" (date only, no time/timezone) -> "1 May 1980" */
export function formatDateOnly(value) {
  if (!value) return "—";
  const [year, month, day] = value.split("-").map(Number);
  // Built from parts (not new Date("1980-05-01")) so no timezone shift can
  // turn it into 30 April.
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString(undefined, { dateStyle: "medium" });
}
