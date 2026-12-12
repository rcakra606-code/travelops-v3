import { BI_CHART_COLORS } from './formatters.js';

export const PRODUCT_TYPES = [
  'eSIM',
  'Travel SIM Card',
  'Pocket WiFi / Modem',
  'Roaming Data Pass'
];

export const POPULAR_REGIONS = [
  'Japan',
  'South Korea',
  'Singapore & Malaysia',
  'China / HK / Macau',
  'Europe / Schengen',
  'USA & Canada',
  'Australia & NZ',
  'Thailand',
  'Taiwan',
  'Global Multi-Country'
];

export const POPULAR_BANKS = [
  'BCA',
  'Mandiri',
  'BNI',
  'BRI',
  'CIMB Niaga',
  'Permata',
  'Bank Jago',
  'SeaBank'
];

export const DEPOSIT_PRESETS = [0, 300000, 500000, 750000, 1000000];
export const DURATION_PRESETS = [3, 5, 7, 10, 14, 15, 30];

export const COUNTRIES = [
  'Global Multi-Country',
  'Europe / Schengen',
  'Southeast Asia (ASEAN)',
  'China / HK / Macau',
  'Singapore & Malaysia',
  'USA & Canada',
  'Australia & NZ',
  'Middle East',
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan',
  'Bahamas', 'Bahrain', 'Bangladesh', 'Belgium', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina', 'Brazil', 'Brunei', 'Bulgaria',
  'Cambodia', 'Canada', 'Chile', 'China', 'Colombia', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus', 'Czechia',
  'Denmark', 'Dominican Republic', 'Ecuador', 'Egypt', 'Estonia', 'Fiji', 'Finland', 'France',
  'Georgia', 'Germany', 'Greece', 'Hong Kong', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Ireland', 'Israel', 'Italy',
  'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Macau',
  'Madagascar', 'Malaysia', 'Maldives', 'Malta', 'Mauritius', 'Mexico', 'Monaco', 'Mongolia', 'Montenegro', 'Morocco', 'Myanmar',
  'Nepal', 'Netherlands', 'New Zealand', 'Norway', 'Oman', 'Pakistan', 'Palestine', 'Panama', 'Peru', 'Philippines', 'Poland', 'Portugal',
  'Qatar', 'Romania', 'Russia', 'Saudi Arabia', 'Serbia', 'Seychelles', 'Singapore', 'Slovakia', 'Slovenia', 'South Africa', 'South Korea', 'Spain', 'Sri Lanka', 'Sweden', 'Switzerland', 'Taiwan',
  'Tanzania', 'Thailand', 'Timor-Leste', 'Tunisia', 'Turkey', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Vietnam'
];

export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const CHART_COLORS = BI_CHART_COLORS.series;

export const IMPORT_TEMPLATE_HEADERS = [
  'Traveler Name',
  'Phone / WhatsApp',
  'Product Type',
  'Coverage Region',
  'Start Date',
  'End Date',
  'Est. Pickup Date',
  'Pickup Date',
  'Return Date',
  'Deposit Status',
  'Deposit Amount',
  'Bank',
  'Account Number',
  'Account Holder',
  'Staff'
];

export const TELECOM_EXPORT_COLUMNS = [
  { header: 'Traveler Name', key: 'nama', format: null },
  { header: 'Phone / WhatsApp', key: 'noTelephone', format: null },
  { header: 'Product Type', key: 'typeProduct', format: null },
  { header: 'Coverage Region', key: 'region', format: null },
  { header: 'Start Date', key: 'tanggalMulai', format: null },
  { header: 'End Date', key: 'tanggalSelesai', format: null },
  { header: 'Days', key: 'roamingDays', format: null },
  { header: 'Lifecycle Status', key: 'lifecycleStatus', format: null },
  { header: 'Est. Pickup Date', key: 'estimasiPengambilan', format: null },
  { header: 'Pickup / Sent Date', key: 'tanggalPengambilan', format: null },
  { header: 'Return Date', key: 'tanggalPengembalian', format: null },
  { header: 'Deposit Status', key: 'depositStatus', format: null },
  { header: 'Deposit Amount (IDR)', key: 'jumlahDeposit', format: 'currency' },
  { header: 'Refund Bank', key: 'bank', format: null },
  { header: 'Account Number', key: 'noRekening', format: null },
  { header: 'Account Holder', key: 'namaRekening', format: null },
  { header: 'Consultant (PIC)', key: 'staff', format: null }
];

