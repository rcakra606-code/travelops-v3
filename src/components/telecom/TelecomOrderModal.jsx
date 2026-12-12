import {
  Wifi,
  X,
  User,
  Phone,
  Package,
  Globe,
  Sparkles,
  Building,
  CreditCard
} from 'lucide-react';
import ModalPortal from '../shared/ModalPortal';
import DraftBanner from '../DraftBanner';
import {
  PRODUCT_TYPES,
  POPULAR_REGIONS,
  DURATION_PRESETS,
  DEPOSIT_PRESETS,
  POPULAR_BANKS
} from '../../utils/telecomHelpers';

const TelecomOrderModal = ({
  isOpen,
  onRequestClose,
  onCancel,
  onSubmit,
  editingTel,
  isDuplicateMode,
  isLight,
  isSubmitting,
  formData,
  setFormData,
  isNewTelMode,
  hasSavedDraft,
  draftSavedAt,
  restoreDraft,
  clearDraft,
  liveFormDays,
  handleSelectProductChip,
  dropdownRef,
  countrySearch,
  setCountrySearch,
  showDropdown,
  setShowDropdown,
  filteredCountries,
  handleCountrySelect,
  handleApplyDuration,
  handleApplyPickupOffset,
  activeStaff,
  formInputStyle,
  formIconInputStyle,
  formIconStyle,
  chipButtonStyle
}) => {
  if (!isOpen) return null;

  return (
    <ModalPortal>
      <div className="modal-overlay" onClick={onRequestClose}>
        <div
          className="modal-content fade-in"
          onClick={(e) => e.stopPropagation()}
          style={{
            maxWidth: '820px',
            maxHeight: '92vh',
            overflowY: 'auto',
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
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid var(--border)',
              background: isLight ? '#f4f9ff' : 'var(--bg-surface)',
              position: 'sticky',
              top: 0,
              zIndex: 5
            }}
          >
            <div>
              <h2
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  margin: 0,
                  fontSize: '1.15rem',
                  color: 'var(--text-main)'
                }}
              >
                <Wifi size={20} color="var(--primary)" />
                {editingTel
                  ? 'Edit SIM / Pocket WiFi Order'
                  : isDuplicateMode
                  ? 'Duplicate Order for Group / Family Traveler'
                  : 'New Travel SIM, eSIM or Pocket WiFi Order'}
              </h2>
              {isDuplicateMode && (
                <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.78rem', color: 'var(--primary)' }}>
                  Coverage, roaming dates, and deposit settings were copied—just enter the next traveler&apos;s name.
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onRequestClose}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer'
              }}
            >
              <X size={22} />
            </button>
          </div>

          <form onSubmit={onSubmit} style={{ padding: '1.5rem' }}>
            <DraftBanner
              hasSavedDraft={isNewTelMode && hasSavedDraft}
              draftSavedAt={draftSavedAt}
              onRestore={restoreDraft}
              onDiscard={clearDraft}
            />

            {/* Section 1: Traveler & Product */}
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--primary)',
                marginBottom: '0.75rem'
              }}
            >
              1. Traveler &amp; Roaming Product
            </div>

            <div className="form-grid" style={{ marginBottom: '1rem' }}>
              <div className="input-group">
                <label>
                  Traveler Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} style={formIconStyle} />
                  <input
                    type="text"
                    required
                    placeholder="Full traveler name"
                    value={formData.nama}
                    onChange={(e) => setFormData({ ...formData, nama: e.target.value })}
                    style={formIconInputStyle}
                  />
                </div>
              </div>

              <div className="input-group">
                <label>
                  Phone / WhatsApp <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Phone size={16} style={formIconStyle} />
                  <input
                    type="text"
                    required
                    placeholder="0812... or +62812..."
                    value={formData.noTelephone}
                    onChange={(e) => setFormData({ ...formData, noTelephone: e.target.value })}
                    style={formIconInputStyle}
                  />
                </div>
              </div>
            </div>

            {/* Product Type + 1-click Chips */}
            <div className="input-group" style={{ marginBottom: '1rem' }}>
              <label>Product Type</label>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                {PRODUCT_TYPES.map((prod) => (
                  <button
                    key={prod}
                    type="button"
                    onClick={() => handleSelectProductChip(prod)}
                    style={chipButtonStyle(formData.typeProduct === prod)}
                  >
                    {prod}
                  </button>
                ))}
              </div>
              <div style={{ position: 'relative' }}>
                <Package size={16} style={formIconStyle} />
                <input
                  type="text"
                  placeholder="e.g. eSIM Unlimited 10GB, Pocket WiFi Japan, Physical SIM..."
                  value={formData.typeProduct}
                  onChange={(e) => setFormData({ ...formData, typeProduct: e.target.value })}
                  style={formIconInputStyle}
                />
              </div>
            </div>

            {/* Coverage Region + Popular Chips + Searchable Dropdown */}
            <div className="input-group" ref={dropdownRef} style={{ position: 'relative', marginBottom: '1.35rem' }}>
              <label>
                Coverage Region / Destination <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.5rem' }}>
                {POPULAR_REGIONS.map((reg) => (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => handleCountrySelect(reg)}
                    style={chipButtonStyle(formData.region === reg)}
                  >
                    {reg}
                  </button>
                ))}
              </div>
              <div style={{ position: 'relative' }}>
                <Globe size={16} style={formIconStyle} />
                <input
                  type="text"
                  required
                  value={countrySearch}
                  onChange={(e) => {
                    setCountrySearch(e.target.value);
                    setFormData({ ...formData, region: e.target.value });
                    setShowDropdown(true);
                  }}
                  onFocus={() => setShowDropdown(true)}
                  placeholder="Select a chip above or type any country / multi-country region..."
                  style={formIconInputStyle}
                />
              </div>
              {showDropdown && (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    marginTop: '0.25rem',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: '0.6rem',
                    maxHeight: '190px',
                    overflowY: 'auto',
                    zIndex: 20,
                    boxShadow: 'var(--shadow)'
                  }}
                >
                  {filteredCountries.length > 0 ? (
                    filteredCountries.map((country) => (
                      <div
                        key={country}
                        onClick={() => handleCountrySelect(country)}
                        style={{
                          padding: '0.6rem 0.9rem',
                          cursor: 'pointer',
                          borderBottom: '1px solid var(--border)',
                          color: 'var(--text-main)',
                          fontSize: '0.85rem'
                        }}
                      >
                        {country}
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '0.65rem 0.9rem', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                      Press Tab or continue—custom region &quot;{countrySearch}&quot; will be saved.
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Section 2: Roaming Schedule & Handover */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
                marginBottom: '0.75rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border)'
              }}
            >
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                  color: 'var(--primary)'
                }}
              >
                2. Roaming Dates &amp; Handover Schedule
              </span>
              {liveFormDays !== null && (
                <span className="badge badge-primary">
                  <Sparkles size={11} style={{ marginRight: '0.25rem' }} />
                  {liveFormDays} Day{liveFormDays > 1 ? 's' : ''} Roaming
                </span>
              )}
            </div>

            <div className="form-grid" style={{ marginBottom: '0.65rem' }}>
              <div className="input-group">
                <label>
                  Roaming Start Date <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.tanggalMulai}
                  onChange={(e) => setFormData({ ...formData, tanggalMulai: e.target.value })}
                  style={formInputStyle}
                />
              </div>

              <div className="input-group">
                <label>Roaming End Date</label>
                <input
                  type="date"
                  value={formData.tanggalSelesai}
                  onChange={(e) => setFormData({ ...formData, tanggalSelesai: e.target.value })}
                  style={formInputStyle}
                />
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Quick duration:</span>
              {DURATION_PRESETS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleApplyDuration(d)}
                  style={chipButtonStyle(liveFormDays === d)}
                >
                  {d}d
                </button>
              ))}
            </div>

            <div className="form-grid" style={{ marginBottom: '1.35rem' }}>
              <div className="input-group">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.35rem',
                    flexWrap: 'wrap'
                  }}
                >
                  <label style={{ marginBottom: 0 }}>Est. Pickup / QR Send Date</label>
                  <div style={{ display: 'flex', gap: '0.25rem' }}>
                    <button
                      type="button"
                      onClick={() => handleApplyPickupOffset(-2)}
                      style={{ ...chipButtonStyle(false), padding: '0.12rem 0.45rem', fontSize: '0.68rem' }}
                    >
                      H-2
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApplyPickupOffset(-1)}
                      style={{ ...chipButtonStyle(false), padding: '0.12rem 0.45rem', fontSize: '0.68rem' }}
                    >
                      H-1
                    </button>
                  </div>
                </div>
                <input
                  type="date"
                  value={formData.estimasiPengambilan}
                  onChange={(e) => setFormData({ ...formData, estimasiPengambilan: e.target.value })}
                  style={{ ...formInputStyle, marginTop: '0.35rem' }}
                />
              </div>

              <div className="input-group">
                <label>Actual Pickup / Sent Date</label>
                <input
                  type="date"
                  value={formData.tanggalPengambilan}
                  onChange={(e) => setFormData({ ...formData, tanggalPengambilan: e.target.value })}
                  style={formInputStyle}
                />
              </div>

              <div className="input-group">
                <label>Actual Device Return Date</label>
                <input
                  type="date"
                  value={formData.tanggalPengembalian}
                  onChange={(e) => setFormData({ ...formData, tanggalPengembalian: e.target.value })}
                  style={formInputStyle}
                />
              </div>

              <div className="input-group">
                <label>
                  Assigned Consultant (PIC) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  required
                  value={formData.staff}
                  onChange={(e) => setFormData({ ...formData, staff: e.target.value })}
                  style={formInputStyle}
                >
                  <option value="">Select Consultant</option>
                  {formData.staff && !activeStaff.some((u) => u.name === formData.staff) && (
                    <option value={formData.staff}>{formData.staff}</option>
                  )}
                  {activeStaff.map((u) => (
                    <option key={u.id} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Section 3: Security Deposit & Refund Bank Account */}
            <div
              style={{
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--primary)',
                marginBottom: '0.75rem',
                paddingTop: '1rem',
                borderTop: '1px solid var(--border)'
              }}
            >
              3. Security Deposit &amp; Refund Bank Account (Pocket WiFi / Rental)
            </div>

            <div className="form-grid" style={{ marginBottom: '0.75rem' }}>
              <div className="input-group">
                <label>Deposit Status</label>
                <select
                  value={formData.depositStatus}
                  onChange={(e) => setFormData({ ...formData, depositStatus: e.target.value })}
                  style={formInputStyle}
                >
                  <option value="None">No Deposit Required (eSIM / Purchased SIM)</option>
                  <option value="Belum">Pending Deposit (Unpaid)</option>
                  <option value="Sudah">Deposit Held (Collected)</option>
                  <option value="Refunded">Deposit Refunded to Traveler</option>
                </select>
              </div>

              <div className="input-group">
                <label>Deposit Amount (IDR)</label>
                <div style={{ position: 'relative' }}>
                  <span
                    style={{
                      position: 'absolute',
                      left: '0.85rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                      fontSize: '0.82rem',
                      fontWeight: 600
                    }}
                  >
                    Rp
                  </span>
                  <input
                    type="text"
                    placeholder="0"
                    value={formData.jumlahDeposit}
                    onChange={(e) => {
                      const clean = e.target.value.replace(/[^0-9]/g, '');
                      setFormData((prev) => ({
                        ...prev,
                        jumlahDeposit: clean,
                        depositStatus:
                          Number(clean) > 0 && prev.depositStatus === 'None' ? 'Sudah' : prev.depositStatus
                      }));
                    }}
                    style={{ ...formInputStyle, paddingLeft: '2.35rem' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                  {DEPOSIT_PRESETS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          jumlahDeposit: amt === 0 ? '' : String(amt),
                          depositStatus:
                            amt === 0 ? 'None' : prev.depositStatus === 'None' ? 'Sudah' : prev.depositStatus
                        }))
                      }
                      style={{
                        ...chipButtonStyle(Number(formData.jumlahDeposit || 0) === amt),
                        padding: '0.18rem 0.52rem',
                        fontSize: '0.7rem'
                      }}
                    >
                      {amt === 0 ? 'Rp 0' : `Rp ${amt / 1000}k`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {formData.depositStatus !== 'None' && (
              <div
                style={{
                  padding: '1rem',
                  borderRadius: '0.75rem',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Quick Bank:</span>
                  {POPULAR_BANKS.map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setFormData({ ...formData, bank: b })}
                      style={{ ...chipButtonStyle(formData.bank === b), padding: '0.2rem 0.55rem', fontSize: '0.71rem' }}
                    >
                      {b}
                    </button>
                  ))}
                </div>

                <div className="form-grid">
                  <div className="input-group">
                    <label>Refund Bank Name</label>
                    <div style={{ position: 'relative' }}>
                      <Building size={16} style={formIconStyle} />
                      <input
                        type="text"
                        placeholder="e.g. BCA, Mandiri..."
                        value={formData.bank}
                        onChange={(e) => setFormData({ ...formData, bank: e.target.value })}
                        style={formIconInputStyle}
                      />
                    </div>
                  </div>

                  <div className="input-group">
                    <label>Bank Account Number</label>
                    <div style={{ position: 'relative' }}>
                      <CreditCard size={16} style={formIconStyle} />
                      <input
                        type="text"
                        placeholder="Account number for refund"
                        value={formData.noRekening}
                        onChange={(e) => setFormData({ ...formData, noRekening: e.target.value })}
                        style={formIconInputStyle}
                      />
                    </div>
                  </div>

                  <div className="input-group" style={{ gridColumn: '1 / -1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={{ marginBottom: 0 }}>Account Holder Name</label>
                      {formData.nama && (
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, namaRekening: prev.nama }))}
                          style={{ ...chipButtonStyle(false), padding: '0.15rem 0.55rem', fontSize: '0.7rem' }}
                        >
                          Same as Traveler ({formData.nama})
                        </button>
                      )}
                    </div>
                    <div style={{ position: 'relative', marginTop: '0.35rem' }}>
                      <User size={16} style={formIconStyle} />
                      <input
                        type="text"
                        placeholder="Bank account holder name"
                        value={formData.namaRekening}
                        onChange={(e) => setFormData({ ...formData, namaRekening: e.target.value })}
                        style={formIconInputStyle}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '0.75rem',
                marginTop: '1.5rem',
                paddingTop: '1.25rem',
                borderTop: '1px solid var(--border)'
              }}
            >
              <button
                type="button"
                className="btn"
                onClick={onCancel}
                style={{
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-main)'
                }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : editingTel ? 'Save Changes' : 'Create Order'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};

export default TelecomOrderModal;
