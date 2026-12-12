import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell
} from 'recharts';
import {
  DollarSign,
  Target,
  TrendingUp,
  PieChart,
  Award,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import BiKpiCard from '../bi/BiKpiCard';
import BiChartCard from '../bi/BiChartCard';
import BiTooltip from '../bi/BiTooltip';
import { BI_CHART_COLORS, formatAxisCompact } from '../../utils/formatters';
import { formatCompactIdr, formatPercent } from '../../utils/salesHelpers';

const SalesAnalyticsTab = ({
  isLight,
  setActiveTab,
  setTableScope,
  setInspectStaffName,
  horizonRows,
  horizonLabel,
  totals,
  scopeCounts,
  dashboardAnalytics,
  getStatusBadgeForPercent
}) => {
  return (
    <div className="fade-in">
      {/* 5 Clickable KPI Cards (Unified Enterprise BI Kit) */}
      <div
        className="bi-kpi-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.9rem',
          marginBottom: '1.35rem'
        }}
      >
        <BiKpiCard
          label="Team Sales Quota"
          value={formatCompactIdr(totals.targetSales)}
          subValue={`${horizonRows.length} consultant(s) in ${horizonLabel}`}
          tone="primary"
          icon={<Target size={16} />}
          drilldownLabel="Lihat Tabel"
          onClick={() => {
            setTableScope('all');
            setActiveTab('database');
          }}
        />

        <BiKpiCard
          label="Actual Sales"
          value={formatCompactIdr(totals.achievementSales)}
          subValue={getStatusBadgeForPercent(totals.salesPct)}
          tone={totals.salesPct >= 100 ? 'success' : totals.salesPct >= 70 ? 'primary' : 'warning'}
          icon={<TrendingUp size={16} />}
          drilldownLabel="Target Tercapai"
          onClick={() => {
            setTableScope('achieved');
            setActiveTab('database');
          }}
        />

        <BiKpiCard
          label={totals.salesVariance >= 0 ? 'Quota Surplus' : 'Remaining to Goal'}
          value={
            totals.salesVariance >= 0
              ? `+${formatCompactIdr(totals.salesVariance)}`
              : formatCompactIdr(Math.abs(totals.salesVariance))
          }
          subValue={`${scopeCounts.achieved} hit ≥100% · ${scopeCounts.coaching} below 70%`}
          tone={totals.salesVariance >= 0 ? 'success' : 'warning'}
          icon={totals.salesVariance >= 0 ? <CheckCircle2 size={16} /> : <AlertTriangle size={16} />}
          drilldownLabel={totals.salesVariance >= 0 ? 'Achieved' : 'Perlu Coaching'}
          onClick={() => {
            setTableScope(totals.salesVariance >= 0 ? 'achieved' : 'coaching');
            setActiveTab('database');
          }}
        />

        <BiKpiCard
          label="Actual Profit"
          value={formatCompactIdr(totals.achievementProfit)}
          subValue={`Target: ${formatCompactIdr(totals.targetProfit)} (${formatPercent(totals.profitPct, 1)})`}
          tone="primary"
          icon={<DollarSign size={16} />}
          drilldownLabel="Detail Profit"
          onClick={() => {
            setTableScope('all');
            setActiveTab('database');
          }}
        />

        <BiKpiCard
          label="Realized Margin"
          value={formatPercent(totals.realizedMarginPct, 2)}
          subValue={`Target margin: ${formatPercent(totals.targetMarginPct, 2)}`}
          tone={totals.realizedMarginPct >= totals.targetMarginPct ? 'success' : 'neutral'}
          icon={<PieChart size={16} />}
        />
      </div>

      {/* Ranked Consultant Leaderboard Podium */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '1rem',
            flexWrap: 'wrap',
            gap: '0.5rem'
          }}
        >
          <h3
            style={{
              margin: 0,
              fontSize: '1rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              color: 'var(--text-main)'
            }}
          >
            <Award size={18} color="#f59e0b" /> Consultant Quota Leaderboard ({horizonLabel})
          </h3>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
            Click any consultant card to open their full scorecard
          </span>
        </div>

        {dashboardAnalytics.rankedByAttainment.length === 0 ? (
          <div
            style={{
              padding: '2rem 1rem',
              textAlign: 'center',
              color: 'var(--text-muted)',
              background: 'var(--bg-surface)',
              borderRadius: '0.75rem',
              border: '1px dashed var(--border)'
            }}
          >
            No quota records found for {horizonLabel}. Switch to{' '}
            <strong>Quota Table &amp; Input</strong> or click{' '}
            <strong>Copy Prev Month</strong> to set up targets.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: '0.9rem'
            }}
          >
            {dashboardAnalytics.rankedByAttainment.slice(0, 6).map((item, idx) => {
              const rankColors = ['#f59e0b', '#94a3b8', '#d97706'];
              const badgeColor = rankColors[idx] || 'var(--primary)';
              return (
                <div
                  key={item.staffName}
                  onClick={() => setInspectStaffName(item.staffName)}
                  style={{
                    padding: '0.95rem 1.05rem',
                    borderRadius: '0.8rem',
                    background: 'var(--bg-surface)',
                    border:
                      idx === 0
                        ? '1px solid rgba(245, 158, 11, 0.45)'
                        : '1px solid var(--border)',
                    cursor: 'pointer'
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
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                      }}
                    >
                      <span
                        style={{
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          background: `${badgeColor}22`,
                          color: badgeColor,
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        #{idx + 1}
                      </span>
                      <strong
                        style={{
                          color: 'var(--text-main)',
                          fontSize: '0.92rem'
                        }}
                      >
                        {item.staffName}
                      </strong>
                    </div>
                    {getStatusBadgeForPercent(item.salesPct)}
                  </div>

                  <div
                    style={{
                      height: '6px',
                      borderRadius: '999px',
                      background: isLight
                        ? 'rgba(2, 132, 199, 0.1)'
                        : 'rgba(255, 255, 255, 0.08)',
                      overflow: 'hidden',
                      marginBottom: '0.55rem'
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(100, Math.max(0, item.salesPct))}%`,
                        height: '100%',
                        borderRadius: '999px',
                        background:
                          item.salesPct >= 100
                            ? '#10b981'
                            : item.salesPct >= 70
                            ? '#00a8ff'
                            : '#f59e0b'
                      }}
                    />
                  </div>

                  <div
                    className="font-mono"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.76rem',
                      color: 'var(--text-muted)'
                    }}
                  >
                    <span>
                      Sales:{' '}
                      <strong style={{ color: 'var(--text-main)' }}>
                        {formatCompactIdr(item.achievementSales)}
                      </strong>
                    </span>
                    <span>
                      Margin:{' '}
                      <strong style={{ color: 'var(--primary)' }}>
                        {formatPercent(item.marginPct, 1)}
                      </strong>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4 Neon Sky Blue Charts Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(390px, 1fr))',
          gap: '1.25rem'
        }}
      >
        {/* Chart 1: Consultant Target vs Actual Sales */}
        <BiChartCard
          title="Target vs Actual Sales by Consultant"
          subtitle={`Perbandingan kuota & realisasi penjualan (${horizonLabel})`}
          isEmpty={dashboardAnalytics.consultantBarData.length === 0}
          emptyTitle={`Belum ada data kuota untuk ${horizonLabel}`}
          emptyDescription="Tambahkan target atau pencapaian konsultan pada tab Quota Table & Input."
        >
          <div style={{ height: '270px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dashboardAnalytics.consultantBarData}
                margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatAxisCompact}
                />
                <RechartsTooltip content={<BiTooltip valueFormat="currency" />} />
                <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                <Bar
                  dataKey="Target"
                  name="Target Sales"
                  fill={BI_CHART_COLORS.primary}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="Actual"
                  name="Actual Sales"
                  fill={BI_CHART_COLORS.emerald}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </BiChartCard>

        {/* Chart 2: Full-Year Monthly Trajectory */}
        <BiChartCard
          title={`${dashboardAnalytics.activeYr} Monthly Sales & Profit Trajectory`}
          subtitle="Tren target penjualan, realisasi sales, dan profit bulanan sepanjang tahun"
        >
          <div style={{ height: '270px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dashboardAnalytics.monthlyTrend}
                margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={formatAxisCompact}
                />
                <RechartsTooltip content={<BiTooltip valueFormat="currency" />} />
                <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                <Bar
                  dataKey="Target Sales"
                  fill={BI_CHART_COLORS.primarySoft}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="Actual Sales"
                  fill={BI_CHART_COLORS.primary}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="Actual Profit"
                  fill={BI_CHART_COLORS.emerald}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </BiChartCard>

        {/* Chart 3: Profit Contribution Share */}
        <BiChartCard
          title="Profit Contribution Share"
          subtitle={`Distribusi kontribusi profit konsultan (${horizonLabel})`}
          isEmpty={dashboardAnalytics.profitPieData.length === 0}
          emptyTitle={`Belum ada pencapaian profit pada ${horizonLabel}`}
          emptyDescription="Rekam realisasi profit konsultan untuk melihat komposisi kontribusi."
        >
          <div style={{ height: '270px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <RePieChart>
                <Pie
                  data={dashboardAnalytics.profitPieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {dashboardAnalytics.profitPieData.map((entry, index) => (
                    <Cell key={`profit-cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip content={<BiTooltip valueFormat="currency" />} />
                <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
              </RePieChart>
            </ResponsiveContainer>
          </div>
        </BiChartCard>

        {/* Chart 4: Target vs Realized Margin % */}
        <BiChartCard
          title="Target vs Realized Profit Margin (%)"
          subtitle={`Komparasi efisiensi margin per konsultan (${horizonLabel})`}
          isEmpty={dashboardAnalytics.marginCompareData.length === 0}
          emptyTitle={`Belum ada data margin pada ${horizonLabel}`}
          emptyDescription="Komparasi margin akan muncul setelah data sales dan profit tersedia."
        >
          <div style={{ height: '270px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dashboardAnalytics.marginCompareData}
                margin={{ top: 8, right: 12, left: -10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="var(--text-muted)"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `${val}%`}
                />
                <RechartsTooltip content={<BiTooltip valueFormat="percent" />} />
                <Legend wrapperStyle={{ fontSize: '0.78rem' }} />
                <Bar
                  dataKey="Target Margin %"
                  fill={BI_CHART_COLORS.slate}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="Realized Margin %"
                  fill={BI_CHART_COLORS.primary}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </BiChartCard>
      </div>
    </div>
  );
};

export default SalesAnalyticsTab;
