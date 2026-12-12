import { BI_CHART_COLORS } from './formatters.js';

export const POPULAR_CRUISE_BRANDS = [
  'Royal Caribbean',
  'Resorts World Cruises',
  'Disney Cruise Line',
  'Princess Cruises',
  'MSC Cruises',
  'Celebrity Cruises',
  'Norwegian Cruise Line',
  'Costa Cruises'
];

export const BRAND_SHIPS_MAP = {
  'Royal Caribbean': [
    'Ovation of the Seas',
    'Anthem of the Seas',
    'Spectrum of the Seas',
    'Quantum of the Seas',
    'Icon of the Seas',
    'Symphony of the Seas'
  ],
  'Resorts World Cruises': ['Genting Dream', 'Resorts World One', 'Star Scorpio'],
  'Disney Cruise Line': ['Disney Adventure', 'Disney Wish', 'Disney Treasure', 'Disney Wonder'],
  'Princess Cruises': ['Diamond Princess', 'Discovery Princess', 'Sun Princess', 'Royal Princess'],
  'MSC Cruises': ['MSC Bellissima', 'MSC World Europa', 'MSC Euribia'],
  'Celebrity Cruises': ['Celebrity Solstice', 'Celebrity Millennium', 'Celebrity Edge', 'Celebrity Ascent'],
  'Norwegian Cruise Line': ['Norwegian Spirit', 'Norwegian Prima', 'Norwegian Encore'],
  'Costa Cruises': ['Costa Serena', 'Costa Toscana', 'Costa Smeralda']
};

export const DEFAULT_SHIP_SUGGESTIONS = [
  'Genting Dream',
  'Disney Adventure',
  'Ovation of the Seas',
  'Anthem of the Seas',
  'Diamond Princess',
  'MSC Bellissima'
];

export const POPULAR_CABIN_TYPES = [
  '1x Interior Stateroom',
  '1x Oceanview Stateroom',
  '1x Balcony Stateroom',
  '1x Palace / Junior Suite',
  '2x Connecting Balcony'
];

export const POPULAR_ROUTES = [
  'Singapore - Penang - Phuket - Singapore',
  'Singapore - Port Klang (KL) - Singapore',
  'Singapore - High Seas - Singapore',
  'Yokohama - Shimizu (Mt. Fuji) - Kobe - Busan - Yokohama',
  'Barcelona - Marseille - Rome - Naples - Barcelona'
];

export const VOYAGE_NIGHT_PRESETS = [2, 3, 4, 5, 7, 10];
export const PAYMENT_LEAD_PRESETS = [90, 60, 45, 30];

export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const CHART_COLORS = BI_CHART_COLORS.series;

export const IMPORT_TEMPLATE_HEADERS = [
  'Cruise Brand',
  'Ship Name',
  'Reservation Code',
  'Cabin / Category',
  'Sailing Start',
  'Sailing End',
  'Final Payment Date',
  'Route',
  'Lead Passenger (PIC)',
  'Accompanying Passengers',
  'Phone Number',
  'Email',
  'Staff',
  'Status'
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

export const calculateVoyageNights = (sailingStart, sailingEnd) => {
  const inDate = parseLocalDay(sailingStart);
  const outDate = parseLocalDay(sailingEnd);
  if (!inDate || !outDate) return null;
  const diff = Math.round((outDate - inDate) / 86400000);
  return diff >= 0 ? diff : null;
};

export const formatDisplayDate = (dateStr, includeYear = true) => {
  const d = parseLocalDay(dateStr);
  if (!d) return dateStr || '-';
  return d.toLocaleDateString(
    'en-GB',
    includeYear ? { day: '2-digit', month: 'short', year: 'numeric' } : { day: '2-digit', month: 'short' }
  );
};

export const isCancelledCruise = (status) => status === 'Cancel' || status === 'Cancelled';

export const getDayDiffFromToday = (dateStr) => {
  const target = parseLocalDay(dateStr);
  if (!target) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
};

export const splitPassengerInput = (raw) => {
  if (!raw) return [];
  return String(raw)
    .split(/[\n,;]+/)
    .map((p) => p.trim())
    .filter(Boolean);
};

export const buildWhatsAppLink = (phone) => {
  if (!phone) return '';
  let digits = String(phone).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    digits = `62${digits.slice(1)}`;
  }
  return `https://wa.me/${digits}`;
};

export const getStatusMeta = (status, isLight) => {
  if (status === 'Active') {
    return {
      label: 'At Sea',
      badgeClass: 'badge-success',
      customStyle: null,
      dotColor: '#10b981'
    };
  }
  if (status === 'Upcoming') {
    return {
      label: 'Upcoming',
      badgeClass: 'badge-primary',
      customStyle: null,
      dotColor: '#00a8ff'
    };
  }
  if (isCancelledCruise(status)) {
    return {
      label: 'Cancelled',
      badgeClass: 'badge-danger',
      customStyle: null,
      dotColor: '#ef4444'
    };
  }
  return {
    label: 'Completed',
    badgeClass: '',
    customStyle: {
      background: isLight ? '#f1f5f9' : 'rgba(148, 163, 184, 0.14)',
      color: isLight ? '#475569' : '#94a3b8',
      border: `1px solid ${isLight ? '#cbd5e1' : 'rgba(148, 163, 184, 0.25)'}`
    },
    dotColor: '#64748b'
  };
};
