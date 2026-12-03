import test from 'node:test';
import assert from 'node:assert/strict';
process.env.JWT_SECRET = 'test-secret';
const {default: app} = await import('../src/app.js');
test('GET /health returns ok without auth', async () => {
  const server = app.listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), {ok: true});
  } finally {
    server.close();
  }
});
test('GET /api/v1/health returns status, uptime and db state without auth', async () => {
  const server = app.listen(0);
  try {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.status, 'ok');
    assert.equal(typeof body.data.uptimeSeconds, 'number');
    assert.ok(body.data.uptimeSeconds >= 0);
    assert.equal(body.data.db, 'disconnected');
    assert.ok(Date.parse(body.data.timestamp));
  } finally {
    server.close();
  }
});
