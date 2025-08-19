// routes/users.js
const express = require("express");
const router = express.Router();
const db = require("../db");
const { generateKeys } = require("../utils/crypto");

// Créer utilisateur
router.post("/", (req, res) => {
  const { username } = req.body;
  const { publicKey, privateKey } = generateKeys();

  db.run(
    `INSERT INTO users(username, publicKey, privateKey) VALUES(?, ?, ?)`,
    [username, publicKey, privateKey],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, username, publicKey });
    }
  );
});

// Récupérer un utilisateur
router.get("/:id", (req, res) => {
  db.get(`SELECT id, username, publicKey FROM users WHERE id = ?`, [req.params.id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: "Utilisateur non trouvé" });
    res.json(row);
  });
});

module.exports = router;
