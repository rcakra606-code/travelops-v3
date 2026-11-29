/**
 * Frontend normalizer & draft builder for AI-parsed Hotel Vouchers & Confirmations.
 */

import {
  cleanCellText,
  matchStaffName,
  normalizeIsoDate,
  normalizeAiMeta
} from './aiParserShared.js';
import { normalizeCountryName } from './tourAiParser.js';

/**
 * Converts raw Gemini hotel voucher JSON into normalized Hotel booking draft(s)
 * compatible with Hotel.jsx form state & HotelContext.bulkImportHotels.
 */
export function buildHotelDraftsFromAi(
  rawAi = {},
  { activeStaff = [], defaultStaffName = '', fileName = 'Hotel Voucher' } = {}
) {
  const rawList = Array.isArray(rawAi?.bookings)
    ? rawAi.bookings
    : Array.isArray(rawAi)
      ? rawAi
      : rawAi?.hotelName
        ? [rawAi]
        : [];

  const meta = normalizeAiMeta(rawAi, fileName);
  const warnings = [...meta.warnings];

  const items = rawList
    .map((entry) => {
      const hotelName = cleanCellText(entry?.hotelName);
      if (!hotelName) return null;

      const checkIn = normalizeIsoDate(entry?.checkIn);
      const checkOut = normalizeIsoDate(entry?.checkOut);
      if (checkIn && checkOut && checkOut < checkIn) {
        warnings.push(`Tanggal check-out (${checkOut}) lebih awal dari check-in (${checkIn}) di ${hotelName}.`);
      }

      const rawGuest = Array.isArray(entry?.guestList)
        ? entry.guestList.map(cleanCellText).filter(Boolean).join(', ')
        : cleanCellText(entry?.guestList);

      const rawRegion = cleanCellText(entry?.region);
      const region = normalizeCountryName(rawRegion, hotelName) || rawRegion || '';

      const staff = matchStaffName(
        cleanCellText(entry?.staff),
        activeStaff,
        defaultStaffName
      );

      return {
        hotelName,
        guestList: rawGuest,
        checkIn,
        checkOut,
        roomType: cleanCellText(entry?.roomType),
        region,
        confirmationNumber: cleanCellText(entry?.confirmationNumber).toUpperCase(),
        supplierCode: cleanCellText(entry?.supplierCode).toUpperCase(),
        supplierName: cleanCellText(entry?.supplierName),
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
