/**
 * Shared validation, normalization, and spreadsheet preview extraction helpers
 * reused across all CRUD module AI parsers (both backend Node/Express and frontend modals).
 */

import { validateRegistrationFilePayload } from './tourRegistrationPrompt.js';
import { cleanCellText, parseFlexibleIdrAmount } from './corporateAiParser.js';
import { matchStaffName } from './tourAiParser.js';

export { validateRegistrationFilePayload, cleanCellText, parseFlexibleIdrAmount, matchStaffName };

const MAX_RAW_TEXT_CHARS = 35000;
const MAX_PREVIEW_ROWS = 80;

/**
 * Validates any combination of uploaded document (PDF/image), pasted text (email/WA),
 * or parsed Excel/CSV previewRows for CRUD AI parsing endpoints.
 */
export function validateCrudMultimodalPayload(body = {}) {
  const rawText = typeof body.rawText === 'string' ? body.rawText.trim() : '';
  const hasFile = Boolean(body.fileBase64 && String(body.fileBase64).trim().length > 10);
  const previewRows = Array.isArray(body.previewRows) ? body.previewRows : [];
  const hasRows = previewRows.length > 0;

  if (!hasFile && !rawText && !hasRows) {
    return {
      valid: false,
      error: 'Unggah file (PDF / Foto / Excel / CSV) atau tempel teks email/WhatsApp terlebih dahulu.'
    };
  }

  let fileData = null;
  if (hasFile) {
    const fileValidation = validateRegistrationFilePayload(body.fileBase64, body.mimeType);
    if (!fileValidation.valid) {
      return fileValidation;
    }
    fileData = {
      cleanBase64: fileValidation.cleanBase64,
      mimeType: fileValidation.mimeType
    };
  }

  const sanitizedRows = hasRows
    ? previewRows.slice(0, MAX_PREVIEW_ROWS).map((row) =>
        Array.isArray(row) ? row.slice(0, 30).map((c) => cleanCellText(c)) : []
      )
    : [];

  return {
    valid: true,
    hasFile,
    fileData,
    rawText: rawText.slice(0, MAX_RAW_TEXT_CHARS),
    previewRows: sanitizedRows,
    fileName: String(body.fileName || '').slice(0, 200),
    sheetName: String(body.sheetName || '').slice(0, 120),
    staffList: Array.isArray(body.staffList)
      ? body.staffList.filter((s) => typeof s === 'string' && s.trim()).slice(0, 80)
      : []
  };
}

/**
 * Normalizes messy date strings (ISO, DD/MM/YYYY, "14 Des 2026", etc.) into YYYY-MM-DD.
 */
