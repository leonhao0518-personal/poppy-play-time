import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { chapters, endings } from '../src/script.js';

// Exercise the offline bundle. The production build never exposes testUI.
const root = new URL('../', import.meta.url);
execFileSync(process.execPath, ['build.js', '--test'], { cwd: fileURLToPath(root), stdio: 'inherit' });
const bundle = new URL('test-results/build/', root);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
});

// All in-game inputs pass through the game's own raycasting, collision and
// update paths. Run short fixed time steps synchronously to make the chase
// reproducible even under software rendering.
function play([action, arg]) {
  const ui = window.testUI,
    g = ui.game,
    p = g.cam.position;
  const check = (ok, message) => {
    if (!ok)
      throw new Error(
        `${message} (chapter ${g.ch + 1}, step ${g.step}, ${ui.mode}, x=${p.x.toFixed(2)}, z=${p.z.toFixed(2)})`,
      );
  };
  check(ui.mode === 'play', 'Expected active play');
  const dt = 1 / 60;
  function wait(seconds) {
    for (let i = 0; i < seconds / dt && ui.mode === 'play'; i++) g.update(dt);
  }
  function walk(x, z) {
    g.cam.rotation.set(0, 0, 0, 'YXZ');
    for (let i = 0; i < 240 && ui.mode === 'play'; i++) {
      const dx = x - p.x,
        dz = z - p.z,
        len = Math.hypot(dx, dz);
      if (len < 0.1) break;
      g.stick = [dx / len, -dz / len];
      g.update(dt);
    }
    g.resetInput();
    check(ui.mode === 'finish' || Math.hypot(x - p.x, z - p.z) < 0.1, `Path blocked to ${x}, ${z}`);
  }
  function shoot(device, hand) {
    check(device && !device.done, 'Expected an active device');
    g.cam.lookAt(device.hit);
    check(g.aim().d === device, `Cannot aim at ${device.type} ${device.index}`);
    check(g.a[hand].mode === 'idle', 'Claw unavailable');
    g.fire(hand);
    check(g.a[hand].mode === 'out', 'Claw did not launch');
    wait(0.8);
  }
  function puzzle() {
    const r = g.step,
      kind = g.data.types[r];
    const parts = g.world.devices.filter((d) => d.room === r && d.type === kind);
    const gate = g.world.gates[r];
    check(!gate.open && gate.collider.height, 'Shutter must start locked');
    if (kind === 'link') {
      const socket = (pair, hand) => parts.find((d) => d.pair === pair && d.index === hand);
      shoot(socket(0, 0), 1);
      check(!gate.open && !socket(0, 0).done && g.a[1].mode === 'idle', 'Wrong claw accepted');
      shoot(socket(0, 0), 0);
      check(g.a[0].mode === 'hold', 'First socket did not latch');
      g.fire(0);
      wait(0.5);
      check(g.a[0].mode === 'idle', 'Held cable did not release');
      shoot(socket(0, 0), 0);
      if (parts.length === 4) {
        shoot(socket(1, 1), 1);
        check(!socket(0, 0).done && !socket(1, 1).done && g.a[0].mode === 'hold', 'Mismatched pair accepted');
      }
      shoot(socket(0, 1), 1);
      if (parts.length === 4) {
        check(!gate.open, 'A single pair unlocked the double circuit');
        shoot(socket(1, 1), 1);
        shoot(socket(1, 0), 0);
      }
    } else if (kind === 'reel') {
      shoot(parts[0], 0);
      check(!gate.open, 'First reel unlocked the shutter');
      walk(0, -16 * r - 1);
      for (let i = 1; i < parts.length; i++) shoot(parts[i], i % 2);
    } else if (kind === 'tone') {
      walk(0, 1 - 16 * r);
      const notes = g.data.codes;
      const chime = (num) => parts.find((d) => d.index + 1 === num);
      g.clue();
      check(g.helpEl.textContent.includes(notes.join('   •   ')), 'Playback clue missing');
      shoot(chime(notes[0]), 0);
      check(g.chain === 1, 'First tone missed');
      shoot(chime((notes[1] % 4) + 1), 1);
      check(g.chain === 0 && !gate.open, 'Incorrect sequence did not reset');
      notes.forEach((note, i) => shoot(chime(note), i % 2));
    } else throw new Error('Unknown puzzle ' + kind);
    wait(0.9);
    check(gate.open && !gate.collider.height && parts.every((d) => d.done), 'Puzzle did not open the shutter');
    walk(0, r === 0 ? -9.4 : -24.8);
    check(g.step === r + 1, 'Checkpoint did not advance');
  }

  if (action === 'puzzle') puzzle();
  else if (action === 'caught') {
    check(g.flee && g.enemy.root.visible, 'Chase did not begin');
    wait(5);
    check(g.caught && ui.mode === 'failed', 'Standing still did not trigger defeat');
  } else if (action === 'escape') {
    check(g.flee && g.enemy.root.visible, 'Expected active chase');
    for (const { z, s, edge } of g.world.turns) {
      const x = -s * (edge + 0.96);
      walk(x, z + 1.35);
      walk(x, z - 1.35);
    }
    walk(0, -60.75);
    check(!g.caught && !g.flee, 'Chase not survived');
    if (g.ch === 2) check(g.step === 3, 'Master feed checkpoint missing');
    else check(ui.mode === 'finish' && g.ending === -1, 'Chapter did not finish');
  } else if (action === 'choose') {
    const device = g.world.devices.find((d) => d.type === 'choice' && d.index === arg);
    shoot(device, 1 - arg);
    check(ui.mode === 'finish' && g.ending === arg, 'Final switch did not work');
  } else throw new Error('Unknown action ' + action);
}

