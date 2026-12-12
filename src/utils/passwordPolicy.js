/**
 * Shared password policy evaluation and validation synced with Workspace Settings.
 */

export function evaluatePasswordStrength(password, policy = {}) {
  const pwd = String(password || '');
  const minLength = Math.min(64, Math.max(6, Number(policy?.passwordMinLength) || 8));
  const requireNumbers = policy?.passwordRequireNumbers ?? true;
  const requireSymbols = policy?.passwordRequireSymbols ?? true;

  return {
    minLength,
    requireNumbers,
    requireSymbols,
    length: pwd.length >= minLength,
    capitalSmall: /[a-z]/.test(pwd) && /[A-Z]/.test(pwd),
    number: !requireNumbers || /[0-9]/.test(pwd),
    symbol: !requireSymbols || /[^a-zA-Z0-9]/.test(pwd),
    hasNumberChar: /[0-9]/.test(pwd),
    hasSymbolChar: /[^a-zA-Z0-9]/.test(pwd)
  };
}

export function validatePasswordAgainstPolicy(password, policy = {}) {
  const checks = evaluatePasswordStrength(password, policy);

  if (!checks.length) {
    return {
      valid: false,
      error: `Password minimal ${checks.minLength} karakter.`,
      checks
    };
  }
  if (!checks.number) {
    return {
      valid: false,
      error: 'Password harus mengandung minimal 1 angka (0-9).',
      checks
    };
  }
  if (!checks.symbol) {
    return {
      valid: false,
      error: 'Password harus mengandung minimal 1 simbol/karakter spesial (contoh: !@#$%).',
      checks
    };
  }

  return {
    valid: true,
    error: '',
    checks
  };
}
