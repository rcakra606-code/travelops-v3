import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Ship,
  Anchor,
  Sparkles,
  UploadCloud,
  FileText,
  Image as ImageIcon,
  X,
  Plus,
  Trash2,
  DollarSign,
  ShieldCheck,
  Copy,
  Check,
  MessageCircle,
  Mail,
  Printer,
  FileDown,
  RotateCcw,
  Loader2,
  ClipboardPaste,
  Info,
  Languages,
  Star,
  Calendar
} from 'lucide-react';
import CruiseBrochurePreview from '../components/cruise/CruiseBrochurePreview';
import ConfirmModal from '../components/ConfirmModal';
import { supabase } from '../supabaseClient';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { normalizePhoneForWa } from '../utils/tourRegistrationPdf';
import { SEED_CRUISE_GUIDES } from '../utils/cruiseSalesGuideData';
import {
  normalizeFlightLanguage,
  formatNumberWithCommas,
  parseAmountNumber
} from '../utils/flightBookingHelpers';
import {
  CRUISE_CURRENCY_OPTIONS,
  SAMPLE_CRUISE_PROMO_DEMO,
  createEmptyItineraryDay,
  createEmptyCabinTier,
  computeEnrichedItinerary,
  computeCruiseOfferSummary,
  parseCruiseTextFallback,
  getCruiseDefaultInclusions,
  getCruiseDefaultExclusions,
  getCruisePassportClause,
  buildCruiseBookingDeadlineText,
  buildCruisePortTaxText,
  buildCruiseGratuityText,
  buildCruiseChangePolicyText,
  buildCruiseRefundPolicyText,
  buildCruiseOfferWhatsAppText,
  buildCruiseOfferEmailDraft,
  generateCruiseBrochurePdf,
  printCruiseBrochurePdf
} from '../utils/cruiseBrochureHelpers';

const STORAGE_KEY = 'travelops_cruise_brochure_form_v1';
const BRANCH_STORAGE_KEY = 'travelops_tour_reg_branch';
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

