// The corridors use local coordinates (u, v). Walking away from the soundstage
// takes u from 0 to 27. Every station faces the player coming from the studio.
import { CanvasTexture, SRGBColorSpace } from 'three';
import { canvas, random } from './surface.js';

const half = Math.PI / 2,
  tau = Math.PI * 2;
const ink = 0x11151a,
  iron = 0x383d43,
  zinc = 0x889087,
  brass = 0xb08244;
const cream = 0xe3cda0,
  red = 0x932824,
  teal = 0x256163,
  wood = 0x684133;
const signal = '+fa4832',
  cyan = '+54ffd9',
  yellow = '+ffd36c';
const floorTints = [
  0xeebda2, 0xbda4b8, 0xb2a0ad, 0xd29a8b, 0x7fdada, 0xa4bcde, 0xc9a57d, 0x94a8fe, 0xbfe9ff, 0xeaa567, 0xa3b7ed,
  0xef995f,
];
const lamps = [
  0xfb8c47, 0xf95668, 0xff3622, 0xffb357, 0x36c2e6, 0x88c1fc, 0xdb842f, 0x5682ff, 0xa8ecff, 0xf76b55, 0x89a2fa,
  0xff6e22,
];
const lines = [
  'CUT THE STRINGS',
  'STAND VERY STILL',
  'DO NOT DEVELOP',
  'KEEP APPLAUDING',
  'DO NOT DRINK',
  'HOLD YOUR BREATH',
  'LIVE AFTER DEATH',
  'GROUND THE STAGE',
  'DO NOT THAW',
  'CLAIM YOUR NAME',
  'HE CAN SEE YOU',
  'FEED THE FLAME',
];

// A distressed print for each department, used on the final wall and set flats.
// All images live in the chapter texture cache and are freed with the level.
function print(map, id) {
  const key = 'station-print-' + id;
  if (map.textures.has(key)) return map.textures.get(key);
  const rand = random(485 + id);
  const image = canvas(384, 512, (c, w, h) => {
    const pale = '#f1e1b9',
      black = '#1b1719';
    const tint = [
      '#a73e29',
      '#71283a',
      '#164958',
      '#23555a',
      '#14466a',
      '#175571',
      '#83632b',
      '#4b4471',
      '#546980',
      '#af3f28',
      '#233e7a',
      '#943318',
    ][id];
    const disc = (x, y, r, color) => {
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fill();
    };
    c.fillStyle = pale;
    c.fillRect(0, 0, w, h);
    c.fillStyle = tint;
    c.fillRect(11, 11, w - 22, h - 22);
    c.save();
    c.beginPath();
    c.rect(17, 78, w - 34, 319);
    c.clip();
    c.translate(192, 238);
    c.fillStyle = '#ffb745';
    for (let i = 0; i < 16; i++) {
      c.rotate(tau / 16);
      c.beginPath();
      c.moveTo(-18, 89);
      c.lineTo(15, 89);
      c.lineTo(3, 147 + rand() * 29);
      c.fill();
    }
    disc(0, 0, 107, black);
    disc(0, 0, 99, id === 8 ? '#95cce3' : '#e39043');
    if (id === 2 || id === 7 || id === 10) {
      c.fillStyle = pale;
      c.beginPath();
      c.moveTo(-90, 1);
      c.quadraticCurveTo(0, -95, 90, 1);
      c.quadraticCurveTo(0, 95, -90, 1);
      c.fill();
      disc(0, 0, 47, black);
      disc(0, 0, 28, tint);
      disc(0, 0, 21, black);
      disc(-11, -10, 9, pale);
    } else {
      for (const s of [-1, 1]) {
        disc(s * 36, -14, 22, black);
        disc(s * 36, -14, 3, pale);
        disc(s * 64, 16, 15, '#af412c');
      }
      c.beginPath();
      c.moveTo(-65, 23);
      c.quadraticCurveTo(0, 62, 65, 23);
      c.quadraticCurveTo(0, 125, -65, 23);
      c.fillStyle = black;
      c.fill();
      for (let j = -4; j <= 4; j++) {
        c.fillStyle = pale;
        c.fillRect(j * 11 - 4, 44 - j * j * 0.62, 8, 8);
      }
    }
    c.restore();
    c.fillStyle = black;
    c.fillRect(11, 11, w - 22, 54);
    c.fillRect(11, 408, w - 22, 93);
    c.textAlign = 'center';
    c.fillStyle = pale;
    c.font = '25px Plex,monospace';
    c.fillText('C H A N N E L   0 9', 192, 46, 325);
    c.font = '48px Anton,sans-serif';
    c.fillText(lines[id], 192, 474, 334);
    for (let j = 0; j < 960; j++) {
      c.globalAlpha = 0.06 + rand() * 0.33;
      c.fillStyle = rand() < 0.7 ? '#110c07' : '#ffe8c1';
      c.fillRect(rand() * w, rand() * h, rand() ** 5 * 17 + 1, rand() ** 5 * 36 + 1);
    }
  });
  const tex = new CanvasTexture(image);
  tex.colorSpace = SRGBColorSpace;
  map.textures.set(key, tex);
  return tex;
}

