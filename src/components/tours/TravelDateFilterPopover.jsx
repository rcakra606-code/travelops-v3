import { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Search, ArrowUp, ArrowDown, X, Check } from 'lucide-react';
import {
  buildSortedTravelDateOptions,
  formatDateShortLabel,
  getSearchableDateStrings
} from '../../utils/dateHelpers';

const EMPTY_DATE_FILTER = { exactDate: '', query: '', includeOngoing: false };

const TravelDateFilterPopover = ({
  tours = [],
  dateFilter = EMPTY_DATE_FILTER,
  onChangeDateFilter,
  sortConfig,
  onSortDirection,
  isLight = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, maxHeight: 380 });
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const exactDate = dateFilter?.exactDate || '';
  const query = dateFilter?.query || '';
  const includeOngoing = Boolean(dateFilter?.includeOngoing);
  const hasFilter = Boolean(exactDate || query.trim());

  const activeDirection =
    sortConfig?.key === 'departureDate' ? sortConfig.direction : 'asc';

  const dateOptions = useMemo(
    () => buildSortedTravelDateOptions(tours, activeDirection),
    [tours, activeDirection]
  );

  const filteredDateOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return dateOptions;
    return dateOptions.filter((opt) =>
      getSearchableDateStrings(opt.iso).some((s) => s.includes(q))
    );
  }, [dateOptions, query]);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const width = 300;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const left = Math.max(12, Math.min(rect.left, vw - width - 12));
    const spaceBelow = vh - rect.bottom - 16;
    const top = spaceBelow >= 240 ? rect.bottom + 6 : Math.max(12, rect.top - Math.min(400, rect.top - 16) - 6);
    const maxHeight = Math.max(220, Math.min(410, spaceBelow >= 240 ? spaceBelow : rect.top - 18));
    setCoords({ top, left, maxHeight });
  };

  useEffect(() => {
    if (!isOpen) return undefined;
    updatePosition();

    const handleOutsideClick = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isOpen]);

  const triggerLabel = exactDate
    ? formatDateShortLabel(exactDate)
    : query.trim()
      ? query.trim()
      : 'Filter Tgl...';

  const applyUpdate = (patch) => {
    onChangeDateFilter({
      exactDate,
      query,
      includeOngoing,
      ...patch
    });
  };

  return (
    <>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', width: '100%' }}>
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          title="Filter atau cari Travel Dates tertentu"
          style={{
            width: '100%',
            height: '26px',
            padding: hasFilter ? '0.2rem 1.45rem 0.2rem 0.42rem' : '0.2rem 0.45rem',
            fontSize: '0.73rem',
            background: hasFilter
              ? isLight
                ? '#e0f2fe'
                : 'rgba(56, 189, 248, 0.16)'
              : 'var(--bg-surface)',
            border: `1px solid ${hasFilter ? 'var(--primary)' : 'var(--border)'}`,
            borderRadius: '6px',
            color: hasFilter ? 'var(--primary)' : 'var(--text-muted)',
            fontWeight: hasFilter ? '700' : '500',
            display: 'flex',
            alignItems: 'center',
            gap: '0.32rem',
            cursor: 'pointer',
            overflow: 'hidden',
            textAlign: 'left'
          }}
        >
          <Calendar size={11} style={{ flexShrink: 0, opacity: hasFilter ? 1 : 0.75 }} />
          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              flex: 1
            }}
          >
            {triggerLabel}
          </span>
        </button>

        {hasFilter && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onChangeDateFilter(EMPTY_DATE_FILTER);
            }}
            title="Hapus filter tanggal"
            style={{
              position: 'absolute',
              right: '4px',
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'transparent',
              border: 'none',
              color: 'var(--primary)',
              cursor: 'pointer',
              padding: '2px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={11} />
          </button>
        )}
      </div>

      {isOpen &&
        createPortal(
          <div
            ref={popoverRef}
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: '300px',
              maxHeight: `${coords.maxHeight}px`,
              zIndex: 9999,
              background: isLight ? '#ffffff' : '#0f172a',
              border: `1px solid ${isLight ? '#cbd5e1' : 'rgba(148, 163, 184, 0.28)'}`,
              borderRadius: '12px',
              boxShadow: isLight
                ? '0 16px 36px rgba(15, 23, 42, 0.16)'
                : '0 20px 44px rgba(0, 0, 0, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '0.65rem 0.85rem',
                borderBottom: '1px solid var(--border)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: isLight ? '#f8fafc' : 'rgba(30, 41, 59, 0.85)'
              }}
            >
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--text-main)' }}>
                Filter &amp; Urutan Travel Dates
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                {hasFilter && (
                  <button
                    type="button"
                    onClick={() => onChangeDateFilter(EMPTY_DATE_FILTER)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#ef4444',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      padding: '2px 4px'
                    }}
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: '2px',
                    display: 'inline-flex'
                  }}
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.65rem', overflowY: 'auto' }}>
              {/* Sort Order Controls */}
              <div>
                <div style={{ fontSize: '0.69rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.32rem' }}>
                  Urutan Kronologis (Tanggal · Bulan · Tahun)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem' }}>
                  {[
                    { dir: 'asc', label: 'Terawal → Akhir', icon: ArrowUp },
                    { dir: 'desc', label: 'Terbaru → Awal', icon: ArrowDown }
                  ].map((item) => {
                    const active = sortConfig?.key === 'departureDate' && sortConfig?.direction === item.dir;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.dir}
                        type="button"
                        onClick={() => onSortDirection(item.dir)}
                        style={{
                          padding: '0.36rem 0.5rem',
                          borderRadius: '7px',
                          border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                          background: active
                            ? isLight
                              ? '#e0f2fe'
                              : 'rgba(56, 189, 248, 0.16)'
                            : 'var(--bg-surface)',
                          color: active ? 'var(--primary)' : 'var(--text-muted)',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '0.28rem'
                        }}
                      >
                        <Icon size={12} /> {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Exact Date Picker */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.69rem',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    marginBottom: '0.3rem'
                  }}
                >
                  Cari Tanggal Tertentu
                </label>
                <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                  <input
                    type="date"
                    value={exactDate}
                    onChange={(e) => applyUpdate({ exactDate: e.target.value })}
                    style={{
                      flex: 1,
                      padding: '0.34rem 0.5rem',
                      fontSize: '0.76rem',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      borderRadius: '7px',
                      color: 'var(--text-main)'
                    }}
                  />
                  {exactDate && (
                    <button
                      type="button"
                      onClick={() => applyUpdate({ exactDate: '' })}
                      title="Hapus tanggal terpilih"
                      style={{
                        padding: '0.34rem 0.48rem',
                        borderRadius: '7px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-surface)',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        display: 'inline-flex'
                      }}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>
              </div>

              {/* Text Search */}
              <div style={{ position: 'relative' }}>
                <Search
                  size={12}
                  style={{
                    position: 'absolute',
                    left: '0.55rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)',
                    pointerEvents: 'none'
                  }}
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => applyUpdate({ query: e.target.value })}
                  placeholder="Ketik mis. 15 Dec, Dec 2026, 2027..."
                  style={{
                    width: '100%',
                    padding: '0.34rem 1.6rem 0.34rem 1.7rem',
                    fontSize: '0.75rem',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    borderRadius: '7px',
                    color: 'var(--text-main)',
                    outline: 'none'
                  }}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => applyUpdate({ query: '' })}
                    style={{
                      position: 'absolute',
                      right: '0.35rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--text-muted)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      padding: '2px'
                    }}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>

              {/* Ongoing Range Checkbox */}
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  fontSize: '0.72rem',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  userSelect: 'none'
                }}
              >
                <input
                  type="checkbox"
                  checked={includeOngoing}
                  onChange={(e) => applyUpdate({ includeOngoing: e.target.checked })}
                  style={{ width: '14px', height: '14px', accentColor: 'var(--primary)', cursor: 'pointer' }}
                />
                <span>Termasuk trip sedang berlangsung di tanggal ini</span>
              </label>

              {/* Chronologically Sorted Available Departure Dates */}
              <div>
                <div
                  style={{
                    fontSize: '0.69rem',
                    fontWeight: 700,
                    color: 'var(--text-muted)',
                    marginBottom: '0.32rem',
                    display: 'flex',
                    justifyContent: 'space-between'
                  }}
                >
                  <span>Daftar Tanggal Keberangkatan</span>
                  <span>{filteredDateOptions.length} tgl</span>
                </div>

                <div
                  style={{
                    maxHeight: '165px',
                    overflowY: 'auto',
                    border: '1px solid var(--border)',
                    borderRadius: '8px',
                    background: 'var(--bg-surface)',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  {filteredDateOptions.length === 0 ? (
                    <div style={{ padding: '0.75rem', fontSize: '0.73rem', color: 'var(--text-muted)', textAlign: 'center' }}>
                      Tidak ada tanggal keberangkatan yang cocok.
                    </div>
                  ) : (
                    filteredDateOptions.map((opt) => {
                      const selected = exactDate === opt.iso;
                      return (
                        <button
                          key={opt.iso}
                          type="button"
                          onClick={() => {
                            applyUpdate({ exactDate: selected ? '' : opt.iso });
                            setIsOpen(false);
                          }}
                          style={{
                            width: '100%',
                            padding: '0.42rem 0.6rem',
                            border: 'none',
                            borderBottom: '1px solid var(--border)',
                            background: selected
                              ? isLight
                                ? '#e0f2fe'
                                : 'rgba(56, 189, 248, 0.16)'
                              : 'transparent',
                            color: selected ? 'var(--primary)' : 'var(--text-main)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '0.5rem',
                            cursor: 'pointer',
                            textAlign: 'left',
                            fontSize: '0.75rem'
                          }}
                        >
                          <span className="font-mono" style={{ fontWeight: selected ? 800 : 600, display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                            {selected && <Check size={12} />}
                            {opt.label}
                          </span>
                          <span style={{ fontSize: '0.69rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                            {opt.count} trip · {opt.pax} pax
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default TravelDateFilterPopover;
