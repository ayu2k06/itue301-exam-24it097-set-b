export const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

export const STATUS_OPTIONS = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];

// Same rule as the server: full fee, or 80% for a video visit (rounded to nearest rupee)
export function calculateFee(consultationFee, visitType) {
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

// Dates are stored at midnight UTC, so read the UTC parts -> DD/MM/YYYY
export function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '-';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

// Today's local date as YYYY-MM-DD (for <input type="date" min=...>)
export function todayInputValue() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}
