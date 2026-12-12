/**
 * Pure domain & PDF/WhatsApp builders for the Cruise Brochure Builder module.
 * Shares currency, numeric, and date formatting DNA with Flight Booking Confirmation
 * so brochures maintain cohesive Dwidayatour branding in both Indonesian ('id') and English ('en').
 */

import {
  normalizeFlightLanguage,
  addDaysToIsoDate,
  formatDateShort,
  formatDateWithDay,
  formatDateDDMMMYY,
  formatNumberWithCommas,
  parseAmountNumber,
  normalizeTimeHHMM
} from './flightBookingHelpers.js';
import { normalizeDateToIso } from './dateHelpers.js';
import { SEED_CRUISE_GUIDES } from './cruiseSalesGuideData.js';

export const CRUISE_CURRENCY_OPTIONS = ['IDR', 'SGD', 'USD', 'EUR', 'AUD', 'MYR', 'JPY', 'GBP'];

export const DEFAULT_CRUISE_INCLUSIONS = {
  id: [
    'Akomodasi kabin sesuai pilihan tipe & kategori kapal pesiar (housekeeping harian)',
    'Makan pagi, siang, dan malam di restoran utama (Main Dining Room) & Buffet inklusif',
    'Pertunjukan hiburan panggung, kolam renang, deck aktivitas, dan fasilitas standar kapal'
  ],
  en: [
    'Cruise stateroom accommodation per selected category with daily housekeeping service',
    'Full-board dining (breakfast, lunch, dinner) at Main Dining Room & inclusive buffet',
    'World-class theater shows, pool deck, fitness facilities, and onboard entertainment'
  ]
};

export const DEFAULT_CRUISE_EXCLUSIONS = {
  id: [
    'Tiket pesawat menuju pelabuhan keberangkatan, transfer pelabuhan & akomodasi hotel darat',
    'Layanan khusus kapal: Specialty Dining berbayar, paket Wi-Fi, minuman beralkohol, spa & laundry',
    'Shore Excursions (tur darat opsional), visa perjalanan, serta asuransi perjalanan pribadi'
  ],
  en: [
    'Flights to/from embarkation port, airport-seaport transfers, and pre/post-cruise hotels',
    'Specialty restaurants, onboard Wi-Fi packages, alcoholic beverages, spa & laundry',
    'Optional shore excursions at ports of call, travel visas, and personal travel insurance'
  ]
};

export const DEFAULT_CRUISE_PASSPORT_CLAUSE = {
  id: 'Setiap tamu wajib memastikan masa berlaku paspor minimal 6 bulan terhitung dari tanggal berakhirnya pelayaran serta memiliki visa yang sesuai (multiple-entry bila rute singgah negara terpisah) mengikuti ketentuan imigrasi pelabuhan singgah.',
  en: 'All guests must hold a passport valid for at least 6 months beyond the cruise disembarkation date and obtain all required visas (including multiple-entry visas if re-entering a country) in compliance with port immigration regulations.'
};

export function getCruiseDefaultInclusions(language = 'id') {
  return [...DEFAULT_CRUISE_INCLUSIONS[normalizeFlightLanguage(language)]];
}

export function getCruiseDefaultExclusions(language = 'id') {
  return [...DEFAULT_CRUISE_EXCLUSIONS[normalizeFlightLanguage(language)]];
}

export function getCruisePassportClause(language = 'id') {
  return DEFAULT_CRUISE_PASSPORT_CLAUSE[normalizeFlightLanguage(language)];
}

export function createEmptyItineraryDay(dayNumber = 1) {
  return {
    dayNumber,
    date: '',
    portName: '',
    arriveTime: '',
    departTime: '',
    isAtSea: false,
    notes: ''
  };
}

export function createEmptyCabinTier() {
  return {
    categoryName: '',
    occupancyNote: 'Twin Sharing / Pax',
    promoPrice: '',
    normalPrice: '',
    remarks: ''
  };
}

export const SAMPLE_CRUISE_PROMO_DEMO = `SPECIAL OFFER: 4D3N SINGAPORE - PENANG - MELAKA CRUISE
Royal Caribbean International - Ovation of the Seas
Sailing: 18 Dec 2026 - 21 Dec 2026 (From Singapore MBCCS)
Book before 30 Nov 2026

Highlights:
- North Star observation capsule & RipCord by iFLY skydiving simulator
- FlowRider surf simulator & SeaPlex indoor sports arena
- Kids Sail Free & Bonus Onboard Credit promo

Itinerary:
Day 1: Singapore - Depart 16:30 (Check-in & Embarkation)
Day 2: Penang, Malaysia - Arrive 14:30 - Depart 23:00
Day 3: At Sea - Full Day Cruising
Day 4: Singapore - Arrive 07:00 (Disembarkation)

Cabins (Twin Sharing / Pax):
- Interior Stateroom: IDR 6,900,000 (Normal IDR 8,500,000)
- Oceanview Stateroom: IDR 8,200,000 (Normal IDR 9,900,000)
- Balcony Stateroom: IDR 10,450,000 (Normal IDR 12,800,000)
- Junior Suite: IDR 17,900,000
Port Charges: IDR 1,850,000 / pax (Excluded)
Gratuity: USD 18 / pax / night (Excluded)`;

/**
 * Normalizes and enriches itinerary days with computed Day 1..N numbering,
 * auto-filled calendar dates from `departureDate`, and formatted dates.
 */
