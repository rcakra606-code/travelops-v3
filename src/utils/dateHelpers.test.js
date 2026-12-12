import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeDateToIso,
  parseDateSortTimestamp,
  compareDateValues,
  formatDateShortLabel,
  matchesTourDateFilter,
  buildSortedTravelDateOptions
} from './dateHelpers.js';
import { sortTableRows } from '../hooks/useDataTable.js';

test('normalizeDateToIso parses ISO, DD/MM/YYYY, Indonesian/English month names, and Excel serials cleanly', () => {
  assert.equal(normalizeDateToIso('2026-12-05'), '2026-12-05');
  assert.equal(normalizeDateToIso('05/12/2026'), '2026-12-05');
  assert.equal(normalizeDateToIso('5 Agu 2026'), '2026-08-05');
  assert.equal(normalizeDateToIso('20 Des 2025'), '2025-12-20');
  assert.equal(normalizeDateToIso('10 Jan 2027'), '2027-01-10');
  assert.equal(normalizeDateToIso('25NOV26'), '2026-11-25');
  assert.equal(normalizeDateToIso('2026-02-31'), '');
  assert.equal(normalizeDateToIso(''), '');
  assert.ok(parseDateSortTimestamp('2026-11') !== null);
});

test('compareDateValues sorts chronologically by Year, Month, and Day instead of day prefix alone', () => {
  const mixedDates = [
    '05 Feb 2026',
    '15 Jan 2026',
    '01 Mar 2027',
    '',
    '20 Des 2025',
    '2026-12-02'
  ];

  const ascSorted = [...mixedDates].sort((a, b) => compareDateValues(a, b, 'asc'));
  assert.deepEqual(ascSorted, [
    '20 Des 2025',
    '15 Jan 2026',
    '05 Feb 2026',
    '2026-12-02',
    '01 Mar 2027',
    ''
  ]);

  const descSorted = [...mixedDates].sort((a, b) => compareDateValues(a, b, 'desc'));
  assert.deepEqual(descSorted, [
    '01 Mar 2027',
    '2026-12-02',
    '05 Feb 2026',
    '15 Jan 2026',
    '20 Des 2025',
    ''
  ]);
});

test('buildSortedTravelDateOptions aggregates counts chronologically and formatDateShortLabel formats reliably', () => {
  const sampleTours = [
    { departureDate: '02 Dec 2026', paxCount: 4 },
    { departureDate: '15 Jan 2027', paxCount: 2 },
    { departureDate: '05/11/2026', paxCount: 6 },
    { departureDate: '2026-12-02', paxCount: 3 }
  ];

  const ascOptions = buildSortedTravelDateOptions(sampleTours, 'asc');
  assert.deepEqual(
    ascOptions.map((o) => o.iso),
    ['2026-11-05', '2026-12-02', '2027-01-15']
  );
  assert.equal(ascOptions[1].count, 2);
  assert.equal(ascOptions[1].pax, 7);
  assert.equal(ascOptions[0].label, '05 Nov 2026');
  assert.equal(formatDateShortLabel('05/11/2026'), '05 Nov 2026');
});

test('matchesTourDateFilter finds exact specific dates, partial month/year queries, and ongoing trip ranges', () => {
  const tour = { departureDate: '2026-12-10', returnDate: '2026-12-18' };

  assert.equal(matchesTourDateFilter(tour, { exactDate: '2026-12-10' }), true);
  assert.equal(matchesTourDateFilter(tour, { exactDate: '2026-12-14', includeOngoing: false }), false);
  assert.equal(matchesTourDateFilter(tour, { exactDate: '2026-12-14', includeOngoing: true }), true);
  assert.equal(matchesTourDateFilter(tour, { query: 'Dec 2026' }), true);
  assert.equal(matchesTourDateFilter(tour, { query: '10/12/2026' }), true);
  assert.equal(matchesTourDateFilter(tour, { query: 'Jan 2027' }), false);
});

test('sortTableRows sorts departureDate chronologically by Year, Month, Day with returnDate tie-break', () => {
  const rows = [
    { id: 'A', departureDate: '05 Feb 2026', returnDate: '12 Feb 2026' },
    { id: 'B', departureDate: '2026-01-15', returnDate: '2026-01-22' },
    { id: 'C', departureDate: '02/12/2026', returnDate: '10/12/2026' },
    { id: 'D', departureDate: '02/12/2026', returnDate: '06/12/2026' },
    { id: 'E', departureDate: '', returnDate: '' }
  ];

  const ascIds = sortTableRows(rows, { key: 'departureDate', direction: 'asc' }).map((r) => r.id);
  assert.deepEqual(ascIds, ['B', 'A', 'D', 'C', 'E']);

  const descIds = sortTableRows(rows, { key: 'departureDate', direction: 'desc' }).map((r) => r.id);
  assert.deepEqual(descIds, ['C', 'D', 'A', 'B', 'E']);
});
