const HONORIFIC_PREFIXES = new Set([
  'mr', 'mr.', 'mrs', 'mrs.', 'ms', 'ms.', 'miss', 'mstr', 'mstr.', 'dr', 'dr.', 'prof', 'prof.'
]);

/**
 * Masks traveler/applicant names for public unauthenticated tracking endpoints
 * (e.g. "Agus Manasye" -> "Ag*** Ma***", "Mrs. Jauw Francisca" -> "Mrs. Ja*** Fr***").
 */
export function maskPublicName(rawName) {
  const cleaned = String(rawName || '').trim();
  if (!cleaned || cleaned === '-') return '-';

  return cleaned
    .split(/\s+/)
    .map((word) => {
      if (HONORIFIC_PREFIXES.has(word.toLowerCase())) {
        return word;
      }
      if (word.length <= 1) return '*';
      if (word.length === 2) return `${word[0]}*`;
      return `${word.slice(0, 2)}${'*'.repeat(Math.min(4, word.length - 2))}`;
    })
    .join(' ');
}

/**
 * Sanitizes public tracking references to alphanumeric, dash, underscore, and dot.
 */
export function sanitizeTrackingCode(rawCode) {
  return String(rawCode || '')
    .trim()
    .replace(/[^a-zA-Z0-9_.-]/g, '');
}

/**
 * Validates CORS origins without trusting arbitrary third-party SaaS subdomains.
 * Allows configured env origins and exact same-host requests (e.g. own Railway custom/default domain).
 */
export function createCorsOptions(extraOrigins = []) {
  const envOrigins = [
    'http://localhost:5173',
    'http://localhost:3000',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:3000',
    process.env.APP_URL,
    ...(process.env.CORS_ALLOWED_ORIGINS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean),
    process.env.RAILWAY_PUBLIC_DOMAIN ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}` : '',
    ...extraOrigins
  ]
    .filter(Boolean)
    .map((o) => o.replace(/\/+$/, ''));

  const allowSet = new Set(envOrigins);

  return (req, callback) => {
    const origin = req.headers.origin;
    if (!origin) {
      return callback(null, { origin: true, credentials: true });
    }

    const normalizedOrigin = origin.replace(/\/+$/, '');
    if (allowSet.has(normalizedOrigin)) {
      return callback(null, { origin: true, credentials: true });
    }

    try {
      const originHost = new URL(normalizedOrigin).host;
      const reqHost = req.headers['x-forwarded-host'] || req.headers.host;
      if (reqHost && originHost && originHost.toLowerCase() === String(reqHost).split(',')[0].trim().toLowerCase()) {
        return callback(null, { origin: true, credentials: true });
      }
    } catch {
      // Invalid Origin URL falls through to rejection
    }

    return callback(new Error('Blocked by CORS policy'));
  };
}

/**
 * Builds hardened Content-Security-Policy directives compatible with React, Supabase, Sentry, Fonts, and Map GeoJSON.
 */
export function buildCspDirectives({ supabaseUrl = '' } = {}) {
  const connectSources = [
    "'self'",
    'https://*.supabase.co',
    'wss://*.supabase.co',
    'https://*.ingest.sentry.io',
    'https://*.ingest.us.sentry.io',
    'https://*.sentry.io',
    'https://unpkg.com'
  ];

  if (supabaseUrl) {
    try {
      const parsed = new URL(supabaseUrl);
      connectSources.push(parsed.origin);
      connectSources.push(parsed.origin.replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:'));
    } catch {
      // ignore invalid URL
    }
  }

  return {
    useDefaults: true,
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'data:', 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      connectSrc: [...new Set(connectSources)],
      workerSrc: ["'self'", 'blob:'],
      frameSrc: ["'self'", 'blob:', 'data:'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'"],
      upgradeInsecureRequests: null
    }
  };
}
