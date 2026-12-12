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
import {
  User,
  Globe,
  BarChart2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Truck,
  Eye,
  Calendar,
  MessageCircle,
  Stamp
} from 'lucide-react';
import BiTooltip from '../bi/BiTooltip';
import { BI_CHART_COLORS } from '../../utils/formatters';
import { formatDisplayDate } from './documentConstants';

const DocumentAnalyticsTab = ({
  documents = [],
  isLight,
  canEditRecord,
  selectedYear,
  setPreviewDocId,
  handleOpenShipping,
  handleSendAppointmentWhatsApp,
  scopeCounts,
  drillIntoDocuments,
  overviewMetrics,
  subtleSurface,
  chipBg,
  chipBorder
}) => {
  return (
    <div className="fade-in">
      {/* 5 Clickable Visa Operations KPIs */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem'
        }}
      >
        {/* 1. In Processing */}
        <div
          className="card"
          onClick={() => drillIntoDocuments({ scope: 'processing' })}
          style={{
            cursor: 'pointer',
            padding: '1.2rem 1.25rem',
            borderLeft: '3px solid var(--primary)'
          }}
          title="Click to view documents currently in processing"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              In Processing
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
              <Clock size={17} />
            </span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
            {overviewMetrics.processingCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            At intake or embassy review
          </div>
        </div>

        {/* 2. On Delivery (In Transit) */}
        <div
          className="card"
          onClick={() => drillIntoDocuments({ scope: 'sent' })}
          style={{
            cursor: 'pointer',
            padding: '1.2rem 1.25rem',
            borderLeft: '3px solid #f59e0b'
          }}
          title="Click to view dispatched documents awaiting final receipt"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              On Delivery
            </span>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: 'rgba(245, 158, 11, 0.14)',
                color: '#f59e0b',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Truck size={17} />
            </span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
            {overviewMetrics.sentCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            Sent via courier / messenger
          </div>
        </div>

        {/* 3. Upcoming Appointments */}
        <div
          className="card"
          onClick={() => drillIntoDocuments({ scope: 'appointments' })}
          style={{
            cursor: 'pointer',
            padding: '1.2rem 1.25rem',
            borderLeft: '3px solid #6366f1'
          }}
          title="Click to filter upcoming biometric & embassy appointments"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Visa Appointments
            </span>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background: 'rgba(99, 102, 241, 0.13)',
                color: '#6366f1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <Calendar size={17} />
            </span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
            {overviewMetrics.upcomingAppointments.length}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600, marginTop: '0.35rem' }}>
            {overviewMetrics.apptTodayTomorrowCount > 0
              ? `${overviewMetrics.apptTodayTomorrowCount} scheduled today / tomorrow`
              : 'Biometrics & embassy interviews'}
          </div>
        </div>

        {/* 4. Overdue & Due Soon (2d) */}
        <div
          className="card"
          onClick={() => drillIntoDocuments({ scope: 'urgent_sla' })}
          style={{
            cursor: 'pointer',
            padding: '1.2rem 1.25rem',
            borderLeft: `3px solid ${overviewMetrics.urgentSlaCount > 0 ? '#ef4444' : '#10b981'}`
          }}
          title="Click to inspect overdue or due-soon documents"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Overdue / Due (2d)
            </span>
            <span
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9px',
                background:
                  overviewMetrics.urgentSlaCount > 0
                    ? 'rgba(239, 68, 68, 0.14)'
                    : 'rgba(16, 185, 129, 0.12)',
                color: overviewMetrics.urgentSlaCount > 0 ? '#ef4444' : '#10b981',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              {overviewMetrics.urgentSlaCount > 0 ? (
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
              color: overviewMetrics.urgentSlaCount > 0 ? '#ef4444' : 'var(--text-main)',
              lineHeight: 1.1
            }}
          >
            {overviewMetrics.urgentSlaCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            {overviewMetrics.overdueOnlyCount > 0
              ? `${overviewMetrics.overdueOnlyCount} past estimated done date`
              : 'All active SLAs on track'}
          </div>
        </div>

        {/* 5. Completed & Avg Turnaround */}
        <div
          className="card"
          onClick={() => drillIntoDocuments({ scope: 'completed' })}
          style={{
            cursor: 'pointer',
            padding: '1.2rem 1.25rem',
            borderLeft: '3px solid #10b981'
          }}
          title="Click to view completed & delivered documents"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Delivered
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
              <CheckCircle2 size={17} />
            </span>
          </div>
          <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1.1 }}>
            {overviewMetrics.completedCount}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            Avg {overviewMetrics.avgTurnaround} days turnaround
          </div>
        </div>
      </div>

      {/* Operational Radars: Upcoming Visa Appointments & SLA Watchlist */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
          gap: '1.25rem',
          marginBottom: '1.5rem'
        }}
      >
        {/* Panel A: Upcoming Biometric & Embassy Appointments */}
        <div className="card" style={{ padding: '1.25rem 1.35rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap',
              marginBottom: '0.95rem'
            }}
          >
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: '0.98rem',
                  fontWeight: 800,
                  color: 'var(--text-main)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem'
                }}
              >
                <Calendar size={17} color="var(--primary)" />
                Upcoming Biometric & Embassy Appointments
              </h3>
              <p style={{ margin: '0.18rem 0 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Send 1-click WhatsApp reminders ahead of guest appointments.
              </p>
            </div>

            <button
              type="button"
              className="btn"
              onClick={() => drillIntoDocuments({ scope: 'appointments' })}
              style={{
                padding: '0.35rem 0.75rem',
                fontSize: '0.76rem',
                background: subtleSurface,
                border: `1px solid ${chipBorder}`,
                color: 'var(--primary)'
              }}
            >
              7-Day Queue ({scopeCounts.appointments})
            </button>
          </div>

          {overviewMetrics.upcomingAppointments.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {overviewMetrics.upcomingAppointments.slice(0, 5).map((doc) => {
                const apptLabel =
                  doc.diffAppt === 0
                    ? 'Today'
                    : doc.diffAppt === 1
                    ? 'Tomorrow'
                    : `In ${doc.diffAppt}d`;
                const isImminent = doc.diffAppt !== null && doc.diffAppt <= 1;

                return (
                  <div
                    key={doc.id}
                    onClick={() => setPreviewDocId(doc.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                      padding: '0.75rem 0.9rem',
                      borderRadius: '0.7rem',
                      background: subtleSurface,
                      border: '1px solid var(--border)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            padding: '0.16rem 0.52rem',
                            borderRadius: '999px',
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            background: isImminent
                              ? 'rgba(245, 158, 11, 0.16)'
                              : 'rgba(0, 168, 255, 0.14)',
                            color: isImminent ? '#f59e0b' : 'var(--primary)'
                          }}
                        >
                          {apptLabel}
                        </span>
                        <strong style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>
                          {doc.guestName}
                        </strong>
                        <span style={{ fontSize: '0.76rem', color: 'var(--primary)', fontWeight: 600 }}>
                          · {doc.country || doc.docType}
                        </span>
                      </div>

                      <div
                        style={{
                          fontSize: '0.76rem',
                          color: 'var(--text-muted)',
                          marginTop: '0.2rem',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {formatDisplayDate(doc.appointmentDate, true)}
                        {doc.appointmentTime ? ` at ${doc.appointmentTime}` : ''}
                        {doc.appointmentLocation ? ` · ${doc.appointmentLocation}` : ''}
                      </div>
                    </div>

                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        className="btn"
                        onClick={() => handleSendAppointmentWhatsApp(doc)}
                        style={{
                          padding: '0.35rem 0.55rem',
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.25)',
                          color: '#10b981',
                          fontSize: '0.74rem'
                        }}
                        title="Send Appointment Reminder via WhatsApp"
                      >
                        <MessageCircle size={13} /> WA
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setPreviewDocId(doc.id)}
                        style={{
                          padding: '0.35rem 0.5rem',
                          background: isLight ? '#ffffff' : 'var(--bg-surface)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-main)'
                        }}
                        title="Inspect Document"
                      >
                        <Eye size={13} />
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
                fontSize: '0.84rem'
              }}
            >
              No upcoming biometric or embassy appointments scheduled.
            </div>
          )}
        </div>

        {/* Panel B: SLA Watchlist (Overdue & Due Within 2 Days) */}
        <div className="card" style={{ padding: '1.25rem 1.35rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap',
              marginBottom: '0.95rem'
            }}
          >
            <div>
              <h3
                style={{
                  margin: 0,
                  fontSize: '0.98rem',
                  fontWeight: 800,
                  color: 'var(--text-main)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem'
                }}
              >
                <AlertTriangle
                  size={17}
                  color={overviewMetrics.slaWatchlist.length > 0 ? '#ef4444' : '#10b981'}
                />
                SLA Release Watchlist (Overdue & Due in 2d)
              </h3>
              <p style={{ margin: '0.18rem 0 0 0', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Documents approaching or past estimated completion that need dispatch.
              </p>
            </div>

            <button
              type="button"
              className="btn"
              onClick={() => drillIntoDocuments({ scope: 'urgent_sla' })}
              style={{
                padding: '0.35rem 0.75rem',
                fontSize: '0.76rem',
                background: subtleSurface,
                border: `1px solid ${chipBorder}`,
                color: 'var(--primary)'
              }}
            >
              View All ({scopeCounts.urgent_sla})
            </button>
          </div>

          {overviewMetrics.slaWatchlist.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              {overviewMetrics.slaWatchlist.map((doc) => {
                const slaLabel =
                  doc.diffEst < 0
                    ? `${Math.abs(doc.diffEst)}d Overdue`
                    : doc.diffEst === 0
                    ? 'Due Today'
                    : doc.diffEst === 1
                    ? 'Tomorrow'
                    : `In ${doc.diffEst}d`;
                const isLate = doc.diffEst <= 0;

                return (
                  <div
                    key={doc.id}
                    onClick={() => setPreviewDocId(doc.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      flexWrap: 'wrap',
                      padding: '0.75rem 0.9rem',
                      borderRadius: '0.7rem',
                      background: subtleSurface,
                      border: '1px solid var(--border)',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            padding: '0.16rem 0.52rem',
                            borderRadius: '999px',
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            background: isLate
                              ? 'rgba(239, 68, 68, 0.15)'
                              : 'rgba(245, 158, 11, 0.16)',
                            color: isLate ? '#ef4444' : '#f59e0b'
                          }}
                        >
                          {slaLabel}
                        </span>
                        <strong style={{ fontSize: '0.88rem', color: 'var(--text-main)' }}>
                          {doc.guestName}
                        </strong>
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          · {doc.docType} ({doc.country || '-'})
                        </span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                        Est. Done: {formatDisplayDate(doc.estimatedDone, true)} · {doc.processType} · PIC: {doc.staff || '-'}
                      </div>
                    </div>

                    <div
                      style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {canEditRecord(doc.staff) && (
                        <button
                          type="button"
                          className="btn"
                          onClick={() => handleOpenShipping(doc)}
                          style={{
                            padding: '0.35rem 0.55rem',
                            background: 'rgba(245, 158, 11, 0.14)',
                            border: '1px solid rgba(245, 158, 11, 0.28)',
                            color: '#f59e0b',
                            fontSize: '0.74rem'
                          }}
                          title="Dispatch Document"
                        >
                          <Truck size={13} /> Dispatch
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn"
                        onClick={() => setPreviewDocId(doc.id)}
                        style={{
                          padding: '0.35rem 0.5rem',
                          background: isLight ? '#ffffff' : 'var(--bg-surface)',
                          border: '1px solid var(--border)',
                          color: 'var(--text-main)'
                        }}
                        title="Inspect Document"
                      >
                        <Eye size={13} />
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
                fontSize: '0.84rem'
              }}
            >
              No overdue or imminent document releases right now.
            </div>
          )}
        </div>
      </div>

      {/* 4 Analytics Charts Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '1.25rem',
          marginBottom: '1.5rem'
        }}
      >
        {/* 1. Monthly Intake vs Delivered */}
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
            Monthly Intake vs Dispatched ({selectedYear === 'All' ? 'All Years' : selectedYear})
          </h3>
          <div style={{ height: '260px', width: '100%' }}>
            {documents.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overviewMetrics.monthlyBuckets} margin={{ top: 5, right: 12, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                  <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                  <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                  <Bar dataKey="Intake" fill={BI_CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Delivered" fill={BI_CHART_COLORS.emerald} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No document intake recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* 2. Workload by Consultant */}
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
            <User size={17} color="var(--primary)" />
            Workload by Consultant (PIC)
          </h3>
          <div style={{ height: '260px', width: '100%' }}>
            {overviewMetrics.workloadData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overviewMetrics.workloadData} margin={{ top: 5, right: 12, left: -20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                  <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                  <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                  <Bar dataKey="Active" stackId="a" fill={BI_CHART_COLORS.primary} radius={[0, 0, 0, 0]} />
                  <Bar dataKey="Delivered" stackId="a" fill={BI_CHART_COLORS.emerald} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                No consultant workload data.
              </div>
            )}
          </div>
        </div>

        {/* 3. Top Visa Destinations */}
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
            <Globe size={17} color="var(--primary)" />
            Top Visa & Passport Destinations
          </h3>
          {overviewMetrics.countryData.length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: '1rem', alignItems: 'center', minHeight: '235px' }}>
              <div style={{ height: '180px', width: '160px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={overviewMetrics.countryData.slice(0, 7)}
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={72}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {overviewMetrics.countryData.slice(0, 7).map((entry, idx) => (
                        <Cell key={`country-cell-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {overviewMetrics.countryData.slice(0, 6).map((item) => (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() =>
                      drillIntoDocuments({
                        scope: 'all',
                        search: item.name === 'Unspecified' ? '' : item.name
                      })
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: subtleSurface,
                      border: '1px solid var(--border)',
                      borderRadius: '0.55rem',
                      padding: '0.4rem 0.7rem',
                      cursor: 'pointer',
                      color: 'var(--text-main)',
                      fontSize: '0.8rem'
                    }}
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
            <div style={{ height: '235px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No destination records yet.
            </div>
          )}
        </div>

        {/* 4. Document Type & Speed Mix */}
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
            <h3
              style={{
                margin: 0,
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.95rem',
                fontWeight: 800,
                color: 'var(--text-main)'
              }}
            >
              <Stamp size={18} color="var(--primary)" />
              Document Types & Speed Mix
            </h3>

            <div style={{ display: 'flex', gap: '0.35rem', fontSize: '0.72rem', fontWeight: 700 }}>
              <span
                onClick={() => drillIntoDocuments({ scope: 'all', search: 'Normal' })}
                style={{ cursor: 'pointer', padding: '0.15rem 0.5rem', borderRadius: '999px', background: chipBg, color: 'var(--primary)' }}
              >
                Normal: {overviewMetrics.speedCounts.Normal}
              </span>
              <span
                onClick={() => drillIntoDocuments({ scope: 'all', search: 'Express' })}
                style={{ cursor: 'pointer', padding: '0.15rem 0.5rem', borderRadius: '999px', background: 'rgba(245, 158, 11, 0.14)', color: '#f59e0b' }}
              >
                Express: {overviewMetrics.speedCounts.Express}
              </span>
              <span
                onClick={() => drillIntoDocuments({ scope: 'all', search: 'Urgent' })}
                style={{ cursor: 'pointer', padding: '0.15rem 0.5rem', borderRadius: '999px', background: 'rgba(239, 68, 68, 0.14)', color: '#ef4444' }}
              >
                Urgent: {overviewMetrics.speedCounts.Urgent}
              </span>
            </div>
          </div>

          {overviewMetrics.docTypeData.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', justifyContent: 'center', minHeight: '215px' }}>
              {overviewMetrics.docTypeData.map((dt) => {
                const maxCount = Math.max(overviewMetrics.docTypeData[0]?.count || 1, 1);
                const widthPct = Math.max(8, Math.round((dt.count / maxCount) * 100));
                return (
                  <div
                    key={dt.name}
                    onClick={() => drillIntoDocuments({ scope: 'all', search: dt.name })}
                    style={{ cursor: 'pointer' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '0.26rem' }}>
                      <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{dt.name}</span>
                      <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{dt.count} docs</span>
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
            <div style={{ height: '215px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No document type data yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DocumentAnalyticsTab;