export function computeEnrichedItinerary(rawItinerary = [], departureDate = '', language = 'id') {
  const lang = normalizeFlightLanguage(language);
  const depIso = normalizeDateToIso(departureDate);
  const items = Array.isArray(rawItinerary) ? rawItinerary : [];

  return items.map((item, idx) => {
    const dayNum = Number.isFinite(Number(item?.dayNumber)) && Number(item.dayNumber) > 0
      ? parseInt(item.dayNumber, 10)
      : idx + 1;
    const explicitIso = normalizeDateToIso(item?.date);
    const computedDate = explicitIso || (depIso ? addDaysToIsoDate(depIso, idx) : '');
    const isAtSea = Boolean(item?.isAtSea);
    const arriveTime = normalizeTimeHHMM(item?.arriveTime);
    const departTime = normalizeTimeHHMM(item?.departTime);
    const portLabel =
      String(item?.portName || '').trim() ||
      (isAtSea ? (lang === 'en' ? 'Cruising at Sea' : 'Berlayar di Laut (At Sea)') : '-');

    return {
      ...createEmptyItineraryDay(dayNum),
      ...item,
      dayNumber: dayNum,
      date: computedDate,
      dateFormatted: computedDate ? formatDateWithDay(computedDate, lang) : '',
      dateShort: computedDate ? formatDateShort(computedDate, lang) : '',
      portLabel,
      arriveTime,
      departTime,
      isAtSea,
      notes: String(item?.notes || '').trim()
    };
  });
}

/**
 * Computes cruise duration ("4D / 3N"), formatted sailing window, and lowest starting price.
 */
export function computeCruiseOfferSummary(form = {}) {
  const lang = normalizeFlightLanguage(form.language);
  const depIso = normalizeDateToIso(form.departureDate);
  const retIso = normalizeDateToIso(form.returnDate);
  const itineraryCount = Array.isArray(form.itinerary) ? form.itinerary.length : 0;

  let nights = 0;
  let days = 0;
  if (depIso && retIso) {
    const depDt = new Date(`${depIso}T00:00:00Z`);
    const retDt = new Date(`${retIso}T00:00:00Z`);
    const diff = Math.round((retDt - depDt) / 86_400_000);
    if (diff >= 0) {
      nights = diff;
      days = diff + 1;
    }
  } else if (itineraryCount > 1) {
    days = itineraryCount;
    nights = itineraryCount - 1;
  }

  const durationLabel =
    days > 0
      ? lang === 'en'
        ? `${days} Days / ${nights} Nights`
        : `${days} Hari / ${nights} Malam`
      : '';

  const sailingDatesLabel =
    depIso && retIso
      ? `${formatDateShort(depIso, lang)} – ${formatDateShort(retIso, lang)}`
      : depIso
        ? formatDateShort(depIso, lang)
        : lang === 'en'
          ? 'Dates TBA'
          : 'Tanggal TBA';

  const cabins = Array.isArray(form.cabins) ? form.cabins : [];
  let minPriceNum = null;
  cabins.forEach((c) => {
    const num = parseAmountNumber(c?.promoPrice);
    if (num > 0 && (minPriceNum === null || num < minPriceNum)) {
      minPriceNum = num;
    }
  });

  const currency = form.currency || 'IDR';
  const startingPriceText =
    minPriceNum !== null
      ? `${currency} ${formatNumberWithCommas(minPriceNum)}`
      : `${currency} ...............`;

  return {
    nights,
    days,
    durationLabel,
    sailingDatesLabel,
    minPriceNum,
    startingPriceText
  };
}

export function buildCruiseBookingDeadlineText(form = {}) {
  const isEn = normalizeFlightLanguage(form.language) === 'en';
  const datePart = form.bookingDeadline ? formatDateDDMMMYY(normalizeDateToIso(form.bookingDeadline)) : 'DDMMMYY';
  const timePart = form.bookingDeadlineTime ? normalizeTimeHHMM(form.bookingDeadlineTime) : '17:00';
  const tz = form.bookingDeadlineTz || 'WIB';
  return isEn
    ? `Promo validity / booking confirmation deadline before ${datePart} at ${timePart} ${tz}`
    : `Masa berlaku promo / batas konfirmasi booking sebelum tanggal ${datePart} Jam ${timePart} ${tz}`;
}

export function buildCruisePortTaxText(form = {}) {
  const isEn = normalizeFlightLanguage(form.language) === 'en';
  const currency = form.currency || 'IDR';
  const amount = formatNumberWithCommas(form.portTaxAmount);
  if (form.portTaxIncluded) {
    return isEn
      ? 'Port Charges & Government Taxes: INCLUDED (All-In)'
      : 'Port Charges & Pajak Pelabuhan: SUDAH TERMASUK (All-In)';
  }
  if (amount) {
    return isEn
      ? `Port Charges & Taxes: Excluded (est. ${currency} ${amount} / pax)`
      : `Port Charges & Pajak Pelabuhan: Belum termasuk (est. ${currency} ${amount} / pax)`;
  }
  return isEn
    ? 'Port Charges & Taxes: Subject to confirmation / excluded unless stated All-In'
    : 'Port Charges & Pajak Pelabuhan: Belum termasuk (mengikuti tagihan resmi kapal)';
}

export function buildCruiseGratuityText(form = {}) {
  const isEn = normalizeFlightLanguage(form.language) === 'en';
  const note = String(form.gratuityNote || '').trim();
  if (form.gratuityIncluded) {
    return isEn
      ? `Service Charge / Gratuities: INCLUDED${note ? ` (${note})` : ''}`
      : `Gratuities / Service Charge (Tipping): SUDAH TERMASUK${note ? ` (${note})` : ''}`;
  }
  if (note) {
    return isEn
      ? `Service Charge / Gratuities: Excluded (${note}, payable onboard or pre-paid)`
      : `Gratuities / Service Charge (Tipping): Belum termasuk (${note}, dibayar saat pelayaran atau pre-paid)`;
  }
  return isEn
    ? 'Service Charge / Gratuities: Standard daily cruise rate applies per person per night'
    : 'Gratuities / Service Charge (Tipping): Mengikuti tarif standar harian per tamu per malam';
}

