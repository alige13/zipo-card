const express = require('express');
const { v4: uuidv4 } = require('uuid');
const dbModule = require('../db');
const router = express.Router();

// Criar cartão virtual (simulado) - protegido (admin or internal). Keep public creation for testing
router.post('/', (req, res) => {
  const { owner } = req.body;
  if (!owner) return res.status(400).json({ error: 'owner required' });

  const id = uuidv4();
  const number = generateVirtualNumber();
  const expiry = generateExpiry();
  const cvv = generateCvv();

  const sql = `INSERT INTO cards (id, number, expiry, cvv, owner, balance_cents) VALUES (?,?,?,?,?,?)`;
  const db = dbModule.getDB();
  db.run(sql, [id, number, expiry, cvv, owner, 0], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ id, number, expiry, owner, balance_cents: 0 });
  });
});

router.get('/:id', (req, res) => {
  const id = req.params.id;
  const db = dbModule.getDB();
  db.get('SELECT id, number, expiry, owner, balance_cents FROM cards WHERE id = ?', [id], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'card not found' });
    res.json(row);
  });
});

module.exports = router;

function generateVirtualNumber(){
  let num = '5300';
  for (let i=0;i<12;i++) num += Math.floor(Math.random()*10);
  return num;
}
function generateExpiry(){
  const now = new Date();
  const year = now.getFullYear() + 3;
  const month = (now.getMonth()+1).toString().padStart(2,'0');
  return `${month}/${year}`;
}
function generateCvv(){
  return Math.floor(100 + Math.random()*900).toString();
}
