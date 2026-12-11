const path = require('path');

// Load the root .env (quietly) and make sure auth has a secret in test runs.
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

// Starts the app on a random free port; call close() when done.
async function startServer() {
  const app = require('../src/app');
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const url = `http://localhost:${server.address().port}`;
  return { url, close: () => new Promise((resolve) => server.close(resolve)) };
}

// Small fetch wrapper: returns { status, body }.
async function request(url, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

module.exports = { startServer, request };
