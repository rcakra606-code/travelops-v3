import { Archive } from 'lucide-react';

/**
 * Reusable 1-click toggle pill for expanding active-year queries to load older historical archives.
 */
const ArchiveToggleButton = ({ includeArchive, onToggle, compact = false }) => (
  <button
    type="button"
    onClick={onToggle}
    title={
      includeArchive
        ? 'Kembali fokus ke data aktif + 2 tahun terakhir agar lebih ringan'
        : 'Muat seluruh data arsip historis (> 2 tahun lalu) dari database'
    }
    aria-pressed={includeArchive}
    style={{
      border: `1px solid ${includeArchive ? 'var(--primary)' : 'var(--border)'}`,
      background: includeArchive ? 'var(--primary-soft)' : 'transparent',
      color: includeArchive ? 'var(--primary)' : 'var(--text-muted)',
      borderRadius: '999px',
      padding: compact ? '0.24rem 0.62rem' : '0.32rem 0.72rem',
      fontSize: '0.73rem',
      fontWeight: 700,
      cursor: 'pointer',
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.35rem',
      whiteSpace: 'nowrap',
      transition: 'border-color 0.15s, background-color 0.15s, color 0.15s'
    }}
  >
    <Archive size={12} aria-hidden="true" />
    {includeArchive ? 'Semua Arsip Aktif' : 'Muat Arsip Lama'}
  </button>
);

export default ArchiveToggleButton;
