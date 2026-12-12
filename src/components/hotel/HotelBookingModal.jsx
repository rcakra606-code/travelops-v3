import { Building, X, BedDouble, MapPin, Sparkles, Tag } from 'lucide-react';
import ModalPortal from '../shared/ModalPortal';
import DraftBanner from '../DraftBanner';
import {
  NIGHT_PRESETS,
  POPULAR_ROOM_TYPES,
  POPULAR_DESTINATIONS,
  POPULAR_SUPPLIERS,
  addDaysToDateStr
} from '../../utils/hotelHelpers';

const HotelBookingModal = ({
  isOpen,
  onRequestClose,
  onCancel,
  onSubmit,
  editingHotel,
  isDuplicateMode,
  isLight,
  isSubmitting,
  formData,
  setFormData,
  isNewHotelMode,
  hasSavedDraft,
  draftSavedAt,
  restoreDraft,
  clearDraft,
  formNights,
  formDetectedGuests,
  handleApplyNightPreset,
  dropdownRef,
  countrySearch,
  setCountrySearch,
  showDropdown,
  setShowDropdown,
  filteredCountries,
  handleCountrySelect,
  activeStaff,
  currentUserName,
  chipBg,
  chipBorder,
  fieldStyle,
  iconFieldStyle,
  iconAdornmentStyle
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
              <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '1.15rem', color: 'var(--text-main)' }}>
                <Building size={20} color="var(--primary)" />
                {editingHotel ? 'Edit Hotel Booking' : isDuplicateMode ? 'Duplicate for Next Stay' : 'Add Hotel Booking'}
              </h2>
              {isDuplicateMode && (
                <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.78rem', color: 'var(--primary)', fontWeight: 600 }}>
                  Check-in pre-filled from previous check-out. Enter the next property &amp; confirmation number.
                </p>
              )}
            </div>

            <button type="button" onClick={onRequestClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <X size={22} />
            </button>
          </div>

          <form onSubmit={onSubmit} style={{ padding: '1.4rem 1.5rem', overflowY: 'auto' }}>
            <DraftBanner
              hasSavedDraft={isNewHotelMode && hasSavedDraft}
              draftSavedAt={draftSavedAt}
              onRestore={restoreDraft}
              onDiscard={clearDraft}
            />
            <div className="form-grid">
              {/* Row 1: Check-In & Check-Out with Quick Night Chips */}
              <div className="input-group">
                <label>
                  Check-In Date <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.checkIn}
                  onChange={(e) => {
                    const nextIn = e.target.value;
                    setFormData((prev) => {
                      let nextOut = prev.checkOut;
                      if (nextIn && nextOut && nextOut < nextIn) {
                        nextOut = addDaysToDateStr(nextIn, 1);
                      }
                      return { ...prev, checkIn: nextIn, checkOut: nextOut };
                    });
                  }}
                  style={fieldStyle}
                />
              </div>

              <div className="input-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <label style={{ marginBottom: 0 }}>
                    Check-Out Date <span style={{ color: '#ef4444' }}>*</span>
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
                  min={formData.checkIn || undefined}
                  value={formData.checkOut}
                  onChange={(e) => setFormData((prev) => ({ ...prev, checkOut: e.target.value }))}
                  style={{ ...fieldStyle, marginTop: '0.4rem' }}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Quick stay:</span>
                  {NIGHT_PRESETS.map((n) => (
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

              {/* Row 2: Hotel Name & Room Type */}
              <div className="input-group">
                <label>
                  Hotel Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Building size={16} style={iconAdornmentStyle} />
                  <input
                    type="text"
                    required
                    placeholder="e.g., Park Hyatt Tokyo"
                    value={formData.hotelName}
                    onChange={(e) => setFormData((prev) => ({ ...prev, hotelName: e.target.value }))}
                    style={iconFieldStyle}
                  />
                </div>
              </div>

              <div className="input-group">
                <label>Room Type &amp; Room Count</label>
                <div style={{ position: 'relative' }}>
                  <BedDouble size={16} style={iconAdornmentStyle} />
                  <input
                    type="text"
                    placeholder="e.g., 1x Deluxe Twin, 2x Family Suite"
                    value={formData.roomType}
                    onChange={(e) => setFormData((prev) => ({ ...prev, roomType: e.target.value }))}
                    style={iconFieldStyle}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                  {POPULAR_ROOM_TYPES.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, roomType: preset }))}
                      style={{
                        border: `1px solid ${formData.roomType === preset ? 'var(--primary)' : 'var(--border)'}`,
                        background: formData.roomType === preset ? chipBg : 'transparent',
                        color: formData.roomType === preset ? 'var(--primary)' : 'var(--text-muted)',
                        borderRadius: '999px',
                        padding: '0.12rem 0.5rem',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 3: Destination / Region */}
              <div className="input-group" ref={dropdownRef} style={{ position: 'relative', gridColumn: '1 / -1' }}>
                <label>
                  Destination / Country <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <MapPin size={16} style={iconAdornmentStyle} />
                  <input
                    type="text"
                    required
                    value={countrySearch}
                    onChange={(e) => {
                      setCountrySearch(e.target.value);
                      setFormData((prev) => ({ ...prev, region: e.target.value }));
                      setShowDropdown(true);
                    }}
                    onFocus={() => setShowDropdown(true)}
                    placeholder="Search or select destination country..."
                    style={iconFieldStyle}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.45rem' }}>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.2rem' }}>
                    <Sparkles size={12} color="var(--primary)" /> Popular:
                  </span>
                  {POPULAR_DESTINATIONS.map((dest) => (
                    <button
                      key={dest}
                      type="button"
                      onClick={() => handleCountrySelect(dest)}
                      style={{
                        border: `1px solid ${formData.region === dest ? 'var(--primary)' : 'var(--border)'}`,
                        background: formData.region === dest ? chipBg : 'transparent',
                        color: formData.region === dest ? 'var(--primary)' : 'var(--text-muted)',
                        borderRadius: '999px',
                        padding: '0.14rem 0.55rem',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {dest}
                    </button>
                  ))}
                </div>

                {showDropdown && (
                  <div
                    style={{
                      position: 'absolute',
                      top: '4.4rem',
                      left: 0,
                      right: 0,
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border)',
                      borderRadius: '0.6rem',
                      maxHeight: '190px',
                      overflowY: 'auto',
                      zIndex: 20,
                      boxShadow: isLight ? '0 10px 25px rgba(15, 23, 42, 0.12)' : '0 10px 28px rgba(0, 0, 0, 0.5)'
                    }}
                  >
                    {filteredCountries.length > 0 ? (
                      filteredCountries.map((country) => (
                        <div
                          key={country}
                          style={{ padding: '0.6rem 1rem', cursor: 'pointer', borderBottom: '1px solid var(--border)', color: 'var(--text-main)', fontSize: '0.85rem' }}
                          onClick={() => handleCountrySelect(country)}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = 'var(--bg-surface)';
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = 'transparent';
                          }}
                        >
                          {country}
                        </div>
                      ))
                    ) : (
                      <div style={{ padding: '0.7rem 1rem', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                        No preset match — custom destination &quot;{countrySearch}&quot; will be used.
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Row 4: Confirmation Number & Booking Status */}
              <div className="input-group">
                <label>Confirmation Number</label>
                <div style={{ position: 'relative' }}>
                  <Tag size={16} style={iconAdornmentStyle} />
                  <input
                    type="text"
                    placeholder="Hotel / bedbank confirmation #"
                    value={formData.confirmationNumber}
                    onChange={(e) => setFormData((prev) => ({ ...prev, confirmationNumber: e.target.value }))}
                    style={iconFieldStyle}
                  />
                </div>
                <span style={{ fontSize: '0.71rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                  Used as tracking code on the public Guest Status Portal.
                </span>
              </div>

              <div className="input-group">
                <label>Booking Status</label>
                <select value={formData.statusMode} onChange={(e) => setFormData((prev) => ({ ...prev, statusMode: e.target.value }))} style={fieldStyle}>
                  <option value="AUTO">Auto-Sync from Stay Dates (Upcoming / In-House / Checked-Out)</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>

              {/* Row 5: Guest List */}
              <div className="input-group" style={{ gridColumn: '1 / -1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ marginBottom: 0 }}>Guest List</label>
                  <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--primary)' }}>
                    {formDetectedGuests.length} {formDetectedGuests.length === 1 ? 'Guest' : 'Guests'} detected
                  </span>
                </div>
                <textarea
                  placeholder="Enter guest full names separated by commas or new lines (e.g., Mr. Budi Santoso, Mrs. Sinta Santoso)"
                  value={formData.guestList}
                  onChange={(e) => setFormData((prev) => ({ ...prev, guestList: e.target.value }))}
                  style={{ ...fieldStyle, marginTop: '0.4rem', minHeight: '88px', resize: 'vertical' }}
                />
              </div>

              {/* Row 6: Supplier Name & Supplier Code */}
              <div className="input-group">
                <label>Supplier / Bedbank Name</label>
                <div style={{ position: 'relative' }}>
                  <Building size={16} style={iconAdornmentStyle} />
                  <input
                    type="text"
                    placeholder="e.g., Hotelbeds, Agoda, Direct Hotel"
                    value={formData.supplierName}
                    onChange={(e) => setFormData((prev) => ({ ...prev, supplierName: e.target.value }))}
                    style={iconFieldStyle}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap', marginTop: '0.4rem' }}>
                  {POPULAR_SUPPLIERS.map((sup) => (
                    <button
                      key={sup}
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, supplierName: sup }))}
                      style={{
                        border: `1px solid ${formData.supplierName === sup ? 'var(--primary)' : 'var(--border)'}`,
                        background: formData.supplierName === sup ? chipBg : 'transparent',
                        color: formData.supplierName === sup ? 'var(--primary)' : 'var(--text-muted)',
                        borderRadius: '999px',
                        padding: '0.12rem 0.5rem',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {sup}
                    </button>
                  ))}
                </div>
              </div>

              <div className="input-group">
                <label>Supplier Reference / Code</label>
                <div style={{ position: 'relative' }}>
                  <Tag size={16} style={iconAdornmentStyle} />
                  <input
                    type="text"
                    placeholder="Optional vendor voucher / dossier code"
                    value={formData.supplierCode}
                    onChange={(e) => setFormData((prev) => ({ ...prev, supplierCode: e.target.value }))}
                    style={iconFieldStyle}
                  />
                </div>
              </div>

              {/* Row 7: PIC Staff */}
              <div className="input-group" style={{ gridColumn: '1 / -1' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ marginBottom: 0 }}>
                    Consultant (PIC Staff) <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  {currentUserName &&
                    activeStaff.some((u) => u.name === currentUserName) &&
                    formData.staff !== currentUserName && (
                      <button
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, staff: currentUserName }))}
                        style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        Assign to me ({currentUserName})
                      </button>
                    )}
                </div>
                <select required value={formData.staff} onChange={(e) => setFormData((prev) => ({ ...prev, staff: e.target.value }))} style={{ ...fieldStyle, marginTop: '0.4rem' }}>
                  <option value="">Select Staff</option>
                  {formData.staff && !activeStaff.some((u) => u.name === formData.staff) && (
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

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.5rem', paddingTop: '1.2rem', borderTop: '1px solid var(--border)' }}>
              <button
                type="button"
                className="btn"
                onClick={onCancel}
                style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--text-main)' }}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : editingHotel ? 'Save Changes' : 'Create Hotel Booking'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};

export default HotelBookingModal;
