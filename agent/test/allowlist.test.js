import test from 'node:test';
import assert from 'node:assert/strict';
import { FocusController } from '../src/focus-controller.js';

// The controller branches on process.platform, so tests pin it to stay
// identical on Windows, macOS and Linux machines.
async function withPlatform(platform, fn) {
  const original = Object.getOwnPropertyDescriptor(process, 'platform');
  Object.defineProperty(process, 'platform', { value: platform });
  try { return await fn(); }
  finally { Object.defineProperty(process, 'platform', original); }
}

test('on Windows the protected apps are always kept out of the minimize set', async () => {
  await withPlatform('win32', async () => {
    const calls = [];
    const controller = new FocusController(async (...args) => { calls.push(args); return { stdout: '' }; });
    await controller.enterFocus([]);
    const script = calls[0][1][3];
    for (const app of ['chrome', 'msedge', 'firefox', 'focus mode agent']) {
      assert.ok(script.includes(app), `${app} should be protected`);
    }
  });
});

test('user allow-list entries are added on top of the protected apps (lowercased)', async () => {
  await withPlatform('win32', async () => {
    const calls = [];
    const controller = new FocusController(async (...args) => { calls.push(args); return { stdout: '' }; });
    await controller.enterFocus(['Visual Studio Code']);
    const script = calls[0][1][3];
    assert.ok(script.includes('visual studio code'));
    assert.ok(script.includes('chrome'), 'protected apps must still be present');
  });
});

test('enterFocus records exactly the window handles the script minimized', async () => {
  await withPlatform('win32', async () => {
    const controller = new FocusController(async () => ({ stdout: '111,222\n' }));
    const state = await controller.enterFocus([]);
    assert.deepEqual(controller.minimized, ['111', '222']);
    assert.equal(state.state, 'FOCUSING');
  });
});

test('calling enterFocus twice does not run the OS action a second time', async () => {
  await withPlatform('win32', async () => {
    let runs = 0;
    const controller = new FocusController(async () => { runs++; return { stdout: '' }; });
    await controller.enterFocus([]);
    await controller.enterFocus([]);
    assert.equal(runs, 1);
  });
});

test('on non-Windows platforms no OS command is executed', async () => {
  await withPlatform('linux', async () => {
    let runs = 0;
    const controller = new FocusController(async () => { runs++; return { stdout: '' }; });
    const state = await controller.enterFocus(['code']);
    assert.equal(runs, 0);
    assert.equal(state.state, 'FOCUSING');
  });
});

test('exitFocus when nothing was minimized returns IDLE without touching the OS', async () => {
  await withPlatform('win32', async () => {
    let runs = 0;
    const controller = new FocusController(async () => { runs++; return { stdout: '' }; });
    const state = await controller.exitFocus();
    assert.equal(runs, 0);
    assert.equal(state.state, 'IDLE');
  });
});