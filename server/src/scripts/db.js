// Database backup / restore / test copy (backend.md Step 12). Uses MONGO_URI (+ MONGO_DB).
//   npm run db:backup                         → backups/<db>-<date>/<collection>.json (Extended JSON)
//   npm run db:restore -- <folder> --to starlinkbd_test
//   npm run db:copy-to-test                   → copies <db> into <db>_test (sign-in sessions and codes left out)
// Restoring replaces the collections in the target. Restoring into a database whose name
// doesn't end in _test needs --live as well (you are overwriting real data).
// In production prefer mongodump / Atlas backups (deploy.md Phase F); this tool needs no extra install.
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { config } from '../config/env.js';

const { EJSON } = mongoose.mongo.BSON;
const [cmd, ...rest] = process.argv.slice(2);
const flag = (name) => rest.includes(name);
const option = (name) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
const BACKUPS = path.resolve(import.meta.dirname, '../../backups');
const SKIP_IN_COPY = new Set(['sessions', 'otps']); // tokens and codes stay where they were made
const BATCH = 500;

const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
const isTestDb = (name) => /_test$/.test(name);

async function collections(db) {
  return (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name).filter((n) => !n.startsWith('system.')).sort();
}

async function copyDocs(cursor, write) {
  let batch = [];
  let count = 0;
  for await (const doc of cursor) {
    batch.push(doc);
    if (batch.length === BATCH) {
      await write(batch);
      count += batch.length;
      batch = [];
    }
  }
  if (batch.length) await write(batch);
  return count + batch.length;
}

async function backup(db) {
  const dir = path.join(BACKUPS, `${db.databaseName}-${stamp()}`);
  await mkdir(dir, { recursive: true });
  for (const name of await collections(db)) {
    const docs = await db.collection(name).find().toArray();
    await writeFile(path.join(dir, `${name}.json`), EJSON.stringify(docs, null, 0, { relaxed: false }));
    console.log(`  ${name}: ${docs.length}`);
  }
  console.log(`✔ backup of "${db.databaseName}" saved in ${path.relative(process.cwd(), dir)}`);
}

function checkTarget(target) {
  if (!target || !/^[A-Za-z0-9_-]{1,38}$/.test(target)) throw new Error('give the target database: --to <name>');
  if (!isTestDb(target) && !flag('--live')) {
    throw new Error(`"${target}" is not a *_test database. To overwrite real data on purpose, add --live.`);
  }
  if (!isTestDb(target) && config.isProd && !flag('--force')) throw new Error('NODE_ENV=production: add --force as well.');
}

async function restore(client, folder, target) {
  checkTarget(target);
  const dir = path.resolve(folder ?? '');
  if (!folder || !existsSync(dir)) throw new Error(`backup folder not found: ${folder ?? '(none given)'}`);
  const db = client.db(target);
  const files = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort();
  if (!files.length) throw new Error('no .json files in that folder');
  for (const file of files) {
    const name = file.slice(0, -5);
    const docs = EJSON.parse(await readFile(path.join(dir, file), 'utf8'), { relaxed: false });
    await db.collection(name).drop().catch(() => {}); // missing collection is fine
    for (let i = 0; i < docs.length; i += BATCH) await db.collection(name).insertMany(docs.slice(i, i + BATCH), { ordered: false });
    console.log(`  ${name}: ${docs.length}`);
  }
  console.log(`✔ restored into "${target}" — indexes are built when the API starts on it`);
}

async function copyToTest(client, source) {
  if (isTestDb(source)) throw new Error(`"${source}" is already a test database`);
  const target = `${source}_test`;
  const from = client.db(source);
  const to = client.db(target);
  for (const name of await collections(to)) await to.collection(name).drop();
  for (const name of await collections(from)) {
    if (SKIP_IN_COPY.has(name)) continue;
    const n = await copyDocs(from.collection(name).find(), (docs) => to.collection(name).insertMany(docs, { ordered: false }));
    console.log(`  ${name}: ${n}`);
  }
  console.log(`✔ "${source}" copied into "${target}". Run it with: npm run dev:test`);
}

async function main() {
  if (!['backup', 'restore', 'copy-to-test'].includes(cmd)) {
    console.log('Usage: npm run db:backup | npm run db:restore -- <folder> --to <db>_test | npm run db:copy-to-test');
    process.exitCode = 1;
    return;
  }
  if (cmd === 'restore') checkTarget(option('--to')); // refuse before touching any database
  await mongoose.connect(config.mongoUri, { ...config.mongoOptions, serverSelectionTimeoutMS: 10_000 });
  const client = mongoose.connection.getClient();
  const current = mongoose.connection.name;
  if (cmd === 'backup') await backup(client.db(current));
  if (cmd === 'restore') await restore(client, rest.find((a) => !a.startsWith('--') && a !== option('--to')), option('--to'));
  if (cmd === 'copy-to-test') await copyToTest(client, current);
}

main()
  .catch((err) => {
    console.error(`✖ ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
