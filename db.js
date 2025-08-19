// db.js
const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("chat.db");

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      publicKey TEXT,
      privateKey TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      senderId INTEGER,
      receiverId INTEGER,
      type TEXT NOT NULL DEFAULT 'text',          -- 'text' | 'file' | 'voice' | 'call'
      content TEXT,                                -- texte clair chiffré côté serveur (démo)
      url TEXT,                                    -- URL du fichier/voice
      mime TEXT,                                   -- 'audio/m4a', 'image/png', ...
      meta TEXT,                                   -- JSON string (ex: {duration:1.2, size: 12345})
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(senderId) REFERENCES users(id),
      FOREIGN KEY(receiverId) REFERENCES users(id)
    )
  `);
});

module.exports = db;
