import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_CRUISE_PROMO_DEMO,
  computeEnrichedItinerary,
  computeCruiseOfferSummary,
  parseCruiseTextFallback,
  buildCruiseOfferWhatsAppText,
  buildCruiseOfferEmailDraft,
  buildCruisePdfFilename,
  getCruisePassportClause
} from './cruiseBrochureHelpers.js';
import {
  validateCruiseBrochurePayload,
  buildCruiseBrochurePrompt
} from './cruiseBrochurePrompt.js';

test('parseCruiseTextFallback extracts ship, dates, itinerary days, cabins, and fees accurately', () => {
  const parsed = parseCruiseTextFallback(SAMPLE_CRUISE_PROMO_DEMO, new Date(Date.UTC(2026, 9, 1)), 'id');

  assert.equal(parsed.cruiseLine, 'Royal Caribbean International');
  assert.equal(parsed.shipName, 'Ovation of the Seas');
  assert.equal(parsed.departureDate, '2026-12-18');
  assert.equal(parsed.returnDate, '2026-12-21');
  assert.equal(parsed.departurePort, 'Singapore MBCCS');
  assert.equal(parsed.bookingDeadline, '2026-11-30');
  assert.equal(parsed.currency, 'IDR');
  assert.equal(parsed.highlights.length, 3);
  assert.equal(parsed.itinerary.length, 4);
  assert.equal(parsed.itinerary[2].isAtSea, true);
  assert.equal(parsed.itinerary[1].arriveTime, '14:30');
  assert.equal(parsed.itinerary[1].departTime, '23:00');
  assert.equal(parsed.cabins.length, 4);
  assert.equal(parsed.cabins[0].categoryName, 'Interior Stateroom');
  assert.equal(parsed.cabins[0].promoPrice, '6900000');
  assert.equal(parsed.cabins[0].normalPrice, '8500000');
  assert.equal(parsed.portTaxAmount, '1850000');
  assert.equal(parsed.gratuityNote, 'USD 18 / pax / night');
});

test('computeEnrichedItinerary and computeCruiseOfferSummary format dates and min fares in ID and EN', () => {
  const parsed = parseCruiseTextFallback(SAMPLE_CRUISE_PROMO_DEMO, new Date(Date.UTC(2026, 9, 1)), 'en');

  const enrichedEn = computeEnrichedItinerary(parsed.itinerary, parsed.departureDate, 'en');
  assert.equal(enrichedEn[0].date, '2026-12-18');
  assert.equal(enrichedEn[1].date, '2026-12-19');
  assert.equal(enrichedEn[2].dateShort, '20 Dec 2026');
  assert.equal(enrichedEn[3].date, '2026-12-21');

  const summaryId = computeCruiseOfferSummary({ ...parsed, language: 'id' });
  assert.equal(summaryId.nights, 3);
  assert.equal(summaryId.days, 4);
  assert.equal(summaryId.durationLabel, '4 Hari / 3 Malam');
  assert.equal(summaryId.startingPriceText, 'IDR 6,900,000');

  const summaryEn = computeCruiseOfferSummary({ ...parsed, language: 'en' });
  assert.equal(summaryEn.durationLabel, '4 Days / 3 Nights');
  assert.equal(summaryEn.sailingDatesLabel, '18 Dec 2026 – 21 Dec 2026');
});

test('buildCruiseOfferWhatsAppText, email draft, and filename work cleanly in both ID and EN', () => {
  const parsed = parseCruiseTextFallback(SAMPLE_CRUISE_PROMO_DEMO, new Date(Date.UTC(2026, 9, 1)), 'id');

  const idForm = {
    ...parsed,
    language: 'id',
    promoBadge: 'FLASH DEAL',
    bookingDeadline: '2026-11-30',
    bookingDeadlineTime: '17:00',
    bookingDeadlineTz: 'WIB'
  };

  const waId = buildCruiseOfferWhatsAppText(idForm);
  assert.match(waId, /\*PENAWARAN PAKET CRUISE \(CRUISE BROCHURE OFFER\)\*/);
  assert.match(waId, /FLASH DEAL/);
  assert.match(waId, /Ovation of the Seas/);
  assert.match(waId, /Harga Mulai Dari \*IDR 6,900,000 \/Pax\*/);
  assert.match(waId, /Hari 3 \(20 Des 2026\).*Berlayar di Laut/);
  assert.match(waId, /Port Charges & Pajak Pelabuhan: Belum termasuk \(est\. IDR 1,850,000 \/ pax\)/);
  assert.ok(waId.includes(getCruisePassportClause('id')));

  const enForm = { ...idForm, language: 'en' };
  const waEn = buildCruiseOfferWhatsAppText(enForm);
  assert.match(waEn, /\*CRUISE BROCHURE & SAILING OFFER\*/);
  assert.match(waEn, /Fares Starting From \*IDR 6,900,000 \/Pax\*/);
  assert.match(waEn, /Day 3 \(20 Dec 2026\).*Cruising at Sea/);
  assert.match(waEn, /\*Terms & Conditions:\*/);
  assert.ok(waEn.includes(getCruisePassportClause('en')));

  const emailEn = buildCruiseOfferEmailDraft(enForm);
  assert.ok(emailEn.subject.startsWith('Cruise Brochure Offer:'));
  assert.equal(buildCruisePdfFilename(enForm), 'Cruise_Brochure_Ovation_of_the_Seas_2026-12-18.pdf');
});

test('cruise brochure validator & AI prompt support Indonesian and English modes', () => {
  assert.equal(validateCruiseBrochurePayload({}).valid, false);
  assert.equal(validateCruiseBrochurePayload({ textInput: SAMPLE_CRUISE_PROMO_DEMO, language: 'en' }).valid, true);

  const promptId = buildCruiseBrochurePrompt({ textInput: SAMPLE_CRUISE_PROMO_DEMO, currentYear: 2026, language: 'id' });
  assert.match(promptId, /Indonesian travel agency/);
  assert.match(promptId, /portTaxIncluded/);

  const promptEn = buildCruiseBrochurePrompt({ textInput: SAMPLE_CRUISE_PROMO_DEMO, currentYear: 2026, language: 'en' });
  assert.match(promptEn, /natural, clear English/);
});
