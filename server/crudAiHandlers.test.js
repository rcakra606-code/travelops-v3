import test from 'node:test';
import assert from 'node:assert/strict';
import { CRUD_AI_ROUTES, findCrudAiRoute, executeCrudAiParse } from './crudAiHandlers.js';
import { parseCrudMultimodalSchema } from '../src/schemas/apiSchemas.js';

test('CRUD AI Router registers all 7 operational & report parsers and validates payloads', async () => {
  assert.equal(CRUD_AI_ROUTES.length, 7);

  const paths = CRUD_AI_ROUTES.map((r) => r.path);
  for (const expected of [
    '/api/hotels/parse-voucher',
    '/api/cruises/parse-confirmation',
    '/api/telecoms/parse-order',
    '/api/sales/parse-report',
    '/api/productivity/parse-ledger',
    '/api/overtimes/parse-schedule',
    '/api/corporate/parse-sales'
  ]) {
    assert.ok(paths.includes(expected), `Missing route: ${expected}`);
    assert.ok(findCrudAiRoute(expected), `Route lookup failed: ${expected}`);
  }

  // Schema rejects completely empty submission
  const emptyValidation = parseCrudMultimodalSchema.safeParse({});
  assert.equal(emptyValidation.success, false);

  // Schema accepts raw pasted confirmation text
  const textValidation = parseCrudMultimodalSchema.safeParse({
    rawText: 'Hotel Gracery Shinjuku 20-24 Dec 2026 Conf AGD-123'
  });
  assert.equal(textValidation.success, true);

  // Executor returns 500 when Gemini client missing
  const hotelRoute = findCrudAiRoute('/api/hotels/parse-voucher');
  const noClientRes = await executeCrudAiParse(hotelRoute, { rawText: 'Sample text' }, { client: null });
  assert.equal(noClientRes.status, 500);
  assert.equal(noClientRes.payload.success, false);

  // Executor succeeds cleanly with mocked Gemini fallback client
  const mockClient = {
    models: {
      generateContent: async () => ({
        text: JSON.stringify({
          bookings: [{ hotelName: 'Hotel Gracery', checkIn: '2026-12-20', checkOut: '2026-12-24' }],
          confidence: 'high',
          warnings: [],
          missingFields: []
        })
      })
    }
  };
  const okRes = await executeCrudAiParse(
    hotelRoute,
    { rawText: 'Hotel Gracery check-in 2026-12-20', staffList: ['Emilia'] },
    {
      client: mockClient,
      runGeminiFallback: async (_c, fn) => fn('gemini-2.5-flash')
    }
  );
  assert.equal(okRes.status, 200);
  assert.equal(okRes.payload.success, true);
  assert.equal(okRes.payload.module, 'hotel');
  assert.equal(okRes.payload.data.bookings[0].hotelName, 'Hotel Gracery');
});
