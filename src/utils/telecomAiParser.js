/**
 * Frontend normalizer & draft builder for AI-parsed Telecom Orders (eSIM, SIM Card, Pocket WiFi).
 */

import {
  cleanCellText,
  matchStaffName,
  normalizeIsoDate,
  parseFlexibleIdrAmount,
  normalizeAiMeta
} from './aiParserShared.js';

const normalizeTelecomProduct = (raw = '') => {
  const s = String(raw || '').toLowerCase();
  if (s.includes('esim')) return 'eSIM';
  if (s.includes('wifi') || s.includes('wi-fi') || s.includes('modem') || s.includes('javamifi')) {
    return 'Pocket WiFi / Modem';
  }
  if (s.includes('roaming')) return 'Roaming Data Pass';
  if (s.includes('sim')) return 'Travel SIM Card';
  return 'eSIM';
};

const normalizeTelDepositStatus = (rawStatus = '', depositAmount = 0) => {
  const s = String(rawStatus || '').trim().toLowerCase();
  if (['refunded', 'returned', 'dikembalikan'].includes(s)) return 'Refunded';
  if (['sudah', 'paid', 'held', 'lunas', 'collected'].includes(s)) return 'Sudah';
  if (['belum', 'pending', 'unpaid'].includes(s)) return depositAmount > 0 ? 'Belum' : 'None';
  return depositAmount > 0 ? 'Belum' : 'None';
};

/**
 * Converts raw Gemini telecom order JSON into normalized order draft(s)
 * compatible with Telecom.jsx form state & TelecomContext.bulkImportTelecoms.
 */
export function buildTelecomDraftsFromAi(
  rawAi = {},
  { activeStaff = [], defaultStaffName = '', fileName = 'Telecom Order' } = {}
) {
  const rawList = Array.isArray(rawAi?.orders)
    ? rawAi.orders
    : Array.isArray(rawAi)
      ? rawAi
      : rawAi?.nama || rawAi?.typeProduct
        ? [rawAi]
        : [];

  const meta = normalizeAiMeta(rawAi, fileName);
  const warnings = [...meta.warnings];

  const items = rawList
    .map((entry) => {
      const nama = cleanCellText(entry?.nama);
      if (!nama) return null;

      const typeProduct = normalizeTelecomProduct(entry?.typeProduct);
      const tanggalMulai = normalizeIsoDate(entry?.tanggalMulai);
      const tanggalSelesai = normalizeIsoDate(entry?.tanggalSelesai);
      const estimasiPengambilan = normalizeIsoDate(entry?.estimasiPengambilan);

      if (tanggalMulai && tanggalSelesai && tanggalSelesai < tanggalMulai) {
        warnings.push(`Tanggal selesai (${tanggalSelesai}) lebih awal dari tanggal mulai (${tanggalMulai}) untuk ${nama}.`);
      }

      const jumlahDeposit = parseFlexibleIdrAmount(entry?.jumlahDeposit);
      const depositStatus = normalizeTelDepositStatus(entry?.depositStatus, jumlahDeposit);
      const staff = matchStaffName(cleanCellText(entry?.staff), activeStaff, defaultStaffName);

      return {
        nama,
        noTelephone: cleanCellText(entry?.noTelephone),
        typeProduct,
        region: cleanCellText(entry?.region) || 'Global Multi-Country',
        tanggalMulai,
        tanggalSelesai,
        estimasiPengambilan,
        tanggalPengambilan: '',
        tanggalPengembalian: '',
        depositStatus,
        jumlahDeposit: jumlahDeposit > 0 ? String(jumlahDeposit) : '',
        jumlahDepositNumeric: jumlahDeposit,
        bank: cleanCellText(entry?.bank).toUpperCase(),
        noRekening: cleanCellText(entry?.noRekening).replace(/[^0-9-]/g, ''),
        namaRekening: cleanCellText(entry?.namaRekening),
        staff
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
