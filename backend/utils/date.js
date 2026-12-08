// Date helpers.
// Every appointment date is stored at midnight UTC so that two bookings for the
// same calendar day compare equal in the slot-clash query.

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})/; // accepts "2026-12-10" or "2026-12-10T..."

// Returns a Date at 00:00:00.000 UTC for the given "YYYY-MM-DD" value, or null if invalid.
function toUtcMidnight(value) {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(DATE_ONLY);
  if (!match) return null;

  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));

  // Reject impossible dates like 2026-02-31 (JS would silently roll them over)
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return date;
}

// Today's calendar date (server local time) expressed as midnight UTC
function todayUtcMidnight() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

// DD/MM/YYYY for log and error messages
function formatDate(date) {
  const d = new Date(date);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

module.exports = { toUtcMidnight, todayUtcMidnight, formatDate };
