import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

process.env.JWT_SECRET = 'test-secret';
const { auth, admin } = await import('../src/auth.js');

// Tiny fake Express response so middleware can be tested without a server.
function fakeRes() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

test('auth rejects a request with no token', () => {
  const res = fakeRes();
  let nextCalled = false;
  auth({ headers: {} }, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error.code, 'UNAUTHENTICATED');
  assert.equal(nextCalled, false);
});

test('auth rejects a token signed with the wrong secret', () => {
  const bad = jwt.sign({ sub: '1', role: 'USER' }, 'another-secret');
  const res = fakeRes();
  auth({ headers: { authorization: `Bearer ${bad}` } }, res, () => {});
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error.message, 'Invalid or expired token');
});

test('auth accepts a valid token and exposes its claims on req.auth', () => {
  const token = jwt.sign({ sub: 'u1', role: 'USER' }, process.env.JWT_SECRET);
  const req = { headers: { authorization: `Bearer ${token}` } };
  let nextCalled = false;
  auth(req, fakeRes(), () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(req.auth.sub, 'u1');
  assert.equal(req.auth.role, 'USER');
});

test('admin guard blocks a normal user with 403', () => {
  const res = fakeRes();
  let nextCalled = false;
  admin({ auth: { role: 'USER' } }, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.error.code, 'FORBIDDEN');
  assert.equal(nextCalled, false);
});

test('admin guard lets an admin through', () => {
  let nextCalled = false;
  admin({ auth: { role: 'ADMIN' } }, fakeRes(), () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});