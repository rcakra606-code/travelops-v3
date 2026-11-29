/**
 * Shared active-year cutoff helper for scalable Supabase queries.
 * Keeps current year + 2 previous operational years by default (preserving YoY telemetry)
 * while allowing staff to load full historical archives on demand.
 */

export function getArchiveCutoffDate(yearsBack = 2) {
  const cutoffYear = new Date().getFullYear() - Math.max(0, yearsBack);
  return `${cutoffYear}-01-01`;
}

export function getArchiveCutoffTimestamp(yearsBack = 2) {
  return `${getArchiveCutoffDate(yearsBack)}T00:00:00Z`;
}
