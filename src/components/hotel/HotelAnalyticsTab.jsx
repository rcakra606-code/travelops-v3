import {
  CheckSquare,
  Clock,
  Moon,
  Users as UsersIcon,
  AlertTriangle,
  CheckCircle2,
  CalendarDays,
  Tag,
  Share2,
  Eye,
  BarChart2,
  MapPin,
  Building
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import BiTooltip from '../bi/BiTooltip';
import { BI_CHART_COLORS } from '../../utils/formatters';
import { formatDisplayDate } from '../../utils/hotelHelpers';

const HotelAnalyticsTab = ({
  overviewMetrics,
  scopeCounts,
  selectedYear,
  isLight,
  subtleSurface,
  chipBorder,
  drillIntoStays,
  setPreviewHotelId,
  handleOpenModal,
  canEditRecord,
  handleCopyText,
  handleCopyGuestPortal
}) => (
  <div className="fade-in">
    {/* 5 Hospitality KPI Cards */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
      <div
        className="card"
        onClick={() => drillIntoStays({ scope: 'active' })}
        style={{ cursor: 'pointer', padding: '1.2rem 1.25rem', borderLeft: '3px solid #10b981' }}
        title="Click to view In-House & Upcoming stays"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
          <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            In-House Today
          </span>
          <span style={{ width: '32px', height: '32px', borderRadius: '9px', background: 'rgba(16, 185, 129, 0.12)', color: '#10b981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckSquare size={17} />
          </span>
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
          {overviewMetrics.inHouseCount}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
          Checked-in guests currently staying
        </div>
      </div>

      <div
        className="card"
        onClick={() => drillIntoStays({ scope: 'soon' })}
        style={{ cursor: 'pointer', padding: '1.2rem 1.25rem', borderLeft: '3px solid var(--primary)' }}
        title="Click to filter stays checking in within 7 days"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
          <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Upcoming Check-Ins
          </span>
          <span style={{ width: '32px', height: '32px', borderRadius: '9px', background: 'rgba(0, 168, 255, 0.12)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Clock size={17} />
          </span>
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
          {overviewMetrics.upcomingCount}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600, marginTop: '0.35rem' }}>
          {overviewMetrics.checkingIn7dCount} arriving in next 7 days
        </div>
      </div>

      <div className="card" style={{ padding: '1.2rem 1.25rem', borderLeft: '3px solid #38bdf8' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
          <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Total Room-Nights
          </span>
          <span style={{ width: '32px', height: '32px', borderRadius: '9px', background: 'rgba(56, 189, 248, 0.14)', color: '#0284c7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Moon size={17} />
          </span>
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
          {overviewMetrics.totalRoomNights}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
          Avg {overviewMetrics.avgNights} nights per booking
        </div>
      </div>

      <div className="card" style={{ padding: '1.2rem 1.25rem', borderLeft: '3px solid #6366f1' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
          <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Guests Managed
          </span>
          <span style={{ width: '32px', height: '32px', borderRadius: '9px', background: 'rgba(99, 102, 241, 0.13)', color: '#6366f1', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UsersIcon size={17} />
          </span>
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
          {overviewMetrics.totalGuests}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
          Across {overviewMetrics.nonCancelledCount} confirmed stays
        </div>
      </div>

      <div
        className="card"
        onClick={() => drillIntoStays({ scope: 'missing_conf' })}
        style={{
          cursor: 'pointer',
          padding: '1.2rem 1.25rem',
          borderLeft: `3px solid ${overviewMetrics.missingConfCount > 0 ? '#f59e0b' : '#10b981'}`
        }}
        title="Click to follow up stays missing a hotel confirmation number"
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
          <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Missing Conf #
          </span>
          <span
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '9px',
              background: overviewMetrics.missingConfCount > 0 ? 'rgba(245, 158, 11, 0.14)' : 'rgba(16, 185, 129, 0.12)',
              color: overviewMetrics.missingConfCount > 0 ? '#f59e0b' : '#10b981',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            {overviewMetrics.missingConfCount > 0 ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
          </span>
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800, color: overviewMetrics.missingConfCount > 0 ? '#f59e0b' : 'var(--text-main)', lineHeight: 1.1 }}>
          {overviewMetrics.missingConfCount}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
          {overviewMetrics.missingConfCount > 0 ? 'Click to input hotel refs ->' : 'All active stays confirmed'}
        </div>
      </div>
    </div>

    {/* Actionable Upcoming Arrivals & In-House Radar (Next 7 Days) */}
    <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem 1.4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CalendarDays size={18} color="var(--primary)" />
            Upcoming Check-Ins &amp; In-House Radar (Next 7 Days)
          </h3>
          <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Verify hotel confirmation numbers, room types, and share guest tracker links ahead of arrival.
          </p>
        </div>

        <button
          type="button"
          className="btn"
          onClick={() => drillIntoStays({ scope: 'soon' })}
          style={{ padding: '0.42rem 0.85rem', fontSize: '0.8rem', background: subtleSurface, border: `1px solid ${chipBorder}`, color: 'var(--primary)' }}
        >
          Open 7-Day Queue ({scopeCounts.soon})
        </button>
      </div>

      {overviewMetrics.radarStays.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {overviewMetrics.radarStays.map((stay) => {
            const isInHouse = stay.status === 'Active';
            const arrivalLabel = isInHouse
              ? 'In-House'
              : stay.diffCheckIn === 0
              ? 'Check-In Today'
              : stay.diffCheckIn === 1
              ? 'Tomorrow'
              : `In ${stay.diffCheckIn}d`;

            return (
              <div
                key={stay.id}
                onClick={() => setPreviewHotelId(stay.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  flexWrap: 'wrap',
                  padding: '0.8rem 1rem',
                  borderRadius: '0.75rem',
                  background: subtleSurface,
                  border: '1px solid var(--border)',
                  cursor: 'pointer',
                  transition: 'border-color 0.15s ease'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: '240px', flex: 1 }}>
                  <span
                    style={{
                      padding: '0.28rem 0.65rem',
                      borderRadius: '999px',
                      fontSize: '0.73rem',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      background: isInHouse
                        ? 'rgba(16, 185, 129, 0.15)'
                        : stay.diffCheckIn !== null && stay.diffCheckIn <= 1
                        ? 'rgba(245, 158, 11, 0.16)'
                        : 'rgba(0, 168, 255, 0.14)',
                      color: isInHouse ? '#10b981' : stay.diffCheckIn !== null && stay.diffCheckIn <= 1 ? '#f59e0b' : 'var(--primary)'
                    }}
                  >
                    {arrivalLabel}
                  </span>

                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, color: 'var(--text-main)', fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <span>{stay.hotelName}</span>
                      {stay.region && <span style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 600 }}>· {stay.region}</span>}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                      {formatDisplayDate(stay.checkIn, false)} → {formatDisplayDate(stay.checkOut, true)}
                      {stay.nights > 0 ? ` (${stay.nights}N)` : ''}
                      {stay.roomType ? ` · ${stay.roomType}` : ''}
                      {stay.guests.length > 0 ? ` · ${stay.guests[0]}${stay.guests.length > 1 ? ` +${stay.guests.length - 1}` : ''}` : ''}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }} onClick={(e) => e.stopPropagation()}>
                  {stay.hasConfirmation ? (
                    <button
                      type="button"
                      onClick={() => handleCopyText(stay.confirmationNumber, `Copied Ref ${stay.confirmationNumber}`)}
                      style={{
                        border: `1px solid ${chipBorder}`,
                        background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.7)',
                        color: 'var(--text-main)',
                        padding: '0.3rem 0.65rem',
                        borderRadius: '0.5rem',
                        fontSize: '0.76rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.35rem'
                      }}
                      title="Click to copy confirmation #"
                    >
                      <Tag size={12} color="var(--primary)" /> {stay.confirmationNumber}
                    </button>
                  ) : canEditRecord(stay.staff) ? (
                    <button
                      type="button"
                      onClick={() => handleOpenModal(stay)}
                      style={{
                        border: '1px dashed rgba(245, 158, 11, 0.55)',
                        background: 'rgba(245, 158, 11, 0.12)',
                        color: '#f59e0b',
                        padding: '0.3rem 0.65rem',
                        borderRadius: '0.5rem',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      + Input Conf #
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: '#f59e0b', fontWeight: 600 }}>Pending Conf #</span>
                  )}

                  <button
                    type="button"
                    className="btn"
                    onClick={() => handleCopyGuestPortal(stay)}
                    style={{
                      padding: '0.36rem 0.6rem',
                      background: isLight ? '#ffffff' : 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      color: 'var(--primary)'
                    }}
                    title="Copy Guest Status Portal Link"
                  >
                    <Share2 size={14} />
                  </button>

                  <button
                    type="button"
                    className="btn"
                    onClick={() => setPreviewHotelId(stay.id)}
                    style={{
                      padding: '0.36rem 0.6rem',
                      background: isLight ? '#ffffff' : 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      color: 'var(--text-main)'
                    }}
                    title="Inspect Stay"
                  >
                    <Eye size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ padding: '1.4rem', textAlign: 'center', borderRadius: '0.75rem', background: subtleSurface, color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          No hotel check-ins or in-house stays scheduled within the next 7 days.
        </div>
      )}
    </div>

    {/* Analytics Grid (2x2 Responsive) */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
      {/* 1. Monthly Stays & Room-Nights Trend */}
      <div className="card">
        <h3 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)' }}>
          <BarChart2 size={18} color="var(--primary)" />
          Monthly Stays &amp; Room-Nights ({selectedYear === 'All' ? 'All Years' : selectedYear})
        </h3>
        <div style={{ height: '270px', width: '100%' }}>
          {overviewMetrics.nonCancelledCount > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overviewMetrics.monthlyBuckets} margin={{ top: 5, right: 12, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                <Bar dataKey="Stays" fill={BI_CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Room-Nights" fill={BI_CHART_COLORS.primarySoft} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No stay activity for this period.
            </div>
          )}
        </div>
      </div>

      {/* 2. Bookings by Consultant */}
      <div className="card">
        <h3 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
          <UsersIcon size={17} color="var(--primary)" />
          Bookings by Consultant (PIC)
        </h3>
        <div style={{ height: '270px', width: '100%' }}>
          {overviewMetrics.staffData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overviewMetrics.staffData} margin={{ top: 5, right: 12, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                <Bar dataKey="Stays" fill={BI_CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
                <Bar dataKey="Room-Nights" fill={BI_CHART_COLORS.emerald} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No consultant data available.
            </div>
          )}
        </div>
      </div>

      {/* 3. Top Destinations (Clickable Drill-Down) */}
      <div className="card">
        <h3 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
          <MapPin size={17} color="var(--primary)" />
          Top Hotel Destinations
        </h3>
        {overviewMetrics.regionData.length > 0 ? (
          <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '1rem', alignItems: 'center', minHeight: '240px' }}>
            <div style={{ height: '180px', width: '160px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={overviewMetrics.regionData.slice(0, 7)} cx="50%" cy="50%" innerRadius={42} outerRadius={72} paddingAngle={3} dataKey="value">
                    {overviewMetrics.regionData.slice(0, 7).map((entry, idx) => (
                      <Cell key={`region-cell-${idx}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
              {overviewMetrics.regionData.slice(0, 6).map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => drillIntoStays({ scope: 'all', search: item.name })}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: subtleSurface,
                    border: '1px solid var(--border)',
                    borderRadius: '0.55rem',
                    padding: '0.42rem 0.7rem',
                    cursor: 'pointer',
                    color: 'var(--text-main)',
                    fontSize: '0.8rem'
                  }}
                  title={`Filter stays in ${item.name}`}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', background: item.color }} />
                    {item.name}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 700 }}>
                    {item.value} ({item.pct}%)
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            No destination records yet.
          </div>
        )}
      </div>

      {/* 4. Top Suppliers / Bedbanks */}
      <div className="card">
        <h3 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-main)' }}>
          <Building size={18} color="var(--primary)" />
          Top Suppliers &amp; Bedbanks
        </h3>
        {overviewMetrics.supplierData.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', justifyContent: 'center', minHeight: '240px' }}>
            {overviewMetrics.supplierData.map((sup) => {
              const maxStays = Math.max(overviewMetrics.supplierData[0]?.stays || 1, 1);
              const widthPct = Math.max(8, Math.round((sup.stays / maxStays) * 100));
              return (
                <div
                  key={sup.name}
                  onClick={() =>
                    drillIntoStays({
                      scope: 'all',
                      search: sup.name === 'Direct / Unspecified' ? '' : sup.name
                    })
                  }
                  style={{ cursor: 'pointer' }}
                  title={`Filter stays booked via ${sup.name}`}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.28rem' }}>
                    <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{sup.name}</span>
                    <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                      {sup.stays} {sup.stays === 1 ? 'stay' : 'stays'} · {sup.roomNights} RN
                    </span>
                  </div>
                  <div style={{ height: '8px', borderRadius: '999px', background: isLight ? '#e2e8f0' : 'rgba(148, 163, 184, 0.14)', overflow: 'hidden' }}>
                    <div style={{ width: `${widthPct}%`, height: '100%', borderRadius: '999px', background: 'linear-gradient(90deg, #00a8ff, #38bdf8)' }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
            No supplier records yet.
          </div>
        )}
      </div>
    </div>
  </div>
);

export default HotelAnalyticsTab;