const CRUISE_FORM_COPY = {
  id: {
    pageTitle: 'Cruise Brochure Builder (AI Parser)',
    formatBadge: 'Flyer PDF · Screenshot · Teks Offer',
    subtitlePrefix: 'Tempel screenshot promo (',
    subtitleSuffix: '), unggah PDF brosur, atau paste teks penawaran — AI otomatis merapikan jadwal port harian, kategori kabin, port charges, serta mencetak Brosur PDF A4 & teks WA siap kirim.',
    languageLabel: 'Bahasa Output',
    btnReset: 'Reset',
    btnCopyWa: 'Salin Teks WA',
    btnCopiedWa: 'Tersalin',
    btnSendWa: 'Kirim WA',
    btnEmail: 'Email',
    btnPrint: 'Cetak',
    btnPrinting: 'Menyiapkan...',
    btnDownloadPdf: 'Download PDF',
    btnDownloadingPdf: 'Membuat PDF...',
    aiTitle: 'AI Auto-Parse Brosur & Penawaran Cruise (Screenshot / PDF / Teks)',
    aiSampleBtn: 'Isi Contoh Brosur',
    aiDropPrefix: 'Tempel Screenshot Brosur (Ctrl+V)',
    aiDropMid: ' atau klik / tarik file ',
    aiDropBold: 'PDF / PNG / JPG',
    aiDropSuffix: ' ke sini',
    aiFileImageReady: 'Screenshot / Gambar siap di-parse',
    aiFilePdfReady: 'File PDF brosur siap di-parse',
    aiRemoveFile: 'Hapus lampiran',
    aiTextLabel: 'Atau Paste Teks Flyer / Itinerary / Promo WhatsApp Cruise',
    aiTextPlaceholder: 'Tempel jadwal Day 1..N, harga kabin Interior/Balcony/Suite, atau teks promo kapal pesiar di sini...',
    aiHint: 'Bisa pakai teks saja, gambar/PDF saja, atau keduanya sekaligus.',
    aiParseBtn: 'Parse Brosur dengan AI',
    aiParsingBtn: 'Memproses AI...',
    toastInvalidFormat: 'Format file harus PDF atau Gambar (PNG, JPG, WEBP).',
    toastMaxSize: 'Ukuran file maksimal 10 MB.',
    toastFileReady: (name) => `Lampiran "${name || 'Brosur'}" siap di-parse AI.`,
    toastReadFail: 'Gagal membaca file.',
    toastNoData: 'AI tidak menemukan informasi pelayaran atau kabin yang valid.',
    toastNeedInput: 'Tempel teks brosur, paste screenshot (Ctrl+V), atau unggah file PDF/Gambar terlebih dahulu.',
    fallbackSource: 'Parser Cruise Lokal (Fallback)',
    fallbackBanner: (errMsg, summary) => `Mode fallback lokal aktif (${errMsg || 'AI sibuk'}): ${summary}`,
    aiNoResponse: 'AI tidak merespons',
    aiFailMsg: 'Gagal memproses data brosur cruise dengan AI.',
    parseToast: (days, cabins) => `Auto-Parse selesai: ${days} hari itinerary & ${cabins} kategori kabin!`,
    toastWaCopied: 'Teks penawaran Cruise disalin! Siap kirim via WhatsApp / Chat.',
    toastClipboardFail: 'Tidak dapat mengakses clipboard browser.',
    toastPdfDownloaded: (f) => `PDF Brosur Cruise diunduh: ${f}`,
    toastPdfFail: (m) => `Gagal membuat PDF: ${m || 'Terjadi kesalahan'}`,
    toastPrintFail: (m) => `Gagal menyiapkan cetakan: ${m || 'Terjadi kesalahan'}`,
    toastResetDone: 'Form Cruise Brochure dikosongkan.',
    sec1Title: '1. Info Paket, Kapal & Jadwal Berlayar',
    sec1Badge: 'Catalog + Manual',
    presetBrandLbl: 'Pilih Cepat dari Katalog Cruise (Opsional)',
    presetPlaceholder: '-- Pilih Brand Cruise --',
    brochureTitleLbl: 'Judul Brosur / Penawaran',
    brochureTitlePh: 'e.g. 4D3N Singapore - Penang Explorer Cruise',
    promoBadgeLbl: 'Badge Promo (Opsional)',
    promoBadgePh: 'e.g. FLASH DEAL / KIDS SAIL FREE',
    cruiseLineLbl: 'Cruise Line / Brand',
    shipNameLbl: 'Nama Kapal',
    depDateLbl: 'Tanggal Berlayar (Embark)',
    retDateLbl: 'Tanggal Tiba (Disembark)',
    depPortLbl: 'Pelabuhan Keberangkatan',
    arrPortLbl: 'Pelabuhan Akhir',
    waLbl: 'No. WhatsApp Customer (Opsional)',
    waPh: '0812... (shortcut Kirim WA)',
    emailLbl: 'Email Customer (Opsional)',
    sec2Title: '2. Sorotan Utama Pelayaran (Highlights)',
    addHighlightBtn: 'Tambah Highlight',
    highlightPh: (i) => `Keunggulan #${i + 1} (misal: Atraksi kapal, Kids Sail Free, Halal kitchen)`,
    sec3Title: (n) => `3. Jadwal Pelayaran Harian (${n} Hari)`,
    addDayBtn: 'Tambah Hari',
    dayChip: (n) => `Hari ${n}`,
    atSeaLabel: 'At Sea (Laut)',
    portLbl: 'Pelabuhan / Aktivitas',
    portPh: 'Singapore / Penang / At Sea',
    dateLbl: 'Tanggal',
    arrLbl: 'Tiba',
    depLbl: 'Brkt',
    dayNoteLbl: 'Catatan Aktivitas / Terminal',
    dayNotePh: 'e.g. Embarkation at MBCCS, Check-in 12:00',
    sec4Title: (n) => `4. Kategori Kabin & Harga (${n} Tipe)`,
    addCabinBtn: 'Tambah Kabin',
    currencyLbl: 'Mata Uang',
    portTaxIncl: 'Port Tax Sudah Termasuk (All-In)',
    portTaxAmtLbl: 'Port Charges / Tax per Pax (Opsional)',
    gratuityIncl: 'Gratuities / Tipping Termasuk',
    gratuityNoteLbl: 'Info Tarif Gratuities (Opsional)',
    gratuityNotePh: 'e.g. USD 18 / pax / night',
    cabinCatLbl: 'Kategori Kabin',
    cabinCatPh: 'Interior / Oceanview / Balcony',
    cabinOccLbl: 'Basis / Kapasitas',
    cabinPromoLbl: 'Harga Promo (/Pax)',
    cabinNormalLbl: 'Harga Normal (Opsional)',
    cabinRemLbl: 'Catatan Kabin (GTY / Lokasi)',
    sec5Title: '5. Fasilitas, Ketentuan & Promo Validity',
    inclLbl: 'Sudah Termasuk (1 baris per poin)',
    exclLbl: 'Belum Termasuk (1 baris per poin)',
    resetDefaultLists: 'Muat Template Standar',
    deadlineLbl: 'Batas Promo / Konfirmasi Booking',
    changeLbl: 'Ketentuan Perubahan Nama / Jadwal',
    nonChangeCheck: 'Non-changeable Promo',
    changePh: 'Isi custom kebijakan perubahan jika berbeda dari standar...',
    refundLbl: 'Ketentuan Pembatalan / Refund',
    nonRefundCheck: 'Non-refundable Promo',
    refundPh: 'Isi custom kebijakan refund jika berbeda dari standar...',
    passportTitle: 'Ketentuan Paspor & Visa Cruise (Otomatis Tercantum):',
    extraNotesLbl: 'Catatan Tambahan Brosur (Opsional)',
    extraNotesPh: 'Syarat minimum twin-sharing, kredit kapal (OBC), atau info kontak booking...',
    tabWa: 'Teks WA',
    tabDoc: 'Brosur A4',
    tabBoth: 'Keduanya',
    resetModalTitle: 'Reset Cruise Brochure Builder?',
    resetModalMsg: 'Reset seluruh isi brosur cruise untuk membuat penawaran baru?',
    resetConfirmBtn: 'Ya, Reset Form',
    resetCancelBtn: 'Batal'
  },
  en: {
    pageTitle: 'Cruise Brochure Builder (AI Parser)',
    formatBadge: 'Flyer PDF · Screenshot · Offer Text',
    subtitlePrefix: 'Paste a promo screenshot (',
    subtitleSuffix: '), upload a brochure PDF, or paste offer text — AI extracts the daily port itinerary, cabin tiers, port charges & builds a branded A4 PDF Brochure and WhatsApp offer.',
    languageLabel: 'Language',
    btnReset: 'Reset',
    btnCopyWa: 'Copy WA Text',
    btnCopiedWa: 'Copied',
    btnSendWa: 'Send WA',
    btnEmail: 'Email',
    btnPrint: 'Print',
    btnPrinting: 'Preparing...',
    btnDownloadPdf: 'Download PDF',
    btnDownloadingPdf: 'Creating PDF...',
    aiTitle: 'AI Cruise Brochure Auto-Parser (Screenshot / PDF / Text)',
    aiSampleBtn: 'Fill Sample Offer',
    aiDropPrefix: 'Paste Brochure Screenshot (Ctrl+V)',
    aiDropMid: ' or click / drag a ',
    aiDropBold: 'PDF / PNG / JPG',
    aiDropSuffix: ' file here',
    aiFileImageReady: 'Screenshot / Image ready to parse',
    aiFilePdfReady: 'Brochure PDF file ready to parse',
    aiRemoveFile: 'Remove attachment',
    aiTextLabel: 'Or Paste Raw Cruise Flyer / Itinerary / WhatsApp Promo Text',
    aiTextPlaceholder: 'Paste Day 1..N schedule, Interior/Balcony/Suite rates, or cruise promotion copy here...',
    aiHint: 'Supports text only, image/PDF only, or both together.',
    aiParseBtn: 'Parse Brochure with AI',
    aiParsingBtn: 'Processing AI...',
    toastInvalidFormat: 'File format must be PDF or Image (PNG, JPG, WEBP).',
    toastMaxSize: 'Maximum file size is 10 MB.',
    toastFileReady: (name) => `Attachment "${name || 'Brochure'}" ready for AI parsing.`,
    toastReadFail: 'Failed to read file.',
    toastNoData: 'AI could not extract valid sailing details or cabin rates.',
    toastNeedInput: 'Please paste cruise promo text, paste a screenshot (Ctrl+V), or upload a PDF/Image first.',
    fallbackSource: 'Local Cruise Parser (Fallback)',
    fallbackBanner: (errMsg, summary) => `Local fallback active (${errMsg || 'AI busy'}): ${summary}`,
    aiNoResponse: 'AI did not respond',
    aiFailMsg: 'Failed to parse cruise brochure with AI.',
    parseToast: (days, cabins) => `Auto-Parse complete: ${days} itinerary day(s) & ${cabins} cabin tier(s)!`,
    toastWaCopied: 'Cruise offer text copied! Ready to send via WhatsApp / Chat.',
    toastClipboardFail: 'Unable to access browser clipboard.',
    toastPdfDownloaded: (f) => `Cruise Brochure PDF downloaded: ${f}`,
    toastPdfFail: (m) => `Failed to generate PDF: ${m || 'Unknown error'}`,
    toastPrintFail: (m) => `Failed to prepare print preview: ${m || 'Unknown error'}`,
    toastResetDone: 'Cruise brochure form cleared.',
    sec1Title: '1. Package Info, Ship & Sailing Schedule',
    sec1Badge: 'Catalog + Manual',
    presetBrandLbl: 'Quick Pick from Cruise Catalog (Optional)',
    presetPlaceholder: '-- Select Cruise Brand --',
    brochureTitleLbl: 'Brochure / Offer Title',
    brochureTitlePh: 'e.g. 4D3N Singapore - Penang Explorer Cruise',
    promoBadgeLbl: 'Promo Badge (Optional)',
    promoBadgePh: 'e.g. FLASH DEAL / KIDS SAIL FREE',
    cruiseLineLbl: 'Cruise Line / Brand',
    shipNameLbl: 'Ship Name',
    depDateLbl: 'Embarkation Date',
    retDateLbl: 'Disembarkation Date',
    depPortLbl: 'Departure Port',
    arrPortLbl: 'Arrival / Final Port',
    waLbl: 'Customer WhatsApp No. (Optional)',
    waPh: '+62812... (for Send WA shortcut)',
    emailLbl: 'Customer Email (Optional)',
    sec2Title: '2. Key Voyage Highlights',
    addHighlightBtn: 'Add Highlight',
    highlightPh: (i) => `Highlight #${i + 1} (e.g. Ship attractions, Kids Sail Free, Halal dining)`,
    sec3Title: (n) => `3. Day-by-Day Port Itinerary (${n} Day${n === 1 ? '' : 's'})`,
    addDayBtn: 'Add Day',
    dayChip: (n) => `Day ${n}`,
    atSeaLabel: 'At Sea',
    portLbl: 'Port / Activity',
    portPh: 'Singapore / Penang / Cruising at Sea',
    dateLbl: 'Date',
    arrLbl: 'Arrive',
    depLbl: 'Depart',
    dayNoteLbl: 'Activity / Terminal Notes',
    dayNotePh: 'e.g. Embarkation at MBCCS, Check-in 12:00',
    sec4Title: (n) => `4. Cabin Categories & Offer Pricing (${n} Tier${n === 1 ? '' : 's'})`,
    addCabinBtn: 'Add Cabin',
    currencyLbl: 'Currency',
    portTaxIncl: 'Port Charges Included (All-In)',
    portTaxAmtLbl: 'Port Charges / Taxes per Pax (Optional)',
    gratuityIncl: 'Gratuities Included',
    gratuityNoteLbl: 'Gratuity Rate Note (Optional)',
    gratuityNotePh: 'e.g. USD 18 / pax / night',
    cabinCatLbl: 'Cabin Category',
    cabinCatPh: 'Interior / Oceanview / Balcony',
    cabinOccLbl: 'Basis / Occupancy',
    cabinPromoLbl: 'Offer Price (/Pax)',
    cabinNormalLbl: 'Published Rate (Optional)',
    cabinRemLbl: 'Cabin Notes (GTY / Deck)',
    sec5Title: '5. Inclusions, Exclusions & Terms',
    inclLbl: 'Inclusions (1 item per line)',
    exclLbl: 'Exclusions (1 item per line)',
    resetDefaultLists: 'Load Default Lists',
    deadlineLbl: 'Promo Validity / Booking Deadline',
    changeLbl: 'Change / Amendment Policy',
    nonChangeCheck: 'Non-changeable Promo',
    changePh: 'Optional custom amendment policy...',
    refundLbl: 'Cancellation / Refund Policy',
    nonRefundCheck: 'Non-refundable Promo',
    refundPh: 'Optional custom refund policy...',
    passportTitle: 'Passport & Visa Clause (Auto-Included):',
    extraNotesLbl: 'Additional Brochure Remarks (Optional)',
    extraNotesPh: 'Minimum twin-sharing terms, onboard credit details, or booking contact info...',
    tabWa: 'WA Text',
    tabDoc: 'A4 Brochure',
    tabBoth: 'Both',
    resetModalTitle: 'Reset Cruise Brochure Builder?',
    resetModalMsg: 'Reset all brochure fields to start a fresh cruise offer?',
    resetConfirmBtn: 'Yes, Reset Form',
    resetCancelBtn: 'Cancel'
  }
};

