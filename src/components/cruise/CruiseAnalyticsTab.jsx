import {
  Ship,
  Anchor,
  Ticket,
  BarChart2,
  Users,
  Compass,
  Eye,
  Moon,
  Share2,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  CreditCard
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
import { formatDisplayDate } from '../../utils/cruiseHelpers';

const CruiseAnalyticsTab = ({
  overviewMetrics,
  scopeCounts,
  selectedYear,
  isLight,
  subtleSurface,
  chipBorder,
  drillIntoVoyages,
  setPreviewCruiseId,
  handleOpenModal,
  handleCopyText,
  handleCopyVoyagePortal,
  canEditRecord
}) => {
  return (
    <div className="fade-in">
      {/* 5 Maritime KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}
      >
        {/* 1. At Sea & Upcoming Sailings */}
        <div
          className="card"
          onClick={() => drillIntoVoyages({ scope: 'active' })}
          style={{
            cursor: 'pointer',
            padding: '1.2rem 1.25rem',
            borderLeft: '3px solid var(--primary)'
          }}
          title="Click to view At Sea & Upcoming voyages"
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.45rem'
            }}
          >
            <span
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              At Sea & Upcoming
            </span>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: 'rgba(0, 168, 255, 0.12)',
                color: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Compass size={17} />
            </span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
            {overviewMetrics.activeAndUpcomingCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600, marginTop: '0.35rem' }}>
            {overviewMetrics.atSeaCount > 0
              ? `${overviewMetrics.atSeaCount} at sea · ${overviewMetrics.sailing14dCount} sailing in 14d`
              : `${overviewMetrics.sailing14dCount} embarking in next 14 days`}
          </div>
        </div>

        {/* 2. Total Cruise Passengers */}
        <div
          className="card"
          style={{
            padding: '1.2rem 1.25rem',
            borderLeft: '3px solid #10b981'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.45rem'
            }}
          >
            <span
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              Total Passengers
            </span>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: 'rgba(16, 185, 129, 0.12)',
                color: '#10b981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Users size={17} />
            </span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
            {overviewMetrics.totalPassengers}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            Across {overviewMetrics.nonCancelledCount} confirmed bookings
          </div>
        </div>

        {/* 3. Total Passenger-Nights */}
        <div
          className="card"
          style={{
            padding: '1.2rem 1.25rem',
            borderLeft: '3px solid #38bdf8'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.45rem'
            }}
          >
            <span
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              Passenger-Nights
            </span>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: 'rgba(56, 189, 248, 0.14)',
                color: '#0284c7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Moon size={17} />
            </span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
            {overviewMetrics.totalPaxNights}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            Avg {overviewMetrics.avgNights} nights per voyage
          </div>
        </div>

        {/* 4. Final Payment Deadlines (14d) */}
        <div
          className="card"
          onClick={() => drillIntoVoyages({ scope: 'payment_due' })}
          style={{
            cursor: 'pointer',
            padding: '1.2rem 1.25rem',
            borderLeft: `3px solid ${overviewMetrics.paymentDueCount > 0 ? '#f59e0b' : '#10b981'}`
          }}
          title="Click to inspect bookings with final payment due within 14 days"
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.45rem'
            }}
          >
            <span
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              Payment Due (14d)
            </span>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background:
                  overviewMetrics.paymentDueCount > 0
                    ? 'rgba(245, 158, 11, 0.14)'
                    : 'rgba(16, 185, 129, 0.12)',
                color: overviewMetrics.paymentDueCount > 0 ? '#f59e0b' : '#10b981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <CreditCard size={17} />
            </span>
          </div>
          <div
            style={{
              fontSize: '2rem',
              fontWeight: 800,
              color: overviewMetrics.paymentDueCount > 0 ? '#f59e0b' : 'var(--text-main)',
              lineHeight: 1.1
            }}
          >
            {overviewMetrics.paymentDueCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            {overviewMetrics.paymentDueCount > 0
              ? 'Click to review deadlines ->'
              : 'No urgent payment deadlines'}
          </div>
        </div>

        {/* 5. Missing Booking Ref */}
        <div
          className="card"
          onClick={() => drillIntoVoyages({ scope: 'missing_ref' })}
          style={{
            cursor: 'pointer',
            padding: '1.2rem 1.25rem',
            borderLeft: `3px solid ${overviewMetrics.missingRefCount > 0 ? '#f59e0b' : '#10b981'}`
          }}
          title="Click to follow up bookings missing a cruise reservation code"
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '0.45rem'
            }}
          >
            <span
              style={{
                fontSize: '0.73rem',
                fontWeight: 700,
                color: 'var(--text-muted)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              Missing Booking Ref
            </span>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background:
                  overviewMetrics.missingRefCount > 0
                    ? 'rgba(245, 158, 11, 0.14)'
                    : 'rgba(16, 185, 129, 0.12)',
                color: overviewMetrics.missingRefCount > 0 ? '#f59e0b' : '#10b981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {overviewMetrics.missingRefCount > 0 ? (
                <AlertTriangle size={17} />
              ) : (
                <CheckCircle2 size={17} />
              )}
            </span>
          </div>
          <div
            style={{
              fontSize: '2rem',
              fontWeight: 800,
              color: overviewMetrics.missingRefCount > 0 ? '#f59e0b' : 'var(--text-main)',
              lineHeight: 1.1
            }}
          >
            {overviewMetrics.missingRefCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            {overviewMetrics.missingRefCount > 0
              ? 'Click to input cruise refs ->'
              : 'All active bookings confirmed'}
          </div>
        </div>
      </div>

      {/* Actionable Upcoming Sailings & Final Payment Radar */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem 1.4rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1rem'
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: '1rem',
                fontWeight: 800,
                color: 'var(--text-main)',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem'
              }}
            >
              <CalendarDays size={18} color="var(--primary)" />
              Upcoming Embarkations & Final Payment Radar (Next 14 Days)
            </h3>
            <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Monitor active voyages, upcoming sailings, final payment deadlines, and share digital Voyage Passes.
            </p>
          </div>

          <button
            type="button"
            className="btn"
            onClick={() => drillIntoVoyages({ scope: 'soon' })}
            style={{
              padding: '0.42rem 0.85rem',
              fontSize: '0.8rem',
              background: subtleSurface,
              border: `1px solid ${chipBorder}`,
              color: 'var(--primary)'
            }}
          >
            Open 14-Day Queue ({scopeCounts.soon})
          </button>
        </div>

        {overviewMetrics.radarVoyages.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {overviewMetrics.radarVoyages.map((voyage) => {
              const isAtSea = voyage.status === 'Active';
              const sailLabel = isAtSea
                ? 'At Sea'
                : voyage.diffSailing === 0
                ? 'Sails Today'
                : voyage.diffSailing === 1
                ? 'Tomorrow'
                : voyage.diffSailing !== null && voyage.diffSailing > 1
                ? `Sails in ${voyage.diffSailing}d`
                : 'Upcoming';

              return (
                <div
                  key={voyage.id}
                  onClick={() => setPreviewCruiseId(voyage.id)}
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
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: '250px', flex: 1 }}>
                    <span
                      style={{
                        padding: '0.28rem 0.65rem',
                        borderRadius: '999px',
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        background: isAtSea
                          ? 'rgba(16, 185, 129, 0.15)'
                          : voyage.diffSailing !== null && voyage.diffSailing <= 2
                          ? 'rgba(245, 158, 11, 0.16)'
                          : 'rgba(0, 168, 255, 0.14)',
                        color: isAtSea
                          ? '#10b981'
                          : voyage.diffSailing !== null && voyage.diffSailing <= 2
                          ? '#f59e0b'
                          : 'var(--primary)'
                      }}
                    >
                      {sailLabel}
                    </span>

                    <div style={{ minWidth: 0 }}>
                      <div
                        style={{
                          fontWeight: 700,
                          color: 'var(--text-main)',
                          fontSize: '0.92rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.45rem',
                          flexWrap: 'wrap'
                        }}
                      >
                        <span>{voyage.shipName || voyage.cruiseBrand}</span>
                        {voyage.cruiseBrand && voyage.shipName && (
                          <span style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 600 }}>
                            · {voyage.cruiseBrand}
                          </span>
                        )}
                        {voyage.isPaymentUrgent && (
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              padding: '0.1rem 0.48rem',
                              borderRadius: '999px',
                              background:
                                voyage.diffPayment < 0
                                  ? 'rgba(239, 68, 68, 0.14)'
                                  : 'rgba(245, 158, 11, 0.16)',
                              color: voyage.diffPayment < 0 ? '#ef4444' : '#f59e0b'
                            }}
                          >
                            {voyage.diffPayment < 0
                              ? `Pay Due ${Math.abs(voyage.diffPayment)}d ago`
                              : voyage.diffPayment === 0
                              ? 'Payment Due Today'
                              : `Payment Due in ${voyage.diffPayment}d`}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        {formatDisplayDate(voyage.sailingStart, false)} → {formatDisplayDate(voyage.sailingEnd, true)}
                        {voyage.nights > 0 ? ` (${voyage.nights}N)` : ''}
                        {voyage.cruiseLine ? ` · ${voyage.cruiseLine}` : ''}
                        {` · ${voyage.picName || 'Guest'} (${voyage.totalPax} Pax)`}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {voyage.hasRef ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(voyage.refCode, `Copied Ref ${voyage.refCode}`)
                        }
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
                        title="Click to copy reservation code"
                      >
                        <Ticket size={12} color="var(--primary)" /> {voyage.refCode}
                      </button>
                    ) : canEditRecord(voyage.staff) ? (
                      <button
                        type="button"
                        onClick={() => handleOpenModal(voyage)}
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
                        + Input Ref
                      </button>
                    ) : (
                      <span style={{ fontSize: '0.75rem', color: '#f59e0b', fontWeight: 600 }}>
                        Pending Ref
                      </span>
                    )}

                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleCopyVoyagePortal(voyage)}
                      style={{
                        padding: '0.36rem 0.6rem',
                        background: isLight ? '#ffffff' : 'var(--bg-surface)',
                        border: '1px solid var(--border)',
                        color: 'var(--primary)'
                      }}
                      title="Copy Cruise Voyage Pass Link"
                    >
                      <Share2 size={14} />
                    </button>

                    <button
                      type="button"
                      className="btn"
                      onClick={() => setPreviewCruiseId(voyage.id)}
                      style={{
                        padding: '0.36rem 0.6rem',
                        background: isLight ? '#ffffff' : 'var(--bg-surface)',
                        border: '1px solid var(--border)',
                        color: 'var(--text-main)'
                      }}
                      title="Inspect Voyage"
                    >
                      <Eye size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            style={{
              padding: '1.4rem',
              textAlign: 'center',
              borderRadius: '0.75rem',
              background: subtleSurface,
              color: 'var(--text-muted)',
              fontSize: '0.875rem'
            }}
          >
            No cruise embarkations, active voyages, or urgent final payments within the next 14 days.
          </div>
        )}
      </div>

      {/* Analytics Grid (2x2 Responsive) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '1.25rem',
          marginBottom: '1.5rem'
        }}
      >
        {/* 1. Monthly Sailings & Passengers Trend */}
        <div className="card">
          <h3
            style={{
              margin: '0 0 1rem 0',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.95rem',
              fontWeight: 800,
              color: 'var(--text-main)'
            }}
          >
            <BarChart2 size={18} color="var(--primary)" />
            Monthly Sailings & Passengers ({selectedYear === 'All' ? 'All Years' : selectedYear})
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
                  <Bar dataKey="Sailings" fill={BI_CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Passengers" fill={BI_CHART_COLORS.primarySoft} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No sailing activity for this period.
              </div>
            )}
          </div>
        </div>

        {/* 2. Bookings by Consultant */}
        <div className="card">
          <h3
            style={{
              margin: '0 0 1rem 0',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.95rem',
              fontWeight: 700,
              color: 'var(--text-main)'
            }}
          >
            <Users size={17} color="var(--primary)" />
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
                  <Bar dataKey="Bookings" fill={BI_CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Passengers" fill={BI_CHART_COLORS.emerald} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No consultant data available.
              </div>
            )}
          </div>
        </div>

        {/* 3. Cruise Brands Distribution (Clickable Drill-Down) */}
        <div className="card">
          <h3
            style={{
              margin: '0 0 1rem 0',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.95rem',
              fontWeight: 700,
              color: 'var(--text-main)'
            }}
          >
            <Ship size={17} color="var(--primary)" />
            Cruise Brands Breakdown
          </h3>
          {overviewMetrics.brandData.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '1rem', alignItems: 'center', minHeight: '240px' }}>
              <div style={{ height: '180px', width: '160px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={overviewMetrics.brandData.slice(0, 7)}
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={72}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {overviewMetrics.brandData.slice(0, 7).map((entry, idx) => (
                        <Cell key={`brand-cell-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                {overviewMetrics.brandData.slice(0, 6).map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => drillIntoVoyages({ scope: 'all', search: item.name })}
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
                    title={`Filter voyages on ${item.name}`}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 600 }}>
                      <span
                        style={{
                          width: '9px',
                          height: '9px',
                          borderRadius: '50%',
                          background: item.color
                        }}
                      />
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
              No cruise brand records yet.
            </div>
          )}
        </div>

        {/* 4. Top Ships Ranking */}
        <div className="card">
          <h3
            style={{
              margin: '0 0 1rem 0',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.95rem',
              fontWeight: 800,
              color: 'var(--text-main)'
            }}
          >
            <Anchor size={18} color="var(--primary)" />
            Most Booked Cruise Ships
          </h3>
          {overviewMetrics.shipData.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', justifyContent: 'center', minHeight: '240px' }}>
              {overviewMetrics.shipData.map((ship) => {
                const maxBookings = Math.max(overviewMetrics.shipData[0]?.bookings || 1, 1);
                const widthPct = Math.max(8, Math.round((ship.bookings / maxBookings) * 100));
                return (
                  <div
                    key={ship.name}
                    onClick={() => drillIntoVoyages({ scope: 'all', search: ship.name })}
                    style={{ cursor: 'pointer' }}
                    title={`Filter voyages on ${ship.name}`}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.82rem',
                        marginBottom: '0.28rem'
                      }}
                    >
                      <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>
                        {ship.name}
                        {ship.brand && ship.brand !== ship.name ? (
                          <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                            {' '}· {ship.brand}
                          </span>
                        ) : null}
                      </span>
                      <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                        {ship.bookings} {ship.bookings === 1 ? 'cabin' : 'cabins'} · {ship.pax} Pax
                      </span>
                    </div>
                    <div
                      style={{
                        height: '8px',
                        borderRadius: '999px',
                        background: isLight ? '#e2e8f0' : 'rgba(148, 163, 184, 0.14)',
                        overflow: 'hidden'
                      }}
                    >
                      <div
                        style={{
                          width: `${widthPct}%`,
                          height: '100%',
                          borderRadius: '999px',
                          background: 'linear-gradient(90deg, #00a8ff, #38bdf8)'
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ height: '240px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No ship records yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CruiseAnalyticsTab;
