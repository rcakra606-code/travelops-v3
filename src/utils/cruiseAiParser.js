/**
 * Frontend normalizer & draft builder for AI-parsed Cruise Confirmations & Invoices.
 */

import {
  cleanCellText,
  matchStaffName,
  normalizeIsoDate,
  normalizeAiMeta
} from './aiParserShared.js';

const CRUISE_BRAND_ALIASES = [
  ['royal caribbean', 'Royal Caribbean'],
  ['rccl', 'Royal Caribbean'],
  ['resorts world', 'Resorts World Cruises'],
  ['genting', 'Resorts World Cruises'],
  ['stardream', 'Resorts World Cruises'],
  ['princess', 'Princess Cruises'],
  ['celebrity', 'Celebrity Cruises'],
  ['disney', 'Disney Cruise Line'],
  ['norwegian', 'Norwegian Cruise Line'],
  ['ncl', 'Norwegian Cruise Line'],
  ['costa', 'Costa Cruises'],
  ['msc', 'MSC Cruises']
];

const resolveCruiseBrand = (rawBrand = '', shipName = '') => {
  const combined = `${rawBrand} ${shipName}`.toLowerCase();
  for (const [alias, canonical] of CRUISE_BRAND_ALIASES) {
    if (combined.includes(alias)) return canonical;
  }
  return cleanCellText(rawBrand);
};

/**
 * Converts raw Gemini cruise confirmation JSON into normalized Cruise booking draft(s)
 * compatible with Cruise.jsx form state & CruiseContext.bulkImportCruises.
 */
export function buildCruiseDraftsFromAi(
  rawAi = {},
  { activeStaff = [], defaultStaffName = '', fileName = 'Cruise Confirmation' } = {}
) {
  const rawList = Array.isArray(rawAi?.bookings)
    ? rawAi.bookings
    : Array.isArray(rawAi)
      ? rawAi
      : rawAi?.shipName || rawAi?.cruiseBrand
        ? [rawAi]
        : [];

  const meta = normalizeAiMeta(rawAi, fileName);
  const warnings = [...meta.warnings];

  const items = rawList
    .map((entry) => {
      const shipName = cleanCellText(entry?.shipName);
      const cruiseBrand = resolveCruiseBrand(cleanCellText(entry?.cruiseBrand), shipName);
      if (!cruiseBrand && !shipName) return null;

      const sailingStart = normalizeIsoDate(entry?.sailingStart);
      const sailingEnd = normalizeIsoDate(entry?.sailingEnd);
      const finalPaymentDate = normalizeIsoDate(entry?.finalPaymentDate);

      if (sailingStart && sailingEnd && sailingEnd < sailingStart) {
        warnings.push(`Tanggal selesai berlayar (${sailingEnd}) lebih awal dari embarkasi (${sailingStart}).`);
      }
      if (finalPaymentDate && sailingStart && finalPaymentDate > sailingStart) {
        warnings.push(`Final payment (${finalPaymentDate}) melewati tanggal berlayar (${sailingStart}).`);
      }

      const picName = cleanCellText(entry?.picName);
      const rawParticipants = Array.isArray(entry?.participants)
        ? entry.participants
        : typeof entry?.participants === 'string'
          ? entry.participants.split(/[\n,;]+/)
          : [];

      const participants = rawParticipants
        .map(cleanCellText)
        .filter((name) => name && name.toLowerCase() !== picName.toLowerCase());

      const computedPax = Math.max(
        1 + participants.length,
        Number.isFinite(Number(entry?.paxCount)) && Number(entry.paxCount) > 0
          ? Math.round(Number(entry.paxCount))
          : 1
      );

      const bookingRef = cleanCellText(entry?.bookingRef || entry?.reservationCode).toUpperCase();
      const staff = matchStaffName(cleanCellText(entry?.staff), activeStaff, defaultStaffName);

      return {
        cruiseBrand: cruiseBrand || 'Cruise',
        shipName,
        cruiseLine: cleanCellText(entry?.cruiseLine) || cruiseBrand,
        route: cleanCellText(entry?.route),
        sailingStart,
        sailingEnd,
        finalPaymentDate,
        reservationCode: bookingRef,
        bookingRef,
        picName,
        participants,
        paxCount: computedPax,
        phoneNumber: cleanCellText(entry?.phoneNumber),
        email: cleanCellText(entry?.email).toLowerCase(),
        staff,
        statusMode: 'AUTO'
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
