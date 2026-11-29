import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCruiseDraftsFromAi } from './cruiseAiParser.js';

test('Cruise AI Parser normalizes cruise brand, participants without duplicating PIC, and pax count', () => {
  const activeStaff = [{ name: 'Nadia Karina' }];
  const result = buildCruiseDraftsFromAi(
    {
      bookings: [
        {
          cruiseBrand: 'Genting Dream / RWC',
          shipName: 'Genting Dream',
          route: 'Singapore - Melaka - Singapore',
          sailingStart: '10 Jan 2027',
          sailingEnd: '2027-01-13',
          finalPaymentDate: '2026-12-15',
          bookingRef: 'rwc-88219 ',
          picName: 'Bapak Hendra Wijaya',
          participants: ['Bapak Hendra Wijaya', 'Ibu Maya Sari', 'An. Kevin Wijaya'],
          email: 'HENDRA@EXAMPLE.COM',
          phoneNumber: '08123456789',
          staff: 'Nadia'
        }
      ],
      confidence: 'high'
    },
    { activeStaff }
  );

  assert.equal(result.items.length, 1);
  const item = result.items[0];
  assert.equal(item.cruiseBrand, 'Resorts World Cruises');
  assert.equal(item.reservationCode, 'RWC-88219');
  assert.equal(item.sailingStart, '2027-01-10');
  assert.deepEqual(item.participants, ['Ibu Maya Sari', 'An. Kevin Wijaya']);
  assert.equal(item.paxCount, 3);
  assert.equal(item.email, 'hendra@example.com');
  assert.equal(item.staff, 'Nadia Karina');
});
