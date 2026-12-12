import { getMailerStatus } from './mailer.js';
import { logger } from './logger.js';

const DEFAULT_SMTP_HOST = 'smtp.gmail.com';
const DEFAULT_SMTP_PORT = 587;
const DEFAULT_SMTP_SENDER = 'TravelOps System';

async function readSecretRow(supabaseAdmin) {
  if (!supabaseAdmin) return null;
  try {
    const { data, error } = await supabaseAdmin
      .from('travelops_email_secrets')
      .select('smtp_host, smtp_port, smtp_user, smtp_pass, smtp_sender_name, updated_at, updated_by')
      .eq('id', 'smtp')
      .maybeSingle();

    if (!error && data) {
      return {
        host: data.smtp_host || '',
        port: Number(data.smtp_port) || DEFAULT_SMTP_PORT,
        user: data.smtp_user || '',
        pass: data.smtp_pass || '',
        senderName: data.smtp_sender_name || '',
        updatedAt: data.updated_at || null,
        updatedBy: data.updated_by || null
      };
    }
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed reading travelops_email_secrets');
  }
  return null;
}

async function readLegacyPrefsRow(supabaseAdmin) {
  if (!supabaseAdmin) return null;
  try {
    const { data, error } = await supabaseAdmin
      .from('travelops_settings')
      .select('setting_value')
      .eq('setting_key', 'global_preferences')
      .maybeSingle();

    if (!error && data?.setting_value && typeof data.setting_value === 'object') {
      return data.setting_value;
    }
  } catch (err) {
    logger.warn({ err: err.message }, 'Failed reading legacy travelops_settings');
  }
  return null;
}

/**
 * Resolves effective SMTP credentials on the server only (never leaks passwords to browsers).
 */
export async function resolveEffectiveSmtpConfig({ supabaseAdmin, overrideConfig } = {}) {
  const secretRow = await readSecretRow(supabaseAdmin);
  const legacyPrefs = secretRow?.pass ? null : await readLegacyPrefsRow(supabaseAdmin);

  const host =
    overrideConfig?.host ||
    secretRow?.host ||
    legacyPrefs?.smtpHost ||
    process.env.SMTP_HOST ||
    DEFAULT_SMTP_HOST;

  const port = Number(
    overrideConfig?.port ||
      secretRow?.port ||
      legacyPrefs?.smtpPort ||
      process.env.SMTP_PORT ||
      DEFAULT_SMTP_PORT
  );

  const user =
    overrideConfig?.user ||
    secretRow?.user ||
    legacyPrefs?.smtpUser ||
    process.env.SMTP_USER ||
    '';

  const pass =
    overrideConfig?.pass ||
    secretRow?.pass ||
    legacyPrefs?.smtpPass ||
    process.env.SMTP_PASS ||
    '';

  const senderName =
    overrideConfig?.senderName ||
    secretRow?.senderName ||
    legacyPrefs?.smtpSenderName ||
    process.env.SMTP_SENDER_NAME ||
    DEFAULT_SMTP_SENDER;

  return { host, port, user, pass, senderName };
}

/**
 * Returns sanitized email configuration for Admin Settings UI (masks password via boolean only).
 */
export async function getPublicEmailSettings({ supabaseAdmin } = {}) {
  const effective = await resolveEffectiveSmtpConfig({ supabaseAdmin });
  const mailerStatus = getMailerStatus();
  return {
    host: effective.host || DEFAULT_SMTP_HOST,
    port: Number(effective.port) || DEFAULT_SMTP_PORT,
    user: effective.user || '',
    senderName: effective.senderName || DEFAULT_SMTP_SENDER,
    hasSmtpPass: Boolean(effective.pass),
    mailerStatus: {
      ...mailerStatus,
      smtpConfigured: mailerStatus.smtpConfigured || Boolean(effective.user && effective.pass)
    }
  };
}

/**
 * Persists Admin SMTP settings safely inside server-only `travelops_email_secrets`
 * and strips any legacy `smtpPass` from `global_preferences`.
 */
export async function saveAdminEmailSettings({
  supabaseAdmin,
  host,
  port,
  user,
  pass,
  senderName,
  clearPass = false,
  updatedBy = 'Admin'
}) {
  if (!supabaseAdmin) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required to update email settings.');
  }

  const existing = await readSecretRow(supabaseAdmin);
  const nextPass = clearPass ? '' : (pass && pass.trim() ? pass.trim() : existing?.pass || '');
  const nextHost = (host || existing?.host || DEFAULT_SMTP_HOST).trim();
  const nextPort = Number(port || existing?.port || DEFAULT_SMTP_PORT);
  const nextUser = user !== undefined ? String(user).trim() : (existing?.user || '');
  const nextSender = (senderName || existing?.senderName || DEFAULT_SMTP_SENDER).trim();

  const { error: secretErr } = await supabaseAdmin
    .from('travelops_email_secrets')
    .upsert(
      {
        id: 'smtp',
        smtp_host: nextHost,
        smtp_port: nextPort,
        smtp_user: nextUser,
        smtp_pass: nextPass,
        smtp_sender_name: nextSender,
        updated_by: updatedBy,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );

  if (secretErr) {
    throw secretErr;
  }

  // Strip any legacy plaintext smtpPass from client-readable global_preferences while keeping non-secret metadata in sync
  const legacyPrefs = await readLegacyPrefsRow(supabaseAdmin);
  if (legacyPrefs) {
    const cleaned = {
      ...legacyPrefs,
      smtpHost: nextHost,
      smtpPort: nextPort,
      smtpUser: nextUser,
      smtpSenderName: nextSender
    };
    delete cleaned.smtpPass;
    await supabaseAdmin
      .from('travelops_settings')
      .upsert({
        setting_key: 'global_preferences',
        setting_value: cleaned,
        updated_at: new Date().toISOString()
      });
  }

  return getPublicEmailSettings({ supabaseAdmin });
}