export function normalizeIsoDate(raw) {
  if (!raw) return '';
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    const y = raw.getFullYear();
    const m = String(raw.getMonth() + 1).padStart(2, '0');
    const d = String(raw.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.substring(0, 10);
  }

  const ymdSlash = str.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (ymdSlash) {
    return `${ymdSlash[1]}-${ymdSlash[2].padStart(2, '0')}-${ymdSlash[3].padStart(2, '0')}`;
  }

  const dmy = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${dmy[3]}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  // Translate Indonesian month names to English so Date.parse works reliably
  const idMonths = {
    januari: 'January', jan: 'Jan',
    februari: 'February', feb: 'Feb',
    maret: 'March', mar: 'Mar',
    april: 'April', apr: 'Apr',
    mei: 'May',
    juni: 'June', jun: 'Jun',
    juli: 'July', jul: 'Jul',
    agustus: 'August', agt: 'Aug', aug: 'Aug',
    september: 'September', sep: 'Sep', sept: 'Sep',
    oktober: 'October', okt: 'Oct', oct: 'Oct',
    november: 'November', nov: 'Nov',
    desember: 'December', des: 'Dec', dec: 'Dec'
  };
  let translated = str.toLowerCase();
  for (const [idKey, enVal] of Object.entries(idMonths)) {
    translated = translated.replace(new RegExp(`\\b${idKey}\\b`, 'gi'), enVal);
  }

  const parsed = new Date(translated);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = String(parsed.getMonth() + 1).padStart(2, '0');
    const d = String(parsed.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  return '';
}

/**
 * Normalizes month/period strings into YYYY-MM (defaults to fallback/current month).
 */
export function normalizePeriodMonth(raw, fallback = '') {
  const iso = normalizeIsoDate(raw);
  if (iso) return iso.substring(0, 7);

  const str = String(raw || '').trim();
  const ym = str.match(/^(\d{4})[/-](\d{1,2})$/);
  if (ym) {
    return `${ym[1]}-${ym[2].padStart(2, '0')}`;
  }
  const my = str.match(/^(\d{1,2})[/-](\d{4})$/);
  if (my) {
    return `${my[2]}-${my[1].padStart(2, '0')}`;
  }
  return fallback || new Date().toISOString().slice(0, 7);
}

/**
 * Normalizes AI confidence metadata & warning arrays consistently.
 */
export function normalizeAiMeta(rawAi = {}, defaultSourceLabel = 'AI Document') {
  const rawConf = String(rawAi?.confidence || '').toLowerCase();
  const confidence = ['high', 'medium', 'low'].includes(rawConf) ? rawConf : 'medium';
  const warnings = Array.isArray(rawAi?.warnings)
    ? rawAi.warnings.map((w) => String(w || '').trim()).filter(Boolean)
    : [];
  const missingFields = Array.isArray(rawAi?.missingFields)
    ? rawAi.missingFields.map((m) => String(m || '').trim()).filter(Boolean)
    : [];

  return {
    confidence,
    warnings,
    missingFields,
    sourceLabel: defaultSourceLabel
  };
}

/**
 * Dynamically extracts matrix preview rows from an uploaded Excel (.xlsx/.xls) or CSV file
 * without eagerly bundling ExcelJS into the initial route chunk.
 */
export async function readSpreadsheetMatrix(file) {
  if (!file) throw new Error('File spreadsheet tidak ditemukan.');
  const ext = String(file.name || '').split('.').pop()?.toLowerCase();

  if (ext === 'csv') {
    const Papa = (await import('papaparse')).default;
    const text = await file.text();
    const parsed = Papa.parse(text, { skipEmptyLines: 'greedy' });
    const rows = (parsed.data || []).map((r) => (Array.isArray(r) ? r.map(cleanCellText) : []));
    return {
      sheetName: 'CSV',
      totalRows: rows.length,
      previewRows: rows.slice(0, MAX_PREVIEW_ROWS)
    };
  }

  const ExcelJS = (await import('exceljs')).default;
  const workbook = new ExcelJS.Workbook();
  const buffer = await file.arrayBuffer();
  await workbook.xlsx.load(buffer);

  const worksheet = workbook.worksheets[0];
  if (!worksheet) {
    throw new Error('Workbook Excel tidak memiliki worksheet.');
  }

  const rows = [];
  worksheet.eachRow({ includeEmpty: false }, (row) => {
    const vals = [];
    row.eachCell({ includeEmpty: true }, (cell, colIdx) => {
      let val = cell.value;
      if (val && typeof val === 'object') {
        if (val.result !== undefined) val = val.result;
        else if (Array.isArray(val.richText)) val = val.richText.map((t) => t.text).join('');
        else if (val.text !== undefined) val = val.text;
        else if (val instanceof Date) val = normalizeIsoDate(val);
      }
      vals[colIdx - 1] = cleanCellText(val);
    });
    if (vals.some(Boolean)) rows.push(vals);
  });

  return {
    sheetName: worksheet.name || 'Sheet1',
    totalRows: rows.length,
    previewRows: rows.slice(0, MAX_PREVIEW_ROWS)
  };
}
