import { icon } from './icons.js';

// iPadOS can report a Mac with a fine pointer when a trackpad is attached.
export const touch =
  matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 0 && /Mac|iPad|iPhone|iPod/.test(navigator.platform));
const el = (id) => document.getElementById(id);
const label = (image, text) => icon(image) + '<span>' + text + '</span>';

export function setAction(game, device) {
  const b = el('use');
  let text = 'Use',
    image = 'use',
    tint = '';
  if (device) {
    const type = device.type;
    if (device.marker) {
      text = { manual: 'Read', kit: 'Take', terminal: 'Open' }[type];
      image = { manual: 'read', kit: 'use', terminal: 'controls' }[type];
    } else if (type === 'tape') {
      text = 'Tape';
      image = 'tape';
    } else if (type === 'return') {
      text = 'Return';
      image = 'controls';
    } else if (game.equipment) {
      image = 'fire';
      if (type === 'link') {
        const arm = game.a[device.index];
        text = arm.mode === 'hold' ? 'Release' : device.index ? 'Link R' : 'Link L';
        tint = device.index ? 'orange' : 'cyan';
      } else if (type === 'choice') text = device.index ? 'On air' : 'Cut';
      else text = (type === 'tone' ? 'Play ' : 'Pull ') + (device.index + 1);
    }
  } else if (game.equipment) {
    image = 'fire';
    text = game.a.some((a) => a.mode === 'hold') ? 'Release' : 'Fire';
  }
  if (b.getAttribute('aria-label') !== text || !b.firstChild) {
    b.innerHTML = label(image, text);
    b.setAttribute('aria-label', text);
  }
  if (b.dataset.tint !== tint) b.dataset.tint = tint;
  b.classList.toggle('ready', !!device);
}

