import test from 'node:test';
import assert from 'node:assert/strict';
import { FocusController } from '../src/focus-controller.js';

test('exitFocus restores only recorded handles using the valid PowerShell pipeline', async () => {
  const calls = [];
  const controller = new FocusController(async (...args) => { calls.push(args); return { stdout: '' }; });
  controller.focused = true;
  controller.minimized = ['101', '202'];

  const state = await controller.exitFocus();
  const script = calls[0][1][3];

  assert.match(script, /ForEach-Object/);
  assert.doesNotMatch(script, /%%/);
  assert.match(script, /101,202/);
  assert.equal(state.state, 'IDLE');
  assert.equal(state.focused, false);
  assert.deepEqual(controller.minimized, []);
});
