// migrate.js (à lancer une fois: node migrate.js)
const db = require('./db');

const addCol = (name, sql) =>
  new Promise((resolve) =>
    db.run(`ALTER TABLE messages ADD COLUMN ${name} ${sql}`, () => resolve())
  );

(async () => {
  await addCol('type', "TEXT NOT NULL DEFAULT 'text'");
  await addCol('url', 'TEXT');
  await addCol('mime', 'TEXT');
  await addCol('meta', 'TEXT');
  console.log('Migration terminée');
  process.exit(0);
})();
