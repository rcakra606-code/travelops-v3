const MONTH_INDEX_MAP = {
  jan: 0,
  januari: 0,
  january: 0,
  feb: 1,
  februari: 1,
  february: 1,
  mar: 2,
  maret: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  mei: 4,
  jun: 5,
  juni: 5,
  june: 5,
  jul: 6,
  juli: 6,
  july: 6,
  aug: 7,
  agu: 7,
  agt: 7,
  agustus: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  okt: 9,
  oktober: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  des: 11,
  desember: 11,
  december: 11
};

const SHORT_MONTHS_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

function buildValidatedUtcDate(year, monthIdx, day) {
  if (!Number.isInteger(year) || !Number.isInteger(monthIdx) || !Number.isInteger(day)) return null;
  if (year < 1900 || year > 2200 || monthIdx < 0 || monthIdx > 11 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(year, monthIdx, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== monthIdx ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

function formatUtcIso(dt) {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Normalizes any supported date value (ISO, DD/MM/YYYY, DD MMM YYYY, Excel serial, Date)
 * into a canonical "YYYY-MM-DD" string, or "" if empty/unparseable.
 */
export function normalizeDateToIso(raw) {
  if (raw === null || raw === undefined || raw === '') return '';

  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return '';
    return formatUtcIso(new Date(Date.UTC(raw.getFullYear(), raw.getMonth(), raw.getDate())));
  }

  if (typeof raw === 'number' && Number.isFinite(raw)) {
    if (raw > 20000 && raw < 100000) {
      const excelEpoch = Date.UTC(1899, 11, 30);
      return formatUtcIso(new Date(excelEpoch + Math.floor(raw) * 86_400_000));
    }
    if (raw > 1e11) {
      const dt = new Date(raw);
      return Number.isNaN(dt.getTime()) ? '' : formatUtcIso(dt);
    }
    return '';
  }

  const trimmed = String(raw).trim();
  if (!trimmed || trimmed === '-' || trimmed === 'TBA') return '';

  // 1. ISO date or timestamp: 2026-12-05 or 2026-12-05T10:20:00Z
  const isoMatch = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/);
  if (isoMatch) {
    const dt = buildValidatedUtcDate(
      parseInt(isoMatch[1], 10),
      parseInt(isoMatch[2], 10) - 1,
      parseInt(isoMatch[3], 10)
    );
    if (dt) return formatUtcIso(dt);
  }

  // 2. Day-first numeric: 05/12/2026, 5-1-2027, 05.12.26 (with MM/DD fallback when middle > 12)
  const dmyNumMatch = trimmed.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/);
  if (dmyNumMatch) {
    let first = parseInt(dmyNumMatch[1], 10);
    let second = parseInt(dmyNumMatch[2], 10);
    let year = parseInt(dmyNumMatch[3], 10);
    if (dmyNumMatch[3].length === 2) year += 2000;
    if (second > 12 && first <= 12) {
      [first, second] = [second, first];
    }
    const dt = buildValidatedUtcDate(year, second - 1, first);
    if (dt) return formatUtcIso(dt);
  }

  // 3. Day MonthName Year: "05 Dec 2026", "5 Agu 2026", "25NOV26", "05-Dec-2026"
  const dmyWordMatch = trimmed.match(/^(\d{1,2})[\s.-]*([A-Za-z]+)[\s.,-]*(\d{2}|\d{4})$/);
  if (dmyWordMatch) {
    const monthIdx = MONTH_INDEX_MAP[dmyWordMatch[2].toLowerCase()];
    if (monthIdx !== undefined) {
      let year = parseInt(dmyWordMatch[3], 10);
      if (dmyWordMatch[3].length === 2) year += 2000;
      const dt = buildValidatedUtcDate(year, monthIdx, parseInt(dmyWordMatch[1], 10));
      if (dt) return formatUtcIso(dt);
    }
  }

  // 4. MonthName Day Year: "Dec 05, 2026"
  const mdyWordMatch = trimmed.match(/^([A-Za-z]+)[\s.-]+(\d{1,2})[\s,.-]+(\d{2}|\d{4})$/);
  if (mdyWordMatch) {
    const monthIdx = MONTH_INDEX_MAP[mdyWordMatch[1].toLowerCase()];
    if (monthIdx !== undefined) {
      let year = parseInt(mdyWordMatch[3], 10);
      if (mdyWordMatch[3].length === 2) year += 2000;
      const dt = buildValidatedUtcDate(year, monthIdx, parseInt(mdyWordMatch[2], 10));
      if (dt) return formatUtcIso(dt);
    }
  }

  return '';
}

/**
 * Parses a date or year-month value into UTC epoch milliseconds for chronological sorting.
 * Returns null for empty or invalid values.
 */
export function parseDateSortTimestamp(raw) {
  const iso = normalizeDateToIso(raw);
  if (iso) {
    const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
    return Date.UTC(y, m - 1, d);
  }

  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    const ymMatch = trimmed.match(/^(\d{4})[-/.](\d{1,2})$/);
    if (ymMatch) {
      const dt = buildValidatedUtcDate(parseInt(ymMatch[1], 10), parseInt(ymMatch[2], 10) - 1, 1);
      if (dt) return dt.getTime();
    }
    if (trimmed.length >= 6 && !/^\d+$/.test(trimmed)) {
      const parsedMs = Date.parse(trimmed);
      if (Number.isFinite(parsedMs)) return parsedMs;
    }
  }

  return null;
}

