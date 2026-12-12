import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { sentryVitePlugin } from '@sentry/bundler-plugins/vite';
import { compression } from 'vite-plugin-compression2';
import { VitePWA } from 'vite-plugin-pwa';
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer';
import { visualizer } from 'rollup-plugin-visualizer';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { dispatchTransactionalEmail } from './server/mailer.js';
import { resolveEffectiveSmtpConfig } from './server/emailSettings.js';
import { dispatchDevAiRequest } from './server/aiRouteHandlers.js';

dotenv.config();

let devAiClient = null;
const getDevAiClient = () => {
  if (devAiClient) return devAiClient;
  const key = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
  if (key) {
    devAiClient = new GoogleGenAI({ apiKey: key });
  }
  return devAiClient;
};

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const sendJson = (res, status, payload, headers = {}) => {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  Object.entries(headers).forEach(([k, v]) => res.setHeader(k, v));
  res.end(JSON.stringify(payload));
};

const devApiPlugin = () => ({
  name: 'travelops-dev-api-plugin',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const cleanPath = String(req.url || '').split('?')[0];

      if (cleanPath === '/api/send-email' && req.method === 'POST') {
        try {
          const data = await readJsonBody(req);
          const effectiveSmtp = await resolveEffectiveSmtpConfig({ overrideConfig: data.smtpConfig });
          const result = await dispatchTransactionalEmail({
            to: data.to,
            subject: data.subject,
            text: data.text,
            html: data.html,
            category: data.category,
            smtpConfig: effectiveSmtp.user && effectiveSmtp.pass ? effectiveSmtp : { senderName: effectiveSmtp.senderName },
            supabaseAdmin: null
          });
          return sendJson(res, 200, result);
        } catch (err) {
          return sendJson(res, Number(err?.statusCode || 500), {
            success: false,
            error: err?.message || 'Failed to dispatch email.'
          });
        }
      }

      if (req.method === 'POST' && cleanPath.startsWith('/api/')) {
        // Handle AI endpoints locally if server.js isn't running, using the shared server handlers
        try {
          const rawBody = await readJsonBody(req);
          const result = await dispatchDevAiRequest(cleanPath, rawBody, { client: getDevAiClient() });
          if (result) {
            return sendJson(res, result.status, result.payload, result.headers || {});
          }
        } catch (err) {
          return sendJson(res, 500, {
            success: false,
            error: err?.message || 'Invalid JSON or AI processing error.'
          });
        }
      }

      return next();
    });
  }
});

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const sentryAuthToken = process.env.SENTRY_AUTH_TOKEN || env.SENTRY_AUTH_TOKEN;
  const sentryRelease = process.env.VITE_SENTRY_RELEASE || env.VITE_SENTRY_RELEASE || 'travelops-frontend@4.0.0';
  const isAnalyze = mode === 'analyze' || process.env.ANALYZE === 'true' || env.ANALYZE === 'true';

  return {
    plugins: [
      react(),
      tailwindcss(),
      devApiPlugin(),
      ViteImageOptimizer({
        test: /\.(jpe?g|png|gif|tiff|webp|avif)$/i,
        png: { quality: 80 },
        jpeg: { quality: 80 },
        jpg: { quality: 80 },
        webp: { lossless: false, quality: 80 }
      }),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        manifest: false,
        workbox: {
          sourcemap: false,
          globPatterns: ['**/*.{js,css,html,svg,png,jpg,webp,woff2}'],
          globIgnores: [
            '**/*.map',
            '**/dist-bundle-stats.html',
            '**/exceljs*.js',
            '**/jspdf*.js',
            '**/html2canvas*.js',
            '**/CartesianChart*.js',
            '**/vendor-sentry*.js',
            '**/cruiseSalesGuideData*.js',
            '**/TourSummary*.js',
            '**/index.es-*.js',
            '**/data/**'
          ],
          maximumFileSizeToCacheInBytes: 2 * 1024 * 1024,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: /\/data\/.*\.json$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'travelops-static-data',
                cacheableResponse: { statuses: [0, 200] },
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 30 }
              }
            },
            {
              urlPattern: /\/assets\/.*\.js$/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'travelops-lazy-chunks',
                cacheableResponse: { statuses: [0, 200] },
                expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 14 }
              }
            },
            {
              urlPattern: /^https:\/\/unpkg\.com\/world-atlas.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'world-atlas-geojson',
                cacheableResponse: { statuses: [0, 200] },
                expiration: { maxEntries: 5, maxAgeSeconds: 60 * 60 * 24 * 60 }
              }
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-stylesheets',
                expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 30 }
              }
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-webfonts',
                cacheableResponse: { statuses: [0, 200] },
                expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 }
              }
            }
          ]
        }
      }),
      compression({
        algorithms: ['gzip', 'brotliCompress'],
        threshold: 1024,
        exclude: [/\.(map|png|jpe?g|webp|avif|gif|ico|woff2)$/i]
      }),
      isAnalyze
        ? visualizer({
            filename: 'dist-bundle-stats.html',
            gzipSize: true,
            brotliSize: true,
            open: false
          })
        : null,
      sentryAuthToken
        ? sentryVitePlugin({
            org: 'cakra-ib',
            project: 'travelops-frontend',
            authToken: sentryAuthToken,
            release: { name: sentryRelease },
            sourcemaps: {
              filesToDeleteAfterUpload: ['./dist/**/*.map']
            }
          })
        : null
    ].filter(Boolean),
    build: {
      sourcemap: 'hidden',
      chunkSizeWarningLimit: 650,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;
            const normalized = id.replace(/\\/g, '/');
            if (/\/node_modules\/@sentry\//.test(normalized)) return 'vendor-sentry';
            if (/\/node_modules\/@supabase\//.test(normalized)) return 'vendor-supabase';
            if (/\/node_modules\/@tanstack\//.test(normalized)) return 'vendor-tanstack';
            if (/\/node_modules\/lucide-react\//.test(normalized)) return 'vendor-icons';
            if (/\/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(normalized)) return 'vendor-motion';
            if (/\/node_modules\/(react-router|react-router-dom)\//.test(normalized)) return 'vendor-router';
            if (/\/node_modules\/(react|react-dom|scheduler)\//.test(normalized)) return 'vendor-react-core';
          }
        }
      }
    },
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:3000',
          changeOrigin: true,
          configure: (proxy) => {
            proxy.on('error', (_err, req, res) => {
              console.warn(`[Vite Proxy] Backend server on http://localhost:3000 unavailable for ${req.url}.`);
              if (!res.headersSent) {
                res.writeHead(503, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({
                  success: false,
                  error: 'Backend API server on http://localhost:3000 is offline. Start server with "node server.js" or use dev endpoints.'
                }));
              }
            });
          }
        }
      }
    }
  };
});
