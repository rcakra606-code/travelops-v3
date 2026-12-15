import test from 'node:test';
import assert from 'node:assert/strict';
import {
  maskPublicName,
  sanitizeTrackingCode,
  createCorsOptions,
  buildCspDirectives
} from './securityHelpers.js';

test('maskPublicName masks traveler names while preserving honorifics', () => {
  assert.equal(maskPublicName('Agus Manasye'), 'Ag** Ma****');
  assert.equal(maskPublicName('Mrs. Jauw Francisca'), 'Mrs. Ja** Fr****');
  assert.equal(maskPublicName('Dr. Al X'), 'Dr. A* *');
  assert.equal(maskPublicName(''), '-');
  assert.equal(maskPublicName('-'), '-');
});

test('sanitizeTrackingCode keeps safe identifier characters and removes injection noise', () => {
  assert.equal(sanitizeTrackingCode('  DOC-DGW.2026_01 '), 'DOC-DGW.2026_01');
  assert.equal(sanitizeTrackingCode("ABC-123'; DROP TABLE"), 'ABC-123DROPTABLE');
  assert.equal(sanitizeTrackingCode('   !@#$%^&*()  '), '');
});

test('createCorsOptions blocks untrusted Railway/Vercel origins but allows matching host or localhost', () => {
  const resolver = createCorsOptions();

  const evalOrigin = (origin, host = 'travelops.example.com') =>
    new Promise((resolve) => {
      resolver({ headers: { origin, host } }, (err, opts) => {
        resolve({ err, opts });
      });
    });

  return Promise.all([
    evalOrigin(undefined).then(({ err, opts }) => {
      assert.equal(err, null);
      assert.equal(opts.origin, true);
    }),
    evalOrigin('http://localhost:5173').then(({ err, opts }) => {
      assert.equal(err, null);
      assert.equal(opts.origin, true);
    }),
    evalOrigin('https://travelops.example.com', 'travelops.example.com').then(({ err, opts }) => {
      assert.equal(err, null);
      assert.equal(opts.origin, true);
    }),
    evalOrigin('https://attacker-clone.up.railway.app', 'travelops.example.com').then(({ err }) => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /CORS/i);
    }),
    evalOrigin('https://evil.vercel.app', 'travelops.example.com').then(({ err }) => {
      assert.ok(err instanceof Error);
    })
  ]);
});

test('buildCspDirectives configures strict defaults and disables forced https upgrades', () => {
  const csp = buildCspDirectives({ supabaseUrl: 'https://demo-proj.supabase.co/rest/v1' });
  assert.equal(csp.directives.upgradeInsecureRequests, null);
  assert.deepEqual(csp.directives.objectSrc, ["'none'"]);
  assert.deepEqual(csp.directives.workerSrc, ["'self'", 'blob:']);
  assert.ok(csp.directives.connectSrc.includes('https://demo-proj.supabase.co'));
  assert.ok(csp.directives.connectSrc.includes('wss://demo-proj.supabase.co'));

  const fallback = buildCspDirectives({ supabaseUrl: 'not-a-valid-url' });
  assert.ok(fallback.directives.connectSrc.includes("'self'"));
  assert.deepEqual(fallback.directives.workerSrc, ["'self'", 'blob:']);
});
