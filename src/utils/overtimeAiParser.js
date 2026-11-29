/**
 * Frontend normalizer & draft builder for AI-parsed Overtime & Exhibition Shift Rosters.
 */

import {
  cleanCellText,
  matchStaffName,
  normalizeIsoDate,
  normalizeAiMeta
} from './aiParserShared.js';

const parseHoursValue = (raw) => {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.round(raw * 100) / 100);
  }
  const str = String(raw || '').replace(',', '.');
  const num = Number(str.replace(/[^0-9.]/g, ''));
  return Number.isFinite(num) && num > 0 ? Math.round(num * 100) / 100 : 0;
};

/**
 * Converts raw Gemini overtime roster JSON into normalized Overtime shift entries
 * compatible with Overtime.jsx & OvertimeContext.bulkImportOvertimes.
 */
export function buildOvertimeDraftsFromAi(
  rawAi = {},
  { activeStaff = [], defaultStaffName = '', fileName = 'Overtime Schedule' } = {}
) {
  const rawList = Array.isArray(rawAi?.shifts)
    ? rawAi.shifts
    : Array.isArray(rawAi)
      ? rawAi
      : [];

  const meta = normalizeAiMeta(rawAi, fileName);
  const warnings = [...meta.warnings];
  const todayIso = new Date().toISOString().split('T')[0];

  const items = rawList
    .map((entry) => {
      const rawStaff = cleanCellText(entry?.staff || entry?.staffName);
      const staff = matchStaffName(rawStaff, activeStaff, defaultStaffName || rawStaff);
      const eventName = cleanCellText(entry?.eventName);
      if (!staff && !eventName) return null;

      const date = normalizeIsoDate(entry?.date) || todayIso;
      const hours = parseHoursValue(entry?.hours);
      if (hours <= 0) {
        warnings.push(`Durasi jam lembur untuk ${staff || 'staf'} (${eventName || date}) terbaca 0 jam — harap periksa.`);
      }

      return {
        staff,
        eventName: eventName || 'Duty Operasional',
        date,
        hours,
        status: 'Pending',
        remarks: cleanCellText(entry?.remarks)
      };
    })
    .filter(Boolean);

  return {
    items,
    confidence: meta.confidence,
    warnings: Array.from(new Set(warnings)),
    missingFields: meta.missingFields
  };
}
