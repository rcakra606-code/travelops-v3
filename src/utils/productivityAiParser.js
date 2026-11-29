/**
 * Frontend normalizer & draft builder for AI-parsed Productivity & P&L Transaction Ledgers.
 */

import {
  cleanCellText,
  matchStaffName,
  normalizeIsoDate,
  normalizePeriodMonth,
  parseFlexibleIdrAmount,
  normalizeAiMeta
} from './aiParserShared.js';

const VALID_CATEGORIES = [
  'Flight',
  'Hotel',
  'Tour',
  'Package',
  'Cruise',
  'Admission',
  'Passport',
  'Visa',
  'Insurance',
  'Train',
  'Other'
];

const mapProductCategory = (raw = '') => {
  const s = String(raw || '').toLowerCase().trim();
  const exact = VALID_CATEGORIES.find((c) => c.toLowerCase() === s);
  if (exact) return exact;
  if (s.includes('flight') || s.includes('air') || s.includes('tiket') || s.includes('ticket')) return 'Flight';
  if (s.includes('hotel') || s.includes('room') || s.includes('accom')) return 'Hotel';
  if (s.includes('tour') || s.includes('group')) return 'Tour';
  if (s.includes('pack') || s.includes('fit')) return 'Package';
  if (s.includes('cruise') || s.includes('ship')) return 'Cruise';
  if (s.includes('admis') || s.includes('theme') || s.includes('disney') || s.includes('universal')) return 'Admission';
  if (s.includes('passp') || s.includes('paspor')) return 'Passport';
  if (s.includes('visa')) return 'Visa';
  if (s.includes('insur') || s.includes('asuransi')) return 'Insurance';
  if (s.includes('train') || s.includes('rail') || s.includes('jr') || s.includes('whoosh') || s.includes('kai')) return 'Train';
  return 'Other';
};

/**
 * Converts raw Gemini P&L ledger JSON into normalized Productivity records
 * compatible with Productivity.jsx & ProductivityContext.bulkImport.
 */
export function buildProductivityDraftsFromAi(
  rawAi = {},
  { activeStaff = [], defaultStaffName = '', defaultMonth = '', fileName = 'Productivity Ledger' } = {}
) {
  const rawList = Array.isArray(rawAi?.records)
    ? rawAi.records
    : Array.isArray(rawAi)
      ? rawAi
      : [];

  const meta = normalizeAiMeta(rawAi, fileName);
  const warnings = [...meta.warnings];

  const items = rawList
    .map((entry) => {
      const rawStaff = cleanCellText(entry?.staff || entry?.staffName);
      if (/^(total|grand\s*total|subtotal)$/i.test(rawStaff)) return null;

      const staff = matchStaffName(rawStaff, activeStaff, defaultStaffName || rawStaff);
      const isoDate = normalizeIsoDate(entry?.date);
      const date = isoDate || normalizePeriodMonth(entry?.date, defaultMonth);
      const category = mapProductCategory(entry?.category);
      const type = String(entry?.type || '').toLowerCase().includes('corp') ? 'Corporate' : 'Retail';
      const salesAmount = parseFlexibleIdrAmount(entry?.salesAmount);
      const profitAmount = parseFlexibleIdrAmount(entry?.profitAmount);

      if (!salesAmount && !profitAmount) return null;
      if (salesAmount > 0 && profitAmount > salesAmount) {
        warnings.push(`Profit (${profitAmount.toLocaleString('id-ID')}) melebihi Omset (${salesAmount.toLocaleString('id-ID')}) pada ${staff || category}.`);
      }

      return {
        date,
        staff,
        category,
        type,
        salesAmount,
        profitAmount,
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
