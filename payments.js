const express = require('express');
const { v4: uuidv4 } = require('uuid');
const dbModule = require('../db');
const mpesa = require('../services/mpesa');
const emola = require('../services/emola');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Iniciar depósito via M-Pesa STK Push (usuário autenticado)
router.post('/mpesa/push', requireAuth, async (req, res) => {
  const { card_id, amount_cents, phone } = req.body;
  if (!card_id || !amount_cents || !phone) return res.status(400).json({ error: 'missing fields' });

  const db = dbModule.getDB();
  // verificar se o cartão pertence ao utilizador (ou se o utilizador é admin)
  db.get('SELECT owner FROM cards WHERE id = ?', [card_id], async (err, cardRow) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!cardRow) return res.status(404).json({ error: 'card not found' });
    // simple ownership check: card.owner should match user's name OR user is admin
    const userId = req.user.userId;
    db.get('SELECT name, is_admin FROM users WHERE id = ?', [userId], async (err2, userRow) => {
      if (err2) return res.status(500).json({ error: err2.message });
      if (!userRow) return res.status(401).json({ error: 'user not found' });
      if (cardRow.owner !== userRow.name && !userRow.is_admin) return res.status(403).json({ error: 'forbidden - card not owned' });

      const txnId = uuidv4();
      try {
        const resp = await mpesa.stkPush({ amount_cents, phone, reference: txnId });
        db.run('INSERT INTO transactions (id, card_id, provider, provider_txn_id, amount_cents, status) VALUES (?,?,?,?,?,?)', [txnId, card_id, 'MPESA', resp.MerchantRequestID || '', amount_cents, 'PENDING']);
        res.json({ txnId, providerResponse: resp });
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    });
  });
});

// Iniciar depósito via e-Mola (usuário autenticado)
router.post('/emola/pay', requireAuth, async (req, res) => {
  const { card_id, amount_cents, phone } = req.body;
  if (!card_id || !amount_cents || !phone) return res.status(400).json({ error: 'missing fields' });

  const db = dbModule.getDB();
  db.get('SELECT owner FROM cards WHERE id = ?', [card_id], async (err, cardRow) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!cardRow) return res.status(404).json({ error: 'card not found' });
    const userId = req.user.userId;
    db.get('SELECT name, is_admin FROM users WHERE id = ?', [userId], async (err2, userRow) => {
      if (err2) return res.status(500).json({ error: err2.message });
      if (!userRow) return res.status(401).json({ error: 'user not found' });
      if (cardRow.owner !== userRow.name && !userRow.is_admin) return res.status(403).json({ error: 'forbidden - card not owned' });

      const txnId = uuidv4();
      try {
        const resp = await emola.createPayment({ amount_cents, phone, reference: txnId });
        db.run('INSERT INTO transactions (id, card_id, provider, provider_txn_id, amount_cents, status) VALUES (?,?,?,?,?,?)', [txnId, card_id, 'EMOLA', resp.id || '', amount_cents, 'PENDING']);
        res.json({ txnId, providerResponse: resp });
      } catch (err) {
        res.status(500).json({ error: err.message });
      }
    });
  });
});

module.exports = router;
