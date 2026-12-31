import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { adminPassword } from './src/security.js';
import { createApp } from './src/site-app.js';

const root = path.dirname(fileURLToPath(import.meta.url));
if (fs.existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));

const isVercel = Boolean(process.env.VERCEL);
if (isVercel && !process.env.DATABASE_URL) throw new Error('DATABASE_URL must be configured for Vercel.');
if (isVercel && !process.env.BLOB_STORE_ID) throw new Error('Vercel Blob must be connected to this project.');
if (isVercel && !process.env.ADMIN_PASSWORD) throw new Error('ADMIN_PASSWORD must be configured for Vercel.');

const dataDir = isVercel ? path.join('/tmp', 'warehouse-013') : path.join(root, 'data');
const { app } = createApp({
  dbFile: path.join(dataDir, 'warehouse.db'),
  databaseUrl: process.env.DATABASE_URL,
  password: isVercel ? process.env.ADMIN_PASSWORD : adminPassword(dataDir),
  behindProxy: isVercel || process.env.BEHIND_PROXY === '1',
});
export default app;

const isEntryPoint = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (!isVercel && isEntryPoint) {
  const port = process.env.PORT || 3000;
  app.listen(port, (err) => {
    if (err) { console.error(`Could not start: ${err.message}`); process.exit(1); }
    console.log(`Warehouse 013 is running at http://localhost:${port}  (admin: /admin)`);
  });
}