const getSavedBranch = () => {
  try {
    return localStorage.getItem(BRANCH_STORAGE_KEY) || 'Kelapa Gading';
  } catch {
    return 'Kelapa Gading';
  }
};

const createInitialBrochureForm = (defaultStaffName = '', language = 'id') => {
  const lang = normalizeFlightLanguage(language);
  return {
    language: lang,
    brochureTitle: '',
    promoBadge: '',
    cruiseLine: '',
    shipName: '',
    departureDate: '',
    returnDate: '',
    departurePort: '',
    arrivalPort: '',
    currency: 'IDR',
    customerPhone: '',
    customerEmail: '',
    branchName: getSavedBranch(),
    staffName: defaultStaffName,
    highlights: [''],
    itinerary: [createEmptyItineraryDay(1)],
    cabins: [
      { ...createEmptyCabinTier(), categoryName: 'Interior Stateroom' },
      { ...createEmptyCabinTier(), categoryName: 'Balcony Stateroom' }
    ],
    portTaxIncluded: false,
    portTaxAmount: '',
    gratuityIncluded: false,
    gratuityNote: '',
    inclusions: getCruiseDefaultInclusions(lang),
    exclusions: getCruiseDefaultExclusions(lang),
    bookingDeadline: '',
    bookingDeadlineTime: '17:00',
    bookingDeadlineTz: 'WIB',
    isNonChangeable: false,
    changePolicy: '',
    isNonRefundable: false,
    refundPolicy: '',
    extraNotes: ''
  };
};

const fileToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('READ_FAILED'));
    reader.readAsDataURL(file);
  });

