import dns from 'dns';
import dotenv from 'dotenv';
import { syncDatabase } from './scripts/db-sync.js';
import { logger } from './server/logger.js';
import { getCacheStatus } from './server/cache.js';
import { getMailerStatus } from './server/mailer.js';
import { createApp } from './server/createApp.js';

// Force Node.js to use IPv4 first. Railway does not support outbound IPv6 cleanly for outbound SMTP.
dns.setDefaultResultOrder('ipv4first');

dotenv.config();

const PORT = process.env.PORT || 3000;
const app = createApp();

syncDatabase().then(() => {
  app.listen(PORT, '0.0.0.0', () => {
    logger.info(
      {
        port: PORT,
        cache: getCacheStatus(),
        mailer: getMailerStatus()
      },
      `TravelOps server is running on port ${PORT}`
    );
  });
});

export default app;