export const parseLocalDay = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const clean = raw.trim().substring(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return null;
  const parsed = new Date(`${clean}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export const toDateInputStr = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const addDaysToDateStr = (dateStr, days) => {
  const base = parseLocalDay(dateStr) || new Date();
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  return toDateInputStr(next);
};

export const formatDisplayDate = (dateStr, includeYear = true) => {
  const d = parseLocalDay(dateStr);
  if (!d) return dateStr || '-';
  return d.toLocaleDateString(
    'en-GB',
    includeYear
      ? { day: '2-digit', month: 'short', year: 'numeric' }
      : { day: '2-digit', month: 'short' }
  );
};

export const getDayDiffFromToday = (dateStr) => {
  const target = parseLocalDay(dateStr);
  if (!target) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
};

export const getRoamingDaysCount = (startStr, endStr) => {
  const s = parseLocalDay(startStr);
  const e = parseLocalDay(endStr);
  if (!s || !e || e < s) return null;
  return Math.round((e - s) / 86400000) + 1;
};

export const formatIdr = (val) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0
  }).format(Number(val) || 0);

export const normalizeWhatsAppDigits = (phone) => {
  if (!phone) return '';
  let digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  }
  return digits;
};

export const checkRequiresPhysicalReturn = (typeProduct, jumlahDeposit, depositStatus) => {
  const lower = String(typeProduct || '').toLowerCase();
  const isHardware =
    lower.includes('wifi') ||
    lower.includes('modem') ||
    lower.includes('router') ||
    lower.includes('mifi') ||
    lower.includes('pocket');
  const hasDeposit = Number(jumlahDeposit) > 0 || depositStatus === 'Sudah';
  return isHardware || hasDeposit;
};

export const getLifecycleMeta = (lifecycle, isLight) => {
  if (lifecycle === 'Completed') {
    return { label: 'Completed', badgeClass: 'badge-success', customStyle: null };
  }
  if (lifecycle === 'Overdue Return') {
    return { label: 'Overdue Return', badgeClass: 'badge-danger', customStyle: null };
  }
  if (lifecycle === 'Return Due') {
    return { label: 'Return Due', badgeClass: 'badge-warning', customStyle: null };
  }
  if (lifecycle === 'Active Roaming') {
    return {
      label: 'Active Roaming',
      badgeClass: 'badge-primary',
      customStyle: isLight
        ? {
            background: 'rgba(0, 168, 255, 0.14)',
            color: '#0284c7',
            border: '1px solid rgba(2, 132, 199, 0.28)'
          }
        : null
    };
  }
  if (lifecycle === 'Handed Over') {
    return {
      label: 'Handed Over',
      badgeClass: 'badge-primary',
      customStyle: {
        background: isLight ? 'rgba(16, 185, 129, 0.12)' : 'rgba(16, 185, 129, 0.18)',
        color: isLight ? '#047857' : '#34d399',
        border: '1px solid rgba(16, 185, 129, 0.3)'
      }
    };
  }
  return {
    label: 'Upcoming',
    badgeClass: 'badge-warning',
    customStyle: {
      background: isLight ? 'rgba(99, 102, 241, 0.1)' : 'rgba(99, 102, 241, 0.18)',
      color: isLight ? '#4338ca' : '#a5b4fc',
      border: '1px solid rgba(99, 102, 241, 0.28)'
    }
  };
};

export const getDepositMeta = (status, amount, isLight) => {
  const num = Number(amount) || 0;
  if (status === 'Refunded') {
    return { label: 'Refunded', badgeClass: 'badge-success', customStyle: null };
  }
  if (status === 'Sudah') {
    return { label: 'Deposit Held', badgeClass: 'badge-warning', customStyle: null };
  }
  if (status === 'Belum' && num > 0) {
    return { label: 'Pending Deposit', badgeClass: 'badge-danger', customStyle: null };
  }
  return {
    label: 'No Deposit',
    badgeClass: 'badge-neutral',
    customStyle: {
      background: isLight ? '#f1f5f9' : 'rgba(148, 163, 184, 0.14)',
      color: 'var(--text-muted)',
      border: '1px solid var(--border)'
    }
  };
};

export const getTelecomStepperStage = (item) => {
  if (item.lifecycleStatus === 'Completed') return 3;
  if (
    item.lifecycleStatus === 'Active Roaming' ||
    item.lifecycleStatus === 'Return Due' ||
    item.lifecycleStatus === 'Overdue Return'
  ) {
    return 2;
  }
  if (item.tanggalPengambilan || item.lifecycleStatus === 'Handed Over') return 1;
  return 0;
};
