const express = require('express');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dbModule = require('../db');
const cardsService = require('../services/cardsService');
const router = express.Router();


// Register
router.post('/register', async (req, res) => {
  const { name, email, password, phone, is_admin } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'name, email and password required' });

  const db = dbModule.getDB();
  const id = uuidv4();
  const password_hash = bcrypt.hashSync(password, 10);
  const adminFlag = is_admin ? 1 : 0;

  db.run('INSERT INTO users (id, name, email, phone, password_hash, is_admin) VALUES (?,?,?,?,?,?)', [id, name, email, phone || '', password_hash, adminFlag], async (err) => {
    if (err) {
      return res.status(400).json({ error: err.message });
    }
    try {
      // create default card for user
      const card = await cardsService.createCardForOwner(name);
      // set user's default_card_id
      db.run('UPDATE users SET default_card_id = ? WHERE id = ?', [card.id, id]);
      const token = jwt.sign({ userId: id, email, is_admin: !!adminFlag }, (process.env.JWT_SECRET || 'secretkey'), { expiresIn: '7d' });
      res.json({ user: { id, name, email, phone, default_card_id: card.id }, token });
    } catch (e) {
      res.status(500).json({ error: 'user created but failed to create card: ' + e.message });
    }
  });
});

// Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  const db = dbModule.getDB();
  db.get('SELECT id, name, email, phone, password_hash, is_admin, default_card_id FROM users WHERE email = ?', [email], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(400).json({ error: 'invalid credentials' });
    const valid = bcrypt.compareSync(password, row.password_hash);
    if (!valid) return res.status(400).json({ error: 'invalid credentials' });
    const token = jwt.sign({ userId: row.id, email: row.email, is_admin: !!row.is_admin }, (process.env.JWT_SECRET || 'secretkey'), { expiresIn: '7d' });
    res.json({ user: { id: row.id, name: row.name, email: row.email, phone: row.phone, default_card_id: row.default_card_id }, token });
  });
});

module.exports = router;


// Me - requires token (simple implementation)

const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'secretkey';

router.get('/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'missing authorization header' });
  const parts = authHeader.split(' ');
  if (parts.length !== 2) return res.status(401).json({ error: 'invalid authorization header' });
  const token = parts[1];
  try {
    const payload = jwt.verify(token, (process.env.JWT_SECRET || 'secretkey'));
    const db = require('../db').getDB();
    db.get('SELECT id, name, email, phone, is_admin, default_card_id FROM users WHERE id = ?', [payload.userId], (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(404).json({ error: 'user not found' });
      res.json({ user: { id: row.id, name: row.name, email: row.email, phone: row.phone, is_admin: !!row.is_admin, default_card_id: row.default_card_id } });
    });
  } catch (e) {
    return res.status(401).json({ error: 'invalid token' });
  }
});

module.exports = router;
