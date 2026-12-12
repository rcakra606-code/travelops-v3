import {
  X,
  Ship,
  Anchor,
  MapPin,
  User,
  Phone,
  Mail,
  Ticket,
  Compass,
  Sparkles
} from 'lucide-react';
import DraftBanner from '../DraftBanner';
import ModalPortal from '../shared/ModalPortal';
import {
  POPULAR_CRUISE_BRANDS,
  POPULAR_CABIN_TYPES,
  POPULAR_ROUTES,
  VOYAGE_NIGHT_PRESETS,
  PAYMENT_LEAD_PRESETS,
  addDaysToDateStr
} from '../../utils/cruiseHelpers';

const CruiseBookingModal = ({
  isModalOpen,
  editingCruise,
  isDuplicateMode,
  isSubmitting,
  formData,
  setFormData,
  formNights,
  formTotalPax,
  participantInput,
  setParticipantInput,
  shipSuggestions,
  activeStaff,
  currentUserName,
  isNewCruiseMode,
  hasSavedDraft,
  draftSavedAt,
  restoreDraft,
  clearDraft,
  handleCloseModal,
  handleRequestCloseModal,
  handleSubmit,
  handleAddParticipantsFromInput,
  handleParticipantKeyDown,
  removeParticipant,
  handleApplyNightPreset,
  handleApplyPaymentLead,
  isLight,
  subtleSurface,
  chipBg,
  chipBorder,
  fieldStyle,
  iconFieldStyle,
  iconAdornmentStyle
}) => {
  if (!isModalOpen) return null;

  return (
    <ModalPortal>
      <div className="modal-overlay" onClick={handleRequestCloseModal}>
      <div
        className="modal-content fade-in"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: '840px',
          background: 'var(--bg-card)',
          padding: 0,
          border: '1px solid var(--border)',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '1.25rem 1.5rem',
            borderBottom: '1px solid var(--border)',
            background: isLight ? '#f4f9ff' : 'var(--bg-surface)'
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
              <Ship size={20} color="var(--primary)" />
              {editingCruise
                ? 'Edit Cruise Booking'
                : isDuplicateMode
                ? 'Duplicate Cabin on Same Sailing'
                : 'Add Cruise Booking'}
            </h2>
            {isDuplicateMode && (
              <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600 }}>
                Ship, sailing dates, route, and payment deadline pre-filled. Enter the new cabin&apos;s guests & reservation code.
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleRequestCloseModal}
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

        <form
          onSubmit={handleSubmit}
          style={{ padding: '1.4rem 1.5rem', overflowY: 'auto' }}
        >
          <DraftBanner
            hasSavedDraft={isNewCruiseMode && hasSavedDraft}
            draftSavedAt={draftSavedAt}
            onRestore={restoreDraft}
            onDiscard={clearDraft}
          />
          <div className="form-grid">
            {/* Row 1: Cruise Brand & Ship Name */}
            <div className="input-group">
              <label>
                Cruise Brand <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <Ship size={16} style={iconAdornmentStyle} />
                <input
                  type="text"
                  required
                  placeholder="e.g., Royal Caribbean, Resorts World Cruises"
                  value={formData.cruiseBrand}
                  onChange={(e) => setFormData((prev) => ({ ...prev, cruiseBrand: e.target.value }))}
                  style={iconFieldStyle}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                {POPULAR_CRUISE_BRANDS.slice(0, 5).map((brand) => (
                  <button
                    key={brand}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, cruiseBrand: brand }))}
                    style={{
                      border: `1px solid ${formData.cruiseBrand === brand ? 'var(--primary)' : 'var(--border)'}`,
                      background: formData.cruiseBrand === brand ? chipBg : 'transparent',
                      color: formData.cruiseBrand === brand ? 'var(--primary)' : 'var(--text-muted)',
                      borderRadius: '999px',
                      padding: '0.12rem 0.5rem',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {brand}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group">
              <label>
                Ship Name <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <Anchor size={16} style={iconAdornmentStyle} />
                <input
                  type="text"
                  required
                  placeholder="e.g., Genting Dream, Disney Adventure"
                  value={formData.shipName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, shipName: e.target.value }))}
                  style={iconFieldStyle}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                {shipSuggestions.slice(0, 4).map((ship) => (
                  <button
                    key={ship}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, shipName: ship }))}
                    style={{
                      border: `1px solid ${formData.shipName === ship ? 'var(--primary)' : 'var(--border)'}`,
                      background: formData.shipName === ship ? chipBg : 'transparent',
                      color: formData.shipName === ship ? 'var(--primary)' : 'var(--text-muted)',
                      borderRadius: '999px',
                      padding: '0.12rem 0.5rem',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {ship}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2: Sailing Start & Sailing End with Night Presets */}
            <div className="input-group">
              <label>
                Sailing Start (Embarkation) <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="date"
                required
                value={formData.sailingStart}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  setFormData((prev) => {
                    let nextEnd = prev.sailingEnd;
                    if (nextStart && nextEnd && nextEnd < nextStart) {
                      nextEnd = addDaysToDateStr(nextStart, 3);
                    }
                    return { ...prev, sailingStart: nextStart, sailingEnd: nextEnd };
                  });
                }}
                style={fieldStyle}
              />
            </div>

            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <label style={{ marginBottom: 0 }}>
                  Sailing End (Docking) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                {formNights !== null && (
                  <span
                    style={{
                      fontSize: '0.73rem',
                      fontWeight: 700,
                      padding: '0.12rem 0.55rem',
                      borderRadius: '999px',
                      background: chipBg,
                      border: `1px solid ${chipBorder}`,
                      color: 'var(--primary)'
                    }}
                  >
                    {formNights} {formNights === 1 ? 'Night' : 'Nights'}
                  </span>
                )}
              </div>
              <input
                type="date"
                required
                min={formData.sailingStart || undefined}
                value={formData.sailingEnd}
                onChange={(e) => setFormData((prev) => ({ ...prev, sailingEnd: e.target.value }))}
                style={{ ...fieldStyle, marginTop: '0.4rem' }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Quick voyage:</span>
                {VOYAGE_NIGHT_PRESETS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => handleApplyNightPreset(n)}
                    style={{
                      border: `1px solid ${formNights === n ? 'var(--primary)' : chipBorder}`,
                      background: formNights === n ? 'rgba(0, 168, 255, 0.16)' : chipBg,
                      color: 'var(--primary)',
                      borderRadius: '999px',
                      padding: '0.12rem 0.5rem',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    +{n}N
                  </button>
                ))}
              </div>
            </div>

            {/* Row 3: Voyage Route (Full Width) */}
            <div className="input-group" style={{ gridColumn: '1 / -1' }}>
              <label>
                Voyage Route / Ports of Call <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <MapPin size={16} style={iconAdornmentStyle} />
                <input
                  type="text"
                  required
                  placeholder="e.g., Singapore - Penang - Phuket - Singapore"
                  value={formData.route}
                  onChange={(e) => setFormData((prev) => ({ ...prev, route: e.target.value }))}
                  style={iconFieldStyle}
                />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                  <Sparkles size={12} color="var(--primary)" /> Popular routes:
                </span>
                {POPULAR_ROUTES.slice(0, 3).map((rt) => (
                  <button
                    key={rt}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, route: rt }))}
                    style={{
                      border: `1px solid ${formData.route === rt ? 'var(--primary)' : 'var(--border)'}`,
                      background: formData.route === rt ? chipBg : 'transparent',
                      color: formData.route === rt ? 'var(--primary)' : 'var(--text-muted)',
                      borderRadius: '999px',
                      padding: '0.12rem 0.55rem',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {rt}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 4: Cabin Category & Reservation Code */}
            <div className="input-group">
              <label>Cabin Category / Deck / GSA</label>
              <div style={{ position: 'relative' }}>
                <Compass size={16} style={iconAdornmentStyle} />
                <input
                  type="text"
                  placeholder="e.g., 1x Balcony Stateroom · Deck 10 (#10234)"
                  value={formData.cruiseLine}
                  onChange={(e) => setFormData((prev) => ({ ...prev, cruiseLine: e.target.value }))}
                  style={iconFieldStyle}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                {POPULAR_CABIN_TYPES.slice(0, 4).map((cab) => (
                  <button
                    key={cab}
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, cruiseLine: cab }))}
                    style={{
                      border: `1px solid ${formData.cruiseLine === cab ? 'var(--primary)' : 'var(--border)'}`,
                      background: formData.cruiseLine === cab ? chipBg : 'transparent',
                      color: formData.cruiseLine === cab ? 'var(--primary)' : 'var(--text-muted)',
                      borderRadius: '999px',
                      padding: '0.12rem 0.5rem',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {cab}
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group">
              <label>Reservation Code / Booking Ref</label>
              <div style={{ position: 'relative' }}>
                <Ticket size={16} style={iconAdornmentStyle} />
                <input
                  type="text"
                  placeholder="Cruise line PNR / reservation #"
                  value={formData.reservationCode}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, reservationCode: e.target.value }))
                  }
                  style={iconFieldStyle}
                />
              </div>
              <span style={{ fontSize: '0.71rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Powers the public Cruise Voyage Pass portal (`/track/:code`).
              </span>
            </div>

            {/* Row 5: Final Payment Deadline & Booking Status */}
            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ marginBottom: 0 }}>Final Payment Deadline</label>
                {formData.finalPaymentDate && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, finalPaymentDate: '' }))}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-muted)',
                      fontSize: '0.72rem',
                      cursor: 'pointer',
                      textDecoration: 'underline'
                    }}
                  >
                    Clear
                  </button>
                )}
              </div>
              <input
                type="date"
                value={formData.finalPaymentDate}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, finalPaymentDate: e.target.value }))
                }
                style={{ ...fieldStyle, marginTop: '0.4rem' }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                <span style={{ fontSize: '0.71rem', color: 'var(--text-muted)' }}>Before sailing:</span>
                {PAYMENT_LEAD_PRESETS.map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => handleApplyPaymentLead(days)}
                    style={{
                      border: `1px solid ${chipBorder}`,
                      background: chipBg,
                      color: 'var(--primary)',
                      borderRadius: '999px',
                      padding: '0.1rem 0.48rem',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    -{days}d
                  </button>
                ))}
              </div>
            </div>

            <div className="input-group">
              <label>Booking Status</label>
              <select
                value={formData.statusMode}
                onChange={(e) => setFormData((prev) => ({ ...prev, statusMode: e.target.value }))}
                style={fieldStyle}
              >
                <option value="AUTO">Auto-Sync from Sailing Dates (Upcoming / At Sea / Completed)</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            {/* Row 6: Lead Passenger (PIC) & Accompanying Passengers */}
            <div className="input-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ marginBottom: 0 }}>
                  Lead Passenger (PIC) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <span
                  style={{
                    fontSize: '0.73rem',
                    fontWeight: 800,
                    padding: '0.1rem 0.55rem',
                    borderRadius: '999px',
                    background: chipBg,
                    border: `1px solid ${chipBorder}`,
                    color: 'var(--primary)'
                  }}
                >
                  Total Pax: {formTotalPax}
                </span>
              </div>
              <div style={{ position: 'relative', marginTop: '0.4rem' }}>
                <User size={16} style={iconAdornmentStyle} />
                <input
                  type="text"
                  required
                  placeholder="Primary cabin guest / contact person"
                  value={formData.picName}
                  onChange={(e) => setFormData((prev) => ({ ...prev, picName: e.target.value }))}
                  style={iconFieldStyle}
                />
              </div>
            </div>

            <div className="input-group">
              <label>Accompanying Passengers</label>
              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <input
                  type="text"
                  placeholder="Type or paste comma-separated names..."
                  value={participantInput}
                  onChange={(e) => setParticipantInput(e.target.value)}
                  onKeyDown={handleParticipantKeyDown}
                  style={fieldStyle}
                />
                <button
                  type="button"
                  className="btn"
                  onClick={handleAddParticipantsFromInput}
                  style={{
                    background: subtleSurface,
                    border: `1px solid ${chipBorder}`,
                    color: 'var(--primary)',
                    padding: '0 0.85rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap'
                  }}
                >
                  + Add
                </button>
              </div>

              {formData.participants.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.5rem' }}>
                  {formData.participants.map((p, idx) => (
                    <span
                      key={`${p}-${idx}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        background: chipBg,
                        border: `1px solid ${chipBorder}`,
                        padding: '0.22rem 0.6rem',
                        borderRadius: '999px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: 'var(--text-main)'
                      }}
                    >
                      <span>{p}</span>
                      <button
                        type="button"
                        onClick={() => removeParticipant(idx)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--text-muted)',
                          cursor: 'pointer',
                          padding: 0,
                          display: 'flex'
                        }}
                        title="Remove passenger"
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Row 7: Phone & Email */}
            <div className="input-group">
              <label>Phone / WhatsApp Number</label>
              <div style={{ position: 'relative' }}>
                <Phone size={16} style={iconAdornmentStyle} />
                <input
                  type="text"
                  placeholder="+62..."
                  value={formData.phoneNumber}
                  onChange={(e) => setFormData((prev) => ({ ...prev, phoneNumber: e.target.value }))}
                  style={iconFieldStyle}
                />
              </div>
            </div>

            <div className="input-group">
              <label>Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={iconAdornmentStyle} />
                <input
                  type="email"
                  placeholder="guest@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                  style={iconFieldStyle}
                />
              </div>
            </div>

            {/* Row 8: Consultant (PIC Staff) */}
            <div className="input-group" style={{ gridColumn: '1 / -1' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ marginBottom: 0 }}>
                  Consultant (Staff Handling) <span style={{ color: '#ef4444' }}>*</span>
                </label>
                {currentUserName &&
                  activeStaff.some((u) => u.name === currentUserName) &&
                  formData.staff !== currentUserName && (
                  <button
                    type="button"
                    onClick={() => setFormData((prev) => ({ ...prev, staff: currentUserName }))}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--primary)',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Assign to me ({currentUserName})
                  </button>
                )}
              </div>
              <select
                required
                value={formData.staff}
                onChange={(e) => setFormData((prev) => ({ ...prev, staff: e.target.value }))}
                style={{ ...fieldStyle, marginTop: '0.4rem' }}
              >
                <option value="">Select Staff</option>
                {formData.staff &&
                  !activeStaff.some((u) => u.name === formData.staff) && (
                    <option value={formData.staff}>{formData.staff}</option>
                  )}
                {activeStaff.map((staffMember) => (
                  <option key={staffMember.id} value={staffMember.name}>
                    {staffMember.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '0.75rem',
              marginTop: '1.5rem',
              paddingTop: '1.2rem',
              borderTop: '1px solid var(--border)'
            }}
          >
            <button
              type="button"
              className="btn"
              onClick={handleCloseModal}
              style={{
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                color: 'var(--text-main)'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? 'Saving...'
                : editingCruise
                ? 'Save Changes'
                : 'Create Cruise Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
    </ModalPortal>
  );
};

export default CruiseBookingModal;
