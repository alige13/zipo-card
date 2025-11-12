const { v4: uuidv4 } = require('uuid');
const dbModule = require('../db');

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

function createCardForOwner(ownerName){
  return new Promise((resolve, reject) => {
    const id = uuidv4();
    const number = generateVirtualNumber();
    const expiry = generateExpiry();
    const cvv = generateCvv();
    const db = dbModule.getDB();
    const sql = `INSERT INTO cards (id, number, expiry, cvv, owner, balance_cents) VALUES (?,?,?,?,?,?)`;
    db.run(sql, [id, number, expiry, cvv, ownerName, 0], (err) => {
      if (err) return reject(err);
      resolve({ id, number, expiry, owner: ownerName, balance_cents: 0 });
    });
  });
}

module.exports = { createCardForOwner };
