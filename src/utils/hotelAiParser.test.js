import test from 'node:test';
import assert from 'node:assert/strict';
import { buildHotelDraftsFromAi } from './hotelAiParser.js';

test('Hotel AI Parser normalizes single and multi-room vouchers with date checks & staff matching', () => {
  const activeStaff = [{ name: 'Emilia Yuninda' }, { name: 'Raden Cakra' }];
  const rawAi = {
    bookings: [
      {
        hotelName: 'Hotel Gracery Shinjuku',
        guestList: ['Mr Budi Santoso', 'Mrs Siti Santoso'],
        checkIn: '2026/12/20',
        checkOut: '2026-12-24',
        roomType: 'Superior Twin Non-Smoking',
        region: 'Tokyo, Japan',
        confirmationNumber: ' agd-991827 ',
        supplierName: 'Agoda',
        supplierCode: 'agoda-jp',
        staff: 'Emil'
      },
      {
        hotelName: 'Parkroyal Collection Marina Bay',
        guestList: 'Mr Budi Santoso',
        checkIn: '2026-12-26',
        checkOut: '2026-12-25',
        region: 'Singapura',
        confirmationNumber: 'mgh-5541'
      }
    ],
    confidence: 'high'
  };

  const result = buildHotelDraftsFromAi(rawAi, { activeStaff, defaultStaffName: 'Raden Cakra' });
  assert.equal(result.items.length, 2);
  assert.equal(result.confidence, 'high');

  const first = result.items[0];
  assert.equal(first.hotelName, 'Hotel Gracery Shinjuku');
  assert.equal(first.guestList, 'Mr Budi Santoso, Mrs Siti Santoso');
  assert.equal(first.checkIn, '2026-12-20');
  assert.equal(first.region, 'Japan');
  assert.equal(first.confirmationNumber, 'AGD-991827');
  assert.equal(first.supplierCode, 'AGODA-JP');
  assert.equal(first.staff, 'Emilia Yuninda');

  assert.equal(result.items[1].region, 'Singapore');
  assert.equal(result.items[1].staff, 'Raden Cakra');
  assert.ok(result.warnings.some((w) => w.includes('check-out')));
});
