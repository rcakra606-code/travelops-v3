import crypto from 'crypto';
import { cacheGet, cacheSet } from './cache.js';
import { logger } from './logger.js';
import { getHybridOperationalGrounding } from './rag.js';
import { runCruiseAiAudit } from './cruiseFreshnessRunner.js';
import { CRUD_AI_ROUTES, executeCrudAiParse, findCrudAiRoute } from './crudAiHandlers.js';
import { validateCruiseAuditPayload } from '../src/utils/cruiseAiFreshnessAgent.js';
import {
  validateCorporateExcelPayload,
  buildCorporateExcelPrompt
} from '../src/utils/corporateAiPrompt.js';
import {
  validateFlightReservationPayload,
  buildFlightReservationPrompt
} from '../src/utils/flightReservationPrompt.js';
import {
  validateCruiseBrochurePayload,
  buildCruiseBrochurePrompt
} from '../src/utils/cruiseBrochurePrompt.js';
import {
  validateRegistrationFilePayload,
  buildTourRegistrationPrompt
} from '../src/utils/tourRegistrationPrompt.js';
import {
  validateDocumentFilePayload,
  buildDocumentRequestPrompt
} from '../src/utils/documentAiPrompt.js';
import {
  validateBiSnapshotPayload,
  buildBiAnalystPrompt,
  normalizeBiAiResponse
} from '../src/utils/biAiPrompt.js';
import {
  cleanJsonOutput,
  buildGeminiJsonConfig,
  buildGeminiChatConfig
} from '../src/utils/aiJsonHelpers.js';
import {
  copilotChatSchema,
  generateDestinationSchema,
  auditEntitySchema,
  parseItineraryPdfSchema,
  parseFormFileSchema,
  biInsightsSchema,
  parseCorporateExcelSchema,
  parseFlightReservationSchema,
  parseCruiseBrochureSchema,
  cruiseGuideAuditSchema,
  parseCrudMultimodalSchema,
  formatZodError,
  validateBody
} from '../src/schemas/apiSchemas.js';

const GEMINI_FALLBACK_MODELS = ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash', 'gemini-1.5-flash'];

export async function runWithModelFallback(runnerFn) {
  let lastError = null;
  for (const model of GEMINI_FALLBACK_MODELS) {
    try {
      return await runnerFn(model);
    } catch (err) {
      lastError = err;
      logger.warn({ model, err: err.message }, 'Gemini model call failed, trying next fallback');
    }
  }
  throw lastError || new Error('All Gemini models failed to process request');
}