export function buildCruiseChangePolicyText(form = {}) {
  const isEn = normalizeFlightLanguage(form.language) === 'en';
  if (form.isNonChangeable) {
    return isEn
      ? 'Name / sailing date changes are not permitted after confirmation (Non-changeable promo fare)'
      : 'Perubahan nama / tanggal berlayar tidak diperkenankan setelah konfirmasi (Tarif promo non-changeable)';
  }
  return String(form.changePolicy || '').trim() ||
    (isEn
      ? 'Name or sailing changes are subject to cruise line amendment fees and fare differences'
      : 'Perubahan nama atau jadwal berlayar mengikuti ketentuan biaya perubahan & selisih harga pihak kapal');
}

export function buildCruiseRefundPolicyText(form = {}) {
  const isEn = normalizeFlightLanguage(form.language) === 'en';
  if (form.isNonRefundable) {
    return isEn
      ? 'Cancellation / Refund: Promo fare & deposit are non-refundable after confirmation'
      : 'Pembatalan / Refund: Tarif promo & deposit bersifat non-refundable setelah konfirmasi';
  }
  return String(form.refundPolicy || '').trim() ||
    (isEn
      ? 'Cancellation charges follow the official tiered cruise line cancellation schedule based on days prior to sailing'
      : 'Ketentuan pembatalan / refund mengikuti jadwal penalti berjenjang resmi dari pihak kapal pesiar');
}

/**
 * Deterministic fallback parser for raw pasted cruise promo flyers or WhatsApp offers.
 */
