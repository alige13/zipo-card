require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cardsRouter = require('./routes/cards');
const paymentsRouter = require('./routes/payments');
const authRouter = require('./routes/auth');
const db = require('./db');
const path = require('path');

const app = express();
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, '..', 'client')));

db.init();

app.use('/api/auth', authRouter);
app.use('/api/cards', cardsRouter);
app.use('/api/payments', paymentsRouter);

app.get('/api', (req, res) => res.send('Card App API running'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server listening on port ${PORT}`));