export function installControls(ui, screen, view) {
  const stick = el('stick'),
    knob = stick.firstElementChild;
  const runners = new Set(),
    pressed = new Map();
  let pad = null,
    look = null,
    walker = null;

  let lastTap = null;
  function rememberTap(e) {
    lastTap = { id: e.pointerId, x: e.clientX, y: e.clientY, time: performance.now() };
  }
  function reset() {
    runners.clear();
    pressed.clear();
    pad = look = walker = null;
    knob.style.transform = 'none';
    stick.classList.remove('held');
  }
  function drag(e) {
    const x = (e.clientX - pad.x) / pad.radius,
      y = (e.clientY - pad.y) / pad.radius;
    const r = Math.hypot(x, y);
    // Leave the middle still for a resting thumb, then ramp to a full sprint.
    const scale = Math.max(0, Math.min(1, (r - 0.13) / 0.87)) / Math.max(0.001, r);
    ui.game.stick = [x * scale, -y * scale];
    knob.style.transform = 'translate(' + x * scale * 66 + '%,' + y * scale * 66 + '%)';
  }
  function capture(node, e) {
    if (node.hasPointerCapture?.(e.pointerId) === false) {
      try {
        node.setPointerCapture(e.pointerId);
      } catch {}
    }
  }
  if (touch) {
    el('mapButton').innerHTML = label('map', 'Map');
    el('lightButton').innerHTML = label('light', 'Light');
    el('hintButton').innerHTML = label('hint', 'Hint');
    el('turnButton').innerHTML = label('turn', 'Turn');
    el('use').onclick = () => {
      if (ui.mode === 'play') ui.game.act();
    };
    el('turnButton').onclick = () => {
      if (ui.mode === 'play') ui.game.turnAround();
    };
    el('hintButton').onclick = () => {
      if (ui.mode === 'play') ui.game.clue();
    };
    el('lightButton').onclick = () => {
      if (ui.mode === 'play') ui.toggleLight();
    };
    // iPad browsers can omit the click during or just after a multi-touch
    // gesture. Activate on release, then discard only its duplicate click.
    screen.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled || e.pointerType === 'mouse') return;
      pressed.set(e.pointerId, b);
      capture(b, e);
    });
    screen.addEventListener('pointerup', (e) => {
      const b = pressed.get(e.pointerId);
      pressed.delete(e.pointerId);
      if (!b || b.disabled || !b.isConnected) return;
      const r = b.getBoundingClientRect();
      if (
        e.clientX < r.left - 5 ||
        e.clientX > r.right + 5 ||
        e.clientY < r.top - 5 ||
        e.clientY > r.bottom + 5
      )
        return;
      rememberTap(e);
      b.click();
    });
    for (const type of ['pointercancel', 'lostpointercapture'])
      screen.addEventListener(type, (e) => pressed.delete(e.pointerId));
    screen.addEventListener(
      'click',
      (e) => {
        // A menu or puzzle may already have replaced the original button
        // under the finger. Match the gesture even when its target changed.
        if (
          lastTap &&
          e.isTrusted &&
          (e.detail || e.pointerType === 'touch') &&
          performance.now() - lastTap.time < 700 &&
          (e.pointerId === lastTap.id || Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 24)
        ) {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      },
      true,
    );
    stick.addEventListener('pointerdown', (e) => {
      if (ui.mode !== 'play' || pad || ui.game.flee) return;
      e.preventDefault();
      capture(stick, e);
      ui.game.stopWalking();
      const b = stick.getBoundingClientRect();
      pad = { id: e.pointerId, x: b.x + b.width / 2, y: b.y + b.height / 2, radius: b.width * 0.36 };
      stick.classList.add('held');
      drag(e);
    });
  }
  screen.addEventListener('contextmenu', (e) => e.preventDefault());
  screen.addEventListener('pointerdown', (e) => {
    if (ui.mode !== 'play' || !(e.target === view || document.pointerLockElement === screen)) return;
    if (ui.game.flee) {
      runners.add(e.pointerId);
      ui.game.runHeld = true;
      if (e.target === view) capture(view, e);
      return;
    }
    if (e.button === 1) {
      e.preventDefault();
      ui.lock();
      walker = e.pointerId;
      ui.game.walkButton = true;
      return;
    }
    if (e.pointerType === 'touch' || e.pointerType === 'pen' || (touch && e.button === 0)) {
      e.preventDefault();
      if (look) return;
      capture(view, e);
      look = { id: e.pointerId, x: e.clientX, y: e.clientY, dragged: false };
      return;
    }
    ui.lock();
    if (e.button === 0 || e.button === 2) ui.game.fire(e.button === 0 ? 0 : 1);
  });
  document.addEventListener('pointermove', (e) => {
    if (ui.mode !== 'play') return;
    if (pad?.id === e.pointerId) return drag(e);
    if (look?.id === e.pointerId) {
      const dx = e.clientX - look.x,
        dy = e.clientY - look.y;
      if (!look.dragged && Math.hypot(dx, dy) < 9) return;
      look.dragged = true;
      look.x = e.clientX;
      look.y = e.clientY;
      // Similar turn distance on a Mini and a Pro. Dampen vertical drift.
      const scale = Math.min(2.6, 1500 / Math.min(innerWidth, innerHeight));
      ui.game.look(dx * scale, dy * scale * 0.68);
    } else if (!touch && e.pointerType === 'mouse' && (document.pointerLockElement || e.buttons & 1)) {
      ui.game.look(e.movementX, e.movementY);
    }
  });
  function release(e) {
    const id = e.pointerId,
      g = ui.game;
    if (!g) return;
    if (runners.delete(id)) g.runHeld = runners.size > 0;
    if (walker === id) {
      walker = null;
      g.walkButton = false;
    }
    if (pad?.id === id) {
      pad = null;
      g.stick = [0, 0];
      knob.style.transform = 'none';
      stick.classList.remove('held');
    }
    if (look?.id === id) {
      const start = look;
      look = null;
      if (
        e.type === 'pointerup' &&
        ui.mode === 'play' &&
        !start.dragged &&
        Math.hypot(e.clientX - start.x, e.clientY - start.y) < 9
      ) {
        rememberTap(e);
        const b = view.getBoundingClientRect();
        g.tap((2 * (e.clientX - b.left)) / b.width - 1, 1 - (2 * (e.clientY - b.top)) / b.height);
      }
    }
  }
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(ev, release);
  return { reset };
}