export function parseCruiseTextFallback(rawText = '', referenceDate = new Date(), language = 'id') {
  const lang = normalizeFlightLanguage(language);
  const refYear = referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
    ? referenceDate.getFullYear()
    : new Date().getFullYear();
  const resolveTokenWithRefYear = (tok) => {
    if (!tok) return '';
    const trimmed = String(tok).trim();
    if (/^\d{1,2}\s+[A-Za-z]{3,9}$/.test(trimmed)) {
      return normalizeDateToIso(`${trimmed} ${refYear}`);
    }
    return normalizeDateToIso(trimmed);
  };
  const text = String(rawText || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

  // Detect dominant fare currency (prioritizing IDR / cabin currency over USD/SGD gratuity notes)
  const currencySource = lines
    .filter((l) => !/gratuity|gratuities|tipping|service\s*charge/i.test(l))
    .join('\n') || text;
  const countMatches = (re) => (currencySource.match(re) || []).length;
  const currencyScores = [
    { code: 'IDR', score: countMatches(/\bIDR\b|\bRp\.?\s*\d/gi) },
    { code: 'SGD', score: countMatches(/\bSGD\b|S\$\s*\d/gi) },
    { code: 'USD', score: countMatches(/\bUSD\b|(?<!S)\$\s*\d/gi) },
    { code: 'EUR', score: countMatches(/\bEUR\b|€\s*\d/gi) }
  ].sort((a, b) => b.score - a.score);
  const currency = currencyScores[0].score > 0 ? currencyScores[0].code : 'IDR';

  // Match known cruise line & ship from 149-ship SEED_CRUISE_GUIDES catalog
  let cruiseLine = '';
  let shipName = '';
  const lowerAll = text.toLowerCase();
  for (const guide of SEED_CRUISE_GUIDES) {
    const ships = Array.isArray(guide.featuredShips) ? guide.featuredShips : [];
    for (const ship of ships) {
      const sName = typeof ship === 'string' ? ship : ship?.name || '';
      if (sName && lowerAll.includes(sName.toLowerCase())) {
        shipName = sName;
        cruiseLine = guide.brandName;
        break;
      }
    }
    if (shipName) break;
    const shortBrand = guide.brandName.split('/')[0].trim().toLowerCase();
    if (lowerAll.includes(guide.brandName.toLowerCase()) || (shortBrand.length > 4 && lowerAll.includes(shortBrand))) {
      cruiseLine = guide.brandName;
    }
  }

  // Extract sailing range like "18 Dec 2026 - 21 Dec 2026"
  let departureDate = '';
  let returnDate = '';
  let bookingDeadline = '';
  let departurePort = '';
  let brochureTitle = '';
  let promoBadge = '';
  const highlights = [];
  const itinerary = [];
  const cabins = [];
  let portTaxAmount = '';
  let portTaxIncluded = false;
  let gratuityNote = '';
  let gratuityIncluded = false;

  for (const line of lines) {
    if (!brochureTitle && (/cruise|sailing|\d+d\d*n|\d+\s*night/i.test(line)) && line.length <= 95) {
      brochureTitle = line.replace(/^(SPECIAL OFFER|PROMO|FLYER)\s*:\s*/i, '').trim();
    }
    if (!promoBadge && /\b(FLASH DEAL|EARLY BIRD|KIDS SAIL FREE|SPECIAL OFFER|ALL-IN)\b/i.test(line)) {
      const m = line.match(/\b(FLASH DEAL|EARLY BIRD|KIDS SAIL FREE|SPECIAL OFFER|ALL-IN PROMO)\b/i);
      if (m) promoBadge = m[1].toUpperCase();
    }

    // Sailing range line
    if (/sailing|keberangkatan|berlayar/i.test(line)) {
      const dateTokens = line.match(/\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,9}(?:\s+\d{2,4})?|\d{1,2}[/-]\d{1,2}[/-]\d{2,4}/g) || [];
      if (dateTokens[0] && !departureDate) departureDate = resolveTokenWithRefYear(dateTokens[0]);
      if (dateTokens[1] && !returnDate) returnDate = resolveTokenWithRefYear(dateTokens[1]);
      const fromMatch = line.match(/\(\s*(?:from|dari)\s+([^)]+)\)/i);
      if (fromMatch && !departurePort) departurePort = fromMatch[1].trim();
    }

    // Booking deadline
    if (/book(?:ing)?\s*before|batas\s*booking|valid\s*until/i.test(line)) {
      const dtTok = line.match(/\d{4}-\d{2}-\d{2}|\d{1,2}\s+[A-Za-z]{3,9}(?:\s+\d{2,4})?/);
      if (dtTok) bookingDeadline = resolveTokenWithRefYear(dtTok[0]);
    }

    // Day N itinerary lines: "Day 2: Penang, Malaysia - Arrive 14:30 - Depart 23:00"
    const dayMatch = line.match(/^(?:Day|Hari)\s*(\d+)\s*[:.-]\s*(.+)$/i);
    if (dayMatch) {
      const dayNumber = parseInt(dayMatch[1], 10);
      const body = dayMatch[2].trim();
      const isAtSea = /\b(at sea|high seas|cruising day|berlayar di laut|sea day)\b/i.test(body);
      const arrM = body.match(/(?:arrive|tiba|arr)\s*[:.]?\s*(\d{1,2}[:.]\d{2})/i);
      const depM = body.match(/(?:depart|berangkat|dep)\s*[:.]?\s*(\d{1,2}[:.]\d{2})/i);
      const noteM = body.match(/\(([^)]+)\)/);
      const cleanPort = body
        .split(/\s+-\s+(?:arrive|tiba|depart|berangkat)/i)[0]
        .replace(/\([^)]+\)/g, '')
        .replace(/\s*-\s*$/g, '')
        .trim();

      itinerary.push({
        dayNumber,
        date: '',
        portName: cleanPort || (isAtSea ? 'Cruising at Sea' : '-'),
        arriveTime: arrM ? normalizeTimeHHMM(arrM[1]) : '',
        departTime: depM ? normalizeTimeHHMM(depM[1]) : '',
        isAtSea,
        notes: noteM ? noteM[1].trim() : ''
      });
    }

    // Cabin pricing lines: "- Interior Stateroom: IDR 6,900,000 (Normal IDR 8,500,000)"
    if (/\b(interior|inside|oceanview|ocean view|sea view|balcony|verandah|suite|palace|villa|concierge)\b/i.test(line) && /\d{3,}/.test(line)) {
      const cleanedLine = line.replace(/^[-•*]\s*/, '');
      const parts = cleanedLine.split(':');
      const categoryName = parts[0]?.trim() || 'Cabin';
      const rightSide = parts.slice(1).join(':') || cleanedLine;
      const prices = rightSide.match(/(?:IDR|Rp|SGD|S\$|USD|\$|EUR)?\s*([\d.,]{3,})/gi) || [];
      const normalM = rightSide.match(/normal\s*(?:IDR|Rp|SGD|USD|\$|EUR)?\s*([\d.,]{3,})/i);
      const promoNum = prices[0] ? String(parseAmountNumber(prices[0]) || '') : '';
      const normalNum = normalM ? String(parseAmountNumber(normalM[1]) || '') : '';
      if (promoNum) {
        cabins.push({
          categoryName,
          occupancyNote: /quad/i.test(cleanedLine) ? 'Quad Sharing / Pax' : 'Twin Sharing / Pax',
          promoPrice: promoNum,
          normalPrice: normalNum,
          remarks: /gty|guarantee/i.test(cleanedLine) ? 'Guarantee Cabin (GTY)' : ''
        });
      }
    }

    // Port charges & Gratuities lines
    if (/port\s*(?:charge|tax)/i.test(line)) {
      const amtM = line.match(/([\d.,]{4,})/);
      if (amtM && !portTaxAmount) portTaxAmount = String(parseAmountNumber(amtM[1]) || '');
      if (
        /(?:included|all[- ]in|termasuk)/i.test(line) &&
        !/(?:excluded|belum|not\s+included|tidak\s+termasuk)/i.test(line)
      ) {
        portTaxIncluded = true;
      }
    }
    if (/gratuity|gratuities|tipping|service\s*charge/i.test(line)) {
      const rateM = line.match(/(?:USD|SGD|IDR|EUR)\s*[\d.,]+(?:\s*\/\s*(?:pax|orang))?(?:\s*\/\s*(?:night|malam))?/i);
      if (rateM) gratuityNote = rateM[0].trim();
      if (
        /(?:included|all[- ]in|termasuk)/i.test(line) &&
        !/(?:excluded|belum|not\s+included|tidak\s+termasuk)/i.test(line)
      ) {
        gratuityIncluded = true;
      }
    }

    // Highlights lines starting with "- " before Itinerary/Cabins
    if (/^[-•*]\s+/.test(line) && itinerary.length === 0 && cabins.length === 0 && !/port\s*charge|gratuity/i.test(line)) {
      highlights.push(line.replace(/^[-•*]\s+/, '').trim());
    }
  }

  return {
    brochureTitle: brochureTitle || (shipName ? `${shipName} Cruise Offer` : ''),
    promoBadge,
    cruiseLine,
    shipName,
    departureDate,
    returnDate,
    departurePort,
    arrivalPort: departurePort,
    currency,
    bookingDeadline,
    bookingDeadlineTime: '17:00',
    highlights: highlights.slice(0, 6),
    itinerary,
    cabins,
    portTaxIncluded,
    portTaxAmount,
    gratuityIncluded,
    gratuityNote,
    inclusions: [],
    exclusions: [],
    isNonChangeable: false,
    isNonRefundable: false,
    extraNotes: '',
    summary:
      itinerary.length > 0 || cabins.length > 0
        ? lang === 'en'
          ? `Cruise parser extracted ${itinerary.length} itinerary day(s) and ${cabins.length} cabin tier(s).`
          : `Parser Cruise mendeteksi ${itinerary.length} hari itinerary pelayaran dan ${cabins.length} kategori kabin.`
        : lang === 'en'
          ? 'No structured cruise itinerary or cabin rates found.'
          : 'Tidak ditemukan itinerary atau daftar harga kabin terstruktur.'
  };
}

