// API behaviour that does not need a database.
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { startServer, request } = require('./helpers');

let srv;
test.before(async () => { srv = await startServer(); });
test.after(async () => { await srv.close(); });

test('GET /health', async () => {
  const res = await request(`${srv.url}/health`);
  assert.deepEqual(res, { status: 200, body: { status: 'ok' } });
});

test('unknown route returns a JSON 404', async () => {
  const res = await request(`${srv.url}/nope`);
  assert.equal(res.status, 404);
});

test('protected routes reject requests without a valid token', async () => {
  for (const [method, path] of [['GET', '/readings'], ['POST', '/readings'], ['PUT', '/readings/1'], ['DELETE', '/readings/1'], ['GET', '/reports'], ['GET', '/auth/me']]) {
    const none = await request(`${srv.url}${path}`, { method });
    assert.equal(none.status, 401, `${method} ${path} without token`);
    const bad = await request(`${srv.url}${path}`, { method, token: 'garbage' });
    assert.equal(bad.status, 401, `${method} ${path} with bad token`);
  }
});

test('a token signed with the wrong secret is rejected', async () => {
  const forged = jwt.sign({ sub: 1 }, 'some-other-secret');
  const res = await request(`${srv.url}/readings`, { token: forged });
  assert.equal(res.status, 401);
});

test('register and login validate input before touching the database', async () => {
  const cases = [
    ['register', {}, 'Please enter your name.'],
    ['register', { name: 'A', email: 'bad', password: '12345678' }, 'Please enter a valid email.'],
    ['register', { name: 'A', email: 'a@b.com', password: 'short' }, 'Password must be at least 8 characters.'],
    ['login', {}, 'Please enter your email and password.'],
  ];
  for (const [route, body, message] of cases) {
    const res = await request(`${srv.url}/auth/${route}`, { method: 'POST', body });
    assert.equal(res.status, 400);
    assert.equal(res.body.error, message);
  }
});

test('a request with no body is a 400, not a crash', async () => {
  const res = await request(`${srv.url}/auth/login`, { method: 'POST' });
  assert.equal(res.status, 400);
});

test('invalid readings are rejected with the right message (valid token, no database needed)', async () => {
  const token = jwt.sign({ sub: 1 }, process.env.JWT_SECRET);
  const post = (body) => request(`${srv.url}/readings`, { method: 'POST', body, token });

  assert.equal((await post({ date: '2020-01-01', slot: 'morning' })).body.error, 'Please enter a glucose value.');
  assert.equal((await post({ date: '2020-01-01', slot: 'morning', value: 39 })).body.error, 'Value must be between 40 and 600 mg/dl.');
  assert.equal((await post({ date: '2999-01-01', slot: 'morning', value: 100 })).body.error, 'Date cannot be in the future.');
  assert.equal((await request(`${srv.url}/reports?date=2999-01-01`, { token })).body.error, 'Date cannot be in the future.');
});
