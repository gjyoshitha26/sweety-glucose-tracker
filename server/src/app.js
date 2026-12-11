const express = require('express');
const cors = require('cors');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));
app.use(express.json());
app.use((req, res, next) => {
  req.body = req.body || {}; // Express 5 leaves body undefined when none is sent
  next();
});

app.use('/auth', require('./routes/auth'));
app.use('/readings', require('./routes/readings'));
app.use('/reports', require('./routes/reports'));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// 404 for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Central error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server.' });
});

module.exports = app;
