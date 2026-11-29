import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSalesDraftsFromAi } from './salesAiParser.js';
import { buildProductivityDraftsFromAi } from './productivityAiParser.js';
import { buildOvertimeDraftsFromAi } from './overtimeAiParser.js';
import { buildCorporateSalesDraftsFromAi } from './corporateSalesAiParser.js';

test('Team & P&L AI Parsers normalize Sales, Productivity, Overtime, and Corporate Sales records cleanly', () => {
  const activeStaff = [{ name: 'Emilia Yuninda' }, { name: 'Raden Cakra' }];

  const salesRes = buildSalesDraftsFromAi({
    defaultPeriod: '2027-01',
    entries: [
      { staffName: 'Emil', period: 'Jan 2027', targetSales: '250 jt', targetProfit: '25000000', achievementSales: '310.000.000', achievementProfit: '31000000' },
      { staffName: 'TOTAL', targetSales: '999 jt' }
    ],
    confidence: 'high'
  }, { activeStaff });
  assert.equal(salesRes.items.length, 1);
  assert.equal(salesRes.items[0].staffName, 'Emilia Yuninda');
  assert.equal(salesRes.items[0].targetSales, 250000000);
  assert.equal(salesRes.items[0].achievementSales, 310000000);
  assert.equal(salesRes.items[0].period, '2027-01');

  const prodRes = buildProductivityDraftsFromAi({
    records: [
      { date: '2027-01', staff: 'Raden', category: 'JR Rail Pass', type: 'B2B Corporate', salesAmount: 'Rp 45.000.000', profitAmount: '4500000', remarks: 'Client PT Maju' }
    ]
  }, { activeStaff });
  assert.equal(prodRes.items.length, 1);
  assert.equal(prodRes.items[0].category, 'Train');
  assert.equal(prodRes.items[0].type, 'Corporate');
  assert.equal(prodRes.items[0].staff, 'Raden Cakra');

  const otRes = buildOvertimeDraftsFromAi({
    shifts: [
      { staff: 'Emil', eventName: 'Dwidayatour Carnival', date: '14 Feb 2027', hours: '8.5', remarks: 'Booth JCC' }
    ]
  }, { activeStaff });
  assert.equal(otRes.items.length, 1);
  assert.equal(otRes.items[0].staff, 'Emilia Yuninda');
  assert.equal(otRes.items[0].date, '2027-02-14');
  assert.equal(otRes.items[0].hours, 8.5);
  assert.equal(otRes.items[0].status, 'Pending');

  const corpSalesRes = buildCorporateSalesDraftsFromAi({
    transactions: [
      { date: '2027-02-10', companyHint: 'PT Astra International', category: 'Air Ticket', salesAmount: '120 jt', profitAmount: '6 jt', remarks: 'SQ CGK-SIN' }
    ]
  }, { accounts: [{ accountCode: 'C001', companyName: 'PT Astra International Tbk' }] });
  assert.equal(corpSalesRes.items.length, 1);
  assert.equal(corpSalesRes.items[0].accountCode, 'C001');
  assert.equal(corpSalesRes.items[0].category, 'Flight');
  assert.equal(corpSalesRes.items[0].salesAmount, 120000000);
});
