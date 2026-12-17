import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { connectDatabase, db } from '../config/db.ts';
import { seedDatabaseIfEmpty } from './seed.ts';

dotenv.config();

async function runSeedAndExport() {
  const { mode } = await connectDatabase();
  await seedDatabaseIfEmpty();

  const outDir = path.resolve(process.cwd(), 'database');
  const collectionsDir = path.join(outDir, 'collections');
  fs.mkdirSync(collectionsDir, { recursive: true });

  const collections = {
    users: await db.users.find({}, 'createdAt', 1),
    expos: await db.expos.find({}, 'createdAt', 1),
    exhibitors: await db.exhibitors.find({}, 'createdAt', 1),
    attendees: await db.attendees.find({}, 'createdAt', 1),
    booths: await db.booths.find({}, 'boothNumber', 1),
    applications: await db.applications.find({}, 'createdAt', 1),
    registrations: await db.registrations.find({}, 'createdAt', 1),
    sessions: await db.sessions.find({}, 'date', 1),
    messages: await db.messages.find({}, 'createdAt', 1),
    notifications: await db.notifications.find({}, 'createdAt', 1),
    feedback: await db.feedback.find({}, 'createdAt', 1),
    bookmarks: await db.bookmarks.find({}, 'createdAt', 1),
  };

  for (const [name, docs] of Object.entries(collections)) {
    // Strip passwordHash/reset tokens? Keep passwordHash so imported MongoDB logins work identically!
    const filePath = path.join(collectionsDir, `${name}.json`);
    fs.writeFileSync(filePath, JSON.stringify(docs, null, 2), 'utf-8');
  }

  fs.writeFileSync(
    path.join(outDir, 'eventsphere_full_database.json'),
    JSON.stringify(collections, null, 2),
    'utf-8'
  );

  const importScript = [
    '#!/usr/bin/env bash',
    '# Import all 12 EventSphere collections into local MongoDB database "eventsphere"',
    'set -e',
    'DB_NAME="${1:-eventsphere}"',
    'URI="${MONGODB_URI:-mongodb://127.0.0.1:27017}"',
    '',
    ...Object.keys(collections).map(
      (col) => `mongoimport --uri="$URI" --db="$DB_NAME" --collection="${col}" --file="database/collections/${col}.json" --jsonArray --drop`
    ),
    'echo "EventSphere MongoDB database imported into $DB_NAME successfully."',
    '',
  ].join('\n');

  fs.writeFileSync(path.join(outDir, 'import_mongodb.sh'), importScript, 'utf-8');

  console.log(`Database ready (${mode}). Exported 12 collections to database/collections/`);
  process.exit(0);
}

runSeedAndExport().catch((err) => {
  console.error('Database seed/export failed:', err);
  process.exit(1);
});
