import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTelecomDraftsFromAi } from './telecomAiParser.js';

test('Telecom AI Parser maps product enums, IDR deposits, and bank details cleanly', () => {
  const result = buildTelecomDraftsFromAi(
    {
      orders: [
        {
          typeProduct: 'Pocket WiFi JavaMifi',
          nama: 'Ibu Clara Tan',
          region: 'Japan',
          noTelephone: '0812-8899-0011',
          tanggalMulai: '2027-02-01',
          tanggalSelesai: '2027-02-08',
          estimasiPengambilan: '2027-01-31',
          jumlahDeposit: 'Rp 500.000',
          depositStatus: 'Sudah',
          bank: 'bca',
          noRekening: '527-019-2831',
          namaRekening: 'CLARA TAN',
          staff: 'Raden'
        },
        {
          typeProduct: 'Physical SIM',
          nama: 'Pak Reza',
          region: 'South Korea'
        }
      ],
      confidence: 'medium'
    },
    { activeStaff: [{ name: 'Raden Cakra' }] }
  );

  assert.equal(result.items.length, 2);
  const wifi = result.items[0];
  assert.equal(wifi.typeProduct, 'Pocket WiFi / Modem');
  assert.equal(wifi.jumlahDeposit, '500000');
  assert.equal(wifi.depositStatus, 'Sudah');
  assert.equal(wifi.bank, 'BCA');
  assert.equal(wifi.noRekening, '527-019-2831');
  assert.equal(wifi.staff, 'Raden Cakra');

  const sim = result.items[1];
  assert.equal(sim.typeProduct, 'Travel SIM Card');
  assert.equal(sim.depositStatus, 'None');
  assert.equal(sim.jumlahDeposit, '');
});
