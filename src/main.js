import { field } from './field.js';
import { icon } from './icons.js';
import { Sound } from './audio.js';
import { Game } from './game.js';
import { chapters, endings, num } from './script.js';
import { patina } from './surface.js';

const el = (id) => document.getElementById(id),
  panel = el('panel'),
  view = el('scene'),
  screen = el('display');
const query = (s) => document.querySelector(s);
const touch = matchMedia('(pointer:coarse)').matches;
const signal = (text) => '<div class="signal"><i></i>' + text + '</div>';
const title = (sub, name) => signal(sub) + '<h2>' + name + '</h2>';
const menu = (...list) =>
  '<nav>' +
  list
    .filter(Boolean)
    .map(
      ([id, ico, txt], i) =>
        '<button data-go="' +
        id +
        '" class="menuitem ' +
        (!i ? 'selected' : '') +
        '">' +
        icon(ico) +
        txt +
        '</button>',
    )
    .join('') +
  '</nav>';
const back = '<button class="back" data-go="back">' + icon('back') + 'Back</button>';
const prefs = ['settings', 'settings', 'Settings'],
  controls = ['controls', 'controls', 'Controls'],
  exit = ['menu', 'quit', 'Main menu'];
const retrieve = () => {
  try {
    return JSON.parse(localStorage.getItem('channel09.v1')) || {};
  } catch {
    return {};
  }
};
const state = retrieve();
const opts = {
  volume: 0.72,
  speed: 1,
  light: 1,
  quiet: matchMedia('(prefers-reduced-motion:reduce)').matches,
  mute: false,
  ...state.opts,
};
state.opts = opts;
state.tapes = state.tapes || [];
function persist() {
  try {
    localStorage.setItem('channel09.v1', JSON.stringify(state));
  } catch {}
}
function show(id, yes) {
  el(id).hidden = !yes;
}
function glitch() {
  if (!opts.quiet)
    el('flash').animate([{ opacity: 0.3 }, { opacity: 0.02 }, { opacity: 0.11 }, { opacity: 0 }], {
      duration: 240,
    });
}
const ui = {
  ...field,
  tapes: state.tapes,
  mode: 'menu',
  game: null,
  opts,
  s: new Sound(),
  previous: 'menu',
  save(ch, step, progress = null) {
    state.progress = progress;
    state.checkpoint = [ch, step];
    persist();
  },
  tape(ch) {
    if (!state.tapes.includes(ch)) {
      state.tapes.push(ch);
      persist();
    }
  },
  paint(m) {
    const game = this.game;
    if (m === 'menu') {
      return (
        signal('Channel 09   /   Extended cut') +
        '<h1>DEAD<em>AIR</em></h1>' +
        menu(
          state.checkpoint && ['continue', 'play', 'Continue'],
          ['new', state.checkpoint ? 'restart' : 'play', 'New game'],
          ['chapters', 'chapters', 'Chapters'],
          prefs,
          controls,
        )
      );
    }
    if (m === 'pause')
      return (
        title('Channel 09   /   Hold', 'Paused') +
        menu(
          ['resume', 'play', 'Resume'],
          game.step !== 2 && ['map', 'chapters', 'Map & notes'],
          ['retry', 'restart', 'Retry checkpoint'],
          prefs,
          controls,
          exit,
        )
      );
    if (m === 'loading') return title('Please stand by', 'Tuning in…');
    if (m === 'chapters')
      return (
        title('Channel 09', 'Chapters') +
        chapters
          .map(
            (c, i) =>
              '<button class="thumb" data-go="chapter' +
              i +
              '"><b>' +
              num(i + 1) +
              '</b>' +
              c.title +
              icon('play') +
              '</button>',
          )
          .join('') +
        back
      );
    if (m === 'settings') {
      let out = title('Channel 09', 'Settings');
      for (const [id, label, min, max] of [
        ['volume', 'Volume', 0, 100],
        ['speed', 'Look speed', 30, 230],
        ['light', 'Brightness', 50, 220],
      ]) {
        out +=
          '<label class="row">' +
          label +
          ' <input id="' +
          id +
          '" type="range" min="' +
          min +
          '" max="' +
          max +
          '" value="' +
          Math.round(opts[id] * 100) +
          '"><span>' +
          Math.round(opts[id] * 100) +
          '%</span></label>';
      }
      return (
        out +
        '<label class="row">Reduce flicker & motion<input id="quiet" type="checkbox" ' +
        (opts.quiet ? 'checked' : '') +
        '></label>' +
        back
      );
    }
    if (m === 'practiceEnd')
      return (
        title('Practice   /   Complete', 'You got away') +
        '<p>That’s the whole run. In the station, keep holding until you reach the green sign. Your story checkpoint is safe.</p>' +
        menu(['practice', 'rewind', 'Practice again'], exit)
      );
    if (m === 'controls') {
      return (
        title('Field manual', 'Controls') +
        (touch
          ? [
              ['Walk / sprint', 'Drag left stick'],
              ['Look', 'Swipe scene'],
              ['Use / pick up', 'E'],
              ['Fire launchers', 'L / R'],
              ['Map & notes', 'M'],
              ['Escape', 'Hold screen'],
              ['Pause', 'Top right'],
            ]
          : [
              ['Walk forward', 'W / SPACE / MIDDLE CLICK'],
              ['Move / sprint', 'W A S D  /  SHIFT'],
              ['Look', 'MOUSE / ARROWS'],
              ['Use / pick up', 'CLICK / E'],
              ['Fire / release', 'LMB / RMB  ·  Q / R'],
              ['Map & notes', 'M'],
              ['Flashlight / hint', 'F / H'],
              ['Escape', 'HOLD LEFT CLICK OR W'],
              ['Pause', 'ESC / P'],
            ]
        )
          .map(([a, b]) => '<div class="ctrl">' + a + '<b>' + b + '</b></div>')
          .join('') +
        '<div class="manual-actions">' +
        (this.previous === 'menu' ? menu(['practice', 'play', 'Practice escape']) : '') +
        back +
        '</div>'
      );
    }
    if (m === 'failed')
      return (
        title('Tape interrupted', 'Signal lost') +
        '<p>Mr. Noon caught you. Wait until you’re ready. Hold left click, W or the screen all the way to the exit. Steering is automatic.</p>' +
        menu(['retry', 'rewind', 'Try again'], exit)
      );
    if (m === 'finish') {
      if (game.ch < 2)
        return (
          title('Chapter ' + num(game.ch + 1) + '   /   Complete', game.data.title) +
          '<p>' +
          game.data.finish +
          '</p>' +
          menu(['next', 'next', 'Next chapter'], exit)
        );
      const [heading, description] = endings[game.ending];
      return (
        title('End of broadcast   /   ' + num(game.ending + 1), heading) +
        '<p>' +
        description +
        '</p><p>Recordings heard &nbsp; ' +
        state.tapes.length +
        ' / 3</p>' +
        menu(['choice', 'rewind', 'Replay choice'], exit)
      );
    }
    if (m === 'error')
      return (
        title('No video signal', 'WebGL unavailable') +
        '<p>This game needs WebGL 2. Enable graphics acceleration or use a WebGL 2 capable browser.</p>' +
        back
      );
    return '';
  },
  page(mode) {
    if (this.mode === 'play' && mode !== 'play') {
      this.game.pause();
      document.exitPointerLock?.();
    }
    const host = el('consoleHost');
    host.onclick = null;
    host.replaceChildren();
    show('consoleHost', mode === 'field');
    if (mode === 'pause' || mode === 'menu') this.previous = mode;
    this.mode = mode;
    let overlay =
      mode === 'pause' ||
      mode === 'field' ||
      (this.previous === 'pause' && ['settings', 'controls'].includes(mode)) ||
      mode === 'failed';
    screen.classList.toggle('ingame', mode === 'play' || overlay);
    screen.classList.toggle('sub', mode !== 'menu' && mode !== 'play');
    show('ui', mode !== 'play' && mode !== 'field');
    show('hud', mode === 'play');
    show('art', mode !== 'play' && !overlay);
    show('scene', mode === 'play' || overlay);
    el('alarm').style.opacity = 0;
    if (mode === 'play') {
      this.s.mode(this.game.flee ? 'chase' : 'play', this.game.ch);
      this.game.resume();
      this.lock();
      return;
    }
    this.s.mode(
      overlay ? (mode === 'failed' ? 'dead' : 'pause') : mode === 'finish' ? 'end' : 'menu',
      this.game?.ch || 0,
    );
    screen.style.cursor = 'default';
    if (mode === 'field') return;
    panel.innerHTML = '<div>' + this.paint(mode) + '</div>';
    panel.scrollTop = 0;
  },
  async begin(ch, step = 0, saved = null, practice = false) {
    if (this.mode === 'loading') return;
    this.page('loading');
    this.lock();
    glitch();
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    try {
      if (!this.game) this.game = new Game(this);
      this.game.wasSpeaking = false;
      this.game.start(ch, step, saved, practice);
      this.page('play');
      glitch();
    } catch (e) {
      console.error(e);
      document.exitPointerLock?.();
      this.previous = 'menu';
      this.page('error');
    }
  },
  lock() {
    if (!touch && document.pointerLockElement !== screen && screen.requestPointerLock) {
      try {
        screen.requestPointerLock()?.catch(() => {});
      } catch {}
    }
  },
  iconState() {
    const mute = opts.mute || opts.volume === 0,
      q = query('[data-go=sound]');
    q.innerHTML = icon(mute ? 'mute' : 'sound');
    q.setAttribute('aria-label', mute ? 'Unmute' : 'Mute');
    query('[data-go=full]').innerHTML = icon(document.fullscreenElement ? 'shrink' : 'full');
    this.s.volume(mute ? 0 : opts.volume);
    if (this.game) this.game.voice.volume = mute ? 0 : opts.volume;
    document.body.classList.toggle('quiet', opts.quiet);
  },
  finish(choice) {
    if (choice === -1) this.save(this.game.ch + 1, 0);
    else {
      delete state.checkpoint;
      delete state.progress;
      persist();
    }
    this.s.fx('complete');
    glitch();
    this.page('finish');
  },
  practiceEnd() {
    this.s.fx('complete');
    this.page('practiceEnd');
  },
  lose() {
    glitch();
    this.page('failed');
  },
  action(name) {
    if (this.mode === 'loading') return;
    this.s.unlock();
    this.s.fx('click');
    if (name === 'new') return this.begin(0);
    if (name === 'map') return this.showMap();
    if (name === 'practice' || (name === 'retry' && this.game.practice)) return this.begin(0, 2, null, true);
    if (name === 'continue' || name === 'retry') return this.begin(...state.checkpoint, state.progress);
    if (name.startsWith('chapter') && name !== 'chapters') return this.begin(Number(name.at(-1)));
    if (name === 'choice') return this.begin(2, 3);
    if (name === 'next') return this.begin(this.game.ch + 1);
    if (name === 'resume') return this.page('play');
    if (name === 'back') return this.page(this.previous);
    if (name === 'sound') {
      if (!opts.volume) {
        opts.volume = 0.72;
        opts.mute = false;
      } else opts.mute = !opts.mute;
      this.iconState();
      persist();
      if (el('volume')) {
        el('volume').value = opts.volume * 100;
        el('volume').nextElementSibling.textContent = Math.round(opts.volume * 100) + '%';
      }
      return;
    }
    if (name === 'full') {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      else document.documentElement.requestFullscreen?.().catch(() => {});
      return;
    }
    this.page(name);
  },
};
if (__TEST__) window.testUI = ui;
function select(btn) {
  if (!btn?.classList.contains('menuitem') || btn.classList.contains('selected')) return;
  query('.selected')?.classList.remove('selected');
  btn.classList.add('selected');
  ui.s.fx('hover');
}
document.addEventListener('mouseover', (e) => select(e.target.closest('button')));
document.addEventListener('focusin', (e) => select(e.target));
document.addEventListener('click', (e) => {
  let btn = e.target.closest('[data-go]');
  if (btn) ui.action(btn.dataset.go);
});
document.addEventListener('fullscreenchange', () => ui.iconState());
document.addEventListener('input', (e) => {
  if (ui.mode !== 'settings') return;
  const field = e.target,
    k = field.id;
  if (k === 'quiet') opts.quiet = field.checked;
  else {
    opts[k] = Number(field.value) / 100;
    field.nextElementSibling.textContent = field.value + '%';
    if (k === 'volume') opts.mute = false;
  }
  ui.iconState();
  persist();
});
window.addEventListener('keydown', (e) => {
  const k = e.code,
    g = ui.game;
  if (ui.mode === 'field') {
    if (!e.repeat && (k === 'Escape' || k === 'KeyM')) {
      e.preventDefault();
      ui.action('resume');
    }
    return;
  }
  if (ui.mode !== 'play') {
    if (e.repeat) return;
    if (k === 'Escape') {
      if (ui.mode === 'pause') ui.action('resume');
      else if (['settings', 'controls', 'chapters', 'error'].includes(ui.mode)) ui.action('back');
    }
    if (['ArrowDown', 'ArrowUp'].includes(k)) {
      let btns = [...panel.querySelectorAll('button,input')];
      if (!btns.length) return;
      e.preventDefault();
      let index = btns.indexOf(panel.querySelector(':focus') || query('.selected'));
      btns[(index + (k === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length].focus();
    }
    if (k === 'Enter' && document.activeElement === document.body)
      (query('.selected') || panel.querySelector('button'))?.click();
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (k !== 'F11') e.preventDefault();
  if (e.repeat) return;
  g.keys.add(k);
  if (k === 'KeyP' || k === 'Escape') ui.action('pause');
  if (k === 'KeyE') g.use();
  if (k === 'KeyM') ui.action('map');
  if (k === 'KeyF') {
    g.light.visible = !g.light.visible;
    ui.s.fx('click');
  }
  if (k === 'KeyH') g.clue();
  if (k === 'KeyQ' || k === 'KeyR') g.fire(k === 'KeyQ' ? 0 : 1);
});
window.addEventListener('keyup', (e) => ui.game?.keys.delete(e.code));
document.addEventListener('pointerlockchange', () => {
  screen.style.cursor = document.pointerLockElement ? 'none' : 'default';
  if (!document.pointerLockElement && ui.mode === 'play') ui.page('pause');
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && ui.mode === 'play') ui.page('pause');
});
window.addEventListener('blur', () => {
  if (ui.mode === 'play') ui.page('pause');
});
window.addEventListener('resize', () => ui.game?.resize());
screen.addEventListener('contextmenu', (e) => e.preventDefault());
const swipes = new Map();
screen.addEventListener('pointerdown', (e) => {
  if (ui.mode !== 'play' || !(e.target === view || document.pointerLockElement === screen)) return;
  if (ui.game.flee) {
    ui.game.runHeld = true;
    return;
  }
  if (e.button === 1) {
    e.preventDefault();
    ui.lock();
    ui.game.walkButton = true;
    return;
  }
  if (e.pointerType === 'touch') {
    view.setPointerCapture(e.pointerId);
    swipes.set(e.pointerId, [e.clientX, e.clientY]);
    return;
  }
  ui.lock();
  if (e.button === 0 || e.button === 2) ui.game.fire(e.button === 0 ? 0 : 1);
});
document.addEventListener('pointermove', (e) => {
  if (ui.mode !== 'play') return;
  if (e.pointerType === 'touch') {
    const from = swipes.get(e.pointerId);
    if (!from) return;
    ui.game.look((e.clientX - from[0]) * 2.3, (e.clientY - from[1]) * 2.3);
    swipes.set(e.pointerId, [e.clientX, e.clientY]);
  } else if (document.pointerLockElement || e.buttons & 1) ui.game.look(e.movementX, e.movementY);
});
let stickID;
function stickMove(e) {
  if (ui.mode !== 'play' || e.pointerId !== stickID) return;
  const b = el('stick').getBoundingClientRect(),
    dx = e.clientX - b.x - b.width / 2,
    dy = e.clientY - b.y - b.height / 2;
  const m = Math.max(b.width * 0.37, Math.hypot(dx, dy));
  ui.game.stick = [dx / m, -dy / m];
  el('stick').firstElementChild.style.transform = 'translate(' + (dx / m) * 58 + '%,' + (dy / m) * 58 + '%)';
}
el('stick').onpointerdown = (e) => {
  stickID = e.pointerId;
  el('stick').setPointerCapture(stickID);
  stickMove(e);
};
el('stick').onpointermove = stickMove;
for (let ev of ['pointerup', 'pointercancel'])
  document.addEventListener(ev, (e) => {
    if (ui.game) {
      ui.game.walkButton = false;
      ui.game.runHeld = false;
    }
    swipes.delete(e.pointerId);
    if (stickID === e.pointerId) {
      stickID = null;
      ui.game.stick = [0, 0];
      el('stick').firstElementChild.style.transform = 'none';
    }
  });
el('lt').onpointerdown = () => ui.game.fire(0);
el('rt').onpointerdown = () => ui.game.fire(1);
el('use').onpointerdown = () => ui.game.use();
el('headphones').innerHTML = icon('phones') + 'HEADPHONES RECOMMENDED';
el('date').innerHTML = 'SP ' + icon('tape') + ' OCT 31 1989';
el('pause').innerHTML = icon('pause');
if (!document.fullscreenEnabled) query('[data-go=full]').hidden = true;
patina();
ui.iconState();
ui.page('menu');
const counter = query('time');
let prev = performance.now(),
  start = prev;
function frame(now) {
  let dt = Math.max(0.0001, Math.min(0.115, (now - prev) / 1000));
  prev = now;
  if (ui.mode === 'play') {
    const g = ui.game;
    if (dt > 0.046 && g.scale > 0.68) g.fastFrames--;
    else g.fastFrames = Math.min(0, g.fastFrames + 1);
    if (g.fastFrames < -12) {
      g.scale *= 0.81;
      g.resize();
      g.fastFrames = 0;
    }
    g.update(dt);
  } else if (!opts.quiet) {
    let time = (now - start) / 1000;
    counter.textContent = [time / 3600, (time / 60) % 60, time % 60, (time % 1) * 24]
      .map((x) => num(Math.floor(x)))
      .join(':');
  }
  ui.s.update(now / 1000, ui.mode === 'play' ? ui.game.danger : 0);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