const CRUISE_OUTPUT_COPY = {
  id: {
    waIntro:
      'Berikut penawaran paket pelayaran Cruise sesuai jadwal pilihan Anda. Jika sudah sesuai dan berminat mengamankan kabin, mohon reply dengan *BOOK CRUISE*',
    waTitle: '*PENAWARAN PAKET CRUISE (CRUISE BROCHURE OFFER)*',
    shipLabel: 'Kapal & Brand',
    routeLabel: 'Pelabuhan Keberangkatan',
    sailingLabel: 'Tanggal Berlayar',
    durationLabel: 'Durasi Pelayaran',
    highlightsTitle: '*Keunggulan & Daya Tarik:*',
    itineraryTitle: '*Jadwal Pelayaran (Day-by-Day Itinerary):*',
    dayPrefix: 'Hari',
    arriveWord: 'Tiba',
    departWord: 'Berangkat',
    atSeaBadge: 'Berlayar di Laut',
    cabinsTitle: '*Kategori Kabin & Harga Penawaran:*',
    startingFrom: (price) => `Harga Mulai Dari *${price} /Pax*`,
    normalRateLabel: 'Normal',
    inclusionsTitle: '*Sudah Termasuk:*',
    exclusionsTitle: '*Belum Termasuk:*',
    termsTitle: '*Ketentuan & Informasi Penting:*',
    emailSubject: (title, dates) =>
      `Penawaran Cruise Brochure: ${title || 'Cruise Package'}${dates ? ` (${dates})` : ''}`,
    pdfBannerTitle: 'PENAWARAN RESMI PAKET CRUISE',
    pdfBannerSubtitle: 'CRUISE BROCHURE & SAILING OFFER',
    pdfMetaLabels: ['CRUISE LINE & SHIP', 'SAILING DATES', 'EMBARKATION PORT'],
    pdfHighlightsTitle: 'SOROTAN UTAMA PELAYARAN (HIGHLIGHTS)',
    pdfCabinTitle: 'KATEGORI KABIN & HARGA PENAWARAN',
    pdfCabinHead: ['Tipe Kabin', 'Kapasitas', 'Harga Promo (/Pax)', 'Harga Normal', 'Catatan'],
    pdfPortTaxTitle: 'Port Charges & Gratuities',
    pdfItineraryTitle: 'JADWAL PELAYARAN HARIAN (PORT ITINERARY)',
    pdfItinHead: ['Hari', 'Tanggal', 'Pelabuhan / Aktivitas', 'Tiba', 'Brkt', 'Catatan'],
    pdfInclExclTitle: 'FASILITAS TERMASUK & TIDAK TERMASUK',
    pdfInclHead: 'SUDAH TERMASUK (INCLUSIONS)',
    pdfExclHead: 'BELUM TERMASUK (EXCLUSIONS)',
    pdfTermsTitle: 'KETENTUAN & SYARAT PELAYARAN',
    pdfFooter: 'Brosur penawaran resmi diterbitkan melalui TravelOps Cruise Brochure Builder.'
  },
  en: {
    waIntro:
      'Please find the curated Cruise Package Offer tailored for your upcoming voyage below. Reply *BOOK CRUISE* to lock in cabin availability and current promo rates.',
    waTitle: '*CRUISE BROCHURE & SAILING OFFER*',
    shipLabel: 'Cruise Line & Ship',
    routeLabel: 'Embarkation Port',
    sailingLabel: 'Sailing Dates',
    durationLabel: 'Voyage Duration',
    highlightsTitle: '*Voyage Highlights:*',
    itineraryTitle: '*Day-by-Day Sailing Itinerary:*',
    dayPrefix: 'Day',
    arriveWord: 'Arrive',
    departWord: 'Depart',
    atSeaBadge: 'Cruising at Sea',
    cabinsTitle: '*Cabin Categories & Offer Rates:*',
    startingFrom: (price) => `Fares Starting From *${price} /Pax*`,
    normalRateLabel: 'Published',
    inclusionsTitle: '*Package Inclusions:*',
    exclusionsTitle: '*Package Exclusions:*',
    termsTitle: '*Terms & Conditions:*',
    emailSubject: (title, dates) =>
      `Cruise Brochure Offer: ${title || 'Cruise Package'}${dates ? ` (${dates})` : ''}`,
    pdfBannerTitle: 'OFFICIAL CRUISE BROCHURE & OFFER',
    pdfBannerSubtitle: 'CURATED SAILING ITINERARY & CABIN RATE SHEET',
    pdfMetaLabels: ['CRUISE LINE & SHIP', 'SAILING DATES', 'EMBARKATION PORT'],
    pdfHighlightsTitle: 'KEY VOYAGE HIGHLIGHTS',
    pdfCabinTitle: 'CABIN CATEGORIES & PROMO RATES',
    pdfCabinHead: ['Cabin Category', 'Basis', 'Offer Rate (/Pax)', 'Published Rate', 'Notes'],
    pdfPortTaxTitle: 'Port Charges & Gratuities',
    pdfItineraryTitle: 'DAY-BY-DAY PORT ITINERARY',
    pdfItinHead: ['Day', 'Date', 'Port of Call / Activity', 'Arr', 'Dep', 'Notes'],
    pdfInclExclTitle: 'WHAT IS INCLUDED & EXCLUDED',
    pdfInclHead: 'PACKAGE INCLUSIONS',
    pdfExclHead: 'PACKAGE EXCLUSIONS',
    pdfTermsTitle: 'TERMS, VALIDITY & IMMIGRATION NOTES',
    pdfFooter: 'Official Cruise Brochure generated via TravelOps Cruise Brochure Builder.'
  }
};