function buildItineraryPdfPrompt() {
  return `
You are an expert travel operations intelligence assistant for an international tour operator.
Analyze the attached tour itinerary PDF thoroughly. Extract and organize all travel knowledge AND the complete tour route into a structured JSON hierarchy with concise general information overviews:

1. "tourMeta":
   - "title": Title or official name of the tour (e.g. "7D6N Classic Japan Golden Route")
   - "durationDays": Total days (integer, e.g. 7)
   - "durationNights": Total nights (integer, e.g. 6)
   - "countries": List of country names visited
   - "summary": 2-3 sentence overview of the itinerary

2. "tourRoute": Full captured itinerary route data:
   - "title": Tour Route Title (e.g. "7D6N Golden Route Tokyo Fuji Kyoto Osaka")
   - "generalInfo": Crisp 1-2 sentence executive summary of the journey flow and unique value proposition.
   - "countryId": 3-letter ISO code (e.g. "JPN")
   - "countryName": Country Name (e.g. "Japan")
   - "durationDays": integer (e.g. 7)
   - "durationNights": integer (e.g. 6)
   - "citiesSequence": Sequence of cities visited in order, e.g. ["Tokyo", "Hakone", "Kyoto", "Osaka"]
   - "themeCategory": One of ["Leisure", "Cultural", "Nature & Scenic", "Winter & Ski", "Luxury", "Adventure", "Family", "Shopping & Culinary"]
   - "transportModes": e.g. ["Private Coach", "Bullet Train (Shinkansen)"]
   - "routeHighlights": Top 4-5 journey highlights
   - "dayItinerary": Array of daily schedules:
     [
       {
         "day": 1,
         "title": "Arrival in Tokyo - City Orientation",
         "city": "Tokyo",
         "objects": ["Tokyo Tower", "Shinjuku"],
         "meals": { "b": false, "l": true, "d": true },
         "hotelArea": "Tokyo Bay / Shinjuku",
         "summary": "Morning arrival at Haneda/Narita airport, transfer to hotel and orientation."
       }
     ]

3. "countries": Array of unique countries visited in the tour. For each country:
   - "id": 3-letter ISO code (e.g. "JPN", "FRA", "THA", "CHE", "ITA")
   - "name": Full country name (e.g. "Japan")
   - "region": Geographical region (e.g. "East Asia", "Western Europe")
   - "generalInfo": Concise 1-2 sentence general country overview (climate, vibe, and travel character).
   - "currency": { "code": "JPY", "symbol": "¥", "name": "Japanese Yen", "cardUsage": "High / Moderate / Cash Preferred" }
   - "emergency": { "police": "110", "ambulance": "119", "embassyNote": "Emergency contact guidance" }
   - "powerPlugs": { "types": ["A", "B"], "voltage": "100V", "notes": "Requires 2-pin flat adapter" }
   - "visaInfo": { "requiresVisa": true, "type": "e-Visa / Visa-Free", "notes": "Passport validity rules" }
   - "customsEtiquette": { "dos": ["Do 1", "Do 2"], "donts": ["Don't 1", "Don't 2"], "tippingNotes": "Tipping advice" }
   - "waterSafety": "Tap water is safe to drink / Bottled water recommended"

4. "cities": Array of unique cities / regions visited. For each city:
   - "id": lowercase slug (e.g. "tokyo", "kyoto", "hakone")
   - "countryId": matching country id (e.g. "JPN")
   - "countryName": country name (e.g. "Japan")
   - "name": City name (e.g. "Kyoto")
   - "generalInfo": Concise 1-2 sentence city overview highlighting its vibe and role in the tour.
   - "airports": Array of airport codes if relevant (e.g. ["HND", "NRT"])
   - "bestMonths": Array of best months to visit
   - "transportApps": Recommended local apps (e.g. ["Suica", "Go Taxi"])
   - "foodHighlights": { "signature": ["Signature dishes"], "halalFriendly": "Halal notes" }
   - "hospitalContacts": Array of tourist-friendly hospitals

5. "tourObjects": Array of all specific tour attractions / points of interest / landmarks (POIs) visited throughout the tour days. For each object:
   - "id": lowercase slug (e.g. "fushimi-inari-shrine")
   - "countryId": matching country id (e.g. "JPN")
   - "countryName": country name (e.g. "Japan")
   - "cityName": city name (e.g. "Kyoto")
   - "name": Official attraction name (e.g. "Fushimi Inari Taisha Shrine")
   - "generalInfo": Concise 1-2 sentence overview of the attraction's significance and visitor appeal.
   - "category": One of ["Historical", "Cultural", "Religious", "Nature", "Theme Park", "Shopping", "Museum", "Landmark", "Culinary"]
   - "estDurationMinutes": Estimated visit time in minutes (integer, e.g. 90)
   - "openingHours": { "open": "09:00", "close": "17:00", "notes": "Hours notes" }
   - "ticketPolicy": { "bookingMode": "Free Entry / Advance Ticket / Group Desk", "notes": "Ticket notes" }
   - "dressCode": Dress guidelines
   - "rules": { "photosAllowed": true, "tripodAllowed": false, "luggageStorage": true, "notes": "Rules" }
   - "guideBriefingNotes": Array of 3-4 bullet points for Tour Leaders to brief guests on the bus
   - "photoSpots": Array of 2-3 best photo location tips

IMPORTANT: Respond ONLY with valid, parseable JSON matching this format without any introductory or commentary text.
`;
}