/**
 * Compares two date values chronologically by Year, Month, and Day.
 * Missing/invalid dates always sort after valid dates regardless of direction.
 */
export function compareDateValues(aRaw, bRaw, direction = 'asc') {
  const aTs = parseDateSortTimestamp(aRaw);
  const bTs = parseDateSortTimestamp(bRaw);

  if (aTs === null && bTs === null) return 0;
  if (aTs === null) return 1;
  if (bTs === null) return -1;

  return direction === 'asc' ? aTs - bTs : bTs - aTs;
}

/**
 * Formats an ISO or flexible date string cleanly as "05 Dec 2026" (day, month, year).
 */
export function formatDateShortLabel(raw) {
  const iso = normalizeDateToIso(raw);
  if (!iso) return raw ? String(raw) : '-';
  const [y, m, d] = iso.split('-').map((n) => parseInt(n, 10));
  return `${String(d).padStart(2, '0')} ${SHORT_MONTHS_EN[m - 1]} ${y}`;
}

/**
 * Builds searchable date strings ("2026-12-05", "05 Dec 2026", "05/12/2026", etc.)
 * so typing either ISO, month name, or DD/MM/YYYY matches consistently.
 */
export function getSearchableDateStrings(raw) {
  const str = String(raw || '').trim();
  const iso = normalizeDateToIso(raw);
  if (!iso) return str ? [str.toLowerCase()] : [];
  const [y, m, d] = iso.split('-');
  const mIdx = parseInt(m, 10) - 1;
  const label = `${d} ${SHORT_MONTHS_EN[mIdx]} ${y}`;
  const labelNoPad = `${parseInt(d, 10)} ${SHORT_MONTHS_EN[mIdx]} ${y}`;
  return [
    iso,
    label.toLowerCase(),
    labelNoPad.toLowerCase(),
    `${d}/${m}/${y}`,
    `${d}-${m}-${y}`,
    str.toLowerCase()
  ];
}

/**
 * Checks whether a tour record matches the Travel Dates filter ({ exactDate, query, includeOngoing }).
 */
export function matchesTourDateFilter(tour, dateFilter = {}) {
  const exactDate = normalizeDateToIso(dateFilter?.exactDate);
  const query = String(dateFilter?.query || '').trim().toLowerCase();
  const includeOngoing = Boolean(dateFilter?.includeOngoing);

  if (!exactDate && !query) return true;

  const depIso = normalizeDateToIso(tour?.departureDate);
  const retIso = normalizeDateToIso(tour?.returnDate);

  const matchesExactIso = (targetIso) => {
    if (!depIso) return false;
    if (depIso === targetIso) return true;
    if (includeOngoing && retIso && depIso <= targetIso && targetIso <= retIso) {
      return true;
    }
    return false;
  };

  if (exactDate && !matchesExactIso(exactDate)) {
    return false;
  }

  if (query) {
    const queryExactIso = normalizeDateToIso(query);
    if (queryExactIso && matchesExactIso(queryExactIso)) {
      return true;
    }
    const candidates = [
      ...getSearchableDateStrings(tour?.departureDate),
      ...(includeOngoing ? getSearchableDateStrings(tour?.returnDate) : [])
    ];
    return candidates.some((c) => c.includes(query));
  }

  return true;
}

/**
 * Returns unique departure dates sorted strictly chronologically by Year, Month, and Day.
 */
export function buildSortedTravelDateOptions(tours = [], direction = 'asc') {
  const map = new Map();
  (Array.isArray(tours) ? tours : []).forEach((t) => {
    const iso = normalizeDateToIso(t?.departureDate);
    if (!iso) return;
    if (!map.has(iso)) {
      map.set(iso, {
        iso,
        label: formatDateShortLabel(iso),
        count: 0,
        pax: 0
      });
    }
    const entry = map.get(iso);
    entry.count += 1;
    entry.pax += Number(t?.paxCount || 0) || 1;
  });

  return Array.from(map.values()).sort((a, b) => compareDateValues(a.iso, b.iso, direction));
}
