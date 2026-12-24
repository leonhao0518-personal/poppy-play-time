import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { maps, random } from './surface.js';
import { chapters, wings } from './script.js';
import { buildWing } from './wings.js';
import { decorate } from './props.js';

const V = T.Vector3,
  up = new V(0, 1, 0);
export const hues = ['#28e1f4', '#ff782a', '#ffd259', '#62f5a9', '#ff5551'];
export const tunnel = { start: -24.75, end: -40.5, barrier: -32.6, speed: 6.3 };
export function buildWorld(ch) {
  const root = new T.Group(),
    blocks = [],
    devices = [],
    trails = {},
    gates = [],
    lamps = [],
    drops = [];
  const batch = new Map(),
    rand = random(187 + ch),
    map = maps(ch),
    data = chapters[ch];
  const cube = new T.BoxGeometry(),
    pole = new T.CylinderGeometry(1, 1, 1, 10),
    plane = new T.PlaneGeometry();
  const sphere = new T.SphereGeometry(1, 16, 10);
  const mats = new Map(),
    staticRooms = Array.from({ length: 7 }, () => []);
  let sector = null;
  const torch = { value: 1 },
    brightness = { value: 1 };
  // Bake the static stage lights once. Only the player's beam needs to move.
  function matte(texture) {
    const material = new T.MeshBasicMaterial({ map: texture, vertexColors: true });
    material.userData.bake = true;
    material.onBeforeCompile = (s) => {
      s.uniforms.torch = torch;
      s.uniforms.brightness = brightness;
      s.vertexShader =
        'varying vec3 viewPoint;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nviewPoint=mvPosition.xyz;',
        );
      s.fragmentShader =
        'uniform float torch,brightness; varying vec3 viewPoint;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `
        float range2=dot(viewPoint,viewPoint);
        float beam=1.0-smoothstep(.04,.29,dot(viewPoint.xy,viewPoint.xy)/max(.01,range2));
        diffuseColor.rgb *= (vColor.rgb + vec3(1.0,.88,.69)*torch*7.0*beam/(4.7+range2))*brightness;
      `,
        );
    };
    return material;
  }
  function material(kind, texture) {
    const key = kind + texture?.uuid;
    if (!mats.has(key)) {
      const opt = { map: texture, vertexColors: true };
      const m = kind === 'matte' ? matte(texture) : new T.MeshBasicMaterial(opt);
      if (kind === 'shade' || kind === 'glow') {
        m.transparent = true;
        m.depthWrite = false;
        m.opacity = kind === 'shade' ? 0.88 : 0.42;
        if (kind === 'glow') m.blending = T.AdditiveBlending;
      }
      mats.set(key, m);
    }
    return mats.get(key);
  }
  const tmpMtx = new T.Matrix4(),
    rot = new T.Quaternion();
  function shape(geo, x, y, z, w, h, d, color, q, texture, kind, rx = 1, ry = 1) {
    const lit = typeof color === 'string' && color[0] === '+';
    if (lit) color = '#' + color.slice(1);
    const m = material(kind || (lit ? 'lit' : 'matte'), texture || (lit ? null : map.metal));
    const g =
      geo === plane && kind === 'matte' && Math.max(w, h) > 2
        ? new T.PlaneGeometry(1, 1, Math.ceil(w * 1.5), Math.ceil(h * 1.5))
        : geo.clone();
    tmpMtx.compose(new V(x, y, z), q, new V(w, h, d));
    g.applyMatrix4(tmpMtx);
    const n = g.attributes.position,
      c = new T.Color(color),
      colors = new Float32Array(n.count * 3);
    for (let i = 0; i < n.count; i++) {
      let ao = 1;
      if (m.userData.bake && geo !== plane) {
        ao = T.MathUtils.clamp(0.74 + n.getY(i) * 0.13, 0.62, 1);
        ao *= 1 + g.attributes.normal.getY(i) * 0.14;
      }
      colors.set([ao * c.r, ao * c.g, ao * c.b], i * 3);
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    if (rx !== 1 || ry !== 1)
      for (let i = 0; i < n.count; i++)
        g.attributes.uv.setXY(i, g.attributes.uv.getX(i) * rx, g.attributes.uv.getY(i) * ry);
    const key = m.id + '-' + (sector ?? (z > -8 ? 0 : z > -24 ? 1 : 2));
    if (!batch.has(key)) batch.set(key, [m, []]);
    batch.get(key)[1].push(g);
  }
  function box(x, y, z, w, h, d, c, ry = 0, rx = 0, rz = 0) {
    shape(cube, x, y, z, w, h, d, c, rot.setFromEuler(new T.Euler(rx, ry, rz)));
  }
  function rod(x1, y1, z1, x2, y2, z2, r, c) {
    const v = new V(x2 - x1, y2 - y1, z2 - z1);
    shape(
      pole,
      (x1 + x2) * 0.5,
      (y1 + y2) * 0.5,
      (z1 + z2) * 0.5,
      r,
      v.length(),
      r,
      c,
      rot.setFromUnitVectors(up, v.normalize()),
    );
  }
  function panel(x, y, z, w, h, tex, ry = 0, rx = 0, kind = 'matte', tint = 0xffffff, u = 1, v = 1) {
    shape(plane, x, y, z, w, h, 1, tint, rot.setFromEuler(new T.Euler(rx, ry, 0)), tex, kind, u, v);
  }
  function block(x, z, w, d, height = 6) {
    blocks.push({ x, z, w, d, height });
  }
  const flat = -Math.PI / 2;
  function shadow(x, z, w, d) {
    panel(x, 0.023, z, w, d, map.blur, 0, flat, 'shade', 0x000000);
  }
  function glow(x, y, z, w, h, c, rx = 0) {
    panel(x, y, z, w, h, map.blur, 0, rx, 'glow', c);
  }
  function sign(x, y, z, w, h, text, fg = '#e8d1a1', bg = '#241f1d', lit = false, ry = 0) {
    panel(x, y, z, w, h, map.label(text, fg, bg, w / h), ry, 0, lit ? 'lit' : 'matte');
  }
  function tv(x, y, z, w, ry = 0, mode = 'bars') {
    const co = Math.cos(ry),
      si = Math.sin(ry),
      at = (a, b) => [x + (a * co + b * si) * w, z + (b * co - a * si) * w];
    box(x, y, z, w, 0.8 * w, 0.7 * w, 0x37312e, ry);
    let [a, b] = at(-0.075, 0.353);
    box(a, y, b, 0.8 * w, 0.71 * w, w * 0.04, 0x171716, ry);
    [a, b] = at(-0.075, 0.377);
    panel(a, y, b, w * 0.72, w * 0.595, map.screen(mode), ry, 0, 'lit');
    [a, b] = at(0.41, 0.365);
    for (let i = 0; i < 7; i++)
      box(a, y + w * (0.29 - i * 0.04), b, 0.115 * w, 0.017 * w, w * 0.035, 0x141313, ry);
    for (let i = 0; i < 2; i++) box(a, y - w * (0.12 + i * 0.14), b, 0.1 * w, 0.09 * w, w * 0.06, 0x918272, ry);
    box(a, y - w * 0.335, b, 0.04 * w, 0.02 * w, w * 0.04, '+ff4922', ry);
  }
  function star(x, y, z, r, color) {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      let a = (Math.PI * i) / 5,
        rad = i % 2 ? 0.43 : 1;
      s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * rad, Math.cos(a) * rad);
    }
    s.closePath();
    shape(new T.ShapeGeometry(s), x, y, z, r, r, 0.1, color, rot.identity());
  }
  function point(x, y, z, color, power, range) {
    const l = new T.PointLight(color, power, range, 1.65);
    l.position.set(x, y, z);
    lamps.push(l);
    return l;
  }
  function vertical(x, z, height, width, depth, color) {
    box(x, height * 0.5, z, width, height, depth, color);
    block(x, z, width, depth, height);
    shadow(x, z, width * 2.6, depth * 2.6);
  }
  function curtains(x, z, w, h, color) {
    let count = Math.ceil(w / 0.21);
    for (let j = 0; j < count; j++) {
      let d = j % 2 === 0 ? 0.34 : 0.25;
      rod(
        x - w / 2 + 0.1 + j * 0.21,
        0.07,
        z,
        x - w / 2 + 0.1 + j * 0.21,
        h,
        z,
        d * 0.5,
        j % 2 ? 0x43131c : color,
      );
    }
    box(x, h - 0.12, z, w + 0.05, 0.3, 0.38, 0x33191a);
    block(x, z, w, 0.25);
    shadow(x, z, w * 1.4, 1.3);
  }
  function gate(z, room) {
    const w = 3.45;
    for (const s of [-1, 1]) {
      const x = (s * (9 + w / 2)) / 2,
        width = 9 - w / 2;
      box(x, 3, z, width, 6, 0.45, 0x342e2a);
      block(x, z, width, 0.45);
      panel(x, 3, z + 0.23, width, 6, map.wall, 0, 0, 'matte', 0xffffff, width / 4, 1);
      panel(x, 3, z - 0.23, width, 6, map.wall, Math.PI, 0, 'matte', 0x999999, width / 4, 1);
      box(s * 1.8, 1.96, z + 0.24, 0.24, 3.95, 0.58, 0x332e27);
      box(s * 1.75, 1.96, z + 0.545, 0.105, 3.8, 0.05, 0xb8a773);
      box(s * 1.8, 1.96, z - 0.22, 0.35, 3.95, 0.14, 0x171817);
    }
    box(0, 4.9, z, 3.5, 2.25, 0.45, 0x2a2725);
    box(0, 3.78, z + 0.09, 4, 0.48, 0.85, 0x211c19);
    sign(0, 3.79, z + 0.53, 2.22, 0.42, data.signs[room], '#ffe5b8', '#75191b', true);
    glow(0, 3.8, z + 0.56, 3.8, 1.1, 0xf62114);
    const shutter = new T.Group();
    root.add(shutter);
    shutter.position.z = z;
    const door = new T.Mesh(
      new T.BoxGeometry(w, 3.62, 0.2),
      new T.MeshLambertMaterial({ color: 0x5a655e, map: map.metal }),
    );
    door.position.y = 1.79;
    shutter.add(door);
    for (let i = 0; i < 11; i++) {
      const slat = new T.Mesh(
        new T.BoxGeometry(w, 0.035, 0.25),
        new T.MeshLambertMaterial({ color: 0x292e2a }),
      );
      slat.position.y = 0.29 + i * 0.312;
      shutter.add(slat);
    }
    const bar = new T.Mesh(new T.BoxGeometry(w, 0.225, 0.04), new T.MeshLambertMaterial({ map: map.stripe }));
    bar.position.set(0, 0.13, 0.15);
    shutter.add(bar);
    const led = new T.Mesh(new T.BoxGeometry(1.9, 0.045, 0.055), new T.MeshBasicMaterial({ color: 0xff3d2c }));
    led.position.set(0, 3.49, z + 0.55);
    root.add(led);
    const collider = { x: 0, z, w, d: 0.44, height: 3.7 };
    blocks.push(collider);
    gates.push({ shutter, led, collider, open: false });
    panel(0, 0.012, z + 1, 3.5, 0.275, map.stripe, 0, flat, 'matte', 0xffffff, 3);
  }
  function device(room, type, x, y, z, index, pair = 0) {
    const tone = type === 'tone',
      reel = type === 'reel',
      link = type === 'link';
    const color = hues[link ? index : type === 'choice' ? (index ? 4 : 3) : 2];
    const txt = tone ? String(index + 1) : type === 'choice' ? (index ? 'B' : 'A') : index === 0 ? 'L' : 'R';
    const h = y + 0.61;
    vertical(x, z - 0.44, h, 1.25, 0.76, 0x36342c);
    box(x, y, z - 0.03, 1.22, 1.17, 0.16, 0x1b2022);
    box(x, 0.12, z - 0.44, 1.38, 0.24, 0.86, 0x171819);
    for (let s of [-1, 1]) {
      box(x + s * 0.562, y, z + 0.06, 0.042, 1.06, 0.01, color);
      box(x + s * 0.55, 0.53, z, 0.058, 0.68, 0.035, 0x8b8069);
      for (let k = 0; k < 2; k++)
        box(x + s * 0.47, y - 0.46 + 0.92 * k, z + 0.068, 0.058, 0.058, 0.04, 0x8b8069);
    }
    const hit = new V(x, y, z + 0.174);
    rod(x, y, z, x, y, z + 0.102, 0.509, 0x79705c);
    rod(x, y, z, x, y, z + 0.14, 0.473, 0x0f181c);
    const lightM = new T.MeshBasicMaterial({ color }),
      ring = new T.Mesh(new T.TorusGeometry(0.393, 0.046, 7, 40), lightM);
    ring.position.copy(hit);
    root.add(ring);
    if (!reel) {
      const face = new T.Mesh(
        new T.PlaneGeometry(0.508, 0.508),
        new T.MeshBasicMaterial({ map: map.label(txt, '#fff8d8', '#12191c', 1), fog: false }),
      );
      face.position.set(x, y, z + 0.153);
      root.add(face);
    } else {
      rod(x, y, z + 0.1, x, y, z + 0.172, 0.31, 0xcb9947);
      for (let i = 0; i < 5; i++) {
        let a = i * Math.PI * 0.4,
          p = x + Math.cos(a) * 0.2,
          q = y + Math.sin(a) * 0.2;
        rod(p, q, z + 0.17, p, q, z + 0.19, 0.074, 0x251b18);
      }
      rod(x, y, z + 0.18, x, y, z + 0.21, 0.07, '+ffe5a7');
    }
    sign(
      x,
      y - 0.77,
      z + 0.006,
      1.04,
      0.234,
      tone
        ? 'CHIME'
        : link
          ? 'LINK  ' + (pair ? 'B' : 'A')
          : type === 'choice'
            ? 'MASTER'
            : 'REEL  0' + (index + 1),
      color,
      '#131516',
      true,
    );
    glow(x, y, z + 0.212, 1.8, 1.8, color);
    glow(x, 0.032, z + 0.13, 1.93, 2.45, color, flat);
    devices.push({ room, type, index, pair, hit, ring, done: false, radius: 0.63, lit: 0, color });
  }
  function tape(room) {
    const x = ch === 1 ? -3.68 : 3.58,
      z = 2.32;
    vertical(x, z, 1.05, 1.2, 0.84, 0x3c352b);
    tv(x, 1.48, z, 1.19, -0.08, 'noise');
    sign(x, 0.84, z + 0.432, 1.03, 0.32, '▶  TAPE  0' + (ch + 1), '#181309', '#f3dfad', true);
    box(x, 1.06, z + 0.477, 0.8, 0.1, 0.19, 0x151619);
    box(x, 0.61, z + 0.45, 0.51, 0.043, 0.045, '+f1ac61');
    devices.push({ room, type: 'tape', hit: new V(x, 1.31, z + 0.465), radius: 0.68 });
  }
  function rigging(z) {
    for (let i = -2; i <= 2; i++) box(i * 3.86, 5.87, z, 0.19, 0.23, 16, 0x212324);
    for (let k of [-5, -0.5, 4]) {
      box(0, 5.58, z + k, 17.9, 0.29, 0.23, 0x25232a);
      for (let s of [-1, 1]) {
        let x = s * (2.7 + rand() * 2.5);
        rod(x, 5.61, z + k, x, 5.05, z + k, 0.043, 0x101214);
        rod(x, 5.28, z + k, x, 4.9, z + k - 0.51, 0.26, 0x201e19);
        rod(x, 4.9, z + k - 0.51, x, 4.87, z + k - 0.55, 0.208, k === 4 ? '+ffe0b7' : '+ffc089');
        glow(x, 4.88, z + k - 0.48, 1.1, 1.1, 0xffca93);
      }
    }
    for (let s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        let a = s * 6.5,
          b = 4.9 + rand(),
          c = z + rand() * 5,
          d = rand() * 1.25 + 0.45;
        for (let i = 0; i < 12; i++) {
          let px = (t) => a * (1 - t / 12) + (s * 1.5 * t) / 12,
            py = (t) => b - Math.sin((t / 12) * Math.PI) * d;
          rod(px(i), py(i), c, px(i + 1), py(i + 1), c - 0.05, 0.018, 0x131311);
        }
      }
    }
  }
  function roomSet(r) {
    const z = -16 * r,
      back = z - 8,
      kind = data.types[r];
    panel(0, 0, z, 18, 16, map.floor, 0, flat, 'matte', 0xffffff, 3, 16 / 6);
    box(0, 6.1, z, 18, 0.2, 16, 0x252426);
    for (const s of [-1, 1]) {
      const wing = ch * 4 + 2 * r + (s > 0 ? 1 : 0);
      const name = wings[wing].toUpperCase(),
        tint = s < 0 ? '#ffd288' : '#75f0e1';
      for (let dir of [-1, 1]) {
        const q = z + dir * 5;
        box(9.1 * s, 3, q, 0.18, 6, 6, 0x473b2b);
        panel(9 * s, 3, q, 6, 6, map.wall, flat * s, 0, 'matte', 0xffffff, 1.5);
        panel(9.2 * s, 3, q, 6, 6, map.wall, -flat * s, 0, 'matte', 0xa7967b, 1.5);
        block(9.1 * s, q, 0.2, 6);
        box(8.99 * s, 1.97, z + dir * 2, 0.36, 3.94, 0.23, 0x3e3936);
        box(8.79 * s, 1.97, z + dir * 2, 0.058, 3.7, 0.087, s < 0 ? '+fca555' : '+33c3b5');
        box(s * 8.93, 3, z + dir * 6.4, 0.26, 6, 0.2, 0x3a3023);
      }
      box(9 * s, 4.95, z, 0.39, 2.1, 4.12, 0x302d2a);
      sign(
        8.78 * s,
        4.35,
        z,
        3.96,
        0.66,
        (s < 0 ? 'W  /  ' : 'E  /  ') + name,
        tint,
        '#241f1d',
        true,
        flat * s,
      );
      for (let i = 0; i < 5; i++) {
        box(s * (5.7 + i * 0.72), 0.014, z, 0.55, 0.018, 0.13, s < 0 ? 0xe8a543 : 0x38bcae);
      }
      // Road signs face the arriving engineer, even on a small field of view.
      sign(
        s * 4.98,
        3.57,
        back + 1.93,
        3.32,
        0.49,
        (s < 0 ? '<   ' : '') + name + (s > 0 ? '   >' : ''),
        tint,
        '#1b1b1b',
        true,
      );
      shadow(s * 8.9, z, 3, 22);
      let a = r ? 5.76 : 5.37;
      if (!r && ch !== 2) curtains(s * a, back + 1.15, 2.8, 5.48, ch === 1 ? 0x343460 : 0x932523);
      else {
        // Tiers of playback monitors behind the control desk and in the vault.
        for (let j = 0; j < 3; j++) {
          let x = s * (4.65 + j * 1.12),
            q = back + 1.04;
          vertical(x, q, 2.32, 1.12, 0.79, 0x24211f);
          for (let k = 0; k < 3; k++) {
            const mode =
              ch === 2 && k === 1 ? 'noon' : (k + j + r + ch) % 3 === 0 ? 'bars' : k === 2 ? 'off' : 'noise';
            tv(x, 2.77 + k * 0.892, q, 1.114, 0, mode);
          }
        }
      }
      rod(s * a - 1.55, 5.51, back + 1.14, s * a + 1.55, 5.51, back + 1.14, 0.07, 0xb68644);
      if (!r && ch !== 2)
        for (let i = 0; i < 3; i++) {
          const xx = s * (2.6 + 1.64 * i),
            h = 4.4 + rand() * 0.7;
          star(xx, h, back + 1.43, 0.37 + rand() * 0.32, 0xf7b74c);
          rod(xx, h, back + 1.42, xx, 5.9, back + 1.42, 0.012, 0x908678);
        }
      if (!r && ch !== 2)
        for (let i = 0; i < 4; i++) {
          let x = s * (3.2 + i * 1.1),
            depth = back + 1.42;
          shape(
            sphere,
            x,
            0.51,
            depth,
            1.17,
            0.95 + rand() * 0.48,
            0.19,
            [0x3f8580, 0x44617e, 0x623537][ch],
            rot.identity(),
          );
          block(x, depth, 1.17, 0.3, 1.45);
        }
      for (let i = 0; i < 3; i++) {
        const k = z - 4 + rand() * 9;
        for (let j = 0; j < 6; j++) {
          const p = s * (2.9 + rand() * 3.1);
          box(
            p,
            0.012 + rand() * 0.003,
            k + rand() * 1.5,
            0.28,
            0.009,
            0.37,
            rand() < 0.5 ? 0x817767 : 0xae9972,
            rand() * 5,
          );
        }
      }
      for (let i = 0; i < 9; i++) {
        const q = z + 5.7 - i * 1.23;
        box(s * 1.19, 0.007, q, 0.055, 0.013, 0.88, 0xc7a055);
      }
    }
    rigging(z);
    gate(back, r);
    const title = ['THE  NOON  SHOW', 'WEATHER  WATCH', 'CHANNEL  09'][ch];
    sign(
      0,
      4.93,
      back + 0.41,
      6.45,
      1.16,
      r ? data.rooms[r].toUpperCase() : title,
      '#ffdd93',
      ['#833024', '#24344f', '#5c171f'][ch],
    );
    for (let i = 0; i < 15; i++) {
      const x = -3.25 + (i * 6.5) / 14;
      box(x, 4.28, back + 0.42, 0.056, 0.056, 0.04, i % 4 ? '+ffd294' : 0x68411c);
    }
    decorate({ box, rod, tv, block, shadow }, ch, r);
    if (r === 0) tape(r);
    if (kind === 'link') {
      for (let i = 0; i < 2; i++) device(r, kind, (2 * i - 1) * 3.15, 1.73, z - 3.84, i);
      if (ch === 1) for (let i = 0; i < 2; i++) device(r, kind, (1 - 2 * i) * 5.15, 2.08, z - 1.52, i, 1);
    } else if (kind === 'tone') {
      for (let i = 0; i < 4; i++)
        device(r, kind, [-4.94, -2.62, 2.62, 4.94][i], 1.55, z - 3.27 + 0.5 * (i % 2), i);
      tv(0, 2.87, back + 0.19, 2.13, 0, 'cueW + E');
      // Mount the cue monitor above head height so the open door is passable.
    } else {
      device(r, kind, -4.34, 1.68, z - 2.96, 0);
      device(r, kind, -2.22, 2.33, z - 4.48, 1);
      device(r, kind, 4.24, 1.88, z - 3.09, 2);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          let x = s * (5.82 + i * 1.14),
            q = z - 2.14;
          vertical(x, q, 1.23, 1.15, 1, 0x3b3730);
          tv(x, 1.62, q, 1.03, 0, rand() > 0.54 ? 'bars' : 'noise');
          if (i) tv(x, 2.46, q, 1.04, 0, 'noon');
          for (let j = 0; j < 5; j++) box(x, 0.26 + j * 0.19, q + 0.51, 0.98, 0.049, 0.045, 0x151616);
        }
      }
    }
    for (let i = 0; i < 18; i++) {
      let x = -7 + i * 0.39;
      rod(
        x,
        0.045,
        z + 4 + Math.sin(x) * 0.42,
        x + 0.4,
        0.045,
        z + 4 + Math.sin(x + 0.39) * 0.42,
        0.037,
        0x171518,
      );
    }
    if (ch === 1) {
      for (let i = 0; i < 3; i++) {
        let x = (i - 1) * 4;
        for (let k = 0; k < 5; k++)
          shape(
            sphere,
            x + k * 0.48 - 0.97,
            5 + rand() * 0.4,
            z - 2,
            0.71,
            0.6 + rand() * 0.53,
            0.66,
            0x778793,
            rot.identity(),
          );
      }
    }
    point(0, 4.45, z - 2.7, ch === 1 ? 0x9de0ff : ch === 2 ? 0xff8068 : r ? 0x82d8c8 : 0xffcc92, 52, 13);
    point(-5.45, 2.69, z + 2.1, ch === 2 ? 0xf3291b : 0x50c7df, 23, 9);
    point(5.3, 2.7, z - 2, ch === 1 ? 0xff8818 : 0xff3f22, 28, 10);
    glow(0, 0.03, z - 3, 8, 8, 0x9c6730, flat);
  }
  block(0, 8.14, 18, 0.28);
  panel(0, 3, 8, 18, 6, map.wall, Math.PI, 0, 'matte', 0xffffff, 4.5);
  sign(0, 2.49, 7.94, 3, 0.78, 'NO RE-ENTRY', '#ddd3b0', '#68231c', false, Math.PI);
  roomSet(0);
  roomSet(1);
  const steps = [tunnel.barrier, -39],
    turns = [];
  for (let s of [-1, 1]) {
    block(s * 4.65, -34, 0.3, 20);
    panel(s * 4.5, 3, -34, 20, 6, map.wall, s * flat, 0, 'matte', 0x888888, 5);
  }
  panel(0, 0, -34, 9, 20, map.floor, 0, flat, 'matte', 0xaaa699, 1.5, 3.35);
  box(0, 5.2, -34, 9, 0.4, 20, 0x241f1e);
  for (let i = 0; i < steps.length; i++) {
    const z = steps[i],
      s = (i + ch) % 2 ? -1 : 1,
      last = i > 0;
    if (!last) {
      let edge = [0.05, 0.56, 0.85][ch];
      const w = 4.5 + edge,
        x = s * (4.5 - w / 2);
      turns.push({ z, s, edge });
      vertical(x, z, 2.7, w, 1.35, 0x3f382e);
      panel(x, 2.51, z + 0.683, w, 0.27, map.stripe, 0, 0, 'lit', 0xb4915c, 4);
      for (let k = 0; k < 5; k++) box(x + (k - 2) * 0.88, 1.4, z + 0.69, 0.067, 2.51, 0.076, 0x161414);
      for (let j of [-1, 1]) {
        box(x - s * 0.13, 1.34 + j * 0.26, z + 0.78, 1.02, 0.135, 0.04, '+61ffc9', 0, 0, j * s * 0.61);
      }
      glow(x, 1.35, z + 0.82, 3.6, 2, 0x33f4bb);
      glow(-s * 2.47, 0.025, z, 3.8, 5.2, 0x148f64, flat);
      tv(x, 3.2, z, 1.26, 0, i === 2 ? 'noon' : 'noise');
    }
    box(0, 4.82, z, 9, 0.23, 0.22, 0x161918);
    box(0, 4.56, z, 2, 0.12, 0.3, '+ff511a');
    glow(0, 4.45, z + 0.22, 5.8, 2.2, 0xff2715);
    glow(0, 0.028, z + 2, 7, 4.73, 0xa1240a, flat);
    for (let k of [-1, 1]) {
      box(k * 4.48, 1.12, z, 0.17, 0.127, 7, '+d24323');
      box(k * 4.4, 2.44, z + 0.46, 0.24, 4.8, 0.38, 0x2a2824);
    }
  }
  point(0, 3.9, -32, 0xff3418, 31, 21);
  block(0, -44, 9, 0.5);
  box(0, 2.5, -44, 9, 5, 0.42, 0x20453e);
  sign(0, 3.39, -43.72, 3.3, 0.79, ch === 2 ? 'MASTER FEED' : 'EXIT', '#e3ffde', '#086147', true);
  glow(0, 3.45, -43.51, 6, 3, 0x3afbb3);
  if (ch < 2) {
    for (let s of [-1, 1]) box(s * 0.9, 1.43, -43.68, 1.77, 2.92, 0.17, 0x588572);
  } else {
    vertical(0, -42.96, 1.02, 1.38, 1, 0x283a38);
    tv(0, 1.56, -42.96, 1.36, 0, 'cueRTN');
    sign(0, 0.87, -42.44, 1.27, 0.33, 'RETURN', '#78efc4', '#082323', true);
    devices.push({ room: 2, type: 'return', hit: new V(0, 1.5, -42.4), radius: 0.73 });
    for (let i = 0; i < 2; i++) {
      let x = (i * 2 - 1) * 1.85;
      device(2, 'choice', x, 1.55, -42, i);
      sign(
        x,
        2.6,
        -42.36,
        2.74,
        0.56,
        i ? 'BROADCAST' : 'CUT SIGNAL',
        '#fff5d9',
        i ? '#bb2819' : '#135754',
        true,
      );
    }
  }
  point(0, 3.1, -40, 0x5effcf, 28, 12);

  // Wing meshes are batched independently so only the active floor renders.
  const kit = { box, rod, block, shadow, panel, sign, glow, point, tv, star, map, vertical };
  for (let i = 0; i < 4; i++) {
    const id = 4 * ch + i,
      room = i >> 1;
    sector = i + 3;
    function station(type, x, y, z, ry) {
      const norm = new V(Math.sin(ry), 0, Math.cos(ry));
      const hit = new V(x, y, z);
      const marker = new T.Group();
      marker.position.copy(hit);
      marker.rotation.y = ry;
      const pigment = new T.MeshBasicMaterial({
        color: type === 'manual' ? 0xffcf60 : type === 'terminal' ? 0x57ffe4 : 0xff8537,
      });
      for (let n of [-1, 1]) {
        const edge = new T.Mesh(new T.BoxGeometry(0.29, 0.067, 0.07), pigment);
        edge.rotation.z = n * 0.56;
        edge.position.x = n * 0.109;
        marker.add(edge);
      }
      root.add(marker);
      const device = { type, id, room, norm, hit, marker, radius: type === 'kit' ? 1.22 : 1.05 };
      devices.push(device);
    }
    buildWing(
      {
        ...kit,
        station,
        trace: (points) => {
          trails[id] = points;
        },
      },
      id,
      wings[id],
    );
    if (id === 0) {
      const x = -23.1,
        z = -0.55;
      block(x - 0.45, z, 0.9, 2.6, 2.95);
      box(x - 0.71, 1.47, z, 0.38, 2.94, 2.6, 0x333737);
      box(x - 0.44, 0.35, z, 0.88, 0.7, 2.6, 0x2a3636);
      box(x - 0.43, 2.78, z, 0.88, 0.33, 2.6, 0x3a342a);
      sign(
        x + 0.024,
        2.78,
        z,
        2.52,
        0.315,
        'PULSE  /  TWIN LAUNCHERS',
        '#fff2c2',
        '#66341f',
        true,
        Math.PI / 2,
      );
      for (let side of [-1, 1]) {
        box(x - 0.42, 1.46, z + 1.24 * side, 0.82, 2.91, 0.12, 0x72674b);
        box(x - 0.52, 1.65, z + side * 0.58, 0.142, 1.85, 1.02, 0x15191b);
        box(x - 0.43, 0.69, z + side * 0.58, 0.82, 0.08, 1.06, side > 0 ? '+16dbe9' : '+ff762a');
        box(x - 0.02, 1.67, z + side * 1.23, 0.03, 1.87, 0.066, side > 0 ? '+16dbe9' : '+ff762a');
      }
      sign(x + 0.01, 0.39, z, 1.98, 0.33, 'PROPERTY OF CH 09', '#262a2a', '#ffcf69', true, Math.PI / 2);
      shadow(x, z, 2.3, 3.8);
      station('kit', x + 0.1, 1.61, z, Math.PI / 2);
    }
  }
  sector = null;
  const light = new T.PointLight(0xffcf98, 58, 14, 1.65);
  root.add(light);
  const edge = new T.PointLight(0xe84025, 31, 10, 1.65);
  root.add(edge);
  for (const [key, [m, gs]] of batch) {
    const combined = mergeGeometries(gs);
    const mesh = new T.Mesh(combined, m);
    mesh.matrixAutoUpdate = false;
    root.add(mesh);
    staticRooms[Number(key.split('-').at(-1))].push(mesh);
    if (m.userData.bake) {
      const { position: p, color: c, normal: n } = combined.attributes;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i),
          y = p.getY(i),
          z = p.getZ(i);
        let r = 0.17,
          g = 0.185,
          b = 0.19;
        for (const l of lamps) {
          const dx = l.position.x - x,
            dy = l.position.y - y,
            dz = l.position.z - z;
          const ds = dx * dx + dy * dy + dz * dz;
          if (ds > l.distance * l.distance) continue;
          const dist = Math.sqrt(ds) || 0.01;
          const cos = (dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / dist;
          if (cos < 0) continue;
          const k =
            ((cos * l.intensity) / (Math.PI * Math.max(1, dist ** 1.65))) * (1 - (dist / l.distance) ** 4) ** 2;
          r += l.color.r * k;
          g += l.color.g * k;
          b += l.color.b * k;
        }
        c.setXYZ(i, c.getX(i) * r, c.getY(i) * g, c.getZ(i) * b);
      }
    }
    for (let g of gs) g.dispose();
  }
  batch.clear();
  let parts = new T.BufferGeometry(),
    coords = [];
  for (let i = 0; i < 920; i++) coords.push(rand() * 17 - 8.5, rand() * 6, 7 - rand() * 33);
  parts.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  const motes = new T.Points(
    parts,
    new T.PointsMaterial({
      color: ch === 1 ? 0x9cbfe9 : 0xffdeb0,
      size: 0.023,
      opacity: 0.48,
      transparent: true,
      depthWrite: false,
    }),
  );
  root.add(motes);
  if (ch === 1) {
    const rain = [];
    for (let i = 0; i < 580; i++) {
      let x = rand() * 16 - 8,
        y = rand() * 9,
        z = rand() * -32 + 8;
      rain.push(x, y, z, x + 0.012, y + 0.19, z);
    }
    const drips = new T.LineSegments(
      new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(rain, 3)),
      new T.LineBasicMaterial({ color: 0x98cbea, transparent: true, opacity: 0.21, depthWrite: false }),
    );
    root.add(drips);
    drops.push(drips);
  }
  function dispose() {
    root.traverse((obj) => {
      obj.geometry?.dispose();
      obj.material?.dispose();
    });
    map.textures.forEach((t) => t.dispose());
  }
  function update(t, dt, quiet, step, beam, level, px = 0) {
    torch.value = beam ? 1 : 0;
    brightness.value = level;
    const lamp = step < 2 ? lamps[step * 3] : lamps[step === 2 ? 6 : 7];
    light.position.copy(lamp.position);
    light.color.copy(lamp.color);
    light.intensity = lamp.intensity;
    edge.position.copy(lamps[step === 0 ? 2 : 5].position);
    for (let r = 0; r < 3; r++) {
      const visible =
        step >= 2 ? r === 2 || (r === 1 && gates[1].open) : r === step || (r === step + 1 && gates[step].open);
      for (let mesh of staticRooms[r]) mesh.visible = visible;
    }
    for (let i = 0; i < 4; i++) {
      const active = step === i >> 1 && (i % 2 ? px > -8 : px < 8);
      for (const mesh of staticRooms[i + 3]) mesh.visible = active;
    }
    for (const gate of gates) {
      if (gate.open) {
        gate.led.material.color.set(0x62fac6);
        gate.shutter.position.y = Math.min(3.85, gate.shutter.position.y + dt * 3.8);
        if (gate.shutter.position.y > 2.15) gate.collider.height = 0;
      }
    }
    for (let d of devices)
      if (d.ring) {
        d.ring.material.color.set(d.done ? hues[3] : t < d.lit ? '#ffffff' : d.color);
        d.ring.scale.setScalar(d.done ? 0.82 : t < d.lit ? 1.23 : 1 + 0.038 * Math.sin(t * 4));
      }
    motes.position.set(Math.sin(0.21 * t) * 0.48, Math.sin(t * 0.37) * 0.25, 0);
    for (let v of drops) v.position.y = -((t * 6) % 3);
    if (!quiet)
      for (let i of [0, 3])
        lamps[i].intensity =
          52 + Math.sin(t * 12) * 1.4 + (Math.sin(3.2 * t + i) > 0.967 ? Math.cos(t * 43) * 11 : 0);
  }
  const strings = new T.Group();
  if (ch === 0) {
    const twine = new T.MeshBasicMaterial({ color: 0x958060 });
    for (const [x, y] of [
      [-0.61, 0.69],
      [0.61, 0.69],
      [-0.33, 2.93],
      [0.33, 2.93],
    ]) {
      const line = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 6 - y, 5), twine);
      line.position.set(x, 3 + y * 0.5, -5.65);
      strings.add(line);
    }
    const shadow = new T.Mesh(
      new T.PlaneGeometry(2.2, 1.1),
      new T.MeshBasicMaterial({ map: map.blur, color: 0, transparent: true, depthWrite: false }),
    );
    shadow.position.set(0, 0.04, -5.65);
    shadow.rotation.x = flat;
    root.add(shadow);
    root.add(strings);
  }
  return { root, blocks, devices, gates, turns, strings, trails, update, dispose };
}
