import { Ship, Anchor, CheckCircle2, XCircle, Star, Calendar } from 'lucide-react';
import {
  normalizeFlightLanguage,
  formatNumberWithCommas,
  parseAmountNumber
} from '../../utils/flightBookingHelpers';
import {
  computeEnrichedItinerary,
  computeCruiseOfferSummary,
  buildCruiseOfferWhatsAppText,
  buildCruisePortTaxText,
  buildCruiseGratuityText,
  buildCruiseBookingDeadlineText,
  buildCruiseChangePolicyText,
  buildCruiseRefundPolicyText,
  getCruisePassportClause,
  getResolvedCruiseInclusions,
  getResolvedCruiseExclusions
} from '../../utils/cruiseBrochureHelpers';

const PREVIEW_COPY = {
  id: {
    waTitle: 'Preview Penawaran WhatsApp / Chat Customer',
    waSubtitle: 'Siap salin & kirim',
    docBannerTitle: 'PENAWARAN RESMI PAKET CRUISE',
    docBannerSubtitle: 'CRUISE BROCHURE & SAILING OFFER',
    fromLabel: 'Mulai',
    metaLabels: ['CRUISE LINE & SHIP', 'SAILING DATES', 'EMBARKATION PORT'],
    highlightsTitle: 'SOROTAN UTAMA PELAYARAN (HIGHLIGHTS)',
    cabinTitle: 'KATEGORI KABIN & HARGA PENAWARAN',
    cabinHead: ['Tipe Kabin', 'Basis', 'Harga Promo (/Pax)', 'Harga Normal', 'Catatan'],
    itineraryTitle: 'JADWAL PELAYARAN HARIAN (PORT ITINERARY)',
    noItin: 'Belum ada jadwal pelayaran. Parse brosur atau tambahkan hari di panel kiri.',
    dayLabel: 'Hari',
    arriveWord: 'Tiba',
    departWord: 'Brkt',
    atSeaLabel: 'Berlayar di Laut (At Sea)',
    inclHead: 'SUDAH TERMASUK (INCLUSIONS)',
    exclHead: 'BELUM TERMASUK (EXCLUSIONS)',
    termsTitle: 'KETENTUAN & SYARAT PELAYARAN'
  },
  en: {
    waTitle: 'WhatsApp / Customer Chat Offer Preview',
    waSubtitle: 'Ready to copy & send',
    docBannerTitle: 'OFFICIAL CRUISE BROCHURE & OFFER',
    docBannerSubtitle: 'CURATED SAILING ITINERARY & CABIN RATE SHEET',
    fromLabel: 'From',
    metaLabels: ['CRUISE LINE & SHIP', 'SAILING DATES', 'EMBARKATION PORT'],
    highlightsTitle: 'KEY VOYAGE HIGHLIGHTS',
    cabinTitle: 'CABIN CATEGORIES & PROMO RATES',
    cabinHead: ['Cabin Category', 'Basis', 'Offer Rate (/Pax)', 'Published', 'Notes'],
    itineraryTitle: 'DAY-BY-DAY PORT ITINERARY',
    noItin: 'No itinerary days added yet. Parse a cruise flyer or add days on the left.',
    dayLabel: 'Day',
    arriveWord: 'Arr',
    departWord: 'Dep',
    atSeaLabel: 'Cruising at Sea',
    inclHead: 'PACKAGE INCLUSIONS',
    exclHead: 'PACKAGE EXCLUSIONS',
    termsTitle: 'TERMS, VALIDITY & IMMIGRATION NOTES'
  }
};

