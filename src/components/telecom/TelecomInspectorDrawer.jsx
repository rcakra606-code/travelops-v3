import { Copy, Edit2, Smartphone, CheckCircle2, DollarSign, MessageCircle } from 'lucide-react';
import SlideOverDrawer from '../SlideOverDrawer';
import WhatsAppQuickMenu from '../WhatsAppQuickMenu';
import {
  formatDisplayDate,
  formatIdr,
  getLifecycleMeta,
  getDepositMeta,
  getTelecomStepperStage
} from '../../utils/telecomHelpers';

const TelecomInspectorDrawer = ({
  tel,
  onClose,
  onDuplicate,
  onEdit,
  canEditRecord,
  isLight,
  handleOpenQuickSettlement,
  handleQuickRefundOnly,
  handleSendPickupWhatsApp,
  handleSendReturnRefundWhatsApp,
  handleCopyText,
  handleCopyBankSummary
}) => (
  <SlideOverDrawer
    isOpen={Boolean(tel)}
    onClose={onClose}
    title={tel ? tel.nama : 'Order Inspector'}
    subtitle={tel ? `${tel.typeProduct} · ${tel.region || 'Coverage Unspecified'}` : ''}
    width="540px"
    footer={
      tel && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.5rem',
            flexWrap: 'wrap',
            width: '100%'
          }}
        >
          <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <WhatsAppQuickMenu
              moduleType="telecom"
              record={{
                ...tel,
                namaTamu: tel.nama,
                jenisProduk: tel.typeProduct,
                negara: tel.region
              }}
              phone={tel.noTelephone}
              align="left"
              label="Template WA"
            />
            <button
              type="button"
              className="btn"
              onClick={() => onDuplicate(tel)}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                color: 'var(--text-main)'
              }}
            >
              <Copy size={15} /> Duplicate
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {canEditRecord(tel.staff) && (
              <button type="button" className="btn btn-primary" onClick={() => onEdit(tel)}>
                <Edit2 size={15} /> Edit Order
              </button>
            )}
          </div>
        </div>
      )
    }
  >
    {tel && (
      <div style={{ padding: '1.35rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '1.2rem' }}>
        {/* Status Badges Row */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {(() => {
              const lm = getLifecycleMeta(tel.lifecycleStatus, isLight);
              const dm = getDepositMeta(tel.depositStatus, tel.jumlahDeposit, isLight);
              return (
                <>
                  <span className={`badge ${lm.badgeClass}`} style={lm.customStyle || undefined}>
                    {lm.label}
                  </span>
                  <span className={`badge ${dm.badgeClass}`} style={dm.customStyle || undefined}>
                    {dm.label}
                  </span>
                </>
              );
            })()}
          </div>
          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>ID: {tel.id}</span>
        </div>

        {/* 4-Stage Visual Roaming Stepper */}
        {(() => {
          const stage = getTelecomStepperStage(tel);
          const steps = ['Booked', 'Handed Over', 'Active Roaming', 'Returned & Settled'];
          return (
            <div style={{ padding: '1rem', borderRadius: '0.8rem', background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.4rem' }}>
                {steps.map((label, idx) => {
                  const done = idx <= stage;
                  return (
                    <div key={label} style={{ textAlign: 'center' }}>
                      <div
                        style={{
                          height: '6px',
                          borderRadius: '999px',
                          background: done ? 'var(--primary)' : 'var(--border)',
                          marginBottom: '0.45rem'
                        }}
                      />
                      <div
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: done ? 700 : 500,
                          color: done ? 'var(--text-main)' : 'var(--text-muted)'
                        }}
                      >
                        {label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Quick Workflow Actions */}
        {canEditRecord(tel.staff) && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {!tel.tanggalPengambilan && (
              <button
                type="button"
                className="btn"
                onClick={() => handleOpenQuickSettlement(tel, 'pickup')}
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  background: 'rgba(0, 168, 255, 0.12)',
                  color: 'var(--primary)',
                  border: '1px solid rgba(0, 168, 255, 0.28)'
                }}
              >
                <Smartphone size={15} /> Record Pickup / Sent
              </button>
            )}
            {!tel.tanggalPengembalian && (
              <button
                type="button"
                className="btn"
                onClick={() => handleOpenQuickSettlement(tel, 'return')}
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  background: 'rgba(16, 185, 129, 0.14)',
                  color: '#10b981',
                  border: '1px solid rgba(16, 185, 129, 0.3)'
                }}
              >
                <CheckCircle2 size={15} /> Confirm Return / Complete
              </button>
            )}
            {tel.depositStatus === 'Sudah' && (
              <button
                type="button"
                className="btn"
                onClick={() => handleQuickRefundOnly(tel)}
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  background: 'rgba(245, 158, 11, 0.14)',
                  color: '#f59e0b',
                  border: '1px solid rgba(245, 158, 11, 0.3)'
                }}
              >
                <DollarSign size={15} /> Mark Deposit Refunded
              </button>
            )}
          </div>
        )}

        {/* WhatsApp Concierge Templates */}
        <div
          style={{
            padding: '1rem',
            borderRadius: '0.8rem',
            background: isLight ? 'rgba(16, 185, 129, 0.06)' : 'rgba(16, 185, 129, 0.08)',
            border: '1px solid rgba(16, 185, 129, 0.24)'
          }}
        >
          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: '#10b981', marginBottom: '0.6rem' }}>
            WhatsApp Traveler Concierge
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn"
              onClick={() => handleSendPickupWhatsApp(tel)}
              style={{ flex: '1 1 180px', justifyContent: 'center', background: '#10b981', color: '#ffffff' }}
            >
              <MessageCircle size={15} /> Pickup / Activation WA
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => handleSendReturnRefundWhatsApp(tel)}
              style={{
                flex: '1 1 180px',
                justifyContent: 'center',
                background: 'var(--bg-card)',
                border: '1px solid rgba(16, 185, 129, 0.35)',
                color: '#10b981'
              }}
            >
              <MessageCircle size={15} /> Return / Refund WA
            </button>
          </div>
        </div>

        {/* Roaming & Schedule Details */}
        <div
          style={{
            padding: '1rem',
            borderRadius: '0.8rem',
            background: 'var(--bg-surface)',
            border: '1px solid var(--border)',
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '0.9rem'
          }}
        >
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Phone / WhatsApp
            </div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <span>{tel.noTelephone || '-'}</span>
              {tel.noTelephone && (
                <button
                  type="button"
                  onClick={() => handleCopyText(tel.noTelephone, 'Copied phone number')}
                  style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', padding: 0 }}
                >
                  <Copy size={13} />
                </button>
              )}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Consultant (PIC)</div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem' }}>{tel.staff || 'Unassigned'}</div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Roaming Start</div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem' }}>{formatDisplayDate(tel.tanggalMulai, true)}</div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Roaming End</div>
            <div style={{ fontWeight: 700, color: 'var(--text-main)', marginTop: '0.2rem' }}>
              {formatDisplayDate(tel.tanggalSelesai, true)}
              {tel.roamingDays ? ` (${tel.roamingDays}d)` : ''}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Est. Pickup / Dispatch</div>
            <div style={{ fontWeight: 600, color: 'var(--text-main)', marginTop: '0.2rem' }}>{formatDisplayDate(tel.estimasiPengambilan, true)}</div>
          </div>

          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Actual Pickup / Sent</div>
            <div style={{ fontWeight: 600, color: 'var(--text-main)', marginTop: '0.2rem' }}>{formatDisplayDate(tel.tanggalPengambilan, true)}</div>
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Device Return / Completion Date</div>
            <div style={{ fontWeight: 600, color: 'var(--text-main)', marginTop: '0.2rem' }}>{formatDisplayDate(tel.tanggalPengembalian, true)}</div>
          </div>
        </div>

        {/* Deposit & Refund Bank Card */}
        <div style={{ padding: '1rem', borderRadius: '0.8rem', background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
              Security Deposit &amp; Refund Bank
            </span>
            {(tel.noRekening || tel.bank) && (
              <button
                type="button"
                className="btn"
                onClick={() => handleCopyBankSummary(tel)}
                style={{ padding: '0.28rem 0.6rem', fontSize: '0.74rem', background: 'rgba(0, 168, 255, 0.12)', color: 'var(--primary)' }}
              >
                <Copy size={13} /> Copy Refund Account
              </button>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Deposit Amount</div>
              <div style={{ fontSize: '1.05rem', fontWeight: 800, color: tel.jumlahDeposit > 0 ? 'var(--primary)' : 'var(--text-muted)', marginTop: '0.15rem' }}>
                {formatIdr(tel.jumlahDeposit)}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Bank Name</div>
              <div style={{ fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>{tel.bank || '-'}</div>
            </div>

            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Account Number</div>
              <div style={{ fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <span>{tel.noRekening || '-'}</span>
                {tel.noRekening && (
                  <button
                    type="button"
                    onClick={() => handleCopyText(tel.noRekening, 'Copied account number')}
                    style={{ background: 'none', border: 'none', color: 'var(--primary)', cursor: 'pointer', padding: 0 }}
                  >
                    <Copy size={13} />
                  </button>
                )}
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Account Holder</div>
              <div style={{ fontWeight: 700, color: 'var(--text-main)', marginTop: '0.15rem' }}>{tel.namaRekening || '-'}</div>
            </div>
          </div>
        </div>
      </div>
    )}
  </SlideOverDrawer>
);

export default TelecomInspectorDrawer;
