import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRoamingDaysCount,
  checkRequiresPhysicalReturn,
  normalizeWhatsAppDigits,
  getTelecomStepperStage
} from './telecomHelpers.js';
import {
  calculateStayNights,
  parseRoomMultiplier,
  parseGuestNames,
  getStatusMeta as getHotelStatusMeta
} from './hotelHelpers.js';
import {
  calculateVoyageNights,
  splitPassengerInput,
  buildWhatsAppLink,
  isCancelledCruise,
  getStatusMeta as getCruiseStatusMeta
} from './cruiseHelpers.js';
import {
  formatCompactIdr,
  shiftMonthString,
  formatPeriodLabel,
  periodMatchesHorizon
} from './salesHelpers.js';

test('telecomHelpers compute inclusive roaming days, hardware return rules, WhatsApp digits, and stage', () => {
  assert.equal(getRoamingDaysCount('2026-12-01', '2026-12-05'), 5);
  assert.equal(getRoamingDaysCount('2026-12-05', '2026-12-01'), null);
  assert.equal(checkRequiresPhysicalReturn('Pocket WiFi Unlimited', 0, 'Belum'), true);
  assert.equal(checkRequiresPhysicalReturn('eSIM Japan 5GB', 500000, 'Sudah'), true);
  assert.equal(checkRequiresPhysicalReturn('eSIM Japan 5GB', 0, 'Belum'), false);
  assert.equal(normalizeWhatsAppDigits('0812-3456-7890'), '6281234567890');
  assert.equal(getTelecomStepperStage({ lifecycleStatus: 'Completed' }), 3);
  assert.equal(getTelecomStepperStage({ lifecycleStatus: 'Overdue Return' }), 2);
  assert.equal(getTelecomStepperStage({ lifecycleStatus: 'Handed Over', tanggalPengambilan: '2026-12-01' }), 1);
  assert.equal(getTelecomStepperStage({ lifecycleStatus: 'Upcoming' }), 0);
});

test('hotelHelpers calculate stay nights, room multipliers, guest lists, and status badges', () => {
  assert.equal(calculateStayNights('2026-12-10', '2026-12-14'), 4);
  assert.equal(calculateStayNights('2026-12-14', '2026-12-10'), null);
  assert.equal(parseRoomMultiplier('2x Deluxe Twin'), 2);
  assert.equal(parseRoomMultiplier('Suite King'), 1);
  assert.deepEqual(parseGuestNames('Alice Tan, Bob Lim\nCharlie'), ['Alice Tan', 'Bob Lim', 'Charlie']);
  assert.equal(getHotelStatusMeta('Active', true).label, 'In-House');
  assert.equal(getHotelStatusMeta('Cancelled', false).badgeClass, 'badge-danger');
});

test('cruiseHelpers compute voyage nights, passenger splitting, WhatsApp links, and status', () => {
  assert.equal(calculateVoyageNights('2026-12-20', '2026-12-25'), 5);
  assert.deepEqual(splitPassengerInput('Mr. Budi; Mrs. Ani,\nAnaknya'), ['Mr. Budi', 'Mrs. Ani', 'Anaknya']);
  assert.equal(buildWhatsAppLink('0811-2233-4455'), 'https://wa.me/6281122334455');
  assert.equal(isCancelledCruise('Cancel'), true);
  assert.equal(getCruiseStatusMeta('Active', false).label, 'At Sea');
});

test('salesHelpers format compact IDR, shift period strings, and match horizons accurately', () => {
  assert.equal(formatCompactIdr(1500000000), 'Rp 1.50B');
  assert.equal(formatCompactIdr(-2500000), '-Rp 2.5M');
  assert.equal(shiftMonthString('2026-12', 1), '2027-01');
  assert.equal(shiftMonthString('2026-01', -1), '2025-12');
  assert.equal(formatPeriodLabel('2026-11'), 'Nov 2026');
  assert.equal(periodMatchesHorizon('2026-04', 'quarter', '2026-12', '2026', 'Q2'), true);
  assert.equal(periodMatchesHorizon('2026-04', 'quarter', '2026-12', '2026', 'Q1'), false);
  assert.equal(periodMatchesHorizon('2025-12', 'year', '2026-12', '2026', 'Q4'), false);
  assert.equal(periodMatchesHorizon('2025-12', 'all', '2026-12', '2026', 'Q4'), true);
});
