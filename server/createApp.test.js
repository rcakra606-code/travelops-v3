import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from './createApp.js';

function createMockSupabaseAdmin({
  tokens = {},
  tables = {}
} = {}) {
  const calls = {
    signOut: [],
    upserts: [],
    updates: [],
    deletes: []
  };

  function makeQuery(tableName) {
    let rows = Array.isArray(tables[tableName]) ? tables[tableName].map((r) => ({ ...r })) : [];
    const eqFilters = [];
    const neqFilters = [];
    let pendingOp = 'select';
    let pendingPayload = null;

    const applyFilters = () =>
      rows.filter((row) => {
        for (const [col, val] of eqFilters) {
          if (row[col] !== val) return false;
        }
        for (const [col, val] of neqFilters) {
          if (row[col] === val) return false;
        }
        return true;
      });

    const chain = {
      select() {
        return chain;
      },
      eq(col, val) {
        eqFilters.push([col, val]);
        return chain;
      },
      neq(col, val) {
        neqFilters.push([col, val]);
        return chain;
      },
      or(expr) {
        const eqPairs = [];
        for (const part of String(expr || '').split(',')) {
          const idx = part.lastIndexOf('.eq.');
          if (idx > 0) {
            const fieldPath = part.slice(0, idx).replace(/->>/g, '.');
            const val = part.slice(idx + 4);
            eqPairs.push([fieldPath, val]);
          }
        }
        rows = rows.filter((r) =>
          eqPairs.some(([path, val]) => {
            const parts = path.split('.');
            let cur = r;
            for (const p of parts) cur = cur?.[p];
            return String(cur ?? '') === val;
          })
        );
        return chain;
      },
      limit(n) {
        rows = rows.slice(0, n);
        return chain;
      },
      async maybeSingle() {
        const filtered = applyFilters();
        return { data: filtered[0] || null, error: null };
      },
      async single() {
        const filtered = applyFilters();
        if (!filtered[0]) {
          return { data: null, error: { message: 'Not found' } };
        }
        return { data: filtered[0], error: null };
      },
      async upsert(payload) {
        pendingOp = 'upsert';
        pendingPayload = payload;
        calls.upserts.push({ tableName, payload });
        const list = tables[tableName] || (tables[tableName] = []);
        const idx = list.findIndex((r) => r.id === payload.id);
        if (idx >= 0) list[idx] = { ...list[idx], ...payload };
        else list.push({ ...payload });
        return { data: payload, error: null };
      },
      update(payload) {
        pendingOp = 'update';
        pendingPayload = payload;
        return chain;
      },
      delete() {
        pendingOp = 'delete';
        return chain;
      },
      then(resolve, reject) {
        if (pendingOp === 'update') {
          calls.updates.push({ tableName, payload: pendingPayload, eqFilters });
          return Promise.resolve({ data: null, error: null }).then(resolve, reject);
        }
        if (pendingOp === 'delete') {
          calls.deletes.push({ tableName, eqFilters, neqFilters });
          return Promise.resolve({ data: null, error: null }).then(resolve, reject);
        }
        return Promise.resolve({ data: applyFilters(), error: null }).then(resolve, reject);
      }
    };

    return chain;
  }

  const supabaseAdmin = {
    calls,
    auth: {
      async getUser(token) {
        const entry = tokens[token];
        if (!entry) return { data: { user: null }, error: { message: 'Invalid token' } };
        return { data: { user: { id: entry.id, email: entry.email } }, error: null };
      },
      admin: {
        async signOut(token, scope) {
          calls.signOut.push({ token, scope });
          return { error: null };
        }
      }
    },
    from(tableName) {
      return makeQuery(tableName);
    }
  };

  return supabaseAdmin;
}

async function startTestServer(app, t) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const addr = server.address();
  return `http://127.0.0.1:${addr.port}`;
}

test('GET /api/health returns service status and hardened security headers, while blocking scanner paths', async (t) => {
  const app = createApp({
    supabaseAdminOverride: null,
    aiClientOverride: null,
    enableStatic: false,
    enableSentry: false
  });
  const baseUrl = await startTestServer(app, t);

  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  assert.equal(healthRes.headers.get('x-powered-by'), null);
  assert.ok(healthRes.headers.get('content-security-policy'));
  assert.equal(healthRes.headers.get('cache-control'), 'no-store');
  const healthJson = await healthRes.json();
  assert.equal(healthJson.status, 'ok');
  assert.equal(healthJson.service, 'travelops-v4');

  const phpProbe = await fetch(`${baseUrl}/wp-login.php`);
  assert.equal(phpProbe.status, 404);

  const mapProbe = await fetch(`${baseUrl}/assets/main.js.map`);
  assert.equal(mapProbe.status, 404);
});

test('CORS rejects untrusted wildcard SaaS origins and permits localhost allowlist', async (t) => {
  const app = createApp({
    supabaseAdminOverride: null,
    aiClientOverride: null,
    enableStatic: false,
    enableSentry: false
  });
  const baseUrl = await startTestServer(app, t);

  const blocked = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'https://evil-tenant.up.railway.app' }
  });
  assert.equal(blocked.status, 500);
  const blockedJson = await blocked.json();
  assert.match(blockedJson.error, /CORS/i);

  const allowed = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: 'http://localhost:5173' }
  });
  assert.equal(allowed.status, 200);
  assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://localhost:5173');
});

