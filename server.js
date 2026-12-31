import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { adminPassword } from './src/security.js';
import { createApp } from './src/app.js';

const root = path.dirname(fileURLToPath(import.meta.url));
if (fs.existsSync(path.join(root, '.env'))) process.loadEnvFile(path.join(root, '.env'));

const dataDir = path.join(root, 'data');
const { app } = createApp({
  dbFile: path.join(dataDir, 'warehouse.db'),
  password: adminPassword(dataDir),
  behindProxy: process.env.BEHIND_PROXY === '1',
});
const port = process.env.PORT || 3000;
app.listen(port, (err) => {
  if (err) { console.error(`Could not start: ${err.message}`); process.exit(1); }
  console.log(`Warehouse 013 is running at http://localhost:${port}  (admin: /admin)`);
});