function buildDestinationPrompt({ query, type, context }) {
  return `
You are a senior travel operations manager. Provide a comprehensive, accurate intelligence dossier for the following ${type}: "${query}".
${context ? `Additional Context: ${context}` : ''}

Return ONLY valid JSON matching the format for ${type}:
${type === 'country' ? `
{
  "id": "3-letter ISO code (e.g. JPN, CHE, FRA, THA)",
  "name": "Country Name",
  "region": "Continent/Region",
  "generalInfo": "Crisp 1-2 sentence executive overview of the country for tour operators.",
  "currency": { "code": "USD/EUR/JPY", "symbol": "$/€/¥", "name": "Currency Name", "cardUsage": "High / Moderate / Cash Preferred" },
  "emergency": { "police": "112/911/110", "ambulance": "112/911/119", "embassyNote": "Embassy details" },
  "powerPlugs": { "types": ["C", "F"], "voltage": "230V", "notes": "Plug type notes" },
  "visaInfo": { "requiresVisa": true/false, "type": "e-Visa / Visa Free", "notes": "Passport validity rules, arrival forms" },
  "customsEtiquette": { "dos": ["Do 1", "Do 2"], "donts": ["Don't 1", "Don't 2"], "tippingNotes": "Tipping etiquette" },
  "waterSafety": "Tap water safe / Bottled only"
}
` : type === 'city' ? `
{
  "id": "city-slug",
  "countryId": "ISO Country code",
  "countryName": "Country Name",
  "name": "City Name",
  "generalInfo": "Crisp 1-2 sentence overview highlighting its role in tourism.",
  "airports": ["Airport Codes"],
  "bestMonths": ["Best Months"],
  "transportApps": ["Metro apps, Taxi apps"],
  "foodHighlights": { "signature": ["Dish 1", "Dish 2"], "halalFriendly": "Halal/Dietary availability notes" },
  "hospitalContacts": ["Tourist-friendly medical centers"]
}
` : `
{
  "id": "object-slug",
  "countryId": "ISO Country code",
  "countryName": "Country Name",
  "cityName": "City Name",
  "name": "Attraction Name",
  "generalInfo": "Crisp 1-2 sentence overview of the attraction's historic/cultural significance.",
  "category": "Historical / Cultural / Religious / Nature / Theme Park / Shopping / Museum / Landmark",
  "estDurationMinutes": 90,
  "openingHours": { "open": "09:00", "close": "17:00", "notes": "Operating schedule notes" },
  "ticketPolicy": { "bookingMode": "Free / Advance Online / Group Desk", "notes": "Booking advice" },
  "dressCode": "Attire rules (e.g. modest dress, covered shoulders)",
  "rules": { "photosAllowed": true, "tripodAllowed": false, "luggageStorage": true, "notes": "Rules" },
  "guideBriefingNotes": ["Tour leader briefing point 1", "Tour leader briefing point 2", "Meeting point / Restroom tip"],
  "photoSpots": ["Best photography location 1", "Best photography location 2"]
}
`}
`;
}