export function getResolvedCruiseInclusions(form = {}) {
  const lang = normalizeFlightLanguage(form.language);
  const custom = Array.isArray(form.inclusions)
    ? form.inclusions.map((x) => String(x || '').trim()).filter(Boolean)
    : [];
  return custom.length > 0 ? custom : getCruiseDefaultInclusions(lang);
}

export function getResolvedCruiseExclusions(form = {}) {
  const lang = normalizeFlightLanguage(form.language);
  const custom = Array.isArray(form.exclusions)
    ? form.exclusions.map((x) => String(x || '').trim()).filter(Boolean)
    : [];
  return custom.length > 0 ? custom : getCruiseDefaultExclusions(lang);
}

/**
 * Builds ready-to-send WhatsApp Cruise Brochure Offer text.
 */
export function buildCruiseOfferWhatsAppText(form = {}) {
  const lang = normalizeFlightLanguage(form.language);
  const copy = CRUISE_OUTPUT_COPY[lang];
  const summary = computeCruiseOfferSummary(form);
  const enrichedItinerary = computeEnrichedItinerary(form.itinerary, form.departureDate, lang);
  const currency = form.currency || 'IDR';

  const shipSummary = [form.cruiseLine, form.shipName].filter(Boolean).join(' — ') || '-';
  const portSummary =
    form.departurePort && form.arrivalPort && form.arrivalPort !== form.departurePort
      ? `${form.departurePort} → ${form.arrivalPort}`
      : form.departurePort || '-';

  const lines = [];
  lines.push(copy.waIntro);
  lines.push('');
  lines.push(copy.waTitle);
  lines.push('================================');
  if (form.promoBadge) {
    lines.push(`🔥 *${String(form.promoBadge).trim().toUpperCase()}*`);
  }
  lines.push(`*${String(form.brochureTitle || (lang === 'en' ? 'Cruise Package Offer' : 'Paket Penawaran Cruise')).trim()}*`);
  lines.push(`• ${copy.shipLabel} : ${shipSummary}`);
  lines.push(`• ${copy.sailingLabel} : ${summary.sailingDatesLabel}${summary.durationLabel ? ` (${summary.durationLabel})` : ''}`);
  lines.push(`• ${copy.routeLabel} : ${portSummary}`);
  if (summary.minPriceNum !== null) {
    lines.push(`• ${copy.startingFrom(summary.startingPriceText)}`);
  }
  lines.push('');

  const highlights = (Array.isArray(form.highlights) ? form.highlights : [])
    .map((h) => String(h || '').trim())
    .filter(Boolean);
  if (highlights.length > 0) {
    lines.push(copy.highlightsTitle);
    highlights.forEach((h) => lines.push(`✓ ${h}`));
    lines.push('');
  }

  lines.push(copy.itineraryTitle);
  if (enrichedItinerary.length === 0) {
    lines.push('-');
  } else {
    enrichedItinerary.forEach((day) => {
      const timeParts = [];
      if (day.arriveTime) timeParts.push(`${copy.arriveWord} ${day.arriveTime}`);
      if (day.departTime) timeParts.push(`${copy.departWord} ${day.departTime}`);
      const timeStr = day.isAtSea
        ? copy.atSeaBadge
        : timeParts.join(' · ');
      const dateSuffix = day.dateShort ? ` (${day.dateShort})` : '';
      const noteSuffix = day.notes ? ` — ${day.notes}` : '';
      lines.push(
        `${copy.dayPrefix} ${day.dayNumber}${dateSuffix}: *${day.portLabel}*${timeStr ? ` | ${timeStr}` : ''}${noteSuffix}`
      );
    });
  }
  lines.push('');

  lines.push(copy.cabinsTitle);
  const activeCabins = (Array.isArray(form.cabins) ? form.cabins : []).filter(
    (c) => String(c?.categoryName || '').trim() || parseAmountNumber(c?.promoPrice) > 0
  );
  if (activeCabins.length === 0) {
    lines.push(`• Interior / Oceanview / Balcony : ${currency} ............... /Pax`);
  } else {
    activeCabins.forEach((c) => {
      const promoFmt = formatNumberWithCommas(c.promoPrice);
      const normalFmt = formatNumberWithCommas(c.normalPrice);
      const priceText = promoFmt ? `${currency} ${promoFmt}` : `${currency} ...............`;
      const occ = c.occupancyNote ? ` (${c.occupancyNote})` : '';
      const normalNote = normalFmt ? ` [${copy.normalRateLabel}: ${currency} ${normalFmt}]` : '';
      const remarksNote = c.remarks ? ` — ${c.remarks}` : '';
      lines.push(`• *${c.categoryName || 'Cabin'}*${occ}: *${priceText}* /Pax${normalNote}${remarksNote}`);
    });
  }
  lines.push(`  ◦ ${buildCruisePortTaxText(form)}`);
  lines.push(`  ◦ ${buildCruiseGratuityText(form)}`);
  lines.push('');

  lines.push(copy.inclusionsTitle);
  getResolvedCruiseInclusions(form).forEach((item) => lines.push(`• ${item}`));
  lines.push('');

  lines.push(copy.exclusionsTitle);
  getResolvedCruiseExclusions(form).forEach((item) => lines.push(`• ${item}`));
  lines.push('');

  lines.push(copy.termsTitle);
  lines.push(`1. ${buildCruiseBookingDeadlineText(form)}`);
  lines.push(`2. ${buildCruiseChangePolicyText(form)}`);
  lines.push(`3. ${buildCruiseRefundPolicyText(form)}`);
  lines.push(`4. ${getCruisePassportClause(lang)}`);
  if (String(form.extraNotes || '').trim()) {
    lines.push(`5. ${String(form.extraNotes).trim()}`);
  }

  return lines.join('\n');
}

