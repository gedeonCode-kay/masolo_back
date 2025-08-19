// routes/messages.js
const express = require("express");
const router = express.Router();
const db = require("../db");
const { encryptMessage, decryptMessage } = require("../utils/crypto");

// Envoyer un message
// body: { senderId, receiverId, type, message?, url?, mime?, meta? }
router.post("/", (req, res) => {
  const { senderId, receiverId, type = 'text', message, url, mime, meta } = req.body;

  if (!senderId || !receiverId) {
    return res.status(400).json({ error: "senderId/receiverId requis" });
  }

  // selon le type :
  if (type === 'text') {
    db.get(`SELECT publicKey FROM users WHERE id = ?`, [receiverId], (err, row) => {
      if (err || !row) return res.status(404).json({ error: "Destinataire non trouvé" });
      const encrypted = encryptMessage(message || '', row.publicKey);

      db.run(
        `INSERT INTO messages(senderId, receiverId, type, content) VALUES(?, ?, 'text', ?)`,
        [senderId, receiverId, encrypted],
        function (err2) {
          if (err2) return res.status(500).json({ error: err2.message });
          res.json({ id: this.lastID, ok: true });
        }
      );
    });
  }

  else if (type === 'file' || type === 'voice') {
    if (!url) return res.status(400).json({ error: 'url requis pour file/voice' });
    db.run(
      `INSERT INTO messages(senderId, receiverId, type, url, mime, meta) VALUES(?, ?, ?, ?, ?, ?)`,
      [senderId, receiverId, type, url, mime || null, meta ? JSON.stringify(meta) : null],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, ok: true });
      }
    );
  }

  else if (type === 'call') {
    // message "évènement d’appel" (ex: started/ended/missed)
    db.run(
      `INSERT INTO messages(senderId, receiverId, type, content, meta) VALUES(?, ?, 'call', ?, ?)`,
      [senderId, receiverId, message || null, meta ? JSON.stringify(meta) : null],
      function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, ok: true });
      }
    );
  }

  else {
    res.status(400).json({ error: 'type inconnu' });
  }
});

// Récupérer messages reçus (déchiffrer le texte)
router.get("/:userId", (req, res) => {
  const userId = req.params.userId;

  db.get(`SELECT privateKey FROM users WHERE id = ?`, [userId], (err, user) => {
    if (err || !user) return res.status(404).json({ error: "Utilisateur non trouvé" });

    db.all(
      `SELECT * FROM messages WHERE receiverId = ? ORDER BY timestamp ASC`,
      [userId],
      (err2, rows) => {
        if (err2) return res.status(500).json({ error: err2.message });

        const out = rows.map((m) => {
          if (m.type === 'text' && m.content) {
            try {
              const plain = decryptMessage(m.content, user.privateKey);
              return { ...m, message: plain, content: undefined, meta: m.meta ? JSON.parse(m.meta) : null };
            } catch {
              return { ...m, message: '(déchiffrement impossible)', content: undefined, meta: m.meta ? JSON.parse(m.meta) : null };
            }
          }
          return { ...m, meta: m.meta ? JSON.parse(m.meta) : null };
        });

        res.json(out);
      }
    );
  });
});

module.exports = router;
