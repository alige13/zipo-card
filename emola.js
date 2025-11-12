const axios = require('axios');

async function createPayment({ amount_cents, phone, reference }){
  const amount = (amount_cents/100).toFixed(2);
  return { id: `emola_${reference}`, checkout_url: `https://emola.example/checkout/${reference}`, status: 'PENDING' };
}

module.exports = { createPayment };
