import { X, Copy } from 'lucide-react';
import ModalPortal from '../shared/ModalPortal';
import { formatIdr } from '../../utils/telecomHelpers';

const TelecomSettlementModal = ({
  tel,
  mode,
  settlementData,
  setSettlementData,
  onClose,
  onSubmit,
  onCopyBankSummary,
  isLight,
  formInputStyle
}) => {
  if (!tel) return null;

  return (
    <ModalPortal>
      <div className="modal-overlay">
        <div
          className="modal-content fade-in"
          style={{
            maxWidth: '480px',
            background: 'var(--bg-card)',
            padding: 0,
            border: '1px solid var(--border)'
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '1.15rem 1.4rem',
              borderBottom: '1px solid var(--border)',
              background: isLight ? '#f4f9ff' : 'var(--bg-surface)'
            }}
          >
            <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--text-main)' }}>
              {mode === 'pickup' ? 'Record Handover / eSIM Dispatch' : 'Confirm Device Return & Deposit'}
            </h3>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={onSubmit} style={{ padding: '1.4rem' }}>
            <div
              style={{
                padding: '0.85rem 1rem',
                borderRadius: '0.7rem',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                marginBottom: '1rem'
              }}
            >
              <div style={{ fontWeight: 700, color: 'var(--text-main)' }}>{tel.nama}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                {tel.typeProduct} · {tel.region}
              </div>
            </div>

            <div className="input-group" style={{ marginBottom: '1rem' }}>
              <label>{mode === 'pickup' ? 'Pickup / Dispatch Date' : 'Return / Completion Date'}</label>
              <input
                type="date"
                required
                value={settlementData.actionDate}
                onChange={(e) => setSettlementData({ ...settlementData, actionDate: e.target.value })}
                style={formInputStyle}
              />
            </div>

            {(tel.jumlahDeposit > 0 || tel.depositStatus !== 'None') && (
              <div className="input-group" style={{ marginBottom: '1rem' }}>
                <label>Security Deposit Status ({formatIdr(tel.jumlahDeposit)})</label>
                <select
                  value={settlementData.depositStatus}
                  onChange={(e) => setSettlementData({ ...settlementData, depositStatus: e.target.value })}
                  style={formInputStyle}
                >
                  <option value="Belum">Pending Deposit (Unpaid)</option>
                  <option value="Sudah">Deposit Held (Not Yet Refunded)</option>
                  <option value="Refunded">Deposit Refunded to Traveler</option>
                  <option value="None">No Deposit</option>
                </select>

                {(tel.bank || tel.noRekening) && (
                  <div
                    style={{
                      marginTop: '0.6rem',
                      padding: '0.65rem 0.8rem',
                      borderRadius: '0.6rem',
                      background: 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem'
                    }}
                  >
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-main)' }}>
                      <strong>{tel.bank || 'Bank'}</strong> · {tel.noRekening || '-'}
                      {tel.namaRekening ? ` (${tel.namaRekening})` : ''}
                    </div>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => onCopyBankSummary(tel)}
                      style={{
                        padding: '0.25rem 0.55rem',
                        fontSize: '0.72rem',
                        background: 'rgba(0, 168, 255, 0.12)',
                        color: 'var(--primary)'
                      }}
                    >
                      <Copy size={12} /> Copy
                    </button>
                  </div>
                )}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem' }}>
              <button
                type="button"
                className="btn"
                onClick={onClose}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-main)'
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary">
                Confirm
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};

export default TelecomSettlementModal;