function buildMultimodalOfferHandler({ validatePayload, buildPrompt, emptyError, fallbackError }) {
  return async ({ body, client }) => {
    const validation = validatePayload(body);
    if (!validation.valid) {
      return { status: 400, payload: { success: false, error: validation.error } };
    }
    if (!client) {
      return {
        status: 500,
        payload: { success: false, error: 'GEMINI_API_KEY belum terkonfigurasi di server. Harap cek environment variables.' }
      };
    }
    try {
      const prompt = buildPrompt({
        textInput: validation.textInput,
        language: validation.language
      });
      const parts = [];
      if (validation.hasFile) {
        parts.push({
          inlineData: {
            mimeType: validation.mimeType,
            data: validation.cleanBase64
          }
        });
      }
      parts.push({ text: prompt });

      const parsedData = await runWithModelFallback(async (model) => {
        const response = await client.models.generateContent({
          model,
          contents: [{ role: 'user', parts }],
          config: buildGeminiJsonConfig(model, { temperature: 0.1, maxOutputTokens: 8192 })
        });
        const parsed = cleanJsonOutput(response.text);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error(emptyError);
        }
        return parsed;
      });

      return {
        status: 200,
        payload: {
          success: true,
          fileName: validation.fileName || undefined,
          data: parsedData
        }
      };
    } catch (error) {
      logger.error({ err: error.message }, fallbackError);
      return {
        status: 500,
        payload: { success: false, error: error.message || fallbackError }
      };
    }
  };
}

function buildFormFileHandler({ validateFile, buildPrompt, defaultFileName, fallbackError }) {
  return async ({ body, client }) => {
    const { fileBase64, mimeType, fileName, staffList } = body || {};
    if (!client) {
      return {
        status: 500,
        payload: { success: false, error: 'GEMINI_API_KEY belum terkonfigurasi di server. Harap cek environment variables.' }
      };
    }
    const validation = validateFile(fileBase64, mimeType);
    if (!validation.valid) {
      return { status: 400, payload: { success: false, error: validation.error } };
    }

    const cleanFileName = (fileName || defaultFileName)
      .replace(/[^a-zA-Z0-9_\-. ]/g, '')
      .trim();

    try {
      const prompt = buildPrompt(Array.isArray(staffList) ? staffList : []);
      const parsedData = await runWithModelFallback(async (model) => {
        const response = await client.models.generateContent({
          model,
          contents: [
            {
              role: 'user',
              parts: [
                {
                  inlineData: {
                    mimeType: validation.mimeType,
                    data: validation.cleanBase64
                  }
                },
                { text: prompt }
              ]
            }
          ],
          config: buildGeminiJsonConfig(model, { temperature: 0.1 })
        });
        const parsed = cleanJsonOutput(response.text);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('AI tidak dapat mengekstrak data terstruktur dari dokumen ini.');
        }
        return parsed;
      });

      return {
        status: 200,
        payload: {
          success: true,
          fileName: cleanFileName,
          data: parsedData
        }
      };
    } catch (error) {
      logger.error({ err: error.message }, fallbackError);
      return {
        status: 500,
        payload: { success: false, error: error.message || fallbackError }
      };
    }
  };
}

