import express from 'express';
import * as Sentry from '@sentry/node';
import compression from 'compression';
import cors from 'cors';
import fs from 'fs';
import helmet from 'helmet';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';
import { logger, httpLogger } from './logger.js';
import { cacheGet, cacheSet, createRateLimitStore, getCacheStatus } from './cache.js';
import { dispatchTransactionalEmail, getMailerStatus } from './mailer.js';
import { backfillKnowledgeEmbeddings } from './rag.js';
import { runServerDailyReminders } from './dailyReminderRunner.js';
import { runScheduledCruiseRefresh } from './cruiseFreshnessRunner.js';
import { mountAiRoutes } from './aiRouteHandlers.js';
import {
  getPublicEmailSettings,
  saveAdminEmailSettings,
  resolveEffectiveSmtpConfig
} from './emailSettings.js';
import {
  maskPublicName,
  sanitizeTrackingCode,
  createCorsOptions,
  buildCspDirectives
} from './securityHelpers.js';
import {
  createUserSchema,
  resetPasswordSchema,
  updateUserSchema,
  sendEmailSchema,
  updateEmailSettingsSchema,
  revokeOtherSessionsSchema,
  validateBody
} from '../src/schemas/apiSchemas.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function buildDefaultSupabaseAdmin() {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (supabaseUrl && supabaseServiceKey) {
    return createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });
  }
  return null;
}

