import { BI_CHART_COLORS } from './formatters.js';

export const SALES_TARGET_PRESETS = [
  { label: 'Rp 100M', value: 100000000 },
  { label: 'Rp 250M', value: 250000000 },
  { label: 'Rp 500M', value: 500000000 },
  { label: 'Rp 750M', value: 750000000 },
  { label: 'Rp 1B', value: 1000000000 }
];

export const MARGIN_TARGET_PRESETS = [8, 10, 12, 15, 20];

export const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

export const CHART_COLORS = BI_CHART_COLORS.series;

export const IMPORT_TEMPLATE_HEADERS = [
  'Period',
  'Consultant',
  'Target Sales (IDR)',
  'Target Profit (IDR)',
  'Actual Sales (IDR)',
  'Actual Profit (IDR)'
];

export const formatNumberId = (value) =>
  new Intl.NumberFormat('id-ID').format(Math.round(Number(value) || 0));

export const formatIdr = (value) => {
  const num = Math.round(Number(value) || 0);
  if (num < 0) return `-Rp ${formatNumberId(Math.abs(num))}`;
  return `Rp ${formatNumberId(num)}`;
};

export const formatCompactIdr = (val) => {
  const num = Number(val) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1000000000) return `${sign}Rp ${(abs / 1000000000).toFixed(2)}B`;
  if (abs >= 1000000) return `${sign}Rp ${(abs / 1000000).toFixed(1)}M`;
  if (abs >= 1000) return `${sign}Rp ${(abs / 1000).toFixed(0)}K`;
  return `${sign}Rp ${formatNumberId(abs)}`;
};

export const formatPercent = (value, decimals = 1) => {
  if (Number.isNaN(value) || !Number.isFinite(value)) return '0.0%';
  return `${value.toFixed(decimals)}%`;
};

export const getCurrentMonthString = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  return `${yyyy}-${mm}`;
};

export const shiftMonthString = (periodStr, deltaMonths) => {
  const match = String(periodStr || '').match(/^(\d{4})-(\d{2})$/);
  const baseYear = match ? Number(match[1]) : new Date().getFullYear();
  const baseMonthIdx = match ? Number(match[2]) - 1 : new Date().getMonth();
  const d = new Date(baseYear, baseMonthIdx + deltaMonths, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

export const formatPeriodLabel = (periodStr) => {
  const match = String(periodStr || '').match(/^(\d{4})-(\d{2})$/);
  if (!match) return periodStr || '-';
  const monthIdx = Number(match[2]) - 1;
  const mName = MONTH_NAMES_SHORT[monthIdx] || match[2];
  return `${mName} ${match[1]}`;
};

export const periodMatchesHorizon = (periodStr, horizonMode, selectedPeriod, selectedYear, selectedQuarter) => {
  if (!periodStr) return false;
  if (horizonMode === 'all') return true;
  if (horizonMode === 'month') return periodStr === selectedPeriod;
  if (!periodStr.startsWith(`${selectedYear}-`)) return false;
  if (horizonMode === 'year') return true;
  if (horizonMode === 'quarter') {
    const m = Number(periodStr.substring(5, 7));
    if (!m) return false;
    const q = Math.ceil(m / 3);
    return `Q${q}` === selectedQuarter;
  }
  return periodStr === selectedPeriod;
};

export const formatLastUpdatedWib = (isoStr) => {
  if (!isoStr) return '';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return '';
  const datePart = dt.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
  const timePart = dt.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
  return `${datePart} · ${timePart} WIB`;
};

export const formatRelativeTimeId = (isoStr) => {
  if (!isoStr) return '';
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return '';
  const diffSec = Math.floor((Date.now() - dt.getTime()) / 1000);
  if (diffSec < 0) return 'Terjadwal';
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} menit lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay} hari lalu`;
  return `${Math.floor(diffDay / 30)} bulan lalu`;
};

export const toDatetimeLocalInput = (isoStr) => {
  const dt = isoStr ? new Date(isoStr) : new Date();
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
};
