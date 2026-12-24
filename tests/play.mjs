import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { chapters, endings, feeds, logs, wings } from '../src/script.js';
import { routes, stop } from './routes.mjs';
import { solveTerminal } from './puzzleSolutions.mjs';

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
  const centre = -16 * g.step;
  function wait(seconds) {
    for (let i = 0; i < seconds / dt && ui.mode === 'play'; i++) g.update(dt);
  }
  function walk(x, z) {
    g.cam.rotation.set(0, 0, 0, 'YXZ');
    for (let i = 0; i < 240 && ui.mode === 'play'; i++) {
      const dx = x - p.x,
        dz = z - p.z,
        len = Math.hypot(dx, dz);
      if (len < 0.075) break;
      g.stick = [dx / len, -dz / len];
      g.update(dt);
      if (g.flee) break;
    }
    g.resetInput();
    check(Math.hypot(x - p.x, z - p.z) < 0.1, `Path blocked to ${x}, ${z}`);
  }
  function aim(device) {
    check(device && !device.done, 'Expected an active device');
    g.cam.lookAt(device.hit);
    check(g.aim().d === device, 'Cannot aim at ' + device.type + ' ' + (device.id ?? device.index));
  }
  function shoot(device, hand) {
    aim(device);
    check(g.a[hand].mode === 'idle', 'Claw unavailable');
    g.fire(hand);
    check(g.a[hand].mode === 'out', 'Claw did not launch');
    wait(0.8);
  }
  function puzzle() {
    const r = g.step,
      kind = g.data.types[r],
      parts = g.central,
      gate = g.world.gates[r];
    check(g.equipment && g.ready, 'Both terminals must be restored');
    check(!gate.open && gate.collider.height, 'Shutter must start locked');
    if (kind === 'link') {
      const socket = (pair, hand) => parts.find((d) => d.pair === pair && d.index === hand);
      const crossed = parts.length === 4;
      const left = socket(crossed ? 1 : 0, 0);
      shoot(left, 1);
      check(!left.done && g.a[1].mode === 'idle', 'Wrong claw accepted');
      shoot(left, 0);
      check(g.a[0].mode === 'hold', 'First socket did not latch');
      g.fire(0);
      wait(0.5);
      check(g.a[0].mode === 'idle', 'Held cable did not release');
      shoot(left, 0);
      if (crossed) {
        shoot(socket(1, 1), 1);
        check(!left.done && !socket(1, 1).done && g.a[0].mode === 'hold', 'Mismatched pair accepted');
      }
      shoot(socket(0, 1), 1);
      if (crossed) {
        check(!gate.open && g.progress.links === 1, 'A single pair unlocked the double circuit');
        shoot(socket(1, 1), 1);
        shoot(socket(0, 0), 0);
      }
    } else {
      if (kind === 'reel') walk(0, centre + 3);
      // Player solutions decoded from the paired instructions, independent of game logic.
      const sequence = [
        null,
        [3, 2, 1, 3, 1],
        [3, 1, 4, 2, 1, 3],
        null,
        [2, 3, 1, 2, 2, 1, 3],
        [4, 3, 2, 2, 1, 4, 3, 1],
      ][g.ch * 2 + r];
      const numbered = (n) => parts.find((d) => d.index + 1 === n);
      g.clue();
      g.clue();
      check(g.sayEl.textContent.includes(sequence.join('   •   ')), 'Playback clue missing');
      shoot(numbered(sequence[0]), 0);
      check(g.progress.sequence.length === 1 && !gate.open, 'First input not registered');
      shoot(numbered((sequence[1] % parts.length) + 1), 1);
      check(g.progress.sequence.length === 0 && !gate.open, 'Incorrect sequence did not reset');
      sequence.forEach((n, i) => shoot(numbered(n), i % 2));
    }
    wait(0.9);
    check(gate.open && !gate.collider.height && parts.every((d) => d.done), 'Puzzle did not open the shutter');
    walk(0, r === 0 ? -9.4 : -24.82);
    check(g.step === r + 1, 'Checkpoint did not advance');
  }

  // Use the normal mouse, touch and keyboard listeners. Test auto-steering
  // every frame so a shortcut through a collision box cannot pass unnoticed.
  function chase(fail) {
    check(g.flee && g.enemy.root.visible === !g.practice, 'Chase did not begin');
    const origin = p.z;
    wait(5);
    check(p.z === origin && !g.caught && !g.running, 'Moved or caught before starting');
    function hold(on) {
      if (g.ch === 1) {
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: 'KeyW' }));
      } else {
        document
          .querySelector('#scene')
          .dispatchEvent(
            new PointerEvent(on ? 'pointerdown' : 'pointerup', {
              pointerType: g.ch === 2 ? 'touch' : 'mouse',
              bubbles: true,
              button: 0,
            }),
          );
      }
    }
    hold(true);
    wait(0.4);
    check(g.running && p.z < origin, 'Holding did not start escape');
    hold(false);
    if (fail) {
      wait(6);
      check(g.caught && ui.mode === 'failed', 'Stopping too long did not trigger defeat');
      return;
    }
    const stopped = p.z;
    wait(g.practice ? 5 : 0.4);
    check(p.z === stopped && !g.caught, 'Release did not pause movement safely');
    hold(true);
    const turn = g.world.turns[0];
    let cleared = false;
    for (let i = 0; i < 3 * 60 && g.flee; i++) {
      g.update(dt);
      if (Math.abs(p.z - turn.z) < 1) {
        check(-p.x * turn.s > turn.edge + 0.32, 'Auto-steering cut through the barrier');
        cleared = true;
      }
    }
    hold(false);
    check(cleared && !g.caught && !g.flee, 'Short escape did not finish');
    if (g.practice) check(ui.mode === 'practiceEnd', 'Practice did not finish safely');
    else if (g.ch === 2) check(g.step === 3 && ui.mode === 'play', 'Master feed checkpoint missing');
    else check(ui.mode === 'finish' && g.ending === -1, 'Chapter did not finish');
  }

  if (action === 'puzzle') puzzle();
  else if (action === 'escape' || action === 'caught') chase(action === 'caught');
  else if (action === 'centre') {
    walk(0, centre);
    if (!g.equipment) {
      aim(g.central[0]);
      g.fire(0);
      check(g.a[0].mode === 'idle', 'Fired before equipping launchers');
    }
  } else if (action === 'use') {
    const { id, type, path } = arg;
    for (const [x, z] of path) walk(x, z);
    const device = g.world.devices.find((d) => d.type === type && d.id === id);
    aim(device);
    if (type === 'kit') check(g.carrier.visible && !g.equipment, 'Launcher display missing');
    g.use();
    if (type === 'kit') {
      wait(0.1);
      check(g.equipment && !g.carrier.visible, 'Launchers were not equipped');
    } else check(ui.mode === 'field', 'Field interaction failed for ' + type);
  } else if (action === 'back') {
    for (const [x, z] of arg) walk(x, z);
    walk(0, centre);
    if (!g.ready) {
      if (g.data.types[g.step] === 'reel') walk(0, centre + 3);
      shoot(g.central[0], 0);
      walk(0, centre);
      check(
        !g.progress.open && !g.progress.links && !g.progress.sequence.length && g.a[0].mode === 'idle',
        'Studio enabled with only one restored terminal',
      );
    }
  } else if (action === 'choose') {
    if (arg === 2) {
      aim(g.world.devices.find((d) => d.type === 'return'));
      g.use();
      check(ui.mode === 'field', 'Return keypad did not open');
      return;
    }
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
    if (button !== 'practice') await checkpoint(ch, step);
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
  const field = page.locator('#consoleHost');
  async function closeField() {
    assert.equal(await page.evaluate(() => window.testUI.mode), 'field');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => window.testUI.mode), 'play');
  }
  async function wing(id) {
    const path = routes[id],
      manual = stop[id];
    const use = (type, points) => run('use', { id, type, path: points });
    await use('manual', path.slice(0, manual + 1));
    assert.equal(await field.locator('h2').textContent(), wings[id]);
    assert.equal(await field.locator('.memo p').textContent(), logs[id][1]);
    await closeField();
    if (id === 0) {
      await use('kit', [path[4]]);
      assert.ok((await read()).progress.gear);
    }
    await use('terminal', path.slice(id === 0 ? 5 : manual + 1));
    // Save one move, reload in the workshop, and check that both the
    // player's physical location and the unfinished board are restored.
    if (id === 0) {
      await field.locator('[data-part="0"]').click();
      const { progress } = await read();
      assert.ok(progress.gear && progress.desk[0].read);
      assert.equal(progress.desk[0].draft.moves, 1);
      await page.reload();
      await begin('continue', 0);
      assert.deepEqual((await read()).progress, progress);
      await use('terminal', []);
      assert.equal(await field.locator('[data-op="undo"]').isEnabled(), true);
      await field.locator('[data-op="undo"]').click();
      assert.equal((await read()).progress.desk[0].draft.moves, 0);
    }
    await page.evaluate(solveTerminal, id);
    const desk = (await read()).progress.desk[id % 2];
    assert.ok(desk.solved && desk.read && !desk.draft, 'Failed to restore ' + wings[id]);
    assert.equal(await field.locator('.receipt .instruction p').textContent(), feeds[id >> 1].clues[id % 2]);
    await closeField();
    await run('back', path.slice(0, -1).reverse());
    console.log('Restored', wings[id]);
  }

  async function studio(index) {
    await run('centre');
    await wing(2 * index);
    await wing(2 * index + 1);
    await page.keyboard.press('m');
    assert.equal(await field.locator('svg.plan').count(), 1);
    assert.deepEqual(await field.locator('.notes p').allTextContents(), feeds[index].clues);
    await field.locator('[data-field="hint"]').click();
    assert.equal(await field.locator('.hintbox div').textContent(), feeds[index].hint);
    await closeField();
    await run('puzzle');
  }
  assert.equal(await page.locator('[data-go="continue"]').count(), 0);
  await click('settings');
  await page.locator('#quiet').check();
  await click('back');
  await click('controls');
  await begin('practice', 0, 2);
  await run('escape');
  assert.equal((await read()).checkpoint, undefined);
  await click('menu');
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
    await studio(ch * 2);

    await checkpoint(ch, 1);
    if (ch === 0) {
      await page.reload();
      await begin('continue', ch, 1);
      assert.equal(await page.evaluate(() => window.testUI.opts.quiet), true);
    }
    await studio(ch * 2 + 1);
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
    if (i === 2) {
      const press = (n) => field.locator('[data-digit="' + n + '"]').click();
      for (const n of [4, 9, 2]) await press(n);
      assert.equal(await field.locator('output').textContent(), 'NO SIGNAL');
      for (const n of [2, 4, 9]) await press(n);
    }
    assert.equal(await page.locator('#panel h2').textContent(), name);
    assert.ok((await page.locator('#panel').textContent()).includes(story));
    assert.equal((await read()).checkpoint, undefined);
    console.log('Passed ending', name);
  }
  await click('menu');
  assert.equal(await page.locator('[data-go="continue"]').count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    'Offline walkthrough passed. All tapes, launchers, 12 terminals, six studio puzzles, saves, practice, retry, three escapes and three endings.',
  );
} finally {
  await browser.close();
}
