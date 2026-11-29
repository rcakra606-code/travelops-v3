/**
 * Frontend normalizer & draft builder for AI-parsed Branch Sales Targets & Achievement Reports.
 */

import {
  cleanCellText,
  matchStaffName,
  normalizePeriodMonth,
  parseFlexibleIdrAmount,
  normalizeAiMeta
} from './aiParserShared.js';

/**
 * Converts raw Gemini sales report JSON into normalized Sales Target / Achievement rows
 * compatible with SalesInput.jsx form state & SalesContext.bulkImportSales.
 */
export function buildSalesDraftsFromAi(
  rawAi = {},
  { activeStaff = [], defaultPeriod = '', fileName = 'Sales Report' } = {}
) {
  const rawList = Array.isArray(rawAi?.entries)
    ? rawAi.entries
    : Array.isArray(rawAi)
      ? rawAi
      : [];

  const meta = normalizeAiMeta(rawAi, fileName);
  const warnings = [...meta.warnings];
  const fallbackPeriod = normalizePeriodMonth(rawAi?.defaultPeriod, defaultPeriod);

  const items = rawList
    .map((entry) => {
      const rawStaff = cleanCellText(entry?.staffName || entry?.staff);
      if (!rawStaff || /^(total|grand\s*total|subtotal|jumlah)$/i.test(rawStaff)) return null;

      const staffName = matchStaffName(rawStaff, activeStaff, rawStaff);
      if (staffName === rawStaff && activeStaff.length > 0) {
        const known = activeStaff.some(
          (u) => (typeof u === 'string' ? u : u?.name || '').toLowerCase() === rawStaff.toLowerCase()
        );
        if (!known) {
          warnings.push(`Nama staf "${rawStaff}" belum cocok persis dengan direktori aktif.`);
        }
      }

      const period = normalizePeriodMonth(entry?.period, fallbackPeriod);
      const targetSales = parseFlexibleIdrAmount(entry?.targetSales);
      const targetProfit = parseFlexibleIdrAmount(entry?.targetProfit);
      const achievementSales = parseFlexibleIdrAmount(entry?.achievementSales);
      const achievementProfit = parseFlexibleIdrAmount(entry?.achievementProfit);

      return {
        staffName,
        period,
        targetSales,
        targetProfit,
        achievementSales,
        achievementProfit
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