export function createApp({
  supabaseAdminOverride = undefined,
  aiClientOverride = undefined,
  enableStatic = true,
  enableSentry = process.env.NODE_ENV !== 'test'
} = {}) {
  const supabaseAdmin =
    supabaseAdminOverride !== undefined ? supabaseAdminOverride : buildDefaultSupabaseAdmin();

  let aiClient = aiClientOverride !== undefined ? aiClientOverride : null;
  const getAiClient = () => {
    if (aiClient) return aiClient;
    const key = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
    if (key) {
      aiClient = new GoogleGenAI({ apiKey: key });
    }
    return aiClient;
  };
  aiClient = getAiClient();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  if (process.env.NODE_ENV !== 'test') {
    app.use(httpLogger);
  }

  app.use(
    compression({
      threshold: 1024,
      filter: (req, res) => {
        if (req.headers['x-no-compression']) return false;
        return compression.filter(req, res);
      }
    })
  );

  app.use(
    helmet({
      contentSecurityPolicy: buildCspDirectives({ supabaseUrl: process.env.VITE_SUPABASE_URL || '' }),
      crossOriginEmbedderPolicy: false
    })
  );

  // Block vulnerability scanner probes, source maps, and PHP probe requests
  app.use((req, res, next) => {
    const url = req.originalUrl.toLowerCase();
    if (
      url.endsWith('.php') ||
      url.includes('.php?') ||
      url.endsWith('.map') ||
      url.includes('.map?') ||
      url.includes('/.env') ||
      url.includes('/.git') ||
      url.includes('/wp-') ||
      url.includes('phpmyadmin') ||
      url.includes('/cgi-bin/')
    ) {
      return res.status(404).send('Not Found');
    }
    return next();
  });

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 150,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    store: createRateLimitStore('api'),
    message: { success: false, message: 'Too many requests from this IP, please try again after 15 minutes.' }
  });

  const emailLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 15,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    store: createRateLimitStore('email'),
    message: { success: false, message: 'Email sending limit reached. Please try again in an hour.' }
  });

  const aiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 45,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => (req.authUser?.id ? `ai-uid:${req.authUser.id}` : ipKeyGenerator(req.ip)),
    store: createRateLimitStore('ai'),
    message: {
      success: false,
      message: 'Batas pemakaian AI (45x per 15 menit) tercapai. Silakan tunggu sebentar sebelum mencoba lagi.'
    }
  });

  const publicTrackLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    store: createRateLimitStore('public-track'),
    message: {
      success: false,
      error: 'Too many tracking requests. Please wait a few minutes and try again.'
    }
  });

  app.use(cors(createCorsOptions()));
  app.use('/api/', limiter);
  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  const requireAuth = async (req, res, next) => {
    if (!supabaseAdmin) {
      return res.status(500).json({ success: false, error: 'SUPABASE_SERVICE_ROLE_KEY is not configured on the server.' });
    }
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Missing or invalid authorization token.' });
    }
    const token = authHeader.split(' ')[1];
    try {
      const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
      if (authError || !user) {
        return res.status(401).json({ success: false, error: 'Unauthorized: Invalid or expired session token.' });
      }
      req.authUser = user;
      req.accessToken = token;
      return next();
    } catch {
      return res.status(401).json({ success: false, error: 'Unauthorized: Session verification failed.' });
    }
  };

  const requireAdmin = async (req, res, next) => {
    if (!supabaseAdmin) {
      return res.status(500).json({ success: false, error: 'SUPABASE_SERVICE_ROLE_KEY is not configured on the server.' });
    }
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, error: 'Unauthorized: Missing or invalid authorization token.' });
    }
    const token = authHeader.split(' ')[1];
    try {
      const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);
      if (authError || !user) {
        return res.status(401).json({ success: false, error: 'Unauthorized: Invalid or expired session token.' });
      }
      const { data: profile, error: profileError } = await supabaseAdmin
        .from('travelops_users')
        .select('id, role, status, email')
        .eq('id', user.id)
        .single();

      if (profileError || !profile) {
        return res.status(403).json({ success: false, error: 'Forbidden: User profile not found.' });
      }
      if (profile.status !== 'Active') {
        return res.status(403).json({ success: false, error: 'Forbidden: User account is inactive or locked.' });
      }
      if (profile.role !== 'Admin') {
        return res.status(403).json({ success: false, error: 'Forbidden: Administrative privileges required.' });
      }

      req.authUser = user;
      req.accessToken = token;
      req.currentUser = profile;
      return next();
    } catch (err) {
      logger.error({ err: err?.message }, 'requireAdmin error');
      return res.status(401).json({ success: false, error: 'Unauthorized: Admin authorization failed.' });
    }
  };

  const requireCronOrAdmin = (req, res, next) => {
    const cronSecret = process.env.CRON_SECRET;
    const incomingSecret = req.headers['x-cron-secret'];
    if (cronSecret && incomingSecret && incomingSecret === cronSecret) {
      return next();
    }
    return requireAdmin(req, res, next);
  };

  // Health & readiness
  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      status: 'ok',
      service: 'travelops-v4',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      integrations: {
        supabaseAdmin: Boolean(supabaseAdmin),
        geminiAi: Boolean(getAiClient()),
        cache: getCacheStatus(),
        mailer: getMailerStatus()
      }
    });
  });

  app.get('/api/client-info', (req, res) => {
    let ip = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || req.ip;
    if (ip && String(ip).includes(',')) {
      ip = String(ip).split(',')[0].trim();
    }
    res.json({ ip: ip || 'Unknown' });
  });

  // Server-backed session revocation for all other active sessions
  app.post('/api/auth/revoke-other-sessions', requireAuth, validateBody(revokeOtherSessionsSchema), async (req, res) => {
    try {
      const { currentSessionId } = req.body || {};
      const { error: signOutError } = await supabaseAdmin.auth.admin.signOut(req.accessToken, 'others');
      if (signOutError) {
        throw signOutError;
      }

      let dbQuery = supabaseAdmin.from('user_sessions').delete().eq('user_id', req.authUser.id);
      if (currentSessionId) {
        dbQuery = dbQuery.neq('id', currentSessionId);
      }
      const { error: dbErr } = await dbQuery;
      if (dbErr) {
        logger.warn({ err: dbErr.message, userId: req.authUser.id }, 'Failed pruning user_sessions rows');
      }

      return res.status(200).json({
        success: true,
        message: 'All other active sessions have been revoked.'
      });
    } catch (error) {
      logger.error({ err: error?.message, userId: req.authUser?.id }, 'Revoke other sessions failed');
      return res.status(500).json({
        success: false,
        error: error?.message || 'Failed to revoke other active sessions.'
      });
    }
  });

  // Admin email configuration (masks password; persists secret in server-only travelops_email_secrets)
  app.get('/api/admin/email-settings', requireAdmin, async (_req, res) => {
    try {
      res.setHeader('Cache-Control', 'no-store');
      const data = await getPublicEmailSettings({ supabaseAdmin });
      return res.status(200).json({ success: true, data });
    } catch (error) {
      logger.error({ err: error?.message }, 'Failed loading admin email settings');
      return res.status(500).json({ success: false, error: 'Failed to load email configuration.' });
    }
  });

  app.put('/api/admin/email-settings', requireAdmin, validateBody(updateEmailSettingsSchema), async (req, res) => {
    try {
      const { host, port, user, pass, senderName, clearPass } = req.body;
      const updated = await saveAdminEmailSettings({
        supabaseAdmin,
        host,
        port,
        user,
        pass,
        senderName,
        clearPass,
        updatedBy: req.currentUser?.email || req.authUser?.email || 'Admin'
      });
      return res.status(200).json({ success: true, data: updated });
    } catch (error) {
      logger.error({ err: error?.message }, 'Failed saving admin email settings');
      return res.status(500).json({ success: false, error: error?.message || 'Failed to save email settings.' });
    }
  });

  // Admin User Management
  app.post('/api/admin/users', requireAdmin, validateBody(createUserSchema), async (req, res) => {
    const { email, password, name, role, status, mustChangePassword } = req.body;
    try {
      const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true
      });
      if (authError) throw authError;

      const userId = authData.user.id;
      const { data: profileData, error: profileError } = await supabaseAdmin
        .from('travelops_users')
        .insert([{
          id: userId,
          email,
          name,
          role,
          status,
          must_change_password: mustChangePassword ?? true
        }])
        .select()
        .single();
      if (profileError) throw profileError;

      return res.status(200).json({ success: true, user: profileData });
    } catch (error) {
      logger.error({ err: error?.message }, 'Error creating user');
      return res.status(400).json({ success: false, error: error.message });
    }
  });

  app.put('/api/admin/users/:id/password', requireAdmin, validateBody(resetPasswordSchema), async (req, res) => {
    const { id } = req.params;
    const { newPassword } = req.body;
    try {
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(id, { password: newPassword });
      if (authError) throw authError;

      const { error: profileError } = await supabaseAdmin
        .from('travelops_users')
        .update({ must_change_password: true, is_locked: false })
        .eq('id', id);
      if (profileError) throw profileError;

      return res.status(200).json({ success: true, message: 'Password reset successfully' });
    } catch (error) {
      logger.error({ err: error?.message }, 'Error resetting password');
      return res.status(400).json({ success: false, error: error.message });
    }
  });

  app.put('/api/admin/users/:id', requireAdmin, validateBody(updateUserSchema), async (req, res) => {
    const { id } = req.params;
    const { name, email, role, status, is_locked, isLocked, must_change_password, mustChangePassword } = req.body;
    try {
      const dbUpdates = {};
      if (name !== undefined) dbUpdates.name = name;
      if (role !== undefined) dbUpdates.role = role;
      if (status !== undefined) dbUpdates.status = status;
      if (is_locked !== undefined) dbUpdates.is_locked = is_locked;
      if (isLocked !== undefined) dbUpdates.is_locked = isLocked;
      if (must_change_password !== undefined) dbUpdates.must_change_password = must_change_password;
      if (mustChangePassword !== undefined) dbUpdates.must_change_password = mustChangePassword;

      if (email) {
        dbUpdates.email = email;
        try {
          await supabaseAdmin.auth.admin.updateUserById(id, { email });
        } catch (authErr) {
          logger.warn({ err: authErr.message }, 'Supabase Auth email update notice');
        }
      }

      if (Object.keys(dbUpdates).length === 0) {
        return res.status(400).json({ success: false, error: 'No valid update fields provided.' });
      }

      const { data: updatedUser, error: updateError } = await supabaseAdmin
        .from('travelops_users')
        .update(dbUpdates)
        .eq('id', id)
        .select()
        .single();
      if (updateError) throw updateError;

      return res.status(200).json({ success: true, user: updatedUser });
    } catch (error) {
      logger.error({ err: error?.message }, 'Error updating user profile');
      return res.status(400).json({ success: false, error: error.message });
    }
  });

  app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
    const { id } = req.params;
    try {
      const { error: authError } = await supabaseAdmin.auth.admin.deleteUser(id);
      if (authError && !authError.message.includes('User not found')) {
        throw authError;
      }
      const { error: profileError } = await supabaseAdmin
        .from('travelops_users')
        .delete()
        .eq('id', id);
      if (profileError) throw profileError;

      return res.status(200).json({ success: true, message: 'User deleted successfully' });
    } catch (error) {
      logger.error({ err: error?.message }, 'Error deleting user');
      return res.status(400).json({ success: false, error: error.message });
    }
  });

  // Public client tracking endpoint (rate-limited, masked PII, server-admin lookup)
  app.get('/api/public/track/:code', publicTrackLimiter, async (req, res) => {
    const sanitizedCode = sanitizeTrackingCode(req.params.code);
    if (!sanitizedCode) {
      return res.status(400).json({ success: false, error: 'Invalid tracking code format' });
    }

    if (!supabaseAdmin) {
      return res.status(503).json({ success: false, error: 'Tracking service temporarily unavailable' });
    }

    try {
      const cacheKey = `track:v2:${sanitizedCode.toLowerCase()}`;
      const cachedRecord = await cacheGet(cacheKey);
      if (cachedRecord) {
        res.setHeader('X-Cache', 'HIT');
        return res.status(200).json({ success: true, data: cachedRecord });
      }
      res.setHeader('X-Cache', 'MISS');

      const { data: docs } = await supabaseAdmin
        .from('travelops_documents')
        .select('*')
        .or(`booking_code.eq.${sanitizedCode},invoice_number.eq.${sanitizedCode},shipping_resi.eq.${sanitizedCode},id.eq.${sanitizedCode}`)
        .limit(1);

      if (docs && docs.length > 0) {
        const d = docs[0];
        const safeApplicants = Array.isArray(d.applicants)
          ? d.applicants
              .map((a) => ({
                fullName: maskPublicName(a?.fullName),
                category: String(a?.category || 'Adult').trim()
              }))
              .filter((a) => a.fullName && a.fullName !== '-')
          : [];
        const payload = {
          type: 'document',
          id: d.id,
          docType: d.doc_type || 'Visa / Passport',
          guestName: maskPublicName(d.guest_name),
          applicants: safeApplicants,
          applicantCount: safeApplicants.length || 1,
          country: d.country,
          processType: d.process_type || 'Normal',
          receiveDate: d.receive_date,
          estimatedDone: d.estimated_done,
          sendDate: d.send_date,
          bookingCode: d.booking_code,
          invoiceNumber: d.invoice_number,
          shippingStatus: d.shipping_status || 'Processing',
          shippingMethod: d.shipping_method,
          shippingCourier: d.shipping_courier,
          shippingResi: d.shipping_resi,
          shippingNotes: d.shipping_notes,
          receivedStatus: d.received_status,
          appointmentDate: d.appointment_date,
          appointmentTime: d.appointment_time,
          appointmentLocation: d.appointment_location
        };
        await cacheSet(cacheKey, payload, 45);
        return res.status(200).json({ success: true, data: payload });
      }

      const { data: tours } = await supabaseAdmin
        .from('travelops_tours')
        .select('*')
        .or(`id.eq.${sanitizedCode},internals->>bookingCode.eq.${sanitizedCode},internals->>tourCode.eq.${sanitizedCode}`)
        .limit(1);

      if (tours && tours.length > 0) {
        const t = tours[0];
        const payload = {
          type: 'tour',
          id: t.id,
          tourCode: t.internals?.tourCode || t.id,
          bookingCode: t.internals?.bookingCode || t.id,
          country: t.country,
          category: t.category,
          departureDate: t.departure_date,
          returnDate: t.return_date,
          paxCount: t.internals?.paxCount || 1,
          status: t.status,
          paxList: (t.pax_info || []).map((p) => ({
            name: maskPublicName(p.name || [p.firstName, p.lastName].filter(Boolean).join(' ')),
            title: p.title
          }))
        };
        await cacheSet(cacheKey, payload, 45);
        return res.status(200).json({ success: true, data: payload });
      }

      const { data: hotels } = await supabaseAdmin
        .from('travelops_hotels')
        .select('*')
        .or(`confirmation_number.eq.${sanitizedCode},id.eq.${sanitizedCode}`)
        .limit(1);

      if (hotels && hotels.length > 0) {
        const h = hotels[0];
        const payload = {
          type: 'hotel',
          id: h.id,
          hotelName: h.hotel_name,
          region: h.region,
          checkIn: h.check_in,
          checkOut: h.check_out,
          roomType: h.room_type,
          confirmationNumber: h.confirmation_number,
          status: h.status
        };
        await cacheSet(cacheKey, payload, 45);
        return res.status(200).json({ success: true, data: payload });
      }

      const { data: cruises } = await supabaseAdmin
        .from('travelops_cruises')
        .select('*')
        .or(`booking_ref.eq.${sanitizedCode},id.eq.${sanitizedCode}`)
        .limit(1);

      if (cruises && cruises.length > 0) {
        const c = cruises[0];
        const payload = {
          type: 'cruise',
          id: c.id,
          shipName: c.ship_name,
          cruiseBrand: c.cruise_brand,
          bookingRef: c.booking_ref,
          sailingStart: c.sailing_start,
          sailingEnd: c.sailing_end,
          route: c.route,
          status: c.status
        };
        await cacheSet(cacheKey, payload, 45);
        return res.status(200).json({ success: true, data: payload });
      }

      return res.status(404).json({
        success: false,
        error: `No records found for tracking reference "${sanitizedCode}"`
      });
    } catch (error) {
      logger.error({ err: error?.message }, 'Error in public tracking endpoint');
      return res.status(500).json({ success: false, error: 'Internal server error while searching records' });
    }
  });

  // Mount unified Gemini & CRUD AI endpoints
  mountAiRoutes(app, {
    requireAuth,
    aiLimiter,
    getAiClient,
    getSupabaseAdmin: () => supabaseAdmin
  });

  // Transactional email dispatch (server resolves stored SMTP secrets; only Admins may supply an unsaved test override)
  app.post('/api/send-email', requireAuth, emailLimiter, validateBody(sendEmailSchema), async (req, res) => {
    const { to, subject, text, html, smtpConfig, category } = req.body;
    try {
      let overrideConfig = undefined;
      if (smtpConfig && (smtpConfig.pass || smtpConfig.host || smtpConfig.user)) {
        const { data: profile } = await supabaseAdmin
          .from('travelops_users')
          .select('role, status')
          .eq('id', req.authUser.id)
          .maybeSingle();

        const isCallerAdmin = profile?.role === 'Admin' && profile?.status === 'Active';
        if (isCallerAdmin) {
          overrideConfig = smtpConfig;
        }
      }

      const effectiveSmtp = await resolveEffectiveSmtpConfig({
        supabaseAdmin,
        overrideConfig
      });

      const result = await dispatchTransactionalEmail({
        to,
        subject,
        text,
        html,
        smtpConfig: effectiveSmtp.user && effectiveSmtp.pass ? effectiveSmtp : { senderName: effectiveSmtp.senderName },
        category,
        supabaseAdmin
      });
      return res.status(200).json(result);
    } catch (error) {
      const statusCode = Number(error?.statusCode || 500);
      logger.error({ err: error.message, to, category }, 'Failed to dispatch transactional email');
      return res.status(statusCode).json({
        success: false,
        error: error.message || 'Failed to dispatch email.'
      });
    }
  });

  app.post('/api/cron/daily-reminders', requireCronOrAdmin, async (req, res) => {
    try {
      const overrideRecipient = req.body?.recipient || '';
      const summary = await runServerDailyReminders({ supabaseAdmin, overrideRecipient });
      return res.status(200).json(summary);
    } catch (error) {
      logger.error({ err: error.message }, 'Server daily reminders cron failed');
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post('/api/cron/cruise-guide-refresh', requireCronOrAdmin, async (req, res) => {
    try {
      const client = getAiClient();
      if (!client) {
        return res.status(500).json({ success: false, error: 'GEMINI_API_KEY is not configured.' });
      }
      const { staleDays = 14, forceAll = false, autoApply = false, maxBrands = 10 } = req.body || {};
      const summary = await runScheduledCruiseRefresh({
        supabaseAdmin,
        aiClient: client,
        runWithModelFallback: async (fn) => {
          const { runWithModelFallback } = await import('./aiRouteHandlers.js');
          return runWithModelFallback(fn);
        },
        staleDays,
        forceAll: Boolean(forceAll),
        autoApply: Boolean(autoApply),
        maxBrands
      });
      return res.status(200).json(summary);
    } catch (error) {
      logger.error({ err: error.message }, 'Scheduled cruise guide freshness refresh failed');
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post('/api/admin/knowledge/backfill-embeddings', requireAdmin, async (req, res) => {
    try {
      const client = getAiClient();
      if (!client) {
        return res.status(500).json({ success: false, error: 'GEMINI_API_KEY is not configured.' });
      }
      const limitPerTable = Math.min(100, Math.max(1, Number(req.body?.limitPerTable) || 50));
      const summary = await backfillKnowledgeEmbeddings({
        supabaseAdmin,
        aiClient: client,
        limitPerTable
      });
      return res.status(200).json({ success: true, summary });
    } catch (error) {
      logger.error({ err: error.message }, 'Knowledge Base embedding backfill failed');
      return res.status(500).json({ success: false, error: error.message });
    }
  });

  if (enableStatic) {
    const distDir = path.join(ROOT_DIR, 'dist');
    const STATIC_MIME_TYPES = {
      '.js': 'application/javascript; charset=utf-8',
      '.mjs': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.svg': 'image/svg+xml',
      '.json': 'application/json; charset=utf-8',
      '.wasm': 'application/wasm'
    };

    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      if (req.path.startsWith('/api/') || req.path.endsWith('.map')) return next();

      const ext = path.extname(req.path).toLowerCase();
      const contentType = STATIC_MIME_TYPES[ext];
      if (!contentType) return next();

      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      const relativePath = req.path.replace(/^\/+/, '');
      const resolvedBase = path.resolve(distDir, relativePath);
      if (!resolvedBase.startsWith(distDir)) return next();

      const tryServeEncoded = (suffix, encoding) => {
        const encodedPath = `${resolvedBase}${suffix}`;
        if (!fs.existsSync(encodedPath)) return false;
        req.url = `${req.path}${suffix}`;
        res.setHeader('Content-Encoding', encoding);
        res.setHeader('Content-Type', contentType);
        res.setHeader('Vary', 'Accept-Encoding');
        return true;
      };

      if (acceptEncoding.includes('br') && tryServeEncoded('.br', 'br')) {
        return next();
      }
      if (acceptEncoding.includes('gzip') && tryServeEncoded('.gz', 'gzip')) {
        return next();
      }
      return next();
    });

    app.use(
      express.static(distDir, {
        etag: true,
        lastModified: true,
        setHeaders: (res, filePath) => {
          const normalized = filePath.replace(/\\/g, '/');
          if (normalized.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (
            normalized.endsWith('/index.html') ||
            normalized.endsWith('/sw.js') ||
            normalized.endsWith('/registerSW.js') ||
            normalized.endsWith('/manifest.json') ||
            normalized.endsWith('/sw.js.br') ||
            normalized.endsWith('/sw.js.gz')
          ) {
            res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=3600');
          }
        }
      })
    );

    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      const indexFile = path.join(distDir, 'index.html');
      if (!fs.existsSync(indexFile)) {
        return res.status(404).json({ success: false, error: 'Frontend build not found' });
      }
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      return res.sendFile(indexFile);
    });
  }

  if (enableSentry) {
    Sentry.setupExpressErrorHandler(app);
  }

  app.use((err, req, res, _next) => {
    const status = Number(err?.status || err?.statusCode || 500);
    if (res.headersSent) return;
    logger.error({ err: err?.message, status, path: req.originalUrl }, 'Unhandled Express error');
    res.status(status).json({
      success: false,
      error: process.env.NODE_ENV === 'production' ? 'Internal Server Error' : err?.message || 'Internal Server Error',
      sentryEventId: res.sentry || undefined
    });
  });

  return app;
}
