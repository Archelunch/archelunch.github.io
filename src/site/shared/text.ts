/** Typographic helpers for the Bitmap Folio page. */

/** A date as a machine states it, no more precise than it is known: 2026-10-21, 2025-06 or 2025. */
export function machineDate(d: Date, approx?: 'month' | 'year'): string {
  const y = d.getUTCFullYear();
  if (approx === 'year') return String(y);
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  if (approx === 'month') return `${y}-${m}`;
  return `${y}-${m}-${String(d.getUTCDate()).padStart(2, '0')}`;
}
