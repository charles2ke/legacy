import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { openDatabase } from './database.js';
import { createMailer } from './mailer.js';

const config = loadConfig();
const database = await openDatabase(config.databasePath);
const mailer = createMailer(config);
const app = await createApp({ config, database, mailer });
const server = app.listen(config.port, () => {
  console.log(`Legacy is listening at ${config.appBaseUrl}`);
  if (!mailer.configured) console.warn('Password recovery delivery is not configured');
});

async function shutdown() {
  server.close(async () => {
    // Email still being sent may need the database, and gives up after SEND_TIMEOUT_MS.
    await app.locals.drainBackgroundWork();
    await database.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

