const API = '/api';

async function postJSON(url, body, token=null){
  const headers = {'Content-Type':'application/json'};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { method:'POST', headers, body: JSON.stringify(body)});
  return res.json();
}

async function getJSON(url, token=null){
  const headers = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { method:'GET', headers });
  return res.json();
}

function saveToken(token){ localStorage.setItem('cardapp_token', token); }
function getToken(){ return localStorage.getItem('cardapp_token'); }

document.getElementById('btnRegister').addEventListener('click', async ()=>{
  const name = document.getElementById('regName').value;
  const email = document.getElementById('regEmail').value;
  const phone = document.getElementById('regPhone').value;
  const password = document.getElementById('regPassword').value;
  const r = await postJSON(`${API}/auth/register`, { name, email, phone, password });
  document.getElementById('regResult').textContent = JSON.stringify(r, null, 2);
  if (r.token) saveToken(r.token);
});

document.getElementById('btnLogin').addEventListener('click', async ()=>{
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;
  const r = await postJSON(`${API}/auth/login`, { email, password });
  document.getElementById('loginResult').textContent = JSON.stringify(r, null, 2);
  if (r.token) saveToken(r.token);
});

document.getElementById('btnMyCard').addEventListener('click', async ()=>{
  const token = getToken();
  if (!token) { document.getElementById('myCard').textContent = 'not logged in'; return; }
  const userResp = await getJSON(`${API}/auth/me`, token);
  if (userResp.error) { document.getElementById('myCard').textContent = JSON.stringify(userResp); return; }
  const cardId = userResp.user.default_card_id;
  const card = await getJSON(`${API}/cards/${cardId}`, token);
  document.getElementById('myCard').textContent = JSON.stringify(card, null, 2);
});

document.getElementById('mpesaPush').addEventListener('click', async ()=>{
  const token = getToken();
  if (!token) { document.getElementById('mpesaResult').textContent = 'not logged in'; return; }
  const card_id = document.getElementById('cardIdMpesa').value || '';
  const phone = document.getElementById('phoneMpesa').value;
  const amount = parseFloat(document.getElementById('amountMpesa').value);
  const amount_cents = Math.round(amount*100);
  const r = await postJSON(`${API}/payments/mpesa/push`, { card_id, amount_cents, phone }, token);
  document.getElementById('mpesaResult').textContent = JSON.stringify(r, null, 2);
});
