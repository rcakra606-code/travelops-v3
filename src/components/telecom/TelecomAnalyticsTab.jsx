import {
  Wifi,
  Calendar,
  AlertTriangle,
  DollarSign,
  CheckCircle2,
  Smartphone,
  Clock,
  BarChart2,
  Package,
  Globe,
  User,
  CheckSquare,
  MessageCircle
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
import { formatDisplayDate, formatIdr } from '../../utils/telecomHelpers';

const TelecomAnalyticsTab = ({
  overviewMetrics,
  drillIntoOrders,
  setPreviewTelId,
  canEditRecord,
  handleOpenQuickSettlement,
  handleSendPickupWhatsApp,
  handleQuickRefundOnly,
  handleSendReturnRefundWhatsApp
}) => (
  <div className="fade-in">
    {/* 5 Clickable KPI Cards */}
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
        gap: '1.1rem',
        marginBottom: '1.5rem'
      }}
    >
      <div
        className="card"
        onClick={() => drillIntoOrders({ scope: 'active' })}
        style={{
          cursor: 'pointer',
          borderLeft: '3px solid #00a8ff',
          padding: '1.15rem 1.25rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}
          >
            Active Roaming
          </span>
          <Wifi size={18} color="#00a8ff" />
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.4rem' }}>
          {overviewMetrics.activeCount}
        </div>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          Travelers currently connected
        </div>
      </div>

      <div
        className="card"
        onClick={() => drillIntoOrders({ scope: 'upcoming' })}
        style={{
          cursor: 'pointer',
          borderLeft: '3px solid #6366f1',
          padding: '1.15rem 1.25rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}
          >
            Upcoming Pickups
          </span>
          <Calendar size={18} color="#6366f1" />
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.4rem' }}>
          {overviewMetrics.upcoming7dCount}
        </div>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          Awaiting handover / eSIM QR
        </div>
      </div>

      <div
        className="card"
        onClick={() => drillIntoOrders({ scope: 'return_due' })}
        style={{
          cursor: 'pointer',
          borderLeft: '3px solid #ef4444',
          padding: '1.15rem 1.25rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}
          >
            Return Due / Overdue
          </span>
          <AlertTriangle size={18} color="#ef4444" />
        </div>
        <div
          style={{
            fontSize: '2rem',
            fontWeight: 800,
            color: overviewMetrics.returnDueCount > 0 ? '#ef4444' : 'var(--text-main)',
            marginTop: '0.4rem'
          }}
        >
          {overviewMetrics.returnDueCount}
        </div>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          {overviewMetrics.overdueCount > 0
            ? `${overviewMetrics.overdueCount} device(s) past end date`
            : 'All devices on schedule'}
        </div>
      </div>

      <div
        className="card"
        onClick={() => drillIntoOrders({ scope: 'deposit_held' })}
        style={{
          cursor: 'pointer',
          borderLeft: '3px solid #f59e0b',
          padding: '1.15rem 1.25rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}
          >
            Deposits Held
          </span>
          <DollarSign size={18} color="#f59e0b" />
        </div>
        <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#f59e0b', marginTop: '0.55rem' }}>
          {formatIdr(overviewMetrics.totalHeldDepositIdr)}
        </div>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
          {overviewMetrics.heldDepositCount} customer(s)
          {overviewMetrics.readyToRefundCount > 0
            ? ` · ${overviewMetrics.readyToRefundCount} ready to refund`
            : ''}
        </div>
      </div>

      <div
        className="card"
        onClick={() => drillIntoOrders({ scope: 'completed' })}
        style={{
          cursor: 'pointer',
          borderLeft: '3px solid #10b981',
          padding: '1.15rem 1.25rem'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}
          >
            Completed Orders
          </span>
          <CheckCircle2 size={18} color="#10b981" />
        </div>
        <div style={{ fontSize: '2rem', fontWeight: 800, color: '#10b981', marginTop: '0.4rem' }}>
          {overviewMetrics.completedCount}
        </div>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          {overviewMetrics.avgDurationDays !== null
            ? `Avg trip: ${overviewMetrics.avgDurationDays}d roaming`
            : `${overviewMetrics.totalCount} total order(s)`}
        </div>
      </div>
    </div>

    {/* Operational Watchlists: Upcoming Handovers & Return/Deposit Settlement */}
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
        gap: '1.25rem',
        marginBottom: '1.5rem'
      }}
    >
      {/* Watchlist 1: Upcoming Handovers & eSIM Dispatches */}
      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: '0.98rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                color: 'var(--text-main)'
              }}
            >
              <Smartphone size={17} color="#6366f1" /> Upcoming Pickups &amp; eSIM Dispatches
            </h3>
            <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Orders awaiting SIM/WiFi handover or eSIM QR code delivery
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => drillIntoOrders({ scope: 'upcoming' })}
            style={{
              padding: '0.3rem 0.65rem',
              fontSize: '0.75rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              color: 'var(--text-main)'
            }}
          >
            View All
          </button>
        </div>

        {overviewMetrics.pickupWatchlist.length === 0 ? (
          <div
            style={{
              padding: '1.75rem 1rem',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.84rem',
              background: 'var(--bg-surface)',
              borderRadius: '0.75rem',
              border: '1px dashed var(--border)'
            }}
          >
            No pending SIM or Pocket WiFi handovers right now.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {overviewMetrics.pickupWatchlist.map((t) => {
              const targetDate = t.estimasiPengambilan || t.tanggalMulai;
              const badgeText =
                t.diffPickup === 0
                  ? 'Today'
                  : t.diffPickup === 1
                  ? 'Tomorrow'
                  : t.diffPickup !== null && t.diffPickup < 0
                  ? `${Math.abs(t.diffPickup)}d ago`
                  : t.diffPickup !== null
                  ? `In ${t.diffPickup}d`
                  : 'Scheduled';
              return (
                <div
                  key={t.id}
                  onClick={() => setPreviewTelId(t.id)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '0.7rem',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.86rem', color: 'var(--text-main)' }}>{t.nama}</strong>
                      <span className="badge badge-primary" style={{ fontSize: '0.68rem' }}>
                        {t.typeProduct} · {t.region || '-'}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      {t.estimasiPengambilan ? 'Pickup: ' : 'Starts: '}
                      {formatDisplayDate(targetDate, false)}
                      {t.roamingDays ? ` · ${t.roamingDays}d trip` : ''}
                      {t.staff ? ` · PIC: ${t.staff}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                    <span className={`badge ${t.diffPickup !== null && t.diffPickup <= 1 ? 'badge-warning' : 'badge-primary'}`}>
                      {badgeText}
                    </span>
                    {canEditRecord(t.staff) && (
                      <button
                        type="button"
                        className="btn"
                        title="Record Pickup / Sent"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenQuickSettlement(t, 'pickup');
                        }}
                        style={{
                          padding: '0.32rem 0.5rem',
                          background: 'rgba(0, 168, 255, 0.12)',
                          color: 'var(--primary)'
                        }}
                      >
                        <CheckSquare size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn"
                      title="Send Pickup / Activation WhatsApp"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSendPickupWhatsApp(t);
                      }}
                      style={{
                        padding: '0.32rem 0.5rem',
                        background: 'rgba(16, 185, 129, 0.14)',
                        color: '#10b981'
                      }}
                    >
                      <MessageCircle size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Watchlist 2: Device Return & Deposit Refund Watchlist */}
      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.9rem' }}>
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: '0.98rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.45rem',
                color: 'var(--text-main)'
              }}
            >
              <Clock size={17} color="#f59e0b" /> Device Return &amp; Deposit Refund Watchlist
            </h3>
            <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Devices due back soon and security deposits ready to refund
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => drillIntoOrders({ scope: 'return_due' })}
            style={{
              padding: '0.3rem 0.65rem',
              fontSize: '0.75rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              color: 'var(--text-main)'
            }}
          >
            View Queue
          </button>
        </div>

        {overviewMetrics.returnRefundWatchlist.length === 0 ? (
          <div
            style={{
              padding: '1.75rem 1rem',
              textAlign: 'center',
              color: 'var(--text-muted)',
              fontSize: '0.84rem',
              background: 'var(--bg-surface)',
              borderRadius: '0.75rem',
              border: '1px dashed var(--border)'
            }}
          >
            All Pocket WiFi devices are returned and no deposits are overdue.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {overviewMetrics.returnRefundWatchlist.map((t) => {
              const isReturnedWaitingRefund = Boolean(t.tanggalPengembalian) && t.isDepositHeld;
              const badgeLabel = isReturnedWaitingRefund
                ? 'Refund Pending'
                : t.diffEnd !== null && t.diffEnd < 0
                ? `${Math.abs(t.diffEnd)}d Overdue`
                : t.diffEnd === 0
                ? 'Ends Today'
                : `Ends in ${t.diffEnd}d`;
              const badgeClass = isReturnedWaitingRefund
                ? 'badge-warning'
                : t.diffEnd !== null && t.diffEnd < 0
                ? 'badge-danger'
                : 'badge-warning';

              return (
                <div
                  key={t.id}
                  onClick={() => setPreviewTelId(t.id)}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '0.7rem',
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border)',
                    cursor: 'pointer'
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: '0.86rem', color: 'var(--text-main)' }}>{t.nama}</strong>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {t.typeProduct} ({t.region || '-'})
                      </span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                      End: {formatDisplayDate(t.tanggalSelesai, false)}
                      {t.jumlahDeposit > 0
                        ? ` · Deposit: ${formatIdr(t.jumlahDeposit)}${t.bank ? ` (${t.bank})` : ''}`
                        : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                    <span className={`badge ${badgeClass}`}>{badgeLabel}</span>
                    {canEditRecord(t.staff) && (
                      <button
                        type="button"
                        className="btn"
                        title={isReturnedWaitingRefund ? 'Mark Deposit Refunded' : 'Confirm Device Return & Refund'}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isReturnedWaitingRefund) {
                            handleQuickRefundOnly(t);
                          } else {
                            handleOpenQuickSettlement(t, 'return');
                          }
                        }}
                        style={{
                          padding: '0.32rem 0.5rem',
                          background: 'rgba(16, 185, 129, 0.14)',
                          color: '#10b981'
                        }}
                      >
                        <CheckCircle2 size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn"
                      title="Send Return / Refund WhatsApp"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSendReturnRefundWhatsApp(t);
                      }}
                      style={{
                        padding: '0.32rem 0.5rem',
                        background: 'rgba(0, 168, 255, 0.12)',
                        color: 'var(--primary)'
                      }}
                    >
                      <MessageCircle size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>

    {/* 4 Analytics Charts (2x2 Grid) */}
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: '1.25rem' }}>
      {/* Chart 1: Monthly Orders vs Completed */}
      <div className="card">
        <h3 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: 'var(--text-main)' }}>
          <BarChart2 size={17} color="var(--primary)" /> Monthly Roaming Orders vs Completed
        </h3>
        <div style={{ height: '270px', width: '100%' }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={overviewMetrics.monthlyBuckets} margin={{ top: 5, right: 15, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={12} />
              <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
              <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
              <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
              <Bar dataKey="Orders" name="Total Orders" fill={BI_CHART_COLORS.primary} radius={[4, 4, 0, 0]} />
              <Bar dataKey="Completed" name="Completed" fill={BI_CHART_COLORS.emerald} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Product Mix */}
      <div className="card">
        <h3 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: 'var(--text-main)' }}>
          <Package size={17} color="var(--primary)" /> Product Mix (eSIM, SIM &amp; Pocket WiFi)
        </h3>
        <div style={{ height: '270px', width: '100%' }}>
          {overviewMetrics.productMixData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={overviewMetrics.productMixData}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {overviewMetrics.productMixData.map((entry, idx) => (
                    <Cell key={`prod-cell-${idx}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No product records yet.
            </div>
          )}
        </div>
      </div>

      {/* Chart 3: Top Coverage Regions */}
      <div className="card">
        <h3 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: 'var(--text-main)' }}>
          <Globe size={17} color="var(--primary)" /> Top Coverage Regions
        </h3>
        <div style={{ height: '270px', width: '100%' }}>
          {overviewMetrics.topRegionsData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overviewMetrics.topRegionsData} layout="vertical" margin={{ top: 5, right: 20, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis type="number" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} width={110} />
                <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                <Bar dataKey="count" name="Orders" fill={BI_CHART_COLORS.primary} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No coverage region data yet.
            </div>
          )}
        </div>
      </div>

      {/* Chart 4: Workload by Consultant */}
      <div className="card">
        <h3 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem', color: 'var(--text-main)' }}>
          <User size={17} color="var(--primary)" /> Workload by Consultant
        </h3>
        <div style={{ height: '270px', width: '100%' }}>
          {overviewMetrics.staffChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overviewMetrics.staffChartData} margin={{ top: 5, right: 15, left: -20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--text-muted)" fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} />
                <RechartsTooltip content={<BiTooltip valueFormat="count" />} />
                <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                <Bar dataKey="Active" name="Active / Upcoming" stackId="a" fill={BI_CHART_COLORS.primary} />
                <Bar dataKey="Completed" name="Completed" stackId="a" fill={BI_CHART_COLORS.emerald} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
              No consultant workload data yet.
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
);

export default TelecomAnalyticsTab;