export function buildWing(kit, id, title) {
  const side = id % 2 ? 1 : -1,
    middle = -16 * (Math.floor(id / 2) % 2);
  const X = (u) => side * (9 + u),
    Z = (v) => middle + v;
  const inwards = -side * half,
    rand = random(2873 + id),
    { map } = kit;
  const box = (u, y, v, du, h, dv, c, ry = 0, rx = 0, rz = 0) =>
    kit.box(X(u), y, Z(v), du, h, dv, c, ry, rx, rz);
  const rod = (u, y, v, a, b, d, r, c) => kit.rod(X(u), y, Z(v), X(a), b, Z(d), r, c);
  const light = (u, y, v, c, power, range) => kit.point(X(u), y, Z(v), c, power, range);
  const sign = (u, y, v, w, h, text, fg, bg, ry = inwards) =>
    kit.sign(X(u), y, Z(v), w, h, text, fg, bg, true, ry);
  const image = (u, y, v, w, h, tex, ry = inwards, kind = 'matte', tint = 0xffffff, repeat = 1) =>
    kit.panel(X(u), y, Z(v), w, h, tex, ry, 0, kind, tint, repeat);
  const face = (u, y, v, r, d, c) => rod(u - d / 2, y, v, u + d / 2, y, v, r, c);
  const glow = (u, y, v, w, h, c, ry = inwards) => image(u, y, v, w, h, map.blur, ry, 'glow', c);
  const pool = (u, v, w, d, c) => kit.glow(X(u), 0.028, Z(v), w, d, c, -half);
  function solid(u, v, w, d, h = 6) {
    kit.block(X(u), Z(v), w, d, h);
    kit.shadow(X(u), Z(v), w + 1.65, d + 1.7);
  }
  const poster = print(map, id);
  const metal = id >= 4 ? 0x373e42 : id % 2 ? 0x543038 : 0x433638;
  const paint = id >= 4 ? (id === 11 ? 0xa44423 : 0x367276) : 0x91392b;
  const accent = lamps[id];

  // Reinforced walls, old studio smoke baffles, and half-height partitions.
  function wall(u, from, to, height = 4.5, color = metal) {
    const d = to - from,
      v = (to + from) / 2;
    solid(u, v, 0.44, d, height);
    box(u, height / 2, v, 0.44, height, d, color);
    for (const edge of [from + 0.105, to - 0.105]) box(u, height / 2, edge, 0.53, height, 0.21, iron);
    box(u, 0.24, v, 0.5, 0.45, d, ink);
    box(u, height - 0.115, v, 0.52, 0.23, d, iron);
    if (height > 2.4) {
      box(u, 1.12, v, 0.47, 0.27, d, paint);
      box(u, 1.39, v, 0.47, 0.037, d, brass);
    }
    image(
      u - 0.233,
      height - 0.43,
      v,
      d - 0.42,
      0.26,
      map.stripe,
      inwards,
      'matte',
      0xf6d2ae,
      Math.max(1, d / 2),
    );
  }
  function rail(u1, u2, v, h = 3.8) {
    const w = u2 - u1,
      m = (u1 + u2) * 0.5;
    solid(m, v, w, 0.4, h);
    box(m, h * 0.5, v, w, h, 0.4, metal);
    for (let p of [u1 + 0.15, u2 - 0.15]) box(p, h * 0.5, v, 0.3, h, 0.45, iron);
    box(m, h - 0.25, v, w, 0.12, 0.42, brass);
    box(m, 1, v, w, 0.18, 0.42, paint);
  }
  function board(u, v, kind) {
    const manual = kind === 'manual',
      color = manual ? yellow : cyan,
      hd = manual ? '#ffcf60' : '#6dffdf';
    const h = manual ? 2.38 : 2.54;
    // The target point sits just forward of the case. u,v marks its front.
    solid(u + 0.53, v, 1.15, 2.25, h);
    box(u + 0.53, h / 2, v, 0.92, h, 2.1, manual ? wood : iron);
    box(u + 0.5, 0.14, v, 1.1, 0.28, 2.23, ink);
    box(u + 0.52, h - 0.035, v, 1.14, 0.12, 2.25, ink);
    box(u + 0.5, h - 0.125, v, 1.1, 0.055, 2.18, color);
    box(u + 0.045, 1.55, v, 0.13, 1.28, 1.98, ink);
    if (manual) {
      // Clip-board, yellow fabric spine, lamp, ruled paper and red seals.
      box(u - 0.035, 1.55, v, 0.105, 1.08, 0.94, 0xd29a3a);
      box(u - 0.1, 1.55, v, 0.03, 0.94, 0.78, 0xfbecbe);
      for (let j = 0; j < 5; j++)
        box(u - 0.13, 1.34 + j * 0.082, v + 0.027, 0.023, 0.029, j === 3 ? 0.34 : 0.57, 0x463932);
      box(u - 0.13, 1.87, v, 0.055, 0.16, 0.55, 0x812a23);
      box(u - 0.14, 2.03, v, 0.07, 0.09, 0.35, zinc);
      for (let j = 0; j < 5; j++) box(u - 0.12, 1.18 + 0.19 * j, v - side * 0.432, 0.068, 0.036, 0.126, zinc);
      for (let s of [-1, 1]) {
        box(u - 0.04, 1.53, v + s * 0.748, 0.07, 1.02, 0.264, brass);
        box(u - 0.09, 1.53, v + s * 0.748, 0.06, 0.87, 0.107, color);
      }
      box(u - 0.24, 2.28, v, 0.61, 0.14, 1.66, 0x453633);
      box(u - 0.48, 2.22, v, 0.15, 0.05, 1.48, color);
    } else {
      box(u - 0.072, 1.64, v, 0.16, 1.04, 1.55, teal);
      image(u - 0.16, 1.64, v, 1.35, 0.88, map.screen('noise'), inwards, 'lit', 0x48e6b7);
      box(u - 0.18, 1.64, v, 0.047, 0.54, 0.87, ink);
      sign(u - 0.209, 1.64, v, 0.82, 0.47, 'CH 09', hd, '#052a25');
      for (let s of [-1, 1]) box(u - 0.1, 1.62, v + s * 0.892, 0.06, 0.95, 0.054, color);
      box(u - 0.165, 0.905, v, 0.57, 0.12, 2.05, ink);
      for (let j = 0; j < 9; j++)
        box(u - 0.296, 1, v + (j - 4) * 0.183, 0.21, 0.082, 0.141, j === 8 ? cyan : j === 0 ? signal : zinc);
      for (let j = 0; j < 4; j++) box(u + 0.04, 0.408 + j * 0.083, v, 0.12, 0.04, 1.61, ink);
    }
    const label = manual ? 'MANUAL' : 'TERMINAL';
    box(u + 0.38, h + 0.281, v, 0.2, 0.58, 2.46, ink);
    sign(u + 0.261, h + 0.28, v, 2.4, 0.526, label, hd, '#131719');
    glow(u - 0.289, 1.61, v, 3.6, 3.3, hd);
    pool(u - 0.56, v, 4.56, 4.9, hd);
    light(u - 1.1, 2.4, v, manual ? 0xffb342 : 0x34ffcf, 13, 6.2);
    kit.station(kind, X(u - 0.29), manual ? 1.55 : 1.64, Z(v), inwards);
  }

  // Recessed work lights and worn painted chevrons connect each manual to
  // its console. Waypoints run along the middle of the usable passage.
  function route(points, color) {
    for (let i = 1; i < points.length; i++) {
      let [u, v] = points[i - 1],
        du = points[i][0] - u,
        dv = points[i][1] - v;
      const len = Math.hypot(du, dv),
        count = Math.max(1, Math.round(len / 3.1));
      du /= len;
      dv /= len;
      for (let j = 0; j < count; j++) {
        let t = ((j + 0.5) * len) / count;
        for (let k of [-1, 1]) {
          let angle = Math.atan2(-dv, side * du) + k * 0.65;
          box(
            u + du * t - side * Math.cos(angle) * 0.213,
            0.021,
            v + dv * t + Math.sin(angle) * 0.213,
            0.48,
            0.018,
            0.092,
            color,
            angle,
          );
        }
      }
    }
  }
  function trail(goldPath, bluePath) {
    const [a, b] = goldPath.at(-1),
      [c, d] = bluePath.at(-1);
    // The field map traces the way back once a wing has been repaired.
    kit.trace([[0.35, 0], ...goldPath, ...bluePath].map(([u, v]) => [X(u), v]));
    board(a + 1.69, b, 'manual');
    board(c + 1.69, d, 'terminal');
    route([[0.35, 0], ...goldPath], yellow);
    route([[a, b], ...bluePath], cyan);
  }
  // Suspended costume forms and empty masks.
  function dummy(u, v, shift = 0, tone = 0x445164) {
    const y = 1.76 + shift;
    if (shift) rod(u, y + 0.19, v, u, 5.8, v, 0.019, 0x776344);
    else {
      rod(u, 0.035, v, u, y - 0.49, v, 0.062, iron);
      box(u, 0.07, v, 0.6, 0.14, 0.71, ink);
    }
    rod(u, y - 0.87, v, u, y - 0.42, v, 0.233, tone);
    rod(u, y - 0.42, v - 0.273, u, y - 0.42, v + 0.273, 0.168, tone);
    rod(u, y - 0.33, v, u, y + 0.13, v, 0.117, brass);
    rod(u, y - 0.155, v, u, y + 0.21, v, 0.219, 0xe0c19b);
    for (let k of [-1, 1]) {
      face(u - 0.212, y + 0.046, v + k * 0.094, 0.052, 0.032, ink);
      rod(u, y - 0.39, v + k * 0.293, u - 0.054, y - 0.95, v + k * 0.365, 0.08, tone);
      rod(u - 0.054, y - 0.95, v + k * 0.365, u - 0.078, y - 1.16, v + k * 0.33, 0.069, cream);
    }
    face(u - 0.21, y - 0.089, v, 0.052, 0.025, 0x622123);
  }
  function drum(u, v, r, h, c, hot = false) {
    solid(u, v, r * 1.86, r * 1.86, h);
    rod(u, 0.15, v, u, h, v, r, c);
    for (const y of [0.22, h * 0.62, h - 0.16]) rod(u, y - 0.09, v, u, y + 0.09, v, r + 0.06, iron);
    rod(u, 0, v, u, 0.2, v, r + 0.05, ink);
    rod(u, h, v, u, h + 0.11, v, r * 0.84, zinc);
    rod(u, h + 0.11, v, u, 5.8, v, r * 0.18, iron);
    face(u - r, 1.55, v, 0.305, 0.12, ink);
    face(u - r - 0.066, 1.55, v, 0.237, 0.03, hot ? '+ff7728' : cream);
    rod(u - r - 0.115, 1.55, v, u - r - 0.115, 1.685, v + 0.14, 0.027, ink);
    box(u - r - 0.05, 0.9, v, 0.052, 0.053, r * 0.59, hot ? signal : cyan);
  }
  function steelDoors(u, v, w, h, col) {
    solid(u, v, w, 0.84, h);
    box(u, h / 2, v, w, h, 0.84, col);
    for (const dy of [0.14, h - 0.12]) box(u, dy, v, w, 0.12, 0.96, ink);
    for (let i = 0; i < Math.ceil(w); i++) {
      const x = u - w * 0.5 + ((i + 0.5) * w) / Math.ceil(w);
      box(x, h * 0.5, v, w / Math.ceil(w) - 0.065, h - 0.35, 0.89, paint);
      for (let j of [h - 0.52, h - 0.67, h - 0.82]) box(x, j, v, 0.53, 0.076, 0.923, ink);
      box(x + 0.24, 1.26, v, 0.13, 0.24, 0.981, zinc);
    }
  }
  function tower(u, v) {
    solid(u, v, 2.55, 2.55, 2.9);
    rod(u, 0, v, u, 0.6, v, 1.36, iron);
    rod(u, 0.6, v, u, 3.68, v, 0.46, brass);
    for (let j = 0; j < 10; j++) {
      rod(u, 0.66 + j * 0.257, v, u, 0.755 + j * 0.257, v, 0.68, j % 3 ? 0x343339 : 0x6e7079);
    }
    for (let j = 0; j < 3; j++) rod(u, 3.28 + j * 0.21, v, u, 3.432 + j * 0.21, v, 1.25 - 0.21 * j, 0x9cc2d3);
    rod(u, 3.9, v, u, 5.8, v, 0.12, zinc);
    for (let s of [-1, 1]) {
      let prev = [u, 3.68, v + 1.32 * s];
      for (let j = 1; j <= 6; j++) {
        const next = [u + rand() - 0.5, 3.53 + rand() * 1.2, v + (1.32 + j * 0.55) * s];
        rod(...prev, ...next, 0.022, '+a6caff');
        prev = next;
      }
      rod(prev[0], prev[1], prev[2], prev[0], 5.89, prev[2], 0.08, zinc);
    }
    glow(u - 1.28, 3.61, v, 6, 4, 0x3e65ff);
  }
  function scaffold(u, v) {
    solid(u, v, 1.45, 1.45, 5.9);
    for (let k of [-1, 1]) {
      for (let q of [-1, 1]) rod(u + 0.68 * k, 0, v + 0.68 * q, u + 0.68 * k, 5.9, v + 0.68 * q, 0.074, iron);
      for (let j = 0; j < 4; j++)
        rod(u - 0.68, j * 1.46, v + 0.68 * k, u + 0.68, j * 1.46 + 1.46, v - 0.68 * k, 0.042, zinc);
    }
    box(u, 5.8, v, 1.5, 0.15, 1.5, signal);
  }
  function rack(u, v, w, ice = false) {
    solid(u, v, w, 1.7, 4.55);
    for (const s of [-1, 1])
      for (const q of [-1, 1]) box(u + s * (w / 2 - 0.07), 2.27, v + q * 0.77, 0.15, 4.55, 0.15, iron);
    for (let j = 0; j < 4; j++) {
      box(u, 0.12 + j * 1.46, v, w, 0.15, 1.7, ice ? zinc : brass);
      if (j === 3) continue;
      const n = Math.round(w / 1.9);
      for (let i = 0; i < n; i++) {
        if ((i + j + id) % 7 === 4) continue;
        const p = u - w / 2 + ((i + 0.5) * w) / n,
          h = 0.72 + rand() * 0.53;
        box(p, 0.2 + h / 2 + j * 1.46, v, w / n - 0.4, h, 1.31, ice ? 0x829187 : wood);
        box(p, 0.2 + h / 2 + j * 1.46, v, 0.158, h + 0.011, 1.338, ice ? cream : brass);
      }
    }
  }

  // Shell, return hatch and practical lighting.
  kit.panel(X(13.5), 0, Z(0), 27, 16, map.floor, 0, -half, 'matte', floorTints[id], 4.5, 16 / 6);
  box(13.5, 6.09, 0, 27, 0.18, 16, 0x222426);
  for (const k of [-1, 1]) {
    image(13.5, 3, k * 7.985, 27, 6, map.wall, k === 1 ? Math.PI : 0, 'matte', floorTints[id], 6.75);
    kit.block(X(13.5), Z(k * 8.08), 27, 0.16, 6);
    box(13.5, 0.126, k * 7.923, 27, 0.25, 0.12, ink);
    rod(0.15, 5.27, 6.95 * k, 26.89, 5.27, 6.95 * k, 0.128, paint);
    for (let u of [1, 8.2, 15.75, 22.9, 26.8]) box(u, 2.96, 7.88 * k, 0.234, 5.91, 0.234, iron);
  }
  image(26.98, 3, 0, 16, 6, map.wall, inwards, 'matte', floorTints[id], 4);
  kit.block(X(27.1), Z(0), 0.2, 16, 6);
  sign(0.23, 4.19, 0, 3.5, 0.56, 'STUDIO', '#fff4de', '#81352b', side * half);
  for (let v of [-1.93, 1.93]) box(0.175, 2, v, 0.12, 3.82, 0.076, '+ea7b55');
  kit.panel(X(0.28), 0.014, Z(0), 0.49, 3.73, map.stripe, 0, -half, 'matte', 0xffd6b1);
  sign(26.916, 4.84, 0, 8.11, 1.1, title.toUpperCase(), '#e7c892', '#241e22');
  for (let u of [2.5, 9.5, 16.5, 23.5]) {
    box(u, 5.69, 0, 0.32, 0.26, 16, iron);
    const v = rand() * 5 - 2.5;
    box(u, 5.42, v, 0.49, 0.35, 2.95, ink);
    box(u, 5.223, v, 0.306, 0.069, 2.66, u === 9.5 ? 0x655a47 : '+' + accent.toString(16).padStart(6, '0'));
    glow(u - 0.2, 5.12, v, 3.9, 2.35, accent);
    if (u === 2.5 || u === 16.5) {
      light(u, 4.65, v, accent, 45, 12);
      pool(u, v, 7.5, 7.5, accent);
    }
    for (const s of [-1, 1]) box(u, 4.92, s * 7.17, 0.26, 2.31, 0.26, iron, 0, s * 0.72);
  }
  image(23.8, 2.83, -7.91, 3, 4, poster, 0);
  for (let i = 0; i < 7; i++) {
    const f = i / 7;
    rod(
      2.5 + f * 7,
      5.6 - 1.25 * Math.sin(f * Math.PI),
      2.2,
      3.5 + f * 7,
      5.6 - 1.25 * Math.sin((f + 1 / 7) * Math.PI),
      2.2,
      0.036,
      ink,
    );
  }
  switch (id) {
    case 0: {
      // Prop workshop. A disassembled mascot, scattered blocks, and old flats.
      wall(6, -8, 2.38);
      wall(15.7, -2.5, 8);
      wall(21.25, -8, 2, 1.72);
      sign(15.4, 3.96, -0.55, 3.1, 0.58, 'TOOL CRIB', '#ffcf59', '#372111');
      trail(
        [
          [3.65, 0],
          [3.65, 4.8],
          [11.7, 4.8],
        ],
        [
          [11.7, -4.82],
          [18.5, -4.82],
          [18.5, 4.4],
          [23.68, 4.4],
        ],
      );
      image(5.72, 2.32, -0.11, 2.44, 3.24, poster);
      for (let k = 0; k < 4; k++) {
        const v = -6.91 + k * 1.7,
          h = 1.25 + rand() * 1.45;
        solid(4.94, v, 1.5, 1.38, h);
        box(4.94, h / 2, v, 1.5, h, 1.38, k % 2 ? teal : wood);
        sign(4.16, h * 0.55, v, 1.07, 1.07, 'NOON'[k], '#f0d699', '#51231b');
        kit.star(X(4.94), h + 0.5, Z(v), 0.58, 0xfead49);
      }
      for (let v of [-6.25, -4.25, -2.25]) {
        solid(9.2, v, 1.41, 1.34, 3.75);
        dummy(9.2, v, rand() + 0.51, rand() > 0.5 ? red : teal);
      }
      for (let v of [-2.9, 0, 2.9]) {
        face(26.87, 2.25, v, 0.226, 0.28, iron);
        face(26.6, 2.25, v, 0.93, 0.34, brass);
        face(26.4, 2.25, v, 0.73, 0.11, red);
        face(26.3, 2.25, v, 0.24, 0.14, iron);
        for (let k = 0; k < 8; k++)
          box(
            26.6,
            2.25 + Math.sin((k * tau) / 8) * 0.98,
            v + Math.cos((k * tau) / 8) * 0.98,
            0.295,
            0.41,
            0.34,
            brass,
            0,
            (-k * tau) / 8,
          );
      }
      break;
    }
    case 1: {
      // Wardrobe. A passage behind the costume rail opens on a row of mirrors.
      wall(6, -2.65, 2.65);
      rail(6, 12.35, 2.65);
      wall(15.97, -8, 2.43);
      wall(20.64, -1.3, 8);
      trail(
        [
          [3, 0],
          [3, -5.16],
          [11.8, -5.16],
        ],
        [
          [11.8, 0.25],
          [14, 0.25],
          [14, 4.91],
          [18.48, 4.91],
          [18.48, -4.18],
          [23.75, -4.18],
        ],
      );
      image(5.73, 2.14, 0, 2.1, 2.83, poster);
      for (let i = 0; i < 6; i++)
        rod(
          5.64,
          0.04,
          (i < 3 ? -2.43 : 1.53) + (i % 3) * 0.442,
          5.64,
          4.5,
          (i < 3 ? -2.43 : 1.53) + (i % 3) * 0.442,
          0.266,
          i % 2 ? red : 0x652434,
        );
      for (let j = 0; j < 3; j++) {
        const v = -1.3 + j * 1.36;
        solid(9.5, v, 1.13, 1.23, 2.7);
        dummy(9.5, v, 0.02, [0x342759, cream, teal][j]);
      }
      for (let i = 0; i < 3; i++) {
        let v = 1.52 + i * 2.22;
        box(26.84, 2.3, v, 0.19, 3.68, 1.76, brass);
        box(26.72, 2.3, v, 0.065, 3.34, 1.5, 0x426172);
        for (const s of [-1, 1])
          for (let j = 0; j < 4; j++)
            face(26.71, 1.05 + j * 0.84, v + s * 0.815, 0.083, 0.12, i === 1 ? 0x70544a : yellow);
      }
      solid(25.9, 3.74, 1.2, 1.2, 2.66);
      dummy(25.9, 3.74, 0, cream);
      break;
    }
    case 2: {
      // A U-shaped darkroom behind two overlapping light baffles.
      wall(5.45, -8, -2.58);
      wall(5.45, 0.7, 8);
      wall(10, -3.48, 2.34);
      rail(10, 16, -3.48);
      wall(16, -3.48, 8);
      wall(21, -8, 0.3);
      trail(
        [
          [2.86, -0.89],
          [7.99, -0.89],
          [7.99, 4.7],
          [12.65, 4.7],
          [12.65, 0.2],
        ],
        [
          [11.89, 1.19],
          [11.89, 3.91],
          [8.71, 3.91],
          [8.71, -5.56],
          [18.64, -5.56],
          [18.64, 4.18],
          [23.7, 4.18],
        ],
      );
      image(5.2, 2.17, 3.28, 2.5, 3.4, poster);
      for (let j = 0; j < 3; j++) {
        const v = -1.62 - j * 1.88;
        face(20.72, 2.48, v, 0.86, 0.15, zinc);
        face(20.66, 2.48, v, 0.63, 0.12, ink);
        for (let i = 0; i < 5; i++)
          face(
            20.58,
            2.48 + Math.cos((i * tau) / 5) * 0.51,
            v + Math.sin((i * tau) / 5) * 0.51,
            0.19,
            0.05,
            0x836b4c,
          );
        face(20.52, 2.48, v, 0.13, 0.11, zinc);
      }
      for (const v of [-3.66, 3.66]) {
        rod(0.43, 3.72, v, 5.5, 3.72, v, 0.021, brass);
        for (let i = 0; i < 5; i++) {
          let p = 1 + i * 0.86;
          box(p, 3.41, v, 0.67, 0.65, 0.046, cream);
          image(
            p,
            3.43,
            v - Math.sign(v) * 0.026,
            0.56,
            0.47,
            map.screen(i % 3 ? 'noon' : 'noise'),
            v > 0 ? Math.PI : 0,
            'lit',
            0xff8e76,
          );
          box(p, 3.74, v, 0.078, 0.21, 0.086, ink);
        }
      }
      break;
    }
    case 3: {
      // Audience Hall is open on all four sides of each seating bank.
      trail(
        [
          [2, 0],
          [2, -5.86],
          [11.57, -5.86],
        ],
        [
          [11.57, -2.6],
          [11.57, 0.14],
          [23.59, 0.14],
        ],
      );
      for (let k of [-1, 1])
        for (let u of [5, 9.4, 14.35, 18.86]) {
          const v = 2.86 * k;
          solid(u, v, 1.25, 3.11, 1.44);
          box(u, 0.38, v, 1.15, 0.44, 3.04, ink);
          for (let j = -1; j <= 1; j++) {
            box(u, 0.71, v + j, 0.95, 0.27, 0.935, 0xa13434);
            box(u - 0.54, 1.12, v + j, 0.25, 1.01, 0.955, 0x812324, 0, 0, side * 0.09);
            box(u, 0.83, v + j + 0.45, 1.07, 0.53, 0.092, wood);
          }
          if ((k === 1 && u !== 9.4) || (k === -1 && u === 18.86)) dummy(u + 0.08, v, 0.46, 0x1f2840);
        }
      for (let k of [-1, 1]) {
        for (let j = 0; j < 8; j++) {
          let v = k * (2.35 + 0.73 * j);
          rod(26.4, 0.12, v, 26.4, 5.78, v, 0.455, j % 2 ? 0x6b1723 : 0x932830);
        }
        kit.shadow(X(26.4), Z(k * 4.9), 1.4, 6.6);
        kit.block(X(26.4), Z(k * 4.9), 0.94, 5.93);
        sign(20.35, 3.42, k * 4.61, 4.67, 0.9, 'APPLAUSE', '#fbd393', '#95252c');
        for (let q of [-1, 1]) rod(20.45, 3.9, k * 4.61 + q * 2, 20.45, 5.9, k * 4.61 + q * 2, 0.032, iron);
      }
      break;
    }
    case 4: {
      // Pump House. The passage follows an old supply line past five cisterns.
      trail(
        [
          [2.42, 0],
          [2.42, 5.08],
          [11.45, 5.08],
        ],
        [
          [11.45, 3.19],
          [14.14, 3.32],
          [14.14, -5.65],
          [17.31, -5.65],
          [17.31, 2.31],
          [22.5, 2.31],
          [23.7, 0.53],
        ],
      );
      for (let u of [5.28, 8.76, 12.14]) drum(u, 1.09, 1.4, 3.2 + rand(), teal);
      for (let u of [6.01, 10.35]) drum(u, -4.1, 1.76, 4.51, paint);
      wall(15.68, -3.71, 8, 2.88);
      for (let v of [-4.3, 0, 4.56]) drum(19.8, v, 1.35, 3.95, 0x355560);
      for (let k of [-1, 1]) {
        rod(0.62, 4.6, k * 4.78, 25.6, 4.6, k * 4.78, 0.17, k === 1 ? brass : teal);
        for (let u of [4.9, 8.27, 12.6, 16.9, 21.5]) rod(u, 4.6, k * 4.78, u + 0.17, 4.6, k * 4.78, 0.25, zinc);
      }
      image(15.42, 1.34, 0.26, 1.51, 2.04, poster);
      break;
    }
    case 5: {
      // Wind tunnel. The baffles carry large stationary turbine impellers.
      wall(6, -8, 3.15, 5.65);
      wall(14, -8, -2, 5.65);
      wall(14, 1.4, 8, 5.65);
      wall(20.2, -3.48, 3.48, 5.65);
      trail(
        [
          [3.2, 0],
          [3.2, 5.42],
          [8.81, 5.42],
          [8.81, -4.89],
          [10.84, -4.89],
        ],
        [
          [10.84, -0.27],
          [17.34, -0.27],
          [17.34, 5.37],
          [23.6, 5.37],
        ],
      );
      for (let [u, v] of [
        [6, 0],
        [6, -5.09],
        [14, 4.81],
        [20.2, 0],
      ]) {
        face(u - 0.28, 2.69, v, 2.38, 0.25, iron);
        face(u - 0.41, 2.69, v, 2.17, 0.16, ink);
        for (let j = 0; j < 8; j++) {
          let a = (j * tau) / 8;
          box(
            u - 0.53,
            2.69 + 1.14 * Math.cos(a),
            v + 1.14 * Math.sin(a),
            0.132,
            1.59,
            0.656,
            0x60899b,
            0,
            a + 0.18,
          );
        }
        face(u - 0.6, 2.69, v, 0.59, 0.28, zinc);
        face(u - 0.81, 2.69, v, 0.33, 0.21, signal);
        for (let j = -2; j <= 2; j++) box(u - 0.98, 2.69, v + 0.812 * j, 0.044, 4.25, 0.042, iron);
        solid(u - 0.56, v, 0.93, 4.48, 5.15);
      }
      break;
    }
    case 6: {
      // Substation. Start inside the switchyard and follow the perimeter.
      wall(8.9, -3.38, 3.38);
      for (let k of [-1, 1]) steelDoors(7.7, k * 3.72, 6.18, 3.66, iron);
      wall(15, -8, -0.81);
      rail(17, 24.8, 2.75);
      wall(20, -3.34, 2.75);
      trail(
        [
          [2.43, 0],
          [2.43, -5.91],
          [11.2, -5.91],
        ],
        [
          [11.4, -4.62],
          [12.96, -4.26],
          [12.96, 1.43],
          [16.2, 1.43],
          [16.2, 5.16],
          [23.74, 5.16],
        ],
      );
      image(8.63, 2.18, 0, 2.48, 3.3, poster);
      for (let v of [-1.84, -1.56, -1.28, 1.28, 1.56, 1.84]) {
        rod(8.51, 3.28, v, 8.51, 5.66, v, 0.055, v > 0 ? red : ink);
        rod(8.51, 5.66, v, 21.82, 5.66, v, 0.055, v > 0 ? red : ink);
      }
      for (let v of [-5.5, -2.69, 0]) {
        face(26.75, 2.84, v, 0.45, 0.36, ink);
        face(26.55, 2.84, v, 0.38, 0.1, signal);
      }
      break;
    }
    case 7: {
      // Lightning Lab. A forest of ceramic insulators and forked blue arcs.
      tower(6, -0.35);
      tower(18.92, 0.34);
      tower(24, -2.46);
      wall(14, -8, -1.23, 3.81);
      rail(8.8, 13, 1.72, 1.45);
      rail(14, 18, -1.24, 1.17);
      trail(
        [
          [3, 0],
          [3, -4.66],
          [10.62, -4.66],
        ],
        [
          [10.62, -0.01],
          [14.71, -0.01],
          [14.71, 4.41],
          [23.8, 4.41],
        ],
      );
      image(13.74, 2, -3.19, 2.06, 2.79, poster);
      for (let i = 0; i < 6; i++)
        rod(2.58 + i * 4.59, 5.79, -6.29, 2.58 + i * 4.59, 5.79, 6.29, 0.054, '+828df1');
      break;
    }
    case 8: {
      // Cold storage shelves and chalk-white forms, facing the glass.
      rack(8.64, 0, 6.42, true);
      rack(8.16, 6.48, 7.86, true);
      rack(9.31, -4.9, 8.16, true);
      wall(16.21, -2.51, 8, 5.85);
      rack(20.7, -4.6, 4.5, true);
      rack(20.7, 4.6, 4.5, true);
      trail(
        [
          [2.8, 0],
          [2.8, 3.61],
          [11.92, 3.61],
        ],
        [
          [11.92, 1.86],
          [14.81, 1.86],
          [14.81, -2.49],
          [14.98, -4.33],
          [17.39, -4.33],
          [17.39, 0.25],
          [23.63, 0.25],
        ],
      );
      image(15.95, 2.33, 0.46, 2.6, 3.54, poster);
      for (let v of [-5.26, 3.02, 5.33]) {
        dummy(26.04, v, 0.11, 0xb1bec9);
        solid(26.04, v, 1.25, 1.21, 2.55);
      }
      break;
    }
    case 9: {
      wall(7.4, -5.91, 3.43, 3.5);
      wall(15.09, -4.55, 4.33, 4.53);
      wall(20.32, -8, -1, 4.6);
      trail(
        [
          [3.85, 0.71],
          [3.85, 5.36],
          [10.85, 5.36],
          [10.85, 0.67],
        ],
        [
          [10.85, -5.72],
          [17.25, -5.72],
          [17.25, 1.04],
          [23.61, 1.04],
        ],
      );
      image(7.135, 1.68, -0.81, 1.87, 2.54, poster);
      steelDoors(11.48, -7, 5.32, 2.85, 0x84603e);
      steelDoors(22.43, 7, 7.73, 3.61, 0x84603e);
      for (let [u, v, h] of [
        [2, -4.43, 1.07],
        [3.52, -4, 1.89],
        [10, 6.86, 1.53],
        [18.94, 5.45, 1.71],
        [21.09, 5.08, 1.21],
        [23.41, -4.29, 1.45],
        [24.74, -4.62, 2.13],
      ]) {
        solid(u, v, 1.25, 1.25, h);
        box(u, h * 0.5, v, 1.25, h, 1.25, rand() > 0.5 ? teal : red);
        box(u, h * 0.5, v, 0.174, h + 0.06, 1.263, brass);
        box(u, h * 0.5, v, 1.263, h + 0.067, 0.174, brass);
        for (let k of [-1, 1]) face(u, h + 0.128, v + k * 0.163, 0.135, 0.16, brass);
      }
      break;
    }
    case 10: {
      // Aerial deck. Rows of signal towers against a strip of painted city.
      wall(5, -8, 1.74, 3.49);
      wall(9.89, -1.86, 8, 2.86);
      wall(16.05, -1.26, 8, 4.59);
      wall(20.88, -8, 1.81, 1.55);
      trail(
        [
          [2.41, 0],
          [2.41, 3.87],
          [7.55, 3.87],
          [7.55, -4.25],
          [12.53, -4.25],
          [12.53, 4.63],
        ],
        [
          [13.33, 4.63],
          [13.33, -3.55],
          [18.68, -3.55],
          [18.68, 4.76],
          [23.72, 4.76],
        ],
      );
      for (let [u, v] of [
        [5, 1.9],
        [9.89, -2.03],
        [16.05, -1.37],
        [20.88, 2.04],
        [25, -3.1],
      ])
        scaffold(u, v);
      image(4.74, 1.72, -1.16, 1.93, 2.6, poster);
      for (let i = 0; i < 15; i++) {
        let h = rand() * 2.62 + 0.82,
          p = 0.94 + 1.76 * i;
        box(p, h * 0.5, -7.81, 1.73, h, 0.23, ink);
        box(p, h * 0.6, -7.67, 0.13, 0.12, 0.042, i % 3 ? yellow : 0x675132);
        if (i % 3 === 1) box(p, h + 0.46, -7.81, 0.086, 0.93, 0.088, zinc);
      }
      break;
    }
    case 11: {
      wall(5.23, -3.61, 8, 5.61);
      wall(10.73, -8, 1.26, 3.69);
      wall(16.54, -1.38, 8, 5.77);
      wall(21.1, -8, 1.94, 3.78);
      trail(
        [
          [2.4, 0],
          [2.4, -5.49],
          [7.93, -5.49],
          [7.93, 4.59],
          [12.04, 4.59],
        ],
        [
          [12.78, 3.31],
          [12.78, -4.42],
          [18.83, -4.42],
          [18.83, 4.36],
          [23.64, 4.36],
        ],
      );
      for (let [u, v] of [
        [5.23, -0.81],
        [5.23, 4.63],
        [16.54, 1.28],
        [16.54, 5.69],
      ]) {
        face(u - 0.29, 2.41, v, 1.89, 0.26, iron);
        face(u - 0.458, 2.41, v, 1.71, 0.13, '+fe7017');
        for (let i = -4; i <= 4; i++)
          box(u - 0.59, 2.41, v + i * 0.38, 0.127, Math.sqrt(1.742 ** 2 - (i * 0.38) ** 2) * 2, 0.21, ink);
        glow(u - 0.693, 2.41, v, 5.2, 5.16, 0xff5622);
        pool(u - 1.11, v, 4.3, 5.21, 0xe83209);
        solid(u - 0.41, v, 0.53, 3.95, 4.62);
      }
      drum(24.7, -4.61, 1.16, 4.27, red, true);
      drum(23, -1.61, 1.45, 3.69, paint, true);
      image(10.43, 1.8, -1.26, 2.14, 2.91, poster);
      break;
    }
  }
}
