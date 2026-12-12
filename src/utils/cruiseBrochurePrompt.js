/**
 * Gemini AI Prompt Builder & Payload Validator for Cruise Brochure / Offer Parsing.
 * Supports:
 *  - Copy-pasted screenshots / flyer images (PNG, JPEG, WEBP)
 *  - PDF cruise brochures, sailing flyers, and official itineraries
 *  - Pure raw promotional text / WhatsApp blasts / cruise line email offers
 */

import { validateFlightReservationPayload } from './flightReservationPrompt.js';

export function validateCruiseBrochurePayload(body = {}) {
  return validateFlightReservationPayload(body);
}

export function buildCruiseBrochurePrompt({
  textInput = '',
  currentYear = new Date().getFullYear(),
  language = 'id'
} = {}) {
  const isEnglish = language === 'en';
  const textSection = textInput
    ? `\nRAW CRUISE OFFER / BROCHURE TEXT PROVIDED BY AGENT:\n"""\n${textInput.slice(0, 18000)}\n"""\n`
    : '';

  const languageInstruction = isEnglish
    ? 'Write "highlights", "inclusions", "exclusions", day "notes", cabin "remarks", policies, and "summary" in natural, clear English suitable for an international travel agency brochure.'
    : 'Write "highlights", "inclusions", "exclusions", day "notes", cabin "remarks", policies, and "summary" in natural, persuasive Indonesian suitable for an Indonesian travel agency (Dwidayatour) brochure.';

  return `You are an expert Cruise Product Specialist & Offer Brochure Parser for a travel agency (Dwidayatour).

Analyze the attached cruise flyer/brochure screenshot/PDF and/or raw offer text, and extract structured Cruise Brochure data into strict JSON.
${textSection}
CRITICAL PARSING & EXTRACTION RULES:
1. PACKAGE & SHIP METADATA:
   - "brochureTitle": concise attractive brochure title (e.g. "4D3N Singapore - Penang - Melaka Cruise" or "8D7N Mediterranean Discovery").
   - "promoBadge": short promo tag if visible (e.g. "FLASH DEAL", "KIDS SAIL FREE", "EARLY BIRD", "ALL-IN PROMO"), else "".
   - "cruiseLine": full cruise brand name (e.g. "Royal Caribbean International", "StarDream / Resorts World Cruises", "Disney Cruise Line", "Princess Cruises", "MSC Cruises", "Norwegian Cruise Line", "Celebrity Cruises", "Costa Cruises").
   - "shipName": vessel name (e.g. "Genting Dream", "Ovation of the Seas", "Disney Adventure", "Diamond Princess", "MSC World Europa").
   - "departureDate": ISO "YYYY-MM-DD" of Day 1 / embarkation (infer year ${currentYear} if omitted; if sailing spans DEC -> JAN, adjust year cleanly), else "".
   - "returnDate": ISO "YYYY-MM-DD" of disembarkation day, else "".
   - "departurePort": embarkation port/city (e.g. "Singapore (MBCCS)", "Yokohama (Tokyo)", "Barcelona").
   - "arrivalPort": disembarkation port/city (same as departurePort for round-trip).
   - "currency": 3-letter currency code ("IDR", "SGD", "USD", "EUR", "AUD", "MYR", "JPY", "GBP") used in the pricing, default "IDR" if Indonesian pricing or unspecified.
   - "bookingDeadline": ISO "YYYY-MM-DD" of promo/booking deadline if clearly shown, else "".
   - "bookingDeadlineTime": 24h "HH:MM" if shown (e.g. "17:00"), else "17:00".

2. HIGHLIGHTS & DAY-BY-DAY PORT ITINERARY:
   - "highlights": array of 3-5 concise key selling points visible in the brochure (ship attractions, family perks, dining, visa/flight highlights).
   - "itinerary": chronological array from Day 1..N:
     - "dayNumber": integer (1, 2, 3...)
     - "date": ISO "YYYY-MM-DD" if known or computable from departureDate, else ""
     - "portName": port city or activity (e.g. "Singapore", "Cruising at Sea", "Penang, Malaysia", "Disembarkation - Singapore")
     - "arriveTime": 24h "HH:MM" (empty "" on Day 1 embarkation or At Sea days)
     - "departTime": 24h "HH:MM" (empty "" on final disembarkation day or At Sea days)
     - "isAtSea": boolean (true if "At Sea", "High Seas", "Cruising Day", "Laut Lepas")
     - "notes": short note (e.g. "Check-in & Embarkation", "Docked / Shore Excursion", "Scenic Cruising")

3. CABIN CATEGORIES & PRICING:
   - "cabins": extract EVERY cabin tier / fare shown:
     - "categoryName": e.g. "Interior Stateroom", "Oceanview Stateroom", "Balcony Deluxe", "Palace Suite"
     - "occupancyNote": e.g. "Twin Sharing / Pax", "Quad Sharing / Pax", "GTY (Guarantee)"
     - "promoPrice": numeric string digits ONLY (no currency symbols/commas, e.g. "6500000" or "689" for SGD/USD)
     - "normalPrice": published/before-discount numeric string digits ONLY if shown, else ""
     - "remarks": short cabin note if shown (e.g. "Mid-ship", "Free Gratuity Promo")
   - "portTaxIncluded": boolean (true if brochure explicitly states All-In / Port Tax included)
   - "portTaxAmount": numeric string digits ONLY if port charge amount is listed separately, else ""
   - "gratuityIncluded": boolean (true if brochure explicitly states Gratuity/Tipping included)
   - "gratuityNote": text note for gratuity if shown (e.g. "SGD 27 / pax / night" or "USD 18 / pax / night"), else ""

4. INCLUSIONS, EXCLUSIONS & POLICIES:
   - "inclusions": array of included items explicitly mentioned (return [] if none explicit so default template fills them cleanly).
   - "exclusions": array of excluded items explicitly mentioned (return [] if none explicit).
   - "isNonChangeable": boolean if clearly stated non-changeable, else false.
   - "isNonRefundable": boolean if promo is strictly non-refundable, else false.
   - "extraNotes": important booking remarks (promo T&C, minimum twin sharing, visa note, dining/ship credit), else "".

5. LANGUAGE:
   ${languageInstruction}

RETURN STRICT JSON ONLY matching this exact schema (no markdown, no explanation):
{
  "brochureTitle": "",
  "promoBadge": "",
  "cruiseLine": "",
  "shipName": "",
  "departureDate": "",
  "returnDate": "",
  "departurePort": "",
  "arrivalPort": "",
  "currency": "IDR",
  "bookingDeadline": "",
  "bookingDeadlineTime": "17:00",
  "highlights": [],
  "itinerary": [
    {
      "dayNumber": 1,
      "date": "",
      "portName": "Singapore",
      "arriveTime": "",
      "departTime": "16:30",
      "isAtSea": false,
      "notes": "Embarkation"
    }
  ],
  "cabins": [
    {
      "categoryName": "Interior Stateroom",
      "occupancyNote": "Twin Sharing / Pax",
      "promoPrice": "",
      "normalPrice": "",
      "remarks": ""
    }
  ],
  "portTaxIncluded": false,
  "portTaxAmount": "",
  "gratuityIncluded": false,
  "gratuityNote": "",
  "inclusions": [],
  "exclusions": [],
  "isNonChangeable": false,
  "isNonRefundable": false,
  "extraNotes": "",
  "summary": ""
}`;
}
