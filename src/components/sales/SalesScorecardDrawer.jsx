import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer
} from 'recharts';
import { Edit2 } from 'lucide-react';
import SlideOverDrawer from '../SlideOverDrawer';
import BiTooltip from '../bi/BiTooltip';
import { BI_CHART_COLORS, formatAxisCompact } from '../../utils/formatters';
import { formatIdr, formatCompactIdr, formatPercent } from '../../utils/salesHelpers';

const SalesScorecardDrawer = ({
  isLight,
  canEditAny,
  horizonMode,
  setHorizonMode,
  setInspectStaffName,
  handleSelectPeriod,
  handleEdit,
  horizonLabel,
  inspectedScorecard,
  getStatusBadgeForPercent
}) => {
  return (
    <SlideOverDrawer
      isOpen={Boolean(inspectedScorecard)}
      onClose={() => setInspectStaffName(null)}
      title={
        inspectedScorecard
          ? `${inspectedScorecard.staffName} — Quota Scorecard`
          : 'Consultant Scorecard'
      }
      subtitle={`Horizon: ${horizonLabel}`}
      width="560px"
      footer={
        inspectedScorecard &&
        canEditAny &&
        horizonMode === 'month' &&
        inspectedScorecard.currentRow && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              alignItems: 'center',
              gap: '0.5rem',
              width: '100%',
              flexWrap: 'wrap'
            }}
          >
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const target = inspectedScorecard.currentRow;
                setInspectStaffName(null);
                handleEdit(target);
              }}
            >
              <Edit2 size={14} /> Edit Monthly Quota
            </button>
          </div>
        )
      }
    >
      {inspectedScorecard && (
        <div
          style={{
            padding: '1.35rem 1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.2rem'
          }}
        >
          {/* Current Horizon Attainment Card */}
          {inspectedScorecard.currentRow ? (
            <div
              style={{
                padding: '1.05rem',
                borderRadius: '0.85rem',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem'
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <span
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    color: 'var(--primary)'
                  }}
                >
                  Sales &amp; Profit Attainment ({horizonLabel})
                </span>
                {getStatusBadgeForPercent(
                  inspectedScorecard.currentRow.salesPct
                )}
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                    marginBottom: '0.3rem'
                  }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>Sales</span>
                  <span className="font-mono" style={{ color: 'var(--text-main)' }}>
                    <strong>
                      {formatIdr(inspectedScorecard.currentRow.achievementSales)}
                    </strong>{' '}
                    / {formatIdr(inspectedScorecard.currentRow.targetSales)}
                  </span>
                </div>
                <div
                  style={{
                    height: '8px',
                    borderRadius: '999px',
                    background: isLight
                      ? 'rgba(2, 132, 199, 0.12)'
                      : 'rgba(255, 255, 255, 0.1)',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, inspectedScorecard.currentRow.salesPct)
                      )}%`,
                      height: '100%',
                      borderRadius: '999px',
                      background:
                        inspectedScorecard.currentRow.salesPct >= 100
                          ? '#10b981'
                          : '#00a8ff'
                    }}
                  />
                </div>
              </div>

              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '0.82rem',
                    marginBottom: '0.3rem'
                  }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>Profit</span>
                  <span className="font-mono" style={{ color: 'var(--text-main)' }}>
                    <strong>
                      {formatIdr(inspectedScorecard.currentRow.achievementProfit)}
                    </strong>{' '}
                    / {formatIdr(inspectedScorecard.currentRow.targetProfit)}
                  </span>
                </div>
                <div
                  style={{
                    height: '8px',
                    borderRadius: '999px',
                    background: isLight
                      ? 'rgba(2, 132, 199, 0.12)'
                      : 'rgba(255, 255, 255, 0.1)',
                    overflow: 'hidden'
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, inspectedScorecard.currentRow.profitPct)
                      )}%`,
                      height: '100%',
                      borderRadius: '999px',
                      background: '#10b981'
                    }}
                  />
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.75rem',
                  paddingTop: '0.5rem',
                  borderTop: '1px solid var(--border)'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Sales Gap / Surplus
                  </div>
                  <div
                    className="font-mono"
                    style={{
                      fontWeight: 700,
                      color:
                        inspectedScorecard.currentRow.salesVariance >= 0
                          ? '#10b981'
                          : '#f59e0b',
                      marginTop: '0.15rem'
                    }}
                  >
                    {inspectedScorecard.currentRow.salesVariance >= 0
                      ? `+${formatIdr(inspectedScorecard.currentRow.salesVariance)}`
                      : formatIdr(inspectedScorecard.currentRow.salesVariance)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Realized vs Target Margin
                  </div>
                  <div
                    className="font-mono"
                    style={{
                      fontWeight: 700,
                      color: 'var(--primary)',
                      marginTop: '0.15rem'
                    }}
                  >
                    {formatPercent(inspectedScorecard.currentRow.marginPct, 2)}{' '}
                    <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                      (Target{' '}
                      {formatPercent(
                        inspectedScorecard.currentRow.targetMarginPct,
                        1
                      )}
                      )
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: '1rem',
                borderRadius: '0.8rem',
                background: 'var(--bg-surface)',
                border: '1px dashed var(--border)',
                color: 'var(--text-muted)',
                fontSize: '0.84rem'
              }}
            >
              No quota assigned in {horizonLabel} for this consultant.
            </div>
          )}

          {/* Historical Monthly Quota Trajectory */}
          <div
            style={{
              padding: '1.05rem',
              borderRadius: '0.85rem',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)'
            }}
          >
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                color: 'var(--text-muted)',
                marginBottom: '0.75rem'
              }}
            >
              Historical Monthly Quota Records ({inspectedScorecard.historyRows.length})
            </div>

            {inspectedScorecard.historyRows.length > 0 ? (
              <>
                <div style={{ height: '170px', width: '100%', marginBottom: '0.85rem' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={inspectedScorecard.historyRows}
                      margin={{ top: 5, right: 10, left: -15, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis
                        dataKey="label"
                        stroke="var(--text-muted)"
                        fontSize={10}
                        tickLine={false}
                      />
                      <YAxis
                        stroke="var(--text-muted)"
                        fontSize={10}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={formatAxisCompact}
                      />
                      <RechartsTooltip content={<BiTooltip valueFormat="currency" />} />
                      <Bar
                        dataKey="targetSales"
                        name="Target"
                        fill={BI_CHART_COLORS.primary}
                        radius={[3, 3, 0, 0]}
                      />
                      <Bar
                        dataKey="achievementSales"
                        name="Actual"
                        fill={BI_CHART_COLORS.emerald}
                        radius={[3, 3, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {[...inspectedScorecard.historyRows].reverse().map((h) => (
                    <div
                      key={h.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '0.55rem 0.75rem',
                        borderRadius: '0.6rem',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border)',
                        gap: '0.5rem'
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '0.82rem', color: 'var(--text-main)' }}>
                          {h.label}
                        </strong>
                        <div
                          className="font-mono"
                          style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}
                        >
                          {formatCompactIdr(h.achievementSales)} /{' '}
                          {formatCompactIdr(h.targetSales)}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        {getStatusBadgeForPercent(h.salesPct)}
                        <button
                          type="button"
                          className="btn"
                          onClick={() => {
                            setHorizonMode('month');
                            handleSelectPeriod(h.period);
                            setInspectStaffName(null);
                            if (canEditAny) {
                              handleEdit(h);
                            }
                          }}
                          style={{
                            padding: '0.25rem 0.55rem',
                            fontSize: '0.72rem',
                            background: 'rgba(0, 168, 255, 0.12)',
                            color: 'var(--primary)'
                          }}
                        >
                          {canEditAny ? 'Edit' : 'Open'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                No historical monthly records yet.
              </div>
            )}
          </div>
        </div>
      )}
    </SlideOverDrawer>
  );
};

export default SalesScorecardDrawer;
