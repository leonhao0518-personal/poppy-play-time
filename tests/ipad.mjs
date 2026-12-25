import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium, devices } from 'playwright-core';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, ['build.js', '--test'], { cwd: fileURLToPath(root), stdio: 'inherit' });
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
});

try {
  // Use actual browser touch input in a tablet viewport. This emulates iPad
  // dimensions and gestures in Chromium, without claiming to run iPadOS.
  const page = await browser.newPage(devices['iPad Mini landscape']);
  page.setDefaultTimeout(45000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost' || !/^\/[\w.-]+$/.test(url.pathname)) return route.abort();
    return route.fulfill({ path: fileURLToPath(new URL('test-results/build' + url.pathname, root)) });
  });
  await page.goto('http://localhost/index.html');

  const tap = (selector) => page.locator(selector).tap();
  const menu = (action) => tap('[data-go="' + action + '"]');
  const mode = (expected) => page.waitForFunction((value) => window.testUI.mode === value, expected);
  const client = await page.context().newCDPSession(page);
  const fingers = (type, ...touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints });
  const stick = () => page.evaluate(() => window.testUI.game.stick);

  assert.ok(await page.locator('body.touch').count(), 'Tablet controls did not activate');
  await menu('controls');
  await menu('practice');
  await mode('play');
  await page.evaluate(() => {
    // The first scene drew normally. Avoid redundant GPU work while testing inputs.
    const g = window.testUI.game;
    if (!g.renderer.info.render.calls) throw new Error('No WebGL drawing');
    g.renderer.render = () => g.cam.updateMatrixWorld();
  });
  page.setDefaultTimeout(15000);
  await fingers('touchStart', { id: 1, x: 512, y: 380 });
  await mode('practiceEnd');
  await fingers('touchEnd');
  await menu('menu');
  await menu('new');
  await mode('play');

  // A tap on the unobstructed floor starts walking and stops on arrival.
  await page.touchscreen.tap(512, 538);
  await page.waitForFunction(() => window.testUI.game.destination.visible);
  await page.waitForFunction(() => !window.testUI.game.destination.visible);
  assert.ok(await page.evaluate(() => window.testUI.game.cam.position.z < 4));
  console.log('Passed screen-hold escape and tap to walk.');

  const box = await page.locator('#stick').boundingBox();
  const thumb = { id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const forward = { ...thumb, y: thumb.y - box.height * 0.39 };
  async function walk() {
    await fingers('touchStart', thumb);
    await fingers('touchMove', forward);
    await page.waitForFunction(() => window.testUI.game.stick[1] > 0.4);
  }
  const startZ = await page.evaluate(() => window.testUI.game.cam.position.z);
  await walk();
  const look = { id: 2, x: 640, y: 340 };
  await fingers('touchStart', forward, look);
  await fingers('touchMove', forward, { ...look, x: 745, y: 395 });
  await page.waitForFunction((z) => {
    const g = window.testUI.game;
    return Math.abs(g.cam.rotation.y) > 0.05 && g.cam.position.z < z && g.stick[1] > 0.4;
  }, startZ);
  await fingers('touchEnd');
  assert.deepEqual(await stick(), [0, 0], 'Stick stayed pressed after two-finger release');

  const heading = await page.evaluate(() => window.testUI.game.cam.rotation.y);
  await tap('#turnButton');
  await page.waitForFunction((start) => {
    const rotation = window.testUI.game.cam.rotation;
    return Math.cos(rotation.y - start) < -0.99 && Math.abs(rotation.x) < 0.02;
  }, heading);

  await tap('#lightButton');
  assert.equal(await page.evaluate(() => window.testUI.game.light.visible), false);
  await tap('#lightButton');
  assert.equal(await page.evaluate(() => window.testUI.game.light.visible), true);
  await tap('#hintButton');
  await page
    .getByText(/Tool Crib/i)
    .first()
    .waitFor();
  // Secondary touches do not synthesize a compatibility click. Open the
  // map with a second finger while the first is steering the joystick.
  const map = await page.locator('#mapButton').boundingBox();
  await walk();
  await fingers('touchStart', forward, { id: 2, x: map.x + map.width / 2, y: map.y + map.height / 2 });
  await fingers('touchEnd');
  await page.locator('svg.plan').waitFor();
  await tap('[data-field="resume"]');
  await mode('play');
  await tap('#pause');
  await mode('pause');
  await menu('resume');
  await mode('play');

  // Losing focus mid-drag must stop the player before the finger lifts.
  await walk();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await mode('pause');
  assert.deepEqual(await stick(), [0, 0]);
  await fingers('touchEnd');
  await menu('resume');
  await mode('play');

  console.log('Passed multitouch, turn, light, hint, map and pause.');

  // Project the world object onto the visible canvas. The crosshair should
  // miss, so a center-only tap implementation cannot pass this check.
  async function target(type, index = 0) {
    const point = await page.evaluate(
      ([type, index]) => {
        const g = window.testUI.game;
        const device = g.world.devices.find((d) => d.type === type && (d.id ?? d.index) === index);
        if (type !== 'link') {
          g.cam.position.copy(device.hit).addScaledVector(device.norm, 3.8);
          g.cam.lookAt(device.hit);
          if (type !== 'terminal') g.cam.rotation.y += 0.5;
        }
        g.update(1 / 60);
        g.cam.updateMatrixWorld();
        const p = device.hit.clone().project(g.cam);
        const b = document.querySelector('#scene').getBoundingClientRect();
        return {
          x: b.x + (b.width * (1 + p.x)) / 2,
          y: b.y + (b.height * (1 - p.y)) / 2,
          centered: g.aim().d === device,
        };
      },
      [type, index],
    );
    assert.equal(point.centered, type === 'terminal', 'Unexpected reticle position for ' + type);
    if (type === 'terminal') await tap('#use');
    else await page.touchscreen.tap(point.x, point.y);
  }
  await target('manual');
  await page.locator('.memo').waitFor();
  await tap('[data-field="resume"]');
  await target('kit');
  assert.ok(await page.evaluate(() => window.testUI.game.equipment));

  await walk();
  await page.setViewportSize(devices['iPad Mini'].viewport);
  await page.waitForFunction(() => window.testUI.game.cam.aspect < 1);
  assert.deepEqual(await stick(), [0, 0], 'Rotation did not cancel movement');
  await fingers('touchEnd');
  await target('terminal');
  await tap('[data-part="0"]');
  assert.equal(await page.evaluate(() => window.testUI.game.progress.desk[0].draft.moves), 1);
  await tap('[data-op="undo"]');
  await tap('[data-op="leave"]');

  // The full campaign test solves both terminals. Here isolate direct
  // socket taps in portrait, including the automatic choice of cable.
  await page.evaluate(() => {
    const g = window.testUI.game;
    g.progress.desk = [
      { read: true, solved: true },
      { read: true, solved: true },
    ];
    g.cam.position.set(0, 1.66, 4.2);
    g.cam.rotation.set(0, 0, 0, 'YXZ');
    g.setGoal();
  });
  await target('link', 0);
  await page.waitForFunction(() => window.testUI.game.a[0].mode === 'hold');
  await target('link', 1);
  await page.waitForFunction(() => window.testUI.game.progress.open);
  assert.deepEqual(errors, []);
  console.log('Tablet touch walkthrough passed in landscape and portrait.');
} finally {
  await browser.close();
}