const CruiseBrochurePreview = ({ form, viewMode = 'whatsapp', isLight = false }) => {
  const lang = normalizeFlightLanguage(form.language);
  const copy = PREVIEW_COPY[lang];
  const currency = form.currency || 'IDR';
  const summary = computeCruiseOfferSummary(form);
  const enrichedItinerary = computeEnrichedItinerary(form.itinerary, form.departureDate, lang);
  const whatsappText = buildCruiseOfferWhatsAppText(form);

  const shipSummary = [form.cruiseLine, form.shipName].filter(Boolean).join(' — ') || '-';
  const portSummary =
    form.departurePort && form.arrivalPort && form.arrivalPort !== form.departurePort
      ? `${form.departurePort} → ${form.arrivalPort}`
      : form.departurePort || '-';

  const highlights = (Array.isArray(form.highlights) ? form.highlights : [])
    .map((h) => String(h || '').trim())
    .filter(Boolean);

  const activeCabins = (Array.isArray(form.cabins) ? form.cabins : []).filter(
    (c) => String(c?.categoryName || '').trim() || parseAmountNumber(c?.promoPrice) > 0
  );

  const inclusions = getResolvedCruiseInclusions(form);
  const exclusions = getResolvedCruiseExclusions(form);

  const terms = [
    buildCruiseBookingDeadlineText(form),
    buildCruiseChangePolicyText(form),
    buildCruiseRefundPolicyText(form),
    getCruisePassportClause(lang),
    ...(String(form.extraNotes || '').trim() ? [String(form.extraNotes).trim()] : [])
  ];

  const showWa = viewMode === 'whatsapp' || viewMode === 'both';
  const showDoc = viewMode === 'document' || viewMode === 'both';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* WHATSAPP / CHAT COPY-PASTE PREVIEW */}
      {showWa && (
        <div
          className="no-print-area"
          style={{
            background: isLight ? '#ecfdf5' : 'rgba(16, 185, 129, 0.08)',
            border: `1px solid ${isLight ? '#a7f3d0' : 'rgba(16, 185, 129, 0.3)'}`,
            borderRadius: '14px',
            overflow: 'hidden'
          }}
        >
          <div
            style={{
              padding: '0.65rem 1rem',
              background: isLight ? '#047857' : 'rgba(6, 78, 59, 0.85)',
              color: '#ffffff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              fontSize: '0.78rem',
              fontWeight: 700
            }}
          >
            <span>{copy.waTitle}</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.85, fontWeight: 500 }}>
              {copy.waSubtitle}
            </span>
          </div>
          <pre
            style={{
              margin: 0,
              padding: '1rem 1.15rem',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              fontSize: '0.78rem',
              lineHeight: 1.55,
              color: isLight ? '#0f172a' : '#e2e8f0',
              background: isLight ? '#ffffff' : 'rgba(15, 23, 42, 0.72)'
            }}
          >
            {whatsappText}
          </pre>
        </div>
      )}

      {/* OFFICIAL A4 CRUISE BROCHURE DOCUMENT PREVIEW */}
      {showDoc && (
        <div className="cruise-brochure-print-root">
          <article
            className="cruise-brochure-sheet"
            style={{
              background: '#ffffff',
              color: '#0f172a',
              width: '100%',
              maxWidth: '794px',
              margin: '0 auto',
              borderRadius: '6px',
              boxShadow: '0 10px 30px rgba(0, 0, 0, 0.22)',
              overflow: 'hidden',
              fontFamily: 'Arial, Helvetica, sans-serif',
              fontSize: '12px',
              lineHeight: 1.45
            }}
          >
            {/* Header Banner */}
            <div
              style={{
                background: 'linear-gradient(135deg, #0b1329 0%, #0f274c 100%)',
                color: '#ffffff',
                padding: '20px 28px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px'
              }}
            >
              <div style={{ minWidth: 0 }}>
                {form.promoBadge && (
                  <span
                    style={{
                      display: 'inline-block',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: 'rgba(250, 204, 21, 0.18)',
                      border: '1px solid rgba(250, 204, 21, 0.45)',
                      color: '#fde047',
                      fontSize: '9.5px',
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      marginBottom: '5px'
                    }}
                  >
                    {String(form.promoBadge).toUpperCase()}
                  </span>
                )}
                <div style={{ fontSize: '16px', fontWeight: 800, letterSpacing: '0.02em' }}>
                  {copy.docBannerTitle}
                </div>
                <div style={{ fontSize: '11px', color: '#bae6fd', marginTop: '3px', fontWeight: 600 }}>
                  {form.brochureTitle || copy.docBannerSubtitle}
                </div>
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <img
                  src="/dwidayatour-logo.png"
                  alt="Dwidayatour"
                  style={{ height: '26px', width: 'auto', objectFit: 'contain', filter: 'brightness(0) invert(1)' }}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div style={{ fontSize: '10px', color: '#cbd5e1', marginTop: '3px' }}>
                  {form.branchName || 'Dwidayatour'}
                  {form.staffName ? ` · ${form.staffName}` : ''}
                </div>
                {summary.minPriceNum !== null && (
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#6ee7b7', marginTop: '4px' }}>
                    {copy.fromLabel} {summary.startingPriceText} /Pax
                  </div>
                )}
              </div>
            </div>

            <div style={{ padding: '20px 28px 26px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Metadata Strip Box */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.2fr 1fr 1fr',
                  gap: '12px',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1'
                }}
              >
                <div>
                  <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#64748b', letterSpacing: '0.05em' }}>
                    {copy.metaLabels[0]}
                  </div>
                  <div style={{ fontSize: '12.5px', fontWeight: 800, color: '#0f172a', marginTop: '3px' }}>
                    {shipSummary}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#64748b', letterSpacing: '0.05em' }}>
                    {copy.metaLabels[1]}
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 800, color: '#0284c7', marginTop: '3px' }}>
                    {summary.sailingDatesLabel}
                  </div>
                  {summary.durationLabel && (
                    <div style={{ fontSize: '10px', color: '#475569', fontWeight: 600 }}>
                      {summary.durationLabel}
                    </div>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: '9.5px', fontWeight: 700, color: '#64748b', letterSpacing: '0.05em' }}>
                    {copy.metaLabels[2]}
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a', marginTop: '3px' }}>
                    {portSummary}
                  </div>
                </div>
              </div>

              {/* Selling Highlights */}
              {highlights.length > 0 && (
                <div
                  style={{
                    background: '#f0f9ff',
                    border: '1px solid #bae6fd',
                    borderRadius: '8px',
                    padding: '10px 14px'
                  }}
                >
                  <div
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 800,
                      color: '#0369a1',
                      marginBottom: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '5px',
                      letterSpacing: '0.03em'
                    }}
                  >
                    <Star size={12} color="#0284c7" />
                    <span>{copy.highlightsTitle}</span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '4px 12px', fontSize: '11px', color: '#0f172a' }}>
                    {highlights.map((hl, idx) => (
                      <div key={`hl-${idx}`} style={{ display: 'flex', alignItems: 'flex-start', gap: '5px' }}>
                        <span style={{ color: '#0284c7', fontWeight: 800 }}>•</span>
                        <span>{hl}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Cabin Categories & Offer Pricing */}
              <div>
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    color: '#0f172a',
                    marginBottom: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    letterSpacing: '0.03em'
                  }}
                >
                  <Anchor size={13} color="#10b981" />
                  <span>{copy.cabinTitle}</span>
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11.2px' }}>
                  <thead>
                    <tr style={{ background: '#047857', color: '#ffffff' }}>
                      <th style={{ padding: '6px 8px', textAlign: 'left', border: '1px solid #047857' }}>{copy.cabinHead[0]}</th>
                      <th style={{ padding: '6px 8px', textAlign: 'left', border: '1px solid #047857' }}>{copy.cabinHead[1]}</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right', border: '1px solid #047857' }}>{copy.cabinHead[2]}</th>
                      <th style={{ padding: '6px 8px', textAlign: 'right', border: '1px solid #047857' }}>{copy.cabinHead[3]}</th>
                      <th style={{ padding: '6px 8px', textAlign: 'left', border: '1px solid #047857' }}>{copy.cabinHead[4]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeCabins.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ padding: '8px', textAlign: 'center', color: '#64748b', border: '1px solid #cbd5e1' }}>
                          {currency} ............... / Pax
                        </td>
                      </tr>
                    ) : (
                      activeCabins.map((c, idx) => {
                        const promoFmt = formatNumberWithCommas(c.promoPrice);
                        const normalFmt = formatNumberWithCommas(c.normalPrice);
                        return (
                          <tr key={`doc-cab-${idx}`} style={{ background: idx % 2 === 0 ? '#ffffff' : '#f8fafc' }}>
                            <td style={{ padding: '5.5px 8px', border: '1px solid #cbd5e1', fontWeight: 700 }}>
                              {c.categoryName || '-'}
                            </td>
                            <td style={{ padding: '5.5px 8px', border: '1px solid #cbd5e1', color: '#475569' }}>
                              {c.occupancyNote || 'Twin Sharing'}
                            </td>
                            <td style={{ padding: '5.5px 8px', border: '1px solid #cbd5e1', fontWeight: 800, textAlign: 'right', fontFamily: 'monospace', color: '#047857' }}>
                              {promoFmt ? `${currency} ${promoFmt}` : `${currency} .........`}
                            </td>
                            <td style={{ padding: '5.5px 8px', border: '1px solid #cbd5e1', textAlign: 'right', fontFamily: 'monospace', color: '#94a3b8', textDecoration: normalFmt ? 'line-through' : 'none' }}>
                              {normalFmt ? `${currency} ${normalFmt}` : '-'}
                            </td>
                            <td style={{ padding: '5.5px 8px', border: '1px solid #cbd5e1', color: '#475569' }}>
                              {c.remarks || '-'}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
                <div style={{ marginTop: '6px', fontSize: '10.5px', color: '#475569', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div>• {buildCruisePortTaxText(form)}</div>
                  <div>• {buildCruiseGratuityText(form)}</div>
                </div>
              </div>

              {/* Day-by-Day Sailing Itinerary */}
              <div>
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    color: '#0f172a',
                    marginBottom: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    letterSpacing: '0.03em'
                  }}
                >
                  <Ship size={13} color="#0284c7" />
                  <span>{copy.itineraryTitle}</span>
                </div>

                {enrichedItinerary.length === 0 ? (
                  <div style={{ padding: '12px', border: '1px dashed #cbd5e1', borderRadius: '8px', textAlign: 'center', color: '#64748b' }}>
                    {copy.noItin}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {enrichedItinerary.map((day, idx) => (
                      <div
                        key={`doc-day-${idx}`}
                        style={{
                          border: '1px solid #cbd5e1',
                          borderRadius: '7px',
                          padding: '8px 11px',
                          background: day.isAtSea ? '#f0f9ff' : '#ffffff',
                          display: 'grid',
                          gridTemplateColumns: '64px 1fr auto',
                          gap: '10px',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <span
                            style={{
                              display: 'inline-block',
                              background: day.isAtSea ? '#0284c7' : '#0f172a',
                              color: '#ffffff',
                              fontWeight: 800,
                              fontSize: '10px',
                              padding: '2px 7px',
                              borderRadius: '5px'
                            }}
                          >
                            {copy.dayLabel} {day.dayNumber}
                          </span>
                          {day.dateShort && (
                            <div style={{ fontSize: '9.5px', color: '#64748b', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                              <Calendar size={9} /> {day.dateShort}
                            </div>
                          )}
                        </div>

                        <div>
                          <div style={{ fontSize: '11.5px', fontWeight: 800, color: '#0f172a' }}>
                            {day.portLabel}
                          </div>
                          {day.notes && (
                            <div style={{ fontSize: '10px', color: '#475569', marginTop: '2px' }}>
                              {day.notes}
                            </div>
                          )}
                        </div>

                        <div style={{ textAlign: 'right', fontSize: '10.5px', fontFamily: 'monospace', fontWeight: 700, color: day.isAtSea ? '#0369a1' : '#334155' }}>
                          {day.isAtSea ? (
                            copy.atSeaLabel
                          ) : (
                            <>
                              {day.arriveTime && <div>{copy.arriveWord} {day.arriveTime}</div>}
                              {day.departTime && <div>{copy.departWord} {day.departTime}</div>}
                              {!day.arriveTime && !day.departTime && '-'}
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Inclusions vs Exclusions */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#047857', marginBottom: '5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <CheckCircle2 size={12} color="#047857" />
                    <span>{copy.inclHead}</span>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '10.5px', color: '#1e293b', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    {inclusions.map((item, i) => (
                      <li key={`inc-${i}`}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '8px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '10.5px', fontWeight: 800, color: '#be123c', marginBottom: '5px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <XCircle size={12} color="#be123c" />
                    <span>{copy.exclHead}</span>
                  </div>
                  <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '10.5px', color: '#1e293b', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    {exclusions.map((item, i) => (
                      <li key={`exc-${i}`}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Terms & Conditions */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '12px 14px'
                }}
              >
                <div
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    color: '#0f172a',
                    marginBottom: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <CheckCircle2 size={13} color="#047857" />
                  <span>{copy.termsTitle}</span>
                </div>
                <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '10.8px', color: '#1e293b' }}>
                  {terms.map((t, i) => (
                    <li key={`c-term-${i}`}>{t}</li>
                  ))}
                </ol>
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
};

export default CruiseBrochurePreview;