const CruiseBrochureForm = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { toast } = useToast();
  const isLight = theme === 'light';
  const neonBlue = isLight ? '#0284c7' : '#00d4ff';

  const defaultStaffName =
    user && (user.role || '').toLowerCase() !== 'admin' ? user.name || '' : '';

  const [previewMode, setPreviewMode] = useState('document');
  const [copiedWa, setCopiedWa] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const [rawTextInput, setRawTextInput] = useState('');
  const [attachedFile, setAttachedFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isParsingAi, setIsParsingAi] = useState(false);
  const [aiStatusBanner, setAiStatusBanner] = useState(null);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          const savedLang = normalizeFlightLanguage(parsed.language);
          return {
            ...createInitialBrochureForm(defaultStaffName, savedLang),
            ...parsed,
            language: savedLang,
            highlights: Array.isArray(parsed.highlights) && parsed.highlights.length > 0 ? parsed.highlights : [''],
            itinerary:
              Array.isArray(parsed.itinerary) && parsed.itinerary.length > 0
                ? parsed.itinerary
                : [createEmptyItineraryDay(1)],
            cabins:
              Array.isArray(parsed.cabins) && parsed.cabins.length > 0
                ? parsed.cabins
                : [createEmptyCabinTier()]
          };
        }
      }
    } catch {
      // ignore corrupted draft
    }
    return createInitialBrochureForm(defaultStaffName);
  });

  const lang = normalizeFlightLanguage(form.language);
  const copy = CRUISE_FORM_COPY[lang];

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(form));
      } catch {
        // ignore quota errors
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [form]);

  useEffect(() => {
    document.body.classList.add('cruise-brochure-print-mode');
    return () => document.body.classList.remove('cruise-brochure-print-mode');
  }, []);

  const enrichedItinerary = useMemo(
    () => computeEnrichedItinerary(form.itinerary, form.departureDate, lang),
    [form.itinerary, form.departureDate, lang]
  );

  const offerSummary = useMemo(() => computeCruiseOfferSummary(form), [form]);

  const selectedBrandGuide = useMemo(() => {
    const line = String(form.cruiseLine || '').trim().toLowerCase();
    if (!line) return null;
    return (
      SEED_CRUISE_GUIDES.find(
        (g) =>
          g.brandName.toLowerCase() === line ||
          g.brandName.toLowerCase().includes(line) ||
          line.includes(g.brandName.split('/')[0].trim().toLowerCase())
      ) || null
    );
  }, [form.cruiseLine]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleLanguageChange = (nextLang) => {
    const normNext = normalizeFlightLanguage(nextLang);
    setForm((prev) => {
      const prevLang = normalizeFlightLanguage(prev.language);
      if (prevLang === normNext) return prev;
      const prevDefIncl = getCruiseDefaultInclusions(prevLang).join('\n');
      const prevDefExcl = getCruiseDefaultExclusions(prevLang).join('\n');
      const curIncl = (prev.inclusions || []).join('\n');
      const curExcl = (prev.exclusions || []).join('\n');
      return {
        ...prev,
        language: normNext,
        inclusions: !curIncl || curIncl === prevDefIncl ? getCruiseDefaultInclusions(normNext) : prev.inclusions,
        exclusions: !curExcl || curExcl === prevDefExcl ? getCruiseDefaultExclusions(normNext) : prev.exclusions
      };
    });
  };

  const handleSelectCatalogBrand = (guideId) => {
    const guide = SEED_CRUISE_GUIDES.find((g) => g.id === guideId);
    if (!guide) return;
    const firstShip = Array.isArray(guide.featuredShips) && guide.featuredShips[0]
      ? typeof guide.featuredShips[0] === 'string'
        ? guide.featuredShips[0]
        : guide.featuredShips[0].name || ''
      : '';
    setForm((prev) => ({
      ...prev,
      cruiseLine: guide.brandName,
      shipName: firstShip || prev.shipName,
      highlights:
        prev.highlights.filter(Boolean).length === 0 && Array.isArray(guide.idealFor) && guide.idealFor.length > 0
          ? guide.idealFor.slice(0, 4)
          : prev.highlights
    }));
  };

  const handleAttachFile = useCallback(
    async (file) => {
      if (!file) return;
      const mime = (file.type || '').toLowerCase();
      const isSupported =
        mime === 'application/pdf' ||
        mime === 'image/png' ||
        mime === 'image/jpeg' ||
        mime === 'image/jpg' ||
        mime === 'image/webp' ||
        /\.(pdf|png|jpe?g|webp)$/i.test(file.name || '');

      if (!isSupported) {
        toast.error(copy.toastInvalidFormat);
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error(copy.toastMaxSize);
        return;
      }
      try {
        const dataUrl = await fileToDataUrl(file);
        const resolvedMime =
          mime || (file.name?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'image/png');
        setAttachedFile({
          name: file.name || `Cruise_Offer_${new Date().toISOString().slice(11, 19).replace(/:/g, '')}.png`,
          mimeType: resolvedMime,
          size: file.size,
          dataUrl,
          isImage: resolvedMime.startsWith('image/')
        });
        toast.success(copy.toastFileReady(file.name));
      } catch (err) {
        toast.error(err?.message === 'READ_FAILED' || !err?.message ? copy.toastReadFail : err.message);
      }
    },
    [toast, copy]
  );

  useEffect(() => {
    const handlePaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.kind === 'file' && (item.type.startsWith('image/') || item.type === 'application/pdf')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleAttachFile(file);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handleAttachFile]);

  const applyParsedResultToForm = (parsed, sourceLabel) => {
    const parsedItin =
      Array.isArray(parsed?.itinerary) && parsed.itinerary.length > 0
        ? parsed.itinerary.map((d, idx) => ({
            ...createEmptyItineraryDay(idx + 1),
            dayNumber: Number(d?.dayNumber) > 0 ? parseInt(d.dayNumber, 10) : idx + 1,
            date: String(d?.date || '').trim(),
            portName: String(d?.portName || '').trim(),
            arriveTime: String(d?.arriveTime || '').trim(),
            departTime: String(d?.departTime || '').trim(),
            isAtSea: Boolean(d?.isAtSea),
            notes: String(d?.notes || '').trim()
          }))
        : null;

    const parsedCabins =
      Array.isArray(parsed?.cabins) && parsed.cabins.length > 0
        ? parsed.cabins.map((c) => ({
            ...createEmptyCabinTier(),
            categoryName: String(c?.categoryName || '').trim(),
            occupancyNote: String(c?.occupancyNote || 'Twin Sharing / Pax').trim(),
            promoPrice: String(parseAmountNumber(c?.promoPrice) || ''),
            normalPrice: String(parseAmountNumber(c?.normalPrice) || ''),
            remarks: String(c?.remarks || '').trim()
          }))
        : null;

    const parsedHighlights =
      Array.isArray(parsed?.highlights) && parsed.highlights.length > 0
        ? parsed.highlights.map((h) => String(h || '').trim()).filter(Boolean)
        : null;

    if (!parsedItin && !parsedCabins && !parsed?.shipName && !parsed?.brochureTitle) {
      toast.warning(copy.toastNoData);
      return;
    }

    setForm((prev) => ({
      ...prev,
      brochureTitle: String(parsed?.brochureTitle || '').trim() || prev.brochureTitle,
      promoBadge: String(parsed?.promoBadge || '').trim() || prev.promoBadge,
      cruiseLine: String(parsed?.cruiseLine || '').trim() || prev.cruiseLine,
      shipName: String(parsed?.shipName || '').trim() || prev.shipName,
      departureDate: String(parsed?.departureDate || '').trim() || prev.departureDate,
      returnDate: String(parsed?.returnDate || '').trim() || prev.returnDate,
      departurePort: String(parsed?.departurePort || '').trim() || prev.departurePort,
      arrivalPort: String(parsed?.arrivalPort || '').trim() || prev.arrivalPort,
      currency: CRUISE_CURRENCY_OPTIONS.includes(String(parsed?.currency || '').toUpperCase())
        ? String(parsed.currency).toUpperCase()
        : prev.currency,
      bookingDeadline: String(parsed?.bookingDeadline || '').trim() || prev.bookingDeadline,
      bookingDeadlineTime: String(parsed?.bookingDeadlineTime || '').trim() || prev.bookingDeadlineTime,
      highlights: parsedHighlights || prev.highlights,
      itinerary: parsedItin || prev.itinerary,
      cabins: parsedCabins || prev.cabins,
      portTaxIncluded: typeof parsed?.portTaxIncluded === 'boolean' ? parsed.portTaxIncluded : prev.portTaxIncluded,
      portTaxAmount: parsed?.portTaxAmount ? String(parseAmountNumber(parsed.portTaxAmount) || '') : prev.portTaxAmount,
      gratuityIncluded: typeof parsed?.gratuityIncluded === 'boolean' ? parsed.gratuityIncluded : prev.gratuityIncluded,
      gratuityNote: String(parsed?.gratuityNote || '').trim() || prev.gratuityNote,
      inclusions:
        Array.isArray(parsed?.inclusions) && parsed.inclusions.length > 0
          ? parsed.inclusions.map((x) => String(x || '').trim()).filter(Boolean)
          : prev.inclusions,
      exclusions:
        Array.isArray(parsed?.exclusions) && parsed.exclusions.length > 0
          ? parsed.exclusions.map((x) => String(x || '').trim()).filter(Boolean)
          : prev.exclusions,
      isNonChangeable: typeof parsed?.isNonChangeable === 'boolean' ? parsed.isNonChangeable : prev.isNonChangeable,
      isNonRefundable: typeof parsed?.isNonRefundable === 'boolean' ? parsed.isNonRefundable : prev.isNonRefundable,
      extraNotes: String(parsed?.extraNotes || '').trim() || prev.extraNotes
    }));

    const dayCount = parsedItin ? parsedItin.length : 0;
    const cabinCount = parsedCabins ? parsedCabins.length : 0;
    const summaryText =
      parsed?.summary || `${sourceLabel}: ${copy.parseToast(dayCount, cabinCount)}`;
    setAiStatusBanner({ tone: 'success', text: summaryText });
    toast.success(copy.parseToast(dayCount, cabinCount));
  };

  const handleParseWithAi = async () => {
    const hasText = rawTextInput.trim().length > 0;
    const hasFile = Boolean(attachedFile?.dataUrl);
    if (!hasText && !hasFile) {
      toast.warning(copy.toastNeedInput);
      return;
    }

    setIsParsingAi(true);
    setAiStatusBanner(null);

    try {
      const {
        data: { session }
      } = await supabase.auth.getSession();
      const headers = { 'Content-Type': 'application/json' };
      if (session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const response = await fetch('/api/cruises/parse-brochure', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          textInput: hasText ? rawTextInput.trim() : undefined,
          fileBase64: hasFile ? attachedFile.dataUrl : undefined,
          mimeType: hasFile ? attachedFile.mimeType : undefined,
          fileName: hasFile ? attachedFile.name : undefined,
          language: lang
        })
      });

      const payload = await response.json().catch(() => ({}));
      if (response.ok && payload.success && payload.data) {
        applyParsedResultToForm(payload.data, 'Gemini AI');
        return;
      }

      throw new Error(payload.error || copy.aiNoResponse);
    } catch (err) {
      console.warn('[Cruise Brochure AI Parse] Falling back to local parser:', err?.message);
      if (hasText) {
        const localParsed = parseCruiseTextFallback(rawTextInput, new Date(), lang);
        if (localParsed.itinerary.length > 0 || localParsed.cabins.length > 0 || localParsed.shipName) {
          applyParsedResultToForm(localParsed, copy.fallbackSource);
          setAiStatusBanner({
            tone: 'warning',
            text: copy.fallbackBanner(err?.message, localParsed.summary)
          });
          return;
        }
      }
      setAiStatusBanner({
        tone: 'error',
        text: err?.message || copy.aiFailMsg
      });
      toast.error(err?.message || copy.aiFailMsg);
    } finally {
      setIsParsingAi(false);
    }
  };

  const handleCopyWhatsApp = async () => {
    const text = buildCruiseOfferWhatsAppText(form);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      toast.success(copy.toastWaCopied);
      setTimeout(() => setCopiedWa(false), 2200);
    } catch {
      toast.error(copy.toastClipboardFail);
    }
  };

  const handleOpenWhatsApp = () => {
    const text = buildCruiseOfferWhatsAppText(form);
    const phone = normalizePhoneForWa(form.customerPhone);
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleOpenEmail = () => {
    const { mailtoUrl } = buildCruiseOfferEmailDraft(form);
    window.location.href = mailtoUrl;
  };

  const handleDownloadPdf = async () => {
    setIsGeneratingPdf(true);
    try {
      const { fileName } = await generateCruiseBrochurePdf(form);
      toast.success(copy.toastPdfDownloaded(fileName));
    } catch (err) {
      console.error('Cruise Brochure PDF export failed:', err);
      toast.error(copy.toastPdfFail(err?.message));
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handlePrintPdf = async () => {
    setIsPrinting(true);
    try {
      await printCruiseBrochurePdf(form);
    } catch (err) {
      console.error('Cruise Brochure PDF print failed:', err);
      toast.error(copy.toastPrintFail(err?.message));
    } finally {
      setIsPrinting(false);
    }
  };

  const performResetForm = () => {
    setShowResetConfirm(false);
    setForm(createInitialBrochureForm(form.staffName || defaultStaffName, lang));
    setRawTextInput('');
    setAttachedFile(null);
    setAiStatusBanner(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    toast.info(copy.toastResetDone);
  };

  const updateHighlight = (idx, value) => {
    setForm((prev) => {
      const next = [...prev.highlights];
      next[idx] = value;
      return { ...prev, highlights: next };
    });
  };

  const updateDay = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.itinerary];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, itinerary: next };
    });
  };

  const addDay = () => {
    setForm((prev) => ({
      ...prev,
      itinerary: [...prev.itinerary, createEmptyItineraryDay(prev.itinerary.length + 1)]
    }));
  };

  const removeDay = (idx) => {
    setForm((prev) => {
      if (prev.itinerary.length <= 1) {
        return { ...prev, itinerary: [createEmptyItineraryDay(1)] };
      }
      const next = prev.itinerary
        .filter((_, i) => i !== idx)
        .map((d, i) => ({ ...d, dayNumber: i + 1 }));
      return { ...prev, itinerary: next };
    });
  };

  const updateCabin = (idx, field, value) => {
    setForm((prev) => {
      const next = [...prev.cabins];
      next[idx] = { ...next[idx], [field]: value };
      return { ...prev, cabins: next };
    });
  };

  const addCabin = () => {
    setForm((prev) => ({ ...prev, cabins: [...prev.cabins, createEmptyCabinTier()] }));
  };

  const removeCabin = (idx) => {
    setForm((prev) => {
      if (prev.cabins.length <= 1) {
        return { ...prev, cabins: [createEmptyCabinTier()] };
      }
      return { ...prev, cabins: prev.cabins.filter((_, i) => i !== idx) };
    });
  };

  const renderLanguageSwitcher = (compact = false) => (
    <div
      role="group"
      aria-label={copy.languageLabel}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '2px',
        padding: compact ? '2px' : '3px',
        borderRadius: '8px',
        background: 'var(--bg-surface)',
        border: '1px solid var(--border)'
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
          padding: compact ? '0 5px' : '0 6px',
          fontSize: '0.7rem',
          fontWeight: 700,
          color: 'var(--text-muted)'
        }}
      >
        <Languages size={13} color={neonBlue} />
        {!compact && <span>{copy.languageLabel}:</span>}
      </span>
      {[
        { code: 'id', label: 'ID', title: 'Bahasa Indonesia' },
        { code: 'en', label: 'EN', title: 'English' }
      ].map((opt) => (
        <button
          key={opt.code}
          type="button"
          title={opt.title}
          aria-pressed={lang === opt.code}
          onClick={() => handleLanguageChange(opt.code)}
          style={{
            border: 'none',
            borderRadius: '6px',
            padding: compact ? '3px 8px' : '4px 9px',
            fontSize: '0.72rem',
            fontWeight: 800,
            cursor: 'pointer',
            background: lang === opt.code ? neonBlue : 'transparent',
            color: lang === opt.code ? '#ffffff' : 'var(--text-muted)',
            transition: 'all 0.15s ease'
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );

  const sectionCardStyle = {
    background: 'var(--glass-bg, var(--bg-card))',
    backdropFilter: 'var(--glass-blur)',
    WebkitBackdropFilter: 'var(--glass-blur)',
    border: '1px solid var(--glass-border, var(--border))',
    boxShadow: 'var(--glass-highlight), var(--glass-shadow)',
    borderRadius: '14px',
    padding: '1.15rem 1.25rem'
  };

  const sectionTitleStyle = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '0.5rem',
    marginBottom: '0.9rem',
    paddingBottom: '0.6rem',
    borderBottom: '1px solid var(--border)',
    flexWrap: 'wrap'
  };

  const labelStyle = {
    display: 'block',
    fontSize: '0.74rem',
    fontWeight: 600,
    color: 'var(--text-muted)',
    marginBottom: '0.3rem'
  };

  const inputStyle = {
    width: '100%',
    background: 'var(--bg-surface)',
    border: '1px solid var(--border)',
    color: 'var(--text-main)',
    borderRadius: '8px',
    padding: '0.5rem 0.68rem',
    fontSize: '0.82rem',
    outline: 'none'
  };

  return (
    <>
      <div className="page-container fade-in" style={{ maxWidth: '1760px', margin: '0 auto' }}>
        <style>{`
          @media print {
            @page { size: A4 portrait; margin: 0; }
            body.cruise-brochure-print-mode * { visibility: hidden !important; }
            .sidebar, .top-nav, .overlay, .no-print-area, .toast-floating-container { display: none !important; }
            .cruise-brochure-print-root, .cruise-brochure-print-root * { visibility: visible !important; }
            .cruise-brochure-print-root { position: absolute !important; top: 0 !important; left: 0 !important; width: 210mm !important; }
            .cruise-brochure-sheet { box-shadow: none !important; max-width: none !important; width: 210mm !important; }
          }
        `}</style>

        {/* PAGE HEADER */}
        <div
          className="no-print-area"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.25rem'
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '1.45rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Ship size={22} color={neonBlue} /> {copy.pageTitle}
              </h1>
              <span
                className="badge badge-info"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.32rem', fontSize: '0.72rem' }}
              >
                <Sparkles size={12} /> {copy.formatBadge}
              </span>
            </div>
            <p style={{ margin: '0.35rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
              {copy.subtitlePrefix}
              <kbd>Ctrl+V</kbd>
              {copy.subtitleSuffix}
            </p>
          </div>

          {/* Action Toolbar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            {renderLanguageSwitcher()}
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setShowResetConfirm(true)}
              style={{ fontSize: '0.8rem', padding: '0.5rem 0.85rem' }}
            >
              <RotateCcw size={15} /> {copy.btnReset}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCopyWhatsApp}
              style={{ fontSize: '0.8rem', padding: '0.5rem 0.85rem' }}
            >
              {copiedWa ? <Check size={15} color="#10b981" /> : <Copy size={15} />}
              {copiedWa ? copy.btnCopiedWa : copy.btnCopyWa}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleOpenWhatsApp}
              style={{
                fontSize: '0.8rem',
                padding: '0.5rem 0.85rem',
                borderColor: 'rgba(16, 185, 129, 0.4)',
                color: isLight ? '#047857' : '#34d399'
              }}
            >
              <MessageCircle size={15} /> {copy.btnSendWa}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleOpenEmail}
              style={{ fontSize: '0.8rem', padding: '0.5rem 0.85rem' }}
            >
              <Mail size={15} /> {copy.btnEmail}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handlePrintPdf}
              disabled={isPrinting}
              style={{ fontSize: '0.8rem', padding: '0.5rem 0.85rem' }}
            >
              <Printer size={15} /> {isPrinting ? copy.btnPrinting : copy.btnPrint}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              style={{ fontSize: '0.82rem', padding: '0.52rem 1.05rem', fontWeight: 700 }}
            >
              <FileDown size={16} />
              {isGeneratingPdf ? copy.btnDownloadingPdf : copy.btnDownloadPdf}
            </button>
          </div>
        </div>

        {/* SPLIT-SCREEN WORKSPACE */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(460px, 1fr))',
            gap: '1.25rem',
            alignItems: 'start'
          }}
        >
          {/* LEFT PANE: AI PARSER + FORM BUILDER */}
          <div className="no-print-area" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* MODULE 0: AI MULTIMODAL PARSER */}
            <section
              style={{
                ...sectionCardStyle,
                background: isLight
                  ? 'linear-gradient(135deg, rgba(2,132,199,0.05) 0%, rgba(16,185,129,0.05) 100%)'
                  : 'linear-gradient(135deg, rgba(0,212,255,0.08) 0%, rgba(16,185,129,0.06) 100%)',
                borderColor: `${neonBlue}45`
              }}
            >
              <div style={sectionTitleStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Sparkles size={17} color={neonBlue} />
                  <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {copy.aiTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRawTextInput(SAMPLE_CRUISE_PROMO_DEMO)}
                  style={{ fontSize: '0.72rem', padding: '0.26rem 0.65rem' }}
                >
                  <ClipboardPaste size={12} /> {copy.aiSampleBtn}
                </button>
              </div>

              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const f = e.dataTransfer?.files?.[0];
                  if (f) handleAttachFile(f);
                }}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: `2px dashed ${isDragging ? neonBlue : 'var(--border)'}`,
                  borderRadius: '11px',
                  padding: attachedFile ? '0.75rem 0.9rem' : '1.05rem 1rem',
                  background: isDragging
                    ? `${neonBlue}12`
                    : isLight
                      ? '#ffffff'
                      : 'rgba(15, 23, 42, 0.5)',
                  cursor: 'pointer',
                  marginBottom: '0.75rem',
                  transition: 'all 0.2s ease'
                }}
              >
                {attachedFile ? (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem', minWidth: 0 }}>
                      {attachedFile.isImage ? (
                        <img
                          src={attachedFile.dataUrl}
                          alt="Cruise flyer preview"
                          style={{ width: '54px', height: '42px', objectFit: 'cover', borderRadius: '7px', border: '1px solid var(--border)' }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '42px',
                            height: '42px',
                            borderRadius: '9px',
                            background: 'rgba(239, 68, 68, 0.14)',
                            color: '#ef4444',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}
                        >
                          <FileText size={20} />
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {attachedFile.name}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#10b981', fontWeight: 600 }}>
                          {attachedFile.isImage ? copy.aiFileImageReady : copy.aiFilePdfReady} ({Math.max(1, Math.round(attachedFile.size / 1024))} KB)
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setAttachedFile(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '7px',
                        border: '1px solid rgba(239,68,68,0.3)',
                        background: 'rgba(239,68,68,0.1)',
                        color: '#ef4444',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                        flexShrink: 0
                      }}
                      title={copy.aiRemoveFile}
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: neonBlue }}>
                      <UploadCloud size={20} />
                      <ImageIcon size={17} />
                      <FileText size={17} />
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      <strong style={{ color: 'var(--text-main)' }}>{copy.aiDropPrefix}</strong>
                      {copy.aiDropMid}
                      <strong>{copy.aiDropBold}</strong>
                      {copy.aiDropSuffix}
                    </div>
                  </div>
                )}

                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,application/pdf,image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleAttachFile(f);
                  }}
                />
              </div>

              {/* Text Paste */}
              <div style={{ marginBottom: '0.75rem' }}>
                <label style={labelStyle}>{copy.aiTextLabel}</label>
                <textarea
                  rows={4}
                  value={rawTextInput}
                  onChange={(e) => setRawTextInput(e.target.value)}
                  placeholder={copy.aiTextPlaceholder}
                  className="font-mono"
                  style={{
                    ...inputStyle,
                    fontSize: '0.76rem',
                    lineHeight: 1.45,
                    resize: 'vertical',
                    background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.7)'
                  }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Info size={12} /> {copy.aiHint}
                </span>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleParseWithAi}
                  disabled={isParsingAi}
                  style={{
                    background: `linear-gradient(135deg, ${neonBlue}, #10b981)`,
                    border: 'none',
                    color: '#ffffff',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    padding: '0.55rem 1.15rem',
                    borderRadius: '9px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem'
                  }}
                >
                  {isParsingAi ? (
                    <>
                      <Loader2 size={15} className="spin" /> {copy.aiParsingBtn}
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} /> {copy.aiParseBtn}
                    </>
                  )}
                </button>
              </div>

              {aiStatusBanner && (
                <div
                  style={{
                    marginTop: '0.75rem',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '9px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    background:
                      aiStatusBanner.tone === 'error'
                        ? 'rgba(239, 68, 68, 0.12)'
                        : aiStatusBanner.tone === 'warning'
                          ? 'rgba(245, 158, 11, 0.12)'
                          : 'rgba(16, 185, 129, 0.12)',
                    color:
                      aiStatusBanner.tone === 'error'
                        ? '#ef4444'
                        : aiStatusBanner.tone === 'warning'
                          ? '#f59e0b'
                          : '#10b981',
                    border: `1px solid ${
                      aiStatusBanner.tone === 'error'
                        ? 'rgba(239, 68, 68, 0.3)'
                        : aiStatusBanner.tone === 'warning'
                          ? 'rgba(245, 158, 11, 0.3)'
                          : 'rgba(16, 185, 129, 0.3)'
                    }`
                  }}
                >
                  {aiStatusBanner.text}
                </div>
              )}
            </section>

            {/* SECTION 1: PACKAGE OVERVIEW, SHIP & SAILING */}
            <section style={sectionCardStyle}>
              <div style={sectionTitleStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Ship size={16} color={neonBlue} />
                  <h2 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {copy.sec1Title}
                  </h2>
                </div>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{copy.sec1Badge}</span>
              </div>

              <div style={{ marginBottom: '0.75rem' }}>
                <label style={labelStyle}>{copy.presetBrandLbl}</label>
                <select
                  value={selectedBrandGuide?.id || ''}
                  onChange={(e) => handleSelectCatalogBrand(e.target.value)}
                  style={inputStyle}
                >
                  <option value="">{copy.presetPlaceholder}</option>
                  {SEED_CRUISE_GUIDES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.brandName} ({Array.isArray(g.featuredShips) ? g.featuredShips.length : 0} kapal)
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                <div>
                  <label style={labelStyle}>{copy.brochureTitleLbl}</label>
                  <input
                    type="text"
                    value={form.brochureTitle}
                    onChange={(e) => updateField('brochureTitle', e.target.value)}
                    placeholder={copy.brochureTitlePh}
                    style={{ ...inputStyle, fontWeight: 700 }}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{copy.promoBadgeLbl}</label>
                  <input
                    type="text"
                    value={form.promoBadge}
                    onChange={(e) => updateField('promoBadge', e.target.value.toUpperCase())}
                    placeholder={copy.promoBadgePh}
                    style={{ ...inputStyle, fontWeight: 700, textTransform: 'uppercase' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={labelStyle}>{copy.cruiseLineLbl}</label>
                  <input
                    type="text"
                    value={form.cruiseLine}
                    onChange={(e) => updateField('cruiseLine', e.target.value)}
                    placeholder="Royal Caribbean International"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{copy.shipNameLbl}</label>
                  <input
                    type="text"
                    list="cruise-brochure-ships"
                    value={form.shipName}
                    onChange={(e) => updateField('shipName', e.target.value)}
                    placeholder="Ovation of the Seas"
                    style={{ ...inputStyle, fontWeight: 700 }}
                  />
                  {selectedBrandGuide && Array.isArray(selectedBrandGuide.featuredShips) && (
                    <datalist id="cruise-brochure-ships">
                      {selectedBrandGuide.featuredShips.map((s, i) => {
                        const sName = typeof s === 'string' ? s : s?.name || '';
                        return sName ? <option key={`ship-opt-${i}`} value={sName} /> : null;
                      })}
                    </datalist>
                  )}
                </div>
                <div>
                  <label style={labelStyle}>{copy.depDateLbl}</label>
                  <input
                    type="date"
                    value={form.departureDate}
                    onChange={(e) => updateField('departureDate', e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{copy.retDateLbl}</label>
                  <input
                    type="date"
                    value={form.returnDate}
                    onChange={(e) => updateField('returnDate', e.target.value)}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{copy.depPortLbl}</label>
                  <input
                    type="text"
                    value={form.departurePort}
                    onChange={(e) => updateField('departurePort', e.target.value)}
                    placeholder="Singapore (MBCCS)"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{copy.arrPortLbl}</label>
                  <input
                    type="text"
                    value={form.arrivalPort}
                    onChange={(e) => updateField('arrivalPort', e.target.value)}
                    placeholder="Singapore (MBCCS)"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{copy.waLbl}</label>
                  <input
                    type="text"
                    value={form.customerPhone}
                    onChange={(e) => updateField('customerPhone', e.target.value)}
                    placeholder={copy.waPh}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{copy.emailLbl}</label>
                  <input
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => updateField('customerEmail', e.target.value)}
                    placeholder="customer@email.com"
                    style={inputStyle}
                  />
                </div>
              </div>

              {offerSummary.durationLabel && (
                <div style={{ marginTop: '0.65rem', fontSize: '0.75rem', fontWeight: 700, color: neonBlue, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={13} />
                  <span>{offerSummary.sailingDatesLabel} · {offerSummary.durationLabel}</span>
                </div>
              )}
            </section>

            {/* SECTION 2: HIGHLIGHTS */}
            <section style={sectionCardStyle}>
              <div style={sectionTitleStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Star size={16} color="#f59e0b" />
                  <h2 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {copy.sec2Title}
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setForm((p) => ({ ...p, highlights: [...p.highlights, ''] }))}
                  style={{ fontSize: '0.74rem', padding: '0.3rem 0.7rem' }}
                >
                  <Plus size={13} /> {copy.addHighlightBtn}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                {form.highlights.map((hl, idx) => (
                  <div key={`hl-in-${idx}`} style={{ display: 'grid', gridTemplateColumns: '1fr 34px', gap: '0.45rem', alignItems: 'center' }}>
                    <input
                      type="text"
                      value={hl}
                      onChange={(e) => updateHighlight(idx, e.target.value)}
                      placeholder={copy.highlightPh(idx)}
                      style={inputStyle}
                    />
                    <button
                      type="button"
                      className="icon-action-btn danger"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          highlights: p.highlights.length <= 1 ? [''] : p.highlights.filter((_, i) => i !== idx)
                        }))
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* SECTION 3: DAY-BY-DAY PORT ITINERARY */}
            <section style={sectionCardStyle}>
              <div style={sectionTitleStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Anchor size={16} color={neonBlue} />
                  <h2 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {copy.sec3Title(enrichedItinerary.length)}
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addDay}
                  style={{ fontSize: '0.75rem', padding: '0.32rem 0.72rem' }}
                >
                  <Plus size={13} /> {copy.addDayBtn}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {form.itinerary.map((day, idx) => {
                  const enriched = enrichedItinerary[idx] || {};
                  return (
                    <div
                      key={`day-card-${idx}`}
                      style={{
                        padding: '0.8rem',
                        borderRadius: '10px',
                        background: 'var(--bg-surface)',
                        border: '1px solid var(--border)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '6px',
                              background: `${neonBlue}1a`,
                              color: neonBlue,
                              fontSize: '0.72rem',
                              fontWeight: 800
                            }}
                          >
                            {copy.dayChip(idx + 1)}
                          </span>
                          {enriched.dateShort && (
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                              {enriched.dateShort}
                            </span>
                          )}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.73rem', fontWeight: 700, color: day.isAtSea ? neonBlue : 'var(--text-muted)', cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={Boolean(day.isAtSea)}
                              onChange={(e) => updateDay(idx, 'isAtSea', e.target.checked)}
                              style={{ accentColor: neonBlue, cursor: 'pointer' }}
                            />
                            {copy.atSeaLabel}
                          </label>
                          <button
                            type="button"
                            className="icon-action-btn danger"
                            onClick={() => removeDay(idx)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 135px 82px 82px', gap: '0.45rem', marginBottom: '0.45rem' }}>
                        <div>
                          <label style={{ ...labelStyle, fontSize: '0.68rem' }}>{copy.portLbl}</label>
                          <input
                            type="text"
                            value={day.portName}
                            onChange={(e) => updateDay(idx, 'portName', e.target.value)}
                            placeholder={copy.portPh}
                            style={{ ...inputStyle, padding: '0.42rem 0.5rem', fontWeight: 700 }}
                          />
                        </div>
                        <div>
                          <label style={{ ...labelStyle, fontSize: '0.68rem' }}>{copy.dateLbl}</label>
                          <input
                            type="date"
                            value={day.date || enriched.date || ''}
                            onChange={(e) => updateDay(idx, 'date', e.target.value)}
                            style={{ ...inputStyle, padding: '0.42rem 0.45rem' }}
                          />
                        </div>
                        <div>
                          <label style={{ ...labelStyle, fontSize: '0.68rem' }}>{copy.arrLbl}</label>
                          <input
                            type="text"
                            disabled={Boolean(day.isAtSea)}
                            className="font-mono"
                            value={day.arriveTime}
                            onChange={(e) => updateDay(idx, 'arriveTime', e.target.value)}
                            placeholder="08:00"
                            style={{ ...inputStyle, padding: '0.42rem 0.45rem' }}
                          />
                        </div>
                        <div>
                          <label style={{ ...labelStyle, fontSize: '0.68rem' }}>{copy.depLbl}</label>
                          <input
                            type="text"
                            disabled={Boolean(day.isAtSea)}
                            className="font-mono"
                            value={day.departTime}
                            onChange={(e) => updateDay(idx, 'departTime', e.target.value)}
                            placeholder="17:00"
                            style={{ ...inputStyle, padding: '0.42rem 0.45rem' }}
                          />
                        </div>
                      </div>

                      <div>
                        <input
                          type="text"
                          value={day.notes}
                          onChange={(e) => updateDay(idx, 'notes', e.target.value)}
                          placeholder={copy.dayNotePh}
                          style={{ ...inputStyle, padding: '0.38rem 0.5rem', fontSize: '0.76rem' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* SECTION 4: CABIN CATEGORIES & PRICING */}
            <section style={sectionCardStyle}>
              <div style={sectionTitleStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <DollarSign size={16} color="#10b981" />
                  <h2 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {copy.sec4Title(form.cabins.length)}
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={addCabin}
                  style={{ fontSize: '0.75rem', padding: '0.32rem 0.72rem' }}
                >
                  <Plus size={13} /> {copy.addCabinBtn}
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr 1fr', gap: '0.6rem', marginBottom: '0.8rem' }}>
                <div>
                  <label style={labelStyle}>{copy.currencyLbl}</label>
                  <select
                    value={form.currency}
                    onChange={(e) => updateField('currency', e.target.value)}
                    style={{ ...inputStyle, fontWeight: 700 }}
                  >
                    {CRUISE_CURRENCY_OPTIONS.map((cur) => (
                      <option key={`cc-${cur}`} value={cur}>{cur}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>{copy.portTaxAmtLbl}</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    disabled={Boolean(form.portTaxIncluded)}
                    className="font-mono"
                    value={formatNumberWithCommas(form.portTaxAmount)}
                    onChange={(e) => updateField('portTaxAmount', String(parseAmountNumber(e.target.value) || ''))}
                    placeholder="0"
                    style={{ ...inputStyle, fontWeight: 700 }}
                  />
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.71rem', marginTop: '0.3rem', color: '#10b981', fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(form.portTaxIncluded)}
                      onChange={(e) => updateField('portTaxIncluded', e.target.checked)}
                      style={{ accentColor: '#10b981' }}
                    />
                    {copy.portTaxIncl}
                  </label>
                </div>
                <div>
                  <label style={labelStyle}>{copy.gratuityNoteLbl}</label>
                  <input
                    type="text"
                    value={form.gratuityNote}
                    onChange={(e) => updateField('gratuityNote', e.target.value)}
                    placeholder={copy.gratuityNotePh}
                    style={inputStyle}
                  />
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.71rem', marginTop: '0.3rem', color: '#10b981', fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(form.gratuityIncluded)}
                      onChange={(e) => updateField('gratuityIncluded', e.target.checked)}
                      style={{ accentColor: '#10b981' }}
                    />
                    {copy.gratuityIncl}
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {form.cabins.map((cab, idx) => (
                  <div
                    key={`cab-card-${idx}`}
                    style={{
                      padding: '0.75rem',
                      borderRadius: '10px',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr 34px', gap: '0.45rem', marginBottom: '0.45rem', alignItems: 'end' }}>
                      <div>
                        <label style={{ ...labelStyle, fontSize: '0.68rem' }}>{copy.cabinCatLbl}</label>
                        <input
                          type="text"
                          value={cab.categoryName}
                          onChange={(e) => updateCabin(idx, 'categoryName', e.target.value)}
                          placeholder={copy.cabinCatPh}
                          style={{ ...inputStyle, padding: '0.42rem 0.5rem', fontWeight: 700 }}
                        />
                      </div>
                      <div>
                        <label style={{ ...labelStyle, fontSize: '0.68rem' }}>{copy.cabinPromoLbl}</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="font-mono"
                          value={formatNumberWithCommas(cab.promoPrice)}
                          onChange={(e) => updateCabin(idx, 'promoPrice', String(parseAmountNumber(e.target.value) || ''))}
                          placeholder="0"
                          style={{ ...inputStyle, padding: '0.42rem 0.5rem', fontWeight: 800, color: '#10b981' }}
                        />
                      </div>
                      <div>
                        <label style={{ ...labelStyle, fontSize: '0.68rem' }}>{copy.cabinNormalLbl}</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          className="font-mono"
                          value={formatNumberWithCommas(cab.normalPrice)}
                          onChange={(e) => updateCabin(idx, 'normalPrice', String(parseAmountNumber(e.target.value) || ''))}
                          placeholder="0"
                          style={{ ...inputStyle, padding: '0.42rem 0.5rem' }}
                        />
                      </div>
                      <button
                        type="button"
                        className="icon-action-btn danger"
                        onClick={() => removeCabin(idx)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: '0.45rem' }}>
                      <input
                        type="text"
                        value={cab.occupancyNote}
                        onChange={(e) => updateCabin(idx, 'occupancyNote', e.target.value)}
                        placeholder={copy.cabinOccLbl}
                        style={{ ...inputStyle, padding: '0.38rem 0.5rem', fontSize: '0.76rem' }}
                      />
                      <input
                        type="text"
                        value={cab.remarks}
                        onChange={(e) => updateCabin(idx, 'remarks', e.target.value)}
                        placeholder={copy.cabinRemLbl}
                        style={{ ...inputStyle, padding: '0.38rem 0.5rem', fontSize: '0.76rem' }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div style={{ marginTop: '0.55rem', fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div>• {buildCruisePortTaxText(form)}</div>
                <div>• {buildCruiseGratuityText(form)}</div>
              </div>
            </section>

            {/* SECTION 5: INCLUSIONS, EXCLUSIONS & TERMS */}
            <section style={sectionCardStyle}>
              <div style={sectionTitleStyle}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ShieldCheck size={16} color="#f59e0b" />
                  <h2 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: 'var(--text-main)' }}>
                    {copy.sec5Title}
                  </h2>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() =>
                    setForm((p) => ({
                      ...p,
                      inclusions: getCruiseDefaultInclusions(lang),
                      exclusions: getCruiseDefaultExclusions(lang)
                    }))
                  }
                  style={{ fontSize: '0.72rem', padding: '0.26rem 0.62rem' }}
                >
                  {copy.resetDefaultLists}
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <div>
                    <label style={labelStyle}>{copy.inclLbl}</label>
                    <textarea
                      rows={4}
                      value={(form.inclusions || []).join('\n')}
                      onChange={(e) => updateField('inclusions', e.target.value.split('\n'))}
                      style={{ ...inputStyle, fontSize: '0.76rem', resize: 'vertical' }}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>{copy.exclLbl}</label>
                    <textarea
                      rows={4}
                      value={(form.exclusions || []).join('\n')}
                      onChange={(e) => updateField('exclusions', e.target.value.split('\n'))}
                      style={{ ...inputStyle, fontSize: '0.76rem', resize: 'vertical' }}
                    />
                  </div>
                </div>

                {/* Deadline */}
                <div style={{ padding: '0.8rem', borderRadius: '10px', background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
                  <label style={{ ...labelStyle, color: 'var(--text-main)', marginBottom: '0.45rem' }}>
                    {copy.deadlineLbl}
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px 85px', gap: '0.5rem' }}>
                    <input
                      type="date"
                      value={form.bookingDeadline}
                      onChange={(e) => updateField('bookingDeadline', e.target.value)}
                      style={inputStyle}
                    />
                    <input
                      type="time"
                      value={form.bookingDeadlineTime}
                      onChange={(e) => updateField('bookingDeadlineTime', e.target.value)}
                      style={inputStyle}
                    />
                    <select
                      value={form.bookingDeadlineTz}
                      onChange={(e) => updateField('bookingDeadlineTz', e.target.value)}
                      style={inputStyle}
                    >
                      <option value="WIB">WIB</option>
                      <option value="WITA">WITA</option>
                      <option value="WIT">WIT</option>
                    </select>
                  </div>
                  <div style={{ marginTop: '0.4rem', fontSize: '0.72rem', color: neonBlue, fontWeight: 600 }}>
                    Preview: {buildCruiseBookingDeadlineText(form)}
                  </div>
                </div>

                {/* Change & Refund */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <div style={{ padding: '0.75rem', borderRadius: '10px', background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
                      <label style={{ ...labelStyle, color: 'var(--text-main)', margin: 0 }}>{copy.changeLbl}</label>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem', fontWeight: 700, color: form.isNonChangeable ? '#ef4444' : 'var(--text-muted)', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(form.isNonChangeable)}
                          onChange={(e) => updateField('isNonChangeable', e.target.checked)}
                          style={{ accentColor: '#ef4444' }}
                        />
                        {copy.nonChangeCheck}
                      </label>
                    </div>
                    {!form.isNonChangeable && (
                      <input
                        type="text"
                        value={form.changePolicy}
                        onChange={(e) => updateField('changePolicy', e.target.value)}
                        placeholder={copy.changePh}
                        style={{ ...inputStyle, fontSize: '0.75rem' }}
                      />
                    )}
                    <div style={{ marginTop: '0.35rem', fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                      {buildCruiseChangePolicyText(form)}
                    </div>
                  </div>

                  <div style={{ padding: '0.75rem', borderRadius: '10px', background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
                      <label style={{ ...labelStyle, color: 'var(--text-main)', margin: 0 }}>{copy.refundLbl}</label>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.72rem', fontWeight: 700, color: form.isNonRefundable ? '#ef4444' : 'var(--text-muted)', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(form.isNonRefundable)}
                          onChange={(e) => updateField('isNonRefundable', e.target.checked)}
                          style={{ accentColor: '#ef4444' }}
                        />
                        {copy.nonRefundCheck}
                      </label>
                    </div>
                    {!form.isNonRefundable && (
                      <input
                        type="text"
                        value={form.refundPolicy}
                        onChange={(e) => updateField('refundPolicy', e.target.value)}
                        placeholder={copy.refundPh}
                        style={{ ...inputStyle, fontSize: '0.75rem' }}
                      />
                    )}
                    <div style={{ marginTop: '0.35rem', fontSize: '0.71rem', color: 'var(--text-muted)' }}>
                      {buildCruiseRefundPolicyText(form)}
                    </div>
                  </div>
                </div>

                {/* Auto Passport & Immigration Clause */}
                <div style={{ padding: '0.75rem 0.85rem', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.06)', border: '1px solid rgba(16, 185, 129, 0.25)', fontSize: '0.75rem', color: 'var(--text-main)', lineHeight: 1.45 }}>
                  <strong style={{ color: '#10b981' }}>{copy.passportTitle}</strong>{' '}
                  {getCruisePassportClause(lang)}
                </div>

                <div>
                  <label style={labelStyle}>{copy.extraNotesLbl}</label>
                  <textarea
                    rows={2}
                    value={form.extraNotes}
                    onChange={(e) => updateField('extraNotes', e.target.value)}
                    placeholder={copy.extraNotesPh}
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT PANE: STICKY LIVE PREVIEW */}
          <div
            style={{
              position: 'sticky',
              top: '1rem',
              background: 'var(--bg-card)',
              border: '1px solid var(--border)',
              borderRadius: '14px',
              overflow: 'hidden'
            }}
          >
            <div
              className="no-print-area"
              style={{
                padding: '0.75rem 1rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
                background: 'var(--bg-surface)'
              }}
            >
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Live Preview Output
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                {renderLanguageSwitcher(true)}
                <div style={{ display: 'inline-flex', gap: '0.3rem', background: 'var(--bg-card)', padding: '3px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  {[
                    { id: 'whatsapp', label: copy.tabWa },
                    { id: 'document', label: copy.tabDoc },
                    { id: 'both', label: copy.tabBoth }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setPreviewMode(tab.id)}
                      style={{
                        border: 'none',
                        borderRadius: '6px',
                        padding: '4px 10px',
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        background: previewMode === tab.id ? neonBlue : 'transparent',
                        color: previewMode === tab.id ? '#ffffff' : 'var(--text-muted)'
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ padding: '1rem', maxHeight: 'calc(100vh - 150px)', overflowY: 'auto' }}>
              <CruiseBrochurePreview form={form} viewMode={previewMode} isLight={isLight} />
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={showResetConfirm}
        title={copy.resetModalTitle}
        message={copy.resetModalMsg}
        confirmText={copy.resetConfirmBtn}
        cancelText={copy.resetCancelBtn}
        confirmVariant="warning"
        onConfirm={performResetForm}
        onCancel={() => setShowResetConfirm(false)}
      />
    </>
  );
};

export default CruiseBrochureForm;
