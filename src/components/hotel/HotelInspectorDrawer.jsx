import { Copy, Edit2, BedDouble, Share2, ExternalLink } from 'lucide-react';
import SlideOverDrawer from '../SlideOverDrawer';
import WhatsAppQuickMenu from '../WhatsAppQuickMenu';
import {
  getStatusMeta,
  calculateStayNights,
  parseGuestNames,
  formatDisplayDate
} from '../../utils/hotelHelpers';

const HotelInspectorDrawer = ({
  hotel,
  onClose,
  onDuplicate,
  onEdit,
  canEditRecord,
  isLight,
  subtleSurface,
  chipBg,
  chipBorder,
  getGuestPortalPath,
  handleCopyText,
  handleCopyGuestPortal,
  onNavigatePortal
}) => (
  <SlideOverDrawer
    isOpen={Boolean(hotel)}
    onClose={onClose}
    title={hotel?.hotelName || 'Hotel Stay Details'}
    subtitle={hotel ? `${hotel.region || 'Destination'} · Handled by ${hotel.staff || 'Unassigned'}` : ''}
    width="540px"
    footer={
      hotel ? (
        <>
          <WhatsAppQuickMenu
            moduleType="hotel"
            record={{
              ...hotel,
              guestName: hotel.guestList ? hotel.guestList.split(',')[0].trim() : 'Tamu',
              bookingCode: hotel.confirmationNumber
            }}
            align="left"
            label="Template WA"
          />
          <button
            type="button"
            className="btn"
            onClick={() => onDuplicate(hotel)}
            style={{ background: subtleSurface, border: `1px solid ${chipBorder}`, color: 'var(--primary)' }}
          >
            <Copy size={15} /> Duplicate Next Stay
          </button>

          {canEditRecord(hotel.staff) && (
            <button type="button" className="btn btn-primary" onClick={() => onEdit(hotel)}>
              <Edit2 size={15} /> Edit Booking
            </button>
          )}
        </>
      ) : null
    }
  >
    {hotel && (() => {
      const statusMeta = getStatusMeta(hotel.status, isLight);
      const nights = calculateStayNights(hotel.checkIn, hotel.checkOut) ?? 0;
      const guests = parseGuestNames(hotel.guestList);
      const portalPath = getGuestPortalPath(hotel);

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {/* Status & Confirmation Header Card */}
          <div
            style={{
              padding: '1rem 1.1rem',
              borderRadius: '0.8rem',
              background: subtleSurface,
              border: '1px solid var(--border)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem'
            }}
          >
            <div>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>
                Confirmation Number
              </div>
              {hotel.confirmationNumber ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.2rem' }}>
                  <strong style={{ fontSize: '1.05rem', color: 'var(--primary)' }}>{hotel.confirmationNumber}</strong>
                  <button
                    type="button"
                    onClick={() => handleCopyText(hotel.confirmationNumber, `Copied confirmation # ${hotel.confirmationNumber}`)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.2rem' }}
                    title="Copy Confirmation #"
                  >
                    <Copy size={14} />
                  </button>
                </div>
              ) : (
                <div style={{ fontSize: '0.88rem', color: '#f59e0b', fontWeight: 700, marginTop: '0.2rem' }}>
                  Pending Confirmation #
                </div>
              )}
            </div>

            <span
              className={`badge ${statusMeta.badgeClass}`}
              style={{
                fontSize: '0.82rem',
                padding: '0.38rem 0.85rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                ...(statusMeta.customStyle || {})
              }}
            >
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: statusMeta.dotColor }} />
              {statusMeta.label}
            </span>
          </div>

          {/* Stay Dates & Room Type */}
          <div style={{ padding: '1.1rem', borderRadius: '0.8rem', background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Check-In</div>
                <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                  {formatDisplayDate(hotel.checkIn, true)}
                </div>
              </div>

              <div
                style={{
                  padding: '0.3rem 0.75rem',
                  borderRadius: '999px',
                  background: chipBg,
                  border: `1px solid ${chipBorder}`,
                  color: 'var(--primary)',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  textAlign: 'center'
                }}
              >
                {nights} {nights === 1 ? 'Night' : 'Nights'}
              </div>

              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Check-Out</div>
                <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                  {formatDisplayDate(hotel.checkOut, true)}
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: '0.9rem',
                paddingTop: '0.85rem',
                borderTop: '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
                fontSize: '0.84rem'
              }}
            >
              <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <BedDouble size={15} color="var(--primary)" /> Room Configuration:
              </span>
              <strong style={{ color: 'var(--text-main)' }}>{hotel.roomType || 'Standard / Not specified'}</strong>
            </div>
          </div>

          {/* Guest Status Portal Card */}
          {portalPath && (
            <div
              style={{
                padding: '1rem 1.1rem',
                borderRadius: '0.8rem',
                background: isLight ? '#eef7ff' : 'rgba(0, 168, 255, 0.08)',
                border: `1px solid ${chipBorder}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem'
              }}
            >
              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-main)' }}>Guest Status Portal</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  Share live hotel voucher &amp; check-in status with the traveler.
                </div>
              </div>

              <div style={{ display: 'flex', gap: '0.45rem' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => handleCopyGuestPortal(hotel)}
                  style={{ padding: '0.42rem 0.75rem', fontSize: '0.78rem', background: isLight ? '#ffffff' : 'var(--bg-surface)', border: '1px solid var(--border)', color: 'var(--primary)' }}
                >
                  <Share2 size={14} /> Copy Link
                </button>

                <button
                  type="button"
                  className="btn"
                  onClick={() => onNavigatePortal(portalPath)}
                  style={{ padding: '0.42rem 0.75rem', fontSize: '0.78rem', background: 'var(--primary)', color: '#ffffff', border: 'none' }}
                >
                  <ExternalLink size={14} /> Open Portal
                </button>
              </div>
            </div>
          )}

          {/* Guest List */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Guest List</span>
              <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary)' }}>
                {guests.length} {guests.length === 1 ? 'Guest' : 'Guests'}
              </span>
            </div>
            <div style={{ padding: '0.95rem', borderRadius: '0.8rem', background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
              {guests.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                  {guests.map((guestName, idx) => (
                    <span
                      key={`${guestName}-${idx}`}
                      style={{
                        padding: '0.3rem 0.65rem',
                        borderRadius: '999px',
                        background: subtleSurface,
                        border: '1px solid var(--border)',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        color: 'var(--text-main)'
                      }}
                    >
                      {idx + 1}. {guestName}
                    </span>
                  ))}
                </div>
              ) : (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>No guest names listed on this booking.</div>
              )}
            </div>
          </div>

          {/* Supplier & Booking Metadata */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
            <div style={{ padding: '0.9rem 1rem', borderRadius: '0.8rem', background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Supplier / Bedbank</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.25rem' }}>
                {hotel.supplierName || 'Not specified'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                Code: <strong style={{ color: 'var(--primary)' }}>{hotel.supplierCode || '-'}</strong>
              </div>
            </div>

            <div style={{ padding: '0.9rem 1rem', borderRadius: '0.8rem', background: 'var(--bg-surface)', border: '1px solid var(--border)' }}>
              <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>Booking Metadata</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', marginTop: '0.25rem' }}>
                {hotel.staff || 'Unassigned'}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>ID: {hotel.id}</div>
            </div>
          </div>
        </div>
      );
    })()}
  </SlideOverDrawer>
);

export default HotelInspectorDrawer;