try {
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('requestfailed', (req) => {
    if (req.failure()?.errorText !== 'net::ERR_ABORTED') errors.push('Failed request: ' + req.url());
  });
  const click = (name) => page.locator(`[data-go="${name}"]`).click();
  const run = (action, arg) => page.evaluate(play, [action, arg]);
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('channel09.v1')));
  const checkpoint = async (ch, step) => assert.deepEqual((await read()).checkpoint, [ch, step]);
  async function begin(button, ch, step = 0) {
    console.log('Action:', button);
    await click(button);
    await page.waitForFunction(() => {
      const { game: g, mode } = window.testUI;
      if (mode === 'error') return true;
      if (mode !== 'play') return false;
      // Keep one real WebGL draw per room. Skip redundant GPU work in
      // the hundreds of accelerated physics steps on software renderers.
      if (!g.renderRoom) {
        const draw = g.renderer.render.bind(g.renderer);
        g.renderRoom = [g.ch, g.step];
        g.renderer.render = (...args) => {
          if (g.renderRoom[0] === g.ch && g.renderRoom[1] === g.step) return;
          g.renderRoom = [g.ch, g.step];
          draw(...args);
        };
      }
      return true;
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(
      await page.evaluate(() => {
        const { game: g, mode } = window.testUI;
        return [mode, g.ch, g.step, g.renderer.info.render.calls > 0, !document.querySelector('#scene').hidden];
      }),
      ['play', ch, step, true, true],
    );
    await checkpoint(ch, step);
  }
  // Managed Chromium can deny file: navigation. Serve these same assets
  // from memory via Playwright in that case. No network or server is needed.
  try {
    await page.goto(new URL('index.html', bundle).href);
  } catch (e) {
    if (!e.message.includes('ERR_BLOCKED_BY_ADMINISTRATOR')) throw e;
    errors.length = 0;
    const origin = 'http://localhost';
    await page.route('**/*', (route) => {
      const url = new URL(route.request().url());
      if (url.origin !== origin || !/^\/[\w.-]+$/.test(url.pathname)) return route.abort();
      return route.fulfill({ path: fileURLToPath(new URL(url.pathname.slice(1), bundle)) });
    });
    await page.goto(origin + '/index.html');
  }
  assert.equal(await page.locator('[data-go="continue"]').count(), 0);
  await click('controls');
  await click('back');
  await click('settings');
  await page.locator('#quiet').check();
  await click('back');
  await begin('new', 0);
  await page.keyboard.press('f');
  assert.equal(await page.evaluate(() => window.testUI.game.light.visible), false);
  await page.keyboard.press('f');
  await page.keyboard.press('p');
  await begin('resume', 0);
  for (let ch = 0; ch < chapters.length; ch++) {
    if (ch) await begin('next', ch);
    await page.keyboard.press('e');
    await page.waitForFunction(() => window.testUI.game.voice.readyState >= 2);
    assert.ok((await page.locator('#subtitle').textContent()).includes(chapters[ch].tape));
    assert.deepEqual(
      (await read()).tapes,
      Array.from({ length: ch + 1 }, (_, i) => i),
    );
    await run('puzzle');
    await checkpoint(ch, 1);
    if (ch === 0) {
      await page.reload();
      await begin('continue', ch, 1);
      assert.equal(await page.evaluate(() => window.testUI.opts.quiet), true);
    }
    await run('puzzle');
    await checkpoint(ch, 2);
    if (ch === 0) {
      await run('caught');
      await begin('retry', ch, 2);
    }
    await run('escape');
    if (ch < 2) {
      await checkpoint(ch + 1, 0);
      assert.equal(await page.locator('#panel h2').textContent(), chapters[ch].title);
    } else await checkpoint(ch, 3);
    console.log('Passed chapter', ch + 1, chapters[ch].title);
  }
  for (const [i, [name, story]] of endings.entries()) {
    if (i) await begin('choice', 2, 3);
    await run('choose', i);
    assert.equal(await page.locator('#panel h2').textContent(), name);
    assert.ok((await page.locator('#panel').textContent()).includes(story));
    assert.equal((await read()).checkpoint, undefined);
    console.log('Passed ending', name);
  }
  await click('menu');
  assert.equal(await page.locator('[data-go="continue"]').count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    'Offline walkthrough passed. All tapes, six puzzles, saves, retry, three chases and both endings.',
  );
} finally {
  await browser.close();
}