export function buildCruiseOfferEmailDraft(form = {}) {
  const lang = normalizeFlightLanguage(form.language);
  const copy = CRUISE_OUTPUT_COPY[lang];
  const summary = computeCruiseOfferSummary(form);
  const subject = copy.emailSubject(form.brochureTitle || form.shipName, summary.sailingDatesLabel);
  const body = buildCruiseOfferWhatsAppText(form).replace(/\*/g, '');
  const to = String(form.customerEmail || '').trim();
  const mailtoUrl = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { subject, body, mailtoUrl };
}

export function buildCruisePdfFilename(form = {}) {
  const baseTitle = form.shipName || form.brochureTitle || form.cruiseLine || 'Cruise_Offer';
  const safeBase = String(baseTitle).replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32);
  const depIso = normalizeDateToIso(form.departureDate);
  return depIso
    ? `Cruise_Brochure_${safeBase}_${depIso}.pdf`
    : `Cruise_Brochure_${safeBase || 'Offer'}.pdf`;
}

/**
 * Generates an official A4 PDF Cruise Offer Brochure following the Flight Offer PDF schema
 * (Dwidayatour navy header banner, metadata box, cabin pricing table, itinerary table, inclusions/exclusions, terms).
 */
async function buildCruiseBrochureJsPdfDoc(form = {}) {
  const [{ jsPDF }, autoTableModule] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable')
  ]);
  const autoTable = autoTableModule.default || autoTableModule;

  const lang = normalizeFlightLanguage(form.language);
  const copy = CRUISE_OUTPUT_COPY[lang];
  const summary = computeCruiseOfferSummary(form);
  const enrichedItinerary = computeEnrichedItinerary(form.itinerary, form.departureDate, lang);
  const currency = form.currency || 'IDR';

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const shipSummary = [form.cruiseLine, form.shipName].filter(Boolean).join(' — ') || '-';
  const portSummary =
    form.departurePort && form.arrivalPort && form.arrivalPort !== form.departurePort
      ? `${form.departurePort} → ${form.arrivalPort}`
      : form.departurePort || '-';

  // Top Header Bar (Matching Flight Offer Schema)
  doc.setFillColor(11, 19, 41);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.text(copy.pdfBannerTitle, margin, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(186, 230, 253);
  doc.text(
    String(form.brochureTitle || copy.pdfBannerSubtitle).slice(0, 74),
    margin,
    17.5
  );

  if (form.promoBadge) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(253, 224, 71);
    doc.text(String(form.promoBadge).toUpperCase().slice(0, 36), margin, 23.5);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(String(form.branchName || 'Dwidayatour'), pageWidth - margin, 11.5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    form.staffName ? `Consultant: ${form.staffName}` : 'making travel easy',
    pageWidth - margin,
    17.5,
    { align: 'right' }
  );
  if (summary.minPriceNum !== null) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(110, 231, 183);
    doc.text(
      `${lang === 'en' ? 'From' : 'Mulai'} ${summary.startingPriceText} /Pax`,
      pageWidth - margin,
      23.5,
      { align: 'right' }
    );
  }

  let y = 34;

  // Cruise Summary Strip Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentWidth, 18, 2, 2, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  doc.text(copy.pdfMetaLabels[0], margin + 4, y + 5.5);
  doc.text(copy.pdfMetaLabels[1], margin + contentWidth * 0.4, y + 5.5);
  doc.text(copy.pdfMetaLabels[2], margin + contentWidth * 0.7, y + 5.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  doc.text(shipSummary.slice(0, 34), margin + 4, y + 11.5);
  doc.text(summary.sailingDatesLabel.slice(0, 28), margin + contentWidth * 0.4, y + 11.5);
  doc.text(portSummary.slice(0, 28), margin + contentWidth * 0.7, y + 11.5);

  if (summary.durationLabel) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(2, 132, 199);
    doc.text(summary.durationLabel, margin + contentWidth * 0.4, y + 16);
  }

  y += 23;

  // Highlights Strip
  const highlights = (Array.isArray(form.highlights) ? form.highlights : [])
    .map((h) => String(h || '').trim())
    .filter(Boolean);

  if (highlights.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text(copy.pdfHighlightsTitle, margin, y);
    y += 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(30, 41, 59);
    for (const hl of highlights) {
      const wrapped = doc.splitTextToSize(`• ${hl}`, contentWidth - 4);
      doc.text(wrapped, margin + 2, y);
      y += wrapped.length * 3.8 + 1;
    }
    y += 2;
  }

  // Cabin Categories & Offer Rates Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  doc.text(copy.pdfCabinTitle, margin, y);
  y += 2.5;

  const activeCabins = (Array.isArray(form.cabins) ? form.cabins : []).filter(
    (c) => String(c?.categoryName || '').trim() || parseAmountNumber(c?.promoPrice) > 0
  );
  const cabinRows = activeCabins.length > 0
    ? activeCabins.map((c) => {
        const promoFmt = formatNumberWithCommas(c.promoPrice);
        const normalFmt = formatNumberWithCommas(c.normalPrice);
        return [
          c.categoryName || '-',
          c.occupancyNote || 'Twin Sharing',
          promoFmt ? `${currency} ${promoFmt}` : `${currency} .........`,
          normalFmt ? `${currency} ${normalFmt}` : '-',
          c.remarks || '-'
        ];
      })
    : [['Interior / Balcony', 'Twin Sharing', `${currency} ...............`, '-', '-']];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [copy.pdfCabinHead],
    body: cabinRows,
    theme: 'grid',
    styles: { fontSize: 8.2, cellPadding: 2.2, textColor: [15, 23, 42] },
    headStyles: { fillColor: [16, 185, 129], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
    columnStyles: {
      2: { halign: 'right', fontStyle: 'bold' },
      3: { halign: 'right', textColor: [100, 116, 139] }
    }
  });

  y = doc.lastAutoTable.finalY + 3.5;

  // Port tax & Gratuity line under Cabin Pricing
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(51, 65, 85);
  doc.text(`• ${buildCruisePortTaxText(form)}`, margin + 1, y);
  y += 4;
  doc.text(`• ${buildCruiseGratuityText(form)}`, margin + 1, y);
  y += 6;

  // Day-by-Day Port Itinerary Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  doc.text(copy.pdfItineraryTitle, margin, y);
  y += 2.5;

  const itinRows = enrichedItinerary.length > 0
    ? enrichedItinerary.map((d) => [
        `${d.dayNumber}`,
        d.dateShort || '-',
        d.portLabel,
        d.isAtSea ? '-' : d.arriveTime || '-',
        d.isAtSea ? '-' : d.departTime || '-',
        d.notes || '-'
      ])
    : [['1', '-', '-', '-', '-', '-']];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [copy.pdfItinHead],
    body: itinRows,
    theme: 'grid',
    styles: { fontSize: 7.9, cellPadding: 2, textColor: [15, 23, 42], valign: 'middle' },
    headStyles: { fillColor: [2, 132, 199], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.9 },
    columnStyles: {
      0: { cellWidth: 11, halign: 'center', fontStyle: 'bold' },
      1: { cellWidth: 24 },
      2: { cellWidth: 46, fontStyle: 'bold' },
      3: { cellWidth: 15, halign: 'center' },
      4: { cellWidth: 15, halign: 'center' },
      5: { cellWidth: 'auto' }
    }
  });

  y = doc.lastAutoTable.finalY + 6;

  // Inclusions & Exclusions paired table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  doc.text(copy.pdfInclExclTitle, margin, y);
  y += 2.5;

  const inclText = getResolvedCruiseInclusions(form).map((i) => `✓ ${i}`).join('\n');
  const exclText = getResolvedCruiseExclusions(form).map((i) => `× ${i}`).join('\n');

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [[copy.pdfInclHead, copy.pdfExclHead]],
    body: [[inclText, exclText]],
    theme: 'grid',
    styles: { fontSize: 7.8, cellPadding: 3, textColor: [15, 23, 42], valign: 'top' },
    headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 7.8 },
    columnStyles: { 0: { cellWidth: contentWidth / 2 }, 1: { cellWidth: contentWidth / 2 } }
  });

  y = doc.lastAutoTable.finalY + 6;
  if (y > 250) {
    doc.addPage();
    y = 18;
  }

  // Terms & Conditions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.setTextColor(15, 23, 42);
  doc.text(copy.pdfTermsTitle, margin, y);
  y += 4;

  const terms = [
    `1. ${buildCruiseBookingDeadlineText(form)}`,
    `2. ${buildCruiseChangePolicyText(form)}`,
    `3. ${buildCruiseRefundPolicyText(form)}`,
    `4. ${getCruisePassportClause(lang)}`
  ];
  if (String(form.extraNotes || '').trim()) {
    terms.push(`5. ${String(form.extraNotes).trim()}`);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(30, 41, 59);
  for (const line of terms) {
    const wrapped = doc.splitTextToSize(line, contentWidth - 4);
    if (y + wrapped.length * 3.8 > 282) {
      doc.addPage();
      y = 18;
    }
    doc.text(wrapped, margin + 2, y);
    y += wrapped.length * 3.8 + 1.4;
  }

  // Footer across pages
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFontSize(7.4);
    doc.setTextColor(148, 163, 184);
    doc.text(copy.pdfFooter, margin, 290);
    doc.text(`${p}/${totalPages}`, pageWidth - margin, 290, { align: 'right' });
  }

  return { doc, fileName: buildCruisePdfFilename(form) };
}

export async function generateCruiseBrochurePdf(form = {}) {
  const { doc, fileName } = await buildCruiseBrochureJsPdfDoc(form);
  doc.save(fileName);
  return { fileName };
}

export async function printCruiseBrochurePdf(form = {}) {
  const { doc } = await buildCruiseBrochureJsPdfDoc(form);
  const blobUrl = doc.output('bloburl');
  const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (win) {
    return { method: 'tab' };
  }
  doc.autoPrint();
  window.print();
  return { method: 'window' };
}