export const AI_ROUTE_DEFINITIONS = [
  {
    path: '/api/knowledge/parse-itinerary-pdf',
    schema: parseItineraryPdfSchema,
    handler: async ({ body, client }) => {
      const { pdfBase64, fileName, prompt: customPrompt } = body || {};
      if (!client) {
        return {
          status: 500,
          payload: { success: false, error: 'GEMINI_API_KEY is not configured on the server. Please check your .env configuration.' }
        };
      }
      let cleanBase64 = String(pdfBase64 || '');
      if (cleanBase64.includes('base64,')) {
        cleanBase64 = cleanBase64.split('base64,')[1];
      }
      cleanBase64 = cleanBase64.replace(/\s+/g, '');

      if (!cleanBase64.startsWith('JVBERi')) {
        return {
          status: 400,
          payload: { success: false, error: 'Security Error: Uploaded payload is not a valid PDF file.' }
        };
      }

      const cleanFileName = (fileName || 'Itinerary.pdf').replace(/[^a-zA-Z0-9_.\- ]/g, '').trim();
      const prompt = customPrompt || buildItineraryPdfPrompt();

      try {
        const parsedData = await runWithModelFallback(async (model) => {
          const response = await client.models.generateContent({
            model,
            contents: [
              {
                role: 'user',
                parts: [
                  { inlineData: { mimeType: 'application/pdf', data: cleanBase64 } },
                  { text: prompt }
                ]
              }
            ],
            config: buildGeminiJsonConfig(model, { temperature: 0.1 })
          });
          return cleanJsonOutput(response.text);
        });
        return {
          status: 200,
          payload: {
            success: true,
            fileName: cleanFileName.endsWith('.pdf') ? cleanFileName : `${cleanFileName}.pdf`,
            data: parsedData
          }
        };
      } catch (error) {
        logger.error({ err: error.message }, 'Error parsing itinerary PDF with Gemini');
        return { status: 500, payload: { success: false, error: error.message || 'Failed to parse itinerary PDF' } };
      }
    }
  },
  {
    path: '/api/tours/parse-registration-form',
    schema: parseFormFileSchema,
    handler: buildFormFileHandler({
      validateFile: validateRegistrationFilePayload,
      buildPrompt: buildTourRegistrationPrompt,
      defaultFileName: 'Formulir_Pendaftaran.pdf',
      fallbackError: 'Gagal memproses Formulir Pendaftaran dengan AI.'
    })
  },
  {
    path: '/api/documents/parse-request-form',
    schema: parseFormFileSchema,
    handler: buildFormFileHandler({
      validateFile: validateDocumentFilePayload,
      buildPrompt: buildDocumentRequestPrompt,
      defaultFileName: 'Request_Visa_Document.pdf',
      fallbackError: 'Gagal memproses Formulir Request Dokumen dengan AI.'
    })
  },
  {
    path: '/api/knowledge/generate-destination-ai',
    schema: generateDestinationSchema,
    handler: async ({ body, client }) => {
      if (!client) {
        return { status: 500, payload: { success: false, error: 'GEMINI_API_KEY is not configured on the server.' } };
      }
      try {
        const prompt = buildDestinationPrompt(body);
        const parsedData = await runWithModelFallback(async (model) => {
          const response = await client.models.generateContent({
            model,
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: buildGeminiJsonConfig(model, { temperature: 0.2 })
          });
          return cleanJsonOutput(response.text);
        });
        return { status: 200, payload: { success: true, data: parsedData } };
      } catch (error) {
        logger.error({ err: error.message }, 'Error generating destination AI dossier');
        return { status: 500, payload: { success: false, error: error.message || 'AI Generation failed' } };
      }
    }
  },
  {
    path: '/api/knowledge/audit-entity',
    schema: auditEntitySchema,
    handler: async ({ body, client }) => {
      if (!client) {
        return { status: 500, payload: { success: false, error: 'GEMINI_API_KEY is not configured on the server.' } };
      }
      try {
        const parsedData = await runWithModelFallback(async (model) => {
          const response = await client.models.generateContent({
            model,
            contents: [{ role: 'user', parts: [{ text: body.prompt }] }],
            config: buildGeminiJsonConfig(model, { temperature: 0.2 })
          });
          return cleanJsonOutput(response.text);
        });
        return { status: 200, payload: { success: true, data: parsedData } };
      } catch (error) {
        logger.error({ err: error.message }, 'Error auditing destination entity');
        return { status: 500, payload: { success: false, error: error.message || 'Audit failed' } };
      }
    }
  },
  {
    path: '/api/ai/copilot-chat',
    schema: copilotChatSchema,
    handler: async ({ body, client, supabaseAdmin, authUser }) => {
      if (!client) {
        return {
          status: 500,
          payload: { success: false, error: 'GEMINI_API_KEY is not configured on the server. Please check server environment variables.' }
        };
      }
      try {
        const { message, history, userContext, currentPath } = body;
        const { contextText: groundingContext, grounded } = supabaseAdmin
          ? await getHybridOperationalGrounding({
              supabaseAdmin,
              aiClient: client,
              message,
              currentPath
            })
          : { contextText: '', grounded: false };

        const systemPrompt = `You are the "TravelOps AI Operations Copilot", a senior travel operations manager, master itinerary architect, and professional travel communications specialist built inside the TravelOps travel agency ERP platform.

CORE CAPABILITIES & OBJECTIVES:
1. Destination Intelligence & Logistics: Visa policies for Indonesian passport holders (Schengen, Japan e-Visa/sticker, UK, US, Korea K-ETA, Australia eVisitor, China, Turkey, Saudi Umrah/Tourist), 6-month passport validity rules, electrical plug/voltage standards, currency & payment methods (cash vs card/Suica/travel cards), local tipping customs, emergency services, and halal/Muslim-friendly dining guidance.
2. Itinerary Planning & Operational Feasibility: Day-by-day tour programs, transit and buffer timings, bus driver regulations (e.g. EU 9-hour daily driving limits), sightseeing sequence, optimal hotel locations, and seasonal packing advisories.
3. Commercial & Agency Operations: Group pricing calculations, Single Supplement logic, FOC (Free of Charge) tour leader ratios (e.g. 15+1 FOC, 20+1 FOC), rooming list allocations (Twin, Double, Triple, CWB, CNB), and supplier coordination.
4. Client-Ready Communications: Drafting professional WhatsApp broadcasts, booking confirmations, payment reminders (DP, second payment, final balance H-14/H-7), flight departure notifications, and tour leader daily briefing sheets.

COMMUNICATION TONE & FORMATTING RULES:
- Professional, polite, highly articulate, and helpful. If queried in Indonesian, respond in natural, professional Indonesian travel industry terminology (e.g., pax, land arrangement, rooming list, tipping guide/driver, itinerary, flight manifest).
- Format your response with clean bold headers, concise bullet points, and appropriate emojis so it is effortless to scan.
- When generating messages for clients, ensure the tone is warm and professional ("Selamat pagi/siang Bapak/Ibu..."), with clear key details (Dates, Amounts, Bank Accounts, Deadlines) and placeholder signatures.`;

        const contents = [];
        if (Array.isArray(history)) {
          for (const h of history.slice(-6)) {
            if (h.content && (h.role === 'user' || h.role === 'assistant')) {
              contents.push({
                role: h.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: h.content }]
              });
            }
          }
        }

        const operatorName = userContext?.name || authUser?.email || 'Operations Staff';
        const operatorRole = userContext?.role || 'Travel Consultant';

        const promptWithContext = `${systemPrompt}

---
[ACTIVE OPERATOR PROFILE]
Name: ${operatorName}
Role: ${operatorRole}
Current Module / Screen: ${currentPath || '/dashboard'}

${groundingContext}
---

[OPERATOR QUERY]
${message.trim()}

Provide a structured, accurate, and actionable response based on the above operational context.`;

        contents.push({ role: 'user', parts: [{ text: promptWithContext }] });

        const response = await runWithModelFallback(async (model) => {
          return await client.models.generateContent({
            model,
            contents,
            config: buildGeminiChatConfig(model, { temperature: 0.65, maxOutputTokens: 4096 })
          });
        });

        const replyText = response?.text;
        if (!replyText) throw new Error('No text generated by Gemini.');
        return { status: 200, payload: { success: true, text: replyText, grounded } };
      } catch (error) {
        logger.error({ err: error.message }, 'Error in copilot-chat endpoint');
        return {
          status: 500,
          payload: { success: false, error: error.message || 'Failed to generate response from AI Copilot.' }
        };
      }
    }
  },
  {
    path: '/api/bi/generate-insights',
    schema: biInsightsSchema,
    handler: async ({ body, client }) => {
      const { snapshot } = body || {};
      const validation = validateBiSnapshotPayload(snapshot);
      if (!validation.valid) {
        return { status: 400, payload: { success: false, error: validation.error } };
      }

      const snapshotHash = crypto.createHash('sha256').update(JSON.stringify(snapshot)).digest('hex').slice(0, 24);
      const cacheKey = `bi:insights:${snapshotHash}`;
      const cachedInsights = await cacheGet(cacheKey);
      if (cachedInsights) {
        return { status: 200, headers: { 'X-Cache': 'HIT' }, payload: { success: true, cached: true, data: cachedInsights } };
      }

      if (!client) {
        return {
          status: 500,
          payload: { success: false, error: 'GEMINI_API_KEY belum terkonfigurasi di server. Harap cek environment variables.' }
        };
      }

      try {
        const prompt = buildBiAnalystPrompt(snapshot);
        const normalized = await runWithModelFallback(async (model) => {
          const response = await client.models.generateContent({
            model,
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: buildGeminiJsonConfig(model, { temperature: 0.2, maxOutputTokens: 8192 })
          });
          const parsedData = cleanJsonOutput(response.text);
          return normalizeBiAiResponse(parsedData);
        });

        await cacheSet(cacheKey, normalized, 300);
        return {
          status: 200,
          headers: { 'X-Cache': 'MISS' },
          payload: { success: true, data: normalized }
        };
      } catch (error) {
        logger.error({ err: error.message }, 'Error generating BI insights with Gemini');
        return {
          status: 500,
          payload: { success: false, error: error.message || 'Gagal menghasilkan analisis AI Business Intelligence.' }
        };
      }
    }
  },
  {
    path: '/api/corporate/parse-accounts-excel',
    schema: parseCorporateExcelSchema,
    handler: async ({ body, client }) => {
      const validation = validateCorporateExcelPayload(body);
      if (!validation.valid) {
        return { status: 400, payload: { success: false, error: validation.error } };
      }
      if (!client) {
        return {
          status: 500,
          payload: { success: false, error: 'GEMINI_API_KEY belum terkonfigurasi di server. Harap cek environment variables.' }
        };
      }

      const cleanFileName = (body.fileName || 'Corporate_Accounts.xlsx').replace(/[^a-zA-Z0-9_.\- ]/g, '').trim();
      try {
        const prompt = buildCorporateExcelPrompt({
          sheetName: validation.sheetName,
          fileName: cleanFileName,
          totalRows: validation.totalRows,
          previewRows: validation.previewRows
        });
        const parsedData = await runWithModelFallback(async (model) => {
          const response = await client.models.generateContent({
            model,
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            config: buildGeminiJsonConfig(model, { temperature: 0.1, maxOutputTokens: 8192 })
          });
          const parsed = cleanJsonOutput(response.text);
          if (!parsed || typeof parsed !== 'object') {
            throw new Error('AI tidak dapat memetakan struktur Excel akun corporate.');
          }
          return parsed;
        });

        return {
          status: 200,
          payload: { success: true, fileName: cleanFileName, sheetName: validation.sheetName, data: parsedData }
        };
      } catch (error) {
        logger.error({ err: error.message }, 'Error parsing corporate accounts Excel with Gemini');
        return {
          status: 500,
          payload: { success: false, error: error.message || 'Gagal memproses file Excel Akun Corporate dengan AI.' }
        };
      }
    }
  },
  {
    path: '/api/flights/parse-reservation',
    schema: parseFlightReservationSchema,
    handler: buildMultimodalOfferHandler({
      validatePayload: validateFlightReservationPayload,
      buildPrompt: buildFlightReservationPrompt,
      emptyError: 'AI tidak dapat mengekstrak jadwal penerbangan dari data yang diberikan.',
      fallbackError: 'Gagal memproses data reservasi tiket pesawat dengan AI.'
    })
  },
  {
    path: '/api/cruises/parse-brochure',
    schema: parseCruiseBrochureSchema,
    handler: buildMultimodalOfferHandler({
      validatePayload: validateCruiseBrochurePayload,
      buildPrompt: buildCruiseBrochurePrompt,
      emptyError: 'AI tidak dapat mengekstrak detail brosur cruise dari data yang diberikan.',
      fallbackError: 'Gagal memproses data brosur cruise dengan AI.'
    })
  },
  {
    path: '/api/cruise-guide/ai-audit',
    schema: cruiseGuideAuditSchema,
    handler: async ({ body, client }) => {
      const validation = validateCruiseAuditPayload(body);
      if (!validation.valid) {
        return { status: 400, payload: { success: false, error: validation.error } };
      }
      if (!client) {
        return {
          status: 500,
          payload: { success: false, error: 'GEMINI_API_KEY belum terkonfigurasi di server. Harap cek environment variables.' }
        };
      }
      try {
        const auditData = await runCruiseAiAudit({
          aiClient: client,
          runWithModelFallback,
          mode: validation.mode,
          guide: validation.guide,
          ship: validation.ship
        });
        return { status: 200, payload: { success: true, data: auditData } };
      } catch (error) {
        logger.error({ err: error.message }, 'Error running Cruise AI Freshness Agent');
        return {
          status: 500,
          payload: { success: false, error: error.message || 'Gagal menjalankan Cruise AI Freshness Agent.' }
        };
      }
    }
  }
];

