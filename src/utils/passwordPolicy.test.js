import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluatePasswordStrength,
  validatePasswordAgainstPolicy
} from './passwordPolicy.js';

test('validatePasswordAgainstPolicy enforces default policy requirements', () => {
  const tooShort = validatePasswordAgainstPolicy('Ab1!');
  assert.equal(tooShort.valid, false);
  assert.match(tooShort.error, /minimal 8/i);

  const missingNumber = validatePasswordAgainstPolicy('TravelOps!Pass');
  assert.equal(missingNumber.valid, false);
  assert.match(missingNumber.error, /angka/i);

  const missingSymbol = validatePasswordAgainstPolicy('TravelOps2026');
  assert.equal(missingSymbol.valid, false);
  assert.match(missingSymbol.error, /simbol/i);

  const strong = validatePasswordAgainstPolicy('TravelOps!2026');
  assert.equal(strong.valid, true);
  assert.equal(strong.error, '');
  assert.equal(strong.checks.capitalSmall, true);
});

test('evaluatePasswordStrength respects custom workspace settings and clamps length bounds', () => {
  const custom = validatePasswordAgainstPolicy('SimpleAlphaOnly', {
    passwordMinLength: 10,
    passwordRequireNumbers: false,
    passwordRequireSymbols: false
  });
  assert.equal(custom.valid, true);

  const clampedFloor = evaluatePasswordStrength('abc123', { passwordMinLength: 2 });
  assert.equal(clampedFloor.minLength, 6);
  assert.equal(clampedFloor.length, true);

  const clampedCeil = evaluatePasswordStrength('a'.repeat(70), { passwordMinLength: 120 });
  assert.equal(clampedCeil.minLength, 64);
  assert.equal(clampedCeil.length, true);
});
