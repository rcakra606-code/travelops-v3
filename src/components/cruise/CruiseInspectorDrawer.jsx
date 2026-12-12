import {
  Edit2,
  MapPin,
  Phone,
  Mail,
  Compass,
  Copy,
  Share2,
  ExternalLink,
  CreditCard,
  MessageCircle
} from 'lucide-react';
import SlideOverDrawer from '../SlideOverDrawer';
import WhatsAppQuickMenu from '../WhatsAppQuickMenu';
import {
  calculateVoyageNights,
  formatDisplayDate,
  isCancelledCruise,
  getDayDiffFromToday,
  buildWhatsAppLink,
  getStatusMeta
} from '../../utils/cruiseHelpers';

const CruiseInspectorDrawer = ({
  previewCruise,
  setPreviewCruiseId,
  navigate,
  isLight,
  subtleSurface,
  chipBg,
  chipBorder,
  canEditRecord,
  handleOpenModal,
  handleDuplicateCabin,
  handleCopyText,
  getVoyagePortalPath,
  handleCopyVoyagePortal
}) => {
  return (
    <SlideOverDrawer
      isOpen={Boolean(previewCruise)}
      onClose={() => setPreviewCruiseId(null)}
      title={previewCruise?.shipName || previewCruise?.cruiseBrand || 'Cruise Voyage Details'}
      subtitle={
        previewCruise
          ? `${previewCruise.cruiseBrand || 'Cruise Line'} · Handled by ${previewCruise.staff || 'Unassigned'}`
          : ''
      }
      width="550px"
      footer={
        previewCruise ? (
          <>
            <WhatsAppQuickMenu
              moduleType="cruise"
              record={{
                ...previewCruise,
                guestName: previewCruise.picName,
                bookingRef: previewCruise.reservationCode || previewCruise.bookingRef
              }}
              phone={previewCruise.phoneNumber}
              align="left"
              label="Template WA"
            />
            <button
              type="button"
              className="btn"
              onClick={() => {
                const target = previewCruise;
                setPreviewCruiseId(null);
                handleDuplicateCabin(target);
              }}
              style={{
                background: subtleSurface,
                border: `1px solid ${chipBorder}`,
                color: 'var(--primary)'
              }}
            >
              <Copy size={15} /> Duplicate Cabin
            </button>

            {canEditRecord(previewCruise.staff) && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const target = previewCruise;
                  setPreviewCruiseId(null);
                  handleOpenModal(target);
                }}
              >
                <Edit2 size={15} /> Edit Booking
              </button>
            )}
          </>
        ) : null
      }
    >
      {previewCruise && (() => {
        const statusMeta = getStatusMeta(previewCruise.status, isLight);
        const nights = calculateVoyageNights(previewCruise.sailingStart, previewCruise.sailingEnd) ?? 0;
        const refCode = (previewCruise.reservationCode || previewCruise.bookingRef || '').trim();
        const portalPath = getVoyagePortalPath(previewCruise);
        const participants = Array.isArray(previewCruise.participants) ? previewCruise.participants : [];
        const totalPax =
          participants.length > 0
            ? 1 + participants.length
            : Math.max(1, Number(previewCruise.paxCount) || 1);
        const payDiff = getDayDiffFromToday(previewCruise.finalPaymentDate);
        const waLink = buildWhatsAppLink(previewCruise.phoneNumber);

        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* Reservation Code & Status Card */}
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
                  Reservation Code / PNR
                </div>
                {refCode ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginTop: '0.2rem' }}>
                    <strong style={{ fontSize: '1.05rem', color: 'var(--primary)' }}>
                      {refCode}
                    </strong>
                    <button
                      type="button"
                      onClick={() => handleCopyText(refCode, `Copied reservation code ${refCode}`)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '0.2rem'
                      }}
                      title="Copy Reservation Code"
                    >
                      <Copy size={14} />
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.88rem', color: '#f59e0b', fontWeight: 700, marginTop: '0.2rem' }}>
                    Pending Reservation Code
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
                <span
                  style={{
                    width: '7px',
                    height: '7px',
                    borderRadius: '50%',
                    background: statusMeta.dotColor
                  }}
                />
                {statusMeta.label}
              </span>
            </div>

            {/* Sailing Timeline, Route & Cabin */}
            <div
              style={{
                padding: '1.1rem',
                borderRadius: '0.8rem',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)'
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto 1fr',
                  alignItems: 'center',
                  gap: '0.75rem'
                }}
              >
                <div>
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>
                    Embarkation
                  </div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                    {formatDisplayDate(previewCruise.sailingStart, true)}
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
                  <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>
                    Disembarkation
                  </div>
                  <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)', marginTop: '0.2rem' }}>
                    {formatDisplayDate(previewCruise.sailingEnd, true)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: '0.9rem',
                  paddingTop: '0.85rem',
                  borderTop: '1px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                  fontSize: '0.84rem'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <MapPin size={15} color="var(--primary)" /> Route:
                  </span>
                  <strong style={{ color: 'var(--text-main)', textAlign: 'right' }}>
                    {previewCruise.route || 'Not specified'}
                  </strong>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                  <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <Compass size={15} color="var(--primary)" /> Cabin / Category:
                  </span>
                  <strong style={{ color: 'var(--text-main)' }}>
                    {previewCruise.cruiseLine || 'Standard / Not specified'}
                  </strong>
                </div>

                {previewCruise.finalPaymentDate && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <CreditCard size={15} color="var(--primary)" /> Final Payment Deadline:
                    </span>
                    <strong
                      style={{
                        color:
                          !isCancelledCruise(previewCruise.status) &&
                          previewCruise.status !== 'Past Date' &&
                          payDiff !== null &&
                          payDiff <= 14
                            ? payDiff < 0
                              ? '#ef4444'
                              : '#f59e0b'
                            : 'var(--text-main)'
                      }}
                    >
                      {formatDisplayDate(previewCruise.finalPaymentDate, true)}
                      {!isCancelledCruise(previewCruise.status) &&
                      previewCruise.status !== 'Past Date' &&
                      payDiff !== null
                        ? payDiff < 0
                          ? ` (${Math.abs(payDiff)}d ago)`
                          : payDiff === 0
                          ? ' (Today)'
                          : ` (in ${payDiff}d)`
                        : ''}
                    </strong>
                  </div>
                )}
              </div>
            </div>

            {/* Cruise Voyage Pass Portal Card */}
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
                  <div style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--text-main)' }}>
                    Cruise Voyage Pass Portal
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    Share live ship itinerary & embarkation status with passengers.
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => handleCopyVoyagePortal(previewCruise)}
                    style={{
                      padding: '0.42rem 0.75rem',
                      fontSize: '0.78rem',
                      background: isLight ? '#ffffff' : 'var(--bg-surface)',
                      border: '1px solid var(--border)',
                      color: 'var(--primary)'
                    }}
                  >
                    <Share2 size={14} /> Copy Link
                  </button>

                  <button
                    type="button"
                    className="btn"
                    onClick={() => navigate(portalPath)}
                    style={{
                      padding: '0.42rem 0.75rem',
                      fontSize: '0.78rem',
                      background: 'var(--primary)',
                      color: '#ffffff',
                      border: 'none'
                    }}
                  >
                    <ExternalLink size={14} /> Open Portal
                  </button>
                </div>
              </div>
            )}

            {/* Lead Contact & Quick Actions */}
            <div
              style={{
                padding: '1rem 1.1rem',
                borderRadius: '0.8rem',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)'
              }}
            >
              <div style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                Lead Contact (PIC)
              </div>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-main)' }}>
                {previewCruise.picName || 'Not specified'}
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.65rem' }}>
                {previewCruise.phoneNumber ? (
                  <>
                    {waLink && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noreferrer"
                        className="btn"
                        style={{
                          padding: '0.35rem 0.7rem',
                          fontSize: '0.76rem',
                          background: 'rgba(16, 185, 129, 0.12)',
                          border: '1px solid rgba(16, 185, 129, 0.28)',
                          color: '#10b981',
                          textDecoration: 'none'
                        }}
                      >
                        <MessageCircle size={13} /> WhatsApp ({previewCruise.phoneNumber})
                      </a>
                    )}
                    <button
                      type="button"
                      className="btn"
                      onClick={() => handleCopyText(previewCruise.phoneNumber, 'Copied phone number')}
                      style={{
                        padding: '0.35rem 0.65rem',
                        fontSize: '0.76rem',
                        background: subtleSurface,
                        border: '1px solid var(--border)',
                        color: 'var(--text-main)'
                      }}
                    >
                      <Phone size={13} /> Copy Phone
                    </button>
                  </>
                ) : (
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>No phone number</span>
                )}

                {previewCruise.email && (
                  <a
                    href={`mailto:${previewCruise.email}`}
                    className="btn"
                    style={{
                      padding: '0.35rem 0.7rem',
                      fontSize: '0.76rem',
                      background: chipBg,
                      border: `1px solid ${chipBorder}`,
                      color: 'var(--primary)',
                      textDecoration: 'none'
                    }}
                  >
                    <Mail size={13} /> {previewCruise.email}
                  </a>
                )}
              </div>
            </div>

            {/* Full Passenger Manifest */}
            <div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.5rem'
                }}
              >
                <span style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Cabin Passenger Manifest
                </span>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--primary)' }}>
                  {totalPax} {totalPax === 1 ? 'Passenger' : 'Passengers'}
                </span>
              </div>

              <div
                style={{
                  padding: '0.95rem',
                  borderRadius: '0.8rem',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.45rem'
                }}
              >
                {previewCruise.picName && (
                  <span
                    style={{
                      padding: '0.3rem 0.7rem',
                      borderRadius: '999px',
                      background: chipBg,
                      border: `1px solid ${chipBorder}`,
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      color: 'var(--primary)'
                    }}
                  >
                    1. {previewCruise.picName} (Lead)
                  </span>
                )}
                {participants.map((p, idx) => (
                  <span
                    key={`${p}-${idx}`}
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
                    {idx + 2}. {p}
                  </span>
                ))}
              </div>
            </div>

            {/* Record Footer Info */}
            <div
              style={{
                fontSize: '0.76rem',
                color: 'var(--text-muted)',
                display: 'flex',
                justifyContent: 'space-between',
                paddingTop: '0.25rem'
              }}
            >
              <span>Consultant: <strong style={{ color: 'var(--text-main)' }}>{previewCruise.staff || 'Unassigned'}</strong></span>
              <span>ID: {previewCruise.id}</span>
            </div>
          </div>
        );
      })()}
    </SlideOverDrawer>
  );
};

export default CruiseInspectorDrawer;