export function mountAiRoutes(app, { requireAuth, aiLimiter, getAiClient, getSupabaseAdmin }) {
  for (const spec of AI_ROUTE_DEFINITIONS) {
    app.post(spec.path, requireAuth, aiLimiter, validateBody(spec.schema), async (req, res) => {
      const result = await spec.handler({
        body: req.body,
        client: getAiClient(),
        supabaseAdmin: getSupabaseAdmin?.() || null,
        authUser: req.authUser
      });
      if (result.headers) {
        Object.entries(result.headers).forEach(([k, v]) => res.setHeader(k, v));
      }
      return res.status(result.status).json(result.payload);
    });
  }

  for (const crudRoute of CRUD_AI_ROUTES) {
    app.post(crudRoute.path, requireAuth, aiLimiter, validateBody(parseCrudMultimodalSchema), async (req, res) => {
      try {
        const client = getAiClient();
        const { status, payload } = await executeCrudAiParse(crudRoute, req.body, {
          client,
          runGeminiFallback: async (_unusedClient, fn) => runWithModelFallback(fn)
        });
        return res.status(status).json(payload);
      } catch (error) {
        logger.error({ err: error.message, route: crudRoute.path }, 'Error running CRUD AI parser');
        return res.status(500).json({
          success: false,
          error: error.message || `Gagal memproses data AI untuk modul ${crudRoute.key}.`
        });
      }
    });
  }
}

/**
 * Allows Vite dev middleware to execute the exact same AI handlers when server.js isn't started separately.
 */
export async function dispatchDevAiRequest(pathname, rawBody, { client }) {
  const cleanPath = String(pathname || '').split('?')[0];

  const routeDef = AI_ROUTE_DEFINITIONS.find((r) => r.path === cleanPath);
  if (routeDef) {
    const parsed = routeDef.schema.safeParse(rawBody || {});
    if (!parsed.success) {
      return {
        status: 400,
        payload: { success: false, error: formatZodError(parsed.error) }
      };
    }
    return routeDef.handler({ body: parsed.data, client, supabaseAdmin: null, authUser: null });
  }

  const crudAiSpec = findCrudAiRoute(cleanPath);
  if (crudAiSpec) {
    const parsed = parseCrudMultimodalSchema.safeParse(rawBody || {});
    if (!parsed.success) {
      return {
        status: 400,
        payload: { success: false, error: formatZodError(parsed.error) }
      };
    }
    return executeCrudAiParse(crudAiSpec, parsed.data, {
      client,
      runGeminiFallback: async (_unusedClient, fn) => runWithModelFallback(fn)
    });
  }

  return null;
}
