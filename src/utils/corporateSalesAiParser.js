/**
 * Frontend normalizer & draft builder for AI-parsed Corporate Sales Transaction Ledgers.
 */

import {
  cleanCellText,
  normalizeIsoDate,
  normalizePeriodMonth,
  parseFlexibleIdrAmount,
  normalizeAiMeta
} from './aiParserShared.js';

const mapCorporateCategory = (raw = '') => {
  const s = String(raw || '').toLowerCase().trim();
  if (s.includes('flight') || s.includes('air') || s.includes('tiket')) return 'Flight';
  if (s.includes('hotel') || s.includes('accom') || s.includes('room')) return 'Hotel';
  return 'Other';
};

const matchCorporateAccount = (rawCode = '', companyHint = '', accounts = []) => {
  const cleanCode = cleanCellText(rawCode).toUpperCase().replace(/\s+/g, '');
  if (cleanCode) {
    const exact = accounts.find((a) => (a.accountCode || '').toUpperCase() === cleanCode);
    if (exact) return exact.accountCode;
  }

  const hintLower = cleanCellText(companyHint).toLowerCase();
  if (hintLower.length >= 3) {
    const fuzzy = accounts.find((a) => {
      const cname = (a.companyName || a.corporateName || '').toLowerCase();
      return cname && (cname.includes(hintLower) || hintLower.includes(cname));
    });
    if (fuzzy) return fuzzy.accountCode;
  }

  return cleanCode || cleanCellText(companyHint);
};

/**
 * Converts raw Gemini corporate billing JSON into normalized transactions
 * compatible with Corporate.jsx & CorporateContext.bulkImportSales.
 */
export function buildCorporateSalesDraftsFromAi(
  rawAi = {},
  { accounts = [], defaultPeriod = '', fileName = 'Corporate Sales Ledger' } = {}
) {
  const rawList = Array.isArray(rawAi?.transactions)
    ? rawAi.transactions
    : Array.isArray(rawAi)
      ? rawAi
      : [];

  const meta = normalizeAiMeta(rawAi, fileName);
  const warnings = [...meta.warnings];

  const items = rawList
    .map((entry) => {
      const salesAmount = parseFlexibleIdrAmount(entry?.salesAmount);
      const profitAmount = parseFlexibleIdrAmount(entry?.profitAmount);
      if (!salesAmount && !profitAmount) return null;

      const resolvedCode = matchCorporateAccount(
        entry?.accountCode,
        entry?.companyHint,
        accounts
      );
      if (!resolvedCode) {
        warnings.push('Ada baris transaksi tanpa Kode Akun Corporate yang teridentifikasi.');
      }

      const iso = normalizeIsoDate(entry?.date);
      const date = iso || normalizePeriodMonth(entry?.date, defaultPeriod);

      return {
        date,
        accountCode: resolvedCode || '',
        category: mapCorporateCategory(entry?.category),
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
