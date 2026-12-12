import { BI_CHART_COLORS } from './formatters.js';

export const COUNTRIES = [
  'Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda', 'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan',
  'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi',
  'Cabo Verde', 'Cambodia', 'Cameroon', 'Canada', 'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia', 'Comoros', 'Congo', 'Costa Rica', 'Croatia', 'Cuba', 'Cyprus', 'Czechia',
  'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea', 'Eritrea', 'Estonia', 'Eswatini', 'Ethiopia', 'Fiji', 'Finland', 'France',
  'Gabon', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Grenada', 'Guatemala', 'Guinea', 'Guinea-Bissau', 'Guyana', 'Haiti', 'Honduras', 'Hong Kong', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy',
  'Jamaica', 'Japan', 'Jordan', 'Kazakhstan', 'Kenya', 'Kiribati', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya', 'Liechtenstein', 'Lithuania', 'Luxembourg', 'Macau',
  'Madagascar', 'Malawi', 'Malaysia', 'Maldives', 'Mali', 'Malta', 'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico', 'Micronesia', 'Moldova', 'Monaco', 'Mongolia', 'Montenegro', 'Morocco', 'Mozambique', 'Myanmar',
  'Namibia', 'Nauru', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Niger', 'Nigeria', 'North Korea', 'North Macedonia', 'Norway', 'Oman', 'Pakistan', 'Palau', 'Palestine State', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal',
  'Qatar', 'Romania', 'Russia', 'Rwanda', 'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Vincent and the Grenadines', 'Samoa', 'San Marino', 'Sao Tome and Principe', 'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands', 'Somalia', 'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname', 'Sweden', 'Switzerland', 'Syria', 'Taiwan',
  'Tajikistan', 'Tanzania', 'Thailand', 'Timor-Leste', 'Togo', 'Tonga', 'Trinidad and Tobago', 'Tunisia', 'Turkey', 'Turkmenistan', 'Tuvalu', 'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States of America', 'Uruguay', 'Uzbekistan', 'Vanuatu', 'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe'
];

export const POPULAR_DESTINATIONS = [
  'Indonesia',
  'Japan',
  'Singapore',
  'Thailand',
  'Malaysia',
  'South Korea',
  'Australia',
  'Switzerland'
];

export const POPULAR_ROOM_TYPES = [
  '1x Standard Twin',
  '1x Deluxe Double',
  '1x Deluxe Twin',
  '1x Family Room',
  '2x Connecting Rooms'
];

export const POPULAR_SUPPLIERS = [
  'Hotelbeds',
  'MG Bedbank',
  'Agoda',
  'WebBeds',
  'Expedia TAAP',
  'Direct Hotel'
];

export const NIGHT_PRESETS = [1, 2, 3, 5, 7];
export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const CHART_COLORS = BI_CHART_COLORS.series;

export const IMPORT_TEMPLATE_HEADERS = [
  'Hotel Name',
  'Confirmation Number',
  'Room Type',
  'Check In',
  'Check Out',
  'Region',
  'Guest List',
  'Supplier Name',
  'Supplier Code',
  'Staff',
  'Status'
];

export const HOTEL_EXPORT_COLUMNS = [
  { header: 'Hotel Name', key: 'hotelName', format: null },
  { header: 'Confirmation Number', key: 'confirmationNumber', format: null },
  { header: 'Room Type', key: 'roomType', format: null },
  { header: 'Check In', key: 'checkIn', format: null },
  { header: 'Check Out', key: 'checkOut', format: null },
  { header: 'Nights', key: 'nights', format: null },
  { header: 'Region', key: 'region', format: null },
  { header: 'Guest List', key: 'guestList', format: null },
  { header: 'Supplier Name', key: 'supplierName', format: null },
  { header: 'Supplier Code', key: 'supplierCode', format: null },
  { header: 'Staff', key: 'staff', format: null },
  { header: 'Status', key: 'status', format: null }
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

export const calculateStayNights = (checkIn, checkOut) => {
  const inDate = parseLocalDay(checkIn);
  const outDate = parseLocalDay(checkOut);
  if (!inDate || !outDate) return null;
  const diff = Math.round((outDate - inDate) / 86400000);
  return diff >= 0 ? diff : null;
};

export const parseRoomMultiplier = (roomType) => {
  if (!roomType) return 1;
  const match = String(roomType).trim().match(/^(\d+)\s*x\b/i);
  if (!match) return 1;
  const count = parseInt(match[1], 10);
  return Number.isFinite(count) && count > 0 ? count : 1;
};

export const parseGuestNames = (guestList) => {
  if (!guestList) return [];
  return String(guestList)
    .split(/[\n,]+/)
    .map((g) => g.trim())
    .filter(Boolean);
};

export const formatDisplayDate = (dateStr, includeYear = true) => {
  const d = parseLocalDay(dateStr);
  if (!d) return dateStr || '-';
  return d.toLocaleDateString(
    'en-GB',
    includeYear ? { day: '2-digit', month: 'short', year: 'numeric' } : { day: '2-digit', month: 'short' }
  );
};

export const isCancelledHotel = (status) => status === 'Cancel' || status === 'Cancelled';

export const getDayDiffFromToday = (dateStr) => {
  const target = parseLocalDay(dateStr);
  if (!target) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((target - today) / 86400000);
};

export const getStatusMeta = (status, isLight) => {
  if (status === 'Active') {
    return { label: 'In-House', badgeClass: 'badge-success', customStyle: null, dotColor: '#10b981' };
  }
  if (status === 'Upcoming') {
    return { label: 'Upcoming', badgeClass: 'badge-primary', customStyle: null, dotColor: '#00a8ff' };
  }
  if (isCancelledHotel(status)) {
    return { label: 'Cancelled', badgeClass: 'badge-danger', customStyle: null, dotColor: '#ef4444' };
  }
  return {
    label: 'Checked-Out',
    badgeClass: '',
    customStyle: {
      background: isLight ? '#f1f5f9' : 'rgba(148, 163, 184, 0.14)',
      color: isLight ? '#475569' : '#94a3b8',
      border: `1px solid ${isLight ? '#cbd5e1' : 'rgba(148, 163, 184, 0.25)'}`
    },
    dotColor: '#64748b'
  };
};