test('Admin email-settings endpoints enforce Admin auth and never leak plaintext SMTP passwords', async (t) => {
  const mockSupabase = createMockSupabaseAdmin({
    tokens: {
      'staff-token': { id: 'u-staff', email: 'staff@travelops.local' },
      'admin-token': { id: 'u-admin', email: 'admin@travelops.local' }
    },
    tables: {
      travelops_users: [
        { id: 'u-staff', email: 'staff@travelops.local', role: 'Staff', status: 'Active' },
        { id: 'u-admin', email: 'admin@travelops.local', role: 'Admin', status: 'Active' }
      ],
      travelops_email_secrets: [
        {
          id: 'smtp',
          smtp_host: 'smtp.gmail.com',
          smtp_port: 587,
          smtp_user: 'ops@travelops.local',
          smtp_pass: 'super-secret-app-password',
          smtp_sender_name: 'TravelOps Ops'
        }
      ],
      travelops_settings: []
    }
  });

  const app = createApp({
    supabaseAdminOverride: mockSupabase,
    aiClientOverride: null,
    enableStatic: false,
    enableSentry: false
  });
  const baseUrl = await startTestServer(app, t);

  const unauthRes = await fetch(`${baseUrl}/api/admin/email-settings`);
  assert.equal(unauthRes.status, 401);

  const staffRes = await fetch(`${baseUrl}/api/admin/email-settings`, {
    headers: { Authorization: 'Bearer staff-token' }
  });
  assert.equal(staffRes.status, 403);

  const adminGetRes = await fetch(`${baseUrl}/api/admin/email-settings`, {
    headers: { Authorization: 'Bearer admin-token' }
  });
  assert.equal(adminGetRes.status, 200);
  const adminGetJson = await adminGetRes.json();
  assert.equal(adminGetJson.success, true);
  assert.equal(adminGetJson.data.hasSmtpPass, true);
  assert.equal(adminGetJson.data.pass, undefined);
  assert.equal(adminGetJson.data.smtpPass, undefined);
  assert.equal(JSON.stringify(adminGetJson).includes('super-secret-app-password'), false);

  const adminPutRes = await fetch(`${baseUrl}/api/admin/email-settings`, {
    method: 'PUT',
    headers: {
      Authorization: 'Bearer admin-token',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      host: 'smtp.sendgrid.net',
      port: 587,
      user: 'apikey',
      pass: 'new-smtp-secret-value',
      senderName: 'Dwidayatour Alerts'
    })
  });
  assert.equal(adminPutRes.status, 200);
  const adminPutJson = await adminPutRes.json();
  assert.equal(adminPutJson.data.host, 'smtp.sendgrid.net');
  assert.equal(adminPutJson.data.hasSmtpPass, true);
  assert.equal(JSON.stringify(adminPutJson).includes('new-smtp-secret-value'), false);
  assert.equal(mockSupabase.calls.upserts[0].tableName, 'travelops_email_secrets');
  assert.equal(mockSupabase.calls.upserts[0].payload.smtp_pass, 'new-smtp-secret-value');
});

test('POST /api/auth/revoke-other-sessions delegates global others signout to Supabase Admin and prunes sessions', async (t) => {
  const mockSupabase = createMockSupabaseAdmin({
    tokens: {
      'user-jwt-123': { id: 'u-1', email: 'consultant@travelops.local' }
    }
  });

  const app = createApp({
    supabaseAdminOverride: mockSupabase,
    aiClientOverride: null,
    enableStatic: false,
    enableSentry: false
  });
  const baseUrl = await startTestServer(app, t);

  const unauth = await fetch(`${baseUrl}/api/auth/revoke-other-sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentSessionId: 'sess-current' })
  });
  assert.equal(unauth.status, 401);

  const okRes = await fetch(`${baseUrl}/api/auth/revoke-other-sessions`, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer user-jwt-123',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ currentSessionId: 'sess-current' })
  });
  assert.equal(okRes.status, 200);
  assert.deepEqual(mockSupabase.calls.signOut, [{ token: 'user-jwt-123', scope: 'others' }]);
  assert.equal(mockSupabase.calls.deletes[0].tableName, 'user_sessions');
  assert.deepEqual(mockSupabase.calls.deletes[0].neqFilters, [['id', 'sess-current']]);
});

test('GET /api/public/track/:code validates input, masks PII traveler names, and handles 404', async (t) => {
  const mockSupabase = createMockSupabaseAdmin({
    tables: {
      travelops_documents: [
        {
          id: 'doc-1',
          booking_code: 'DOC-TEST-001',
          doc_type: 'Tourist Visa',
          guest_name: 'Agus Manasye',
          applicants: [{ fullName: 'Mrs. Jauw Francisca', category: 'Adult' }],
          country: 'Japan',
          process_type: 'Normal',
          shipping_status: 'Processing'
        }
      ],
      travelops_tours: [],
      travelops_hotels: [],
      travelops_cruises: []
    }
  });

  const app = createApp({
    supabaseAdminOverride: mockSupabase,
    aiClientOverride: null,
    enableStatic: false,
    enableSentry: false
  });
  const baseUrl = await startTestServer(app, t);

  const invalidRes = await fetch(`${baseUrl}/api/public/track/${encodeURIComponent('!!!')}`);
  assert.equal(invalidRes.status, 400);

  const foundRes = await fetch(`${baseUrl}/api/public/track/DOC-TEST-001`);
  assert.equal(foundRes.status, 200);
  const foundJson = await foundRes.json();
  assert.equal(foundJson.success, true);
  assert.equal(foundJson.data.type, 'document');
  assert.equal(foundJson.data.guestName, 'Ag** Ma****');
  assert.equal(foundJson.data.applicants[0].fullName, 'Mrs. Ja** Fr****');
  assert.equal(JSON.stringify(foundJson).includes('Agus Manasye'), false);
  assert.equal(JSON.stringify(foundJson).includes('Jauw Francisca'), false);

  const missingRes = await fetch(`${baseUrl}/api/public/track/NOT-EXIST-999`);
  assert.equal(missingRes.status, 404);
});
