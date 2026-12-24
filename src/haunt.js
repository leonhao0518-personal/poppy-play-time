import * as T from 'three';
import { canvas, random } from './surface.js';

// Beats are triggered by physical progress. Waiting at a console is always safe.
// The three columns are first entry, reading the manual and bringing power back.
const beats = [
  ['tracks', 'wire', 'hanging'], // Prop Workshop
  ['veils', 'footfall', 'turn'], // Wardrobe
  ['negative', 'tracks', 'shutter'], // Film Lab
  ['audience', 'wire', 'bow'], // Audience Hall
  ['tracks', 'outage', 'veils'], // Pump House
  ['wire', 'hanging', 'sweep'], // Wind Tunnel
  ['outage', 'shutter', 'turn'], // Substation
  ['sweep', 'negative', 'hanging'], // Lightning Lab
  ['veils', 'outage', 'tracks'], // Cold Storage
  ['footfall', 'turn', 'audience'], // Lost and Found
  ['wire', 'audience', 'negative'], // Aerial Deck
  ['shutter', 'tracks', 'bow'], // Furnace
];

const durations = {
  tracks: 4.4,
  wire: 3.5,
  hanging: 3.25,
  veils: 3.7,
  turn: 3.15,
  negative: 2.3,
  shutter: 2.7,
  audience: 4.25,
  bow: 3.9,
  outage: 3.4,
  sweep: 2.5,
  footfall: 3.6,
};
const apparition = new Set(['hanging', 'turn', 'bow', 'shutter']);
const min = Math.min,
  max = Math.max,
  sin = Math.sin,
  pi = Math.PI;
const smooth = T.MathUtils.smoothstep;

// Paint the blank face of a prop mask directly on its ellipsoid.
function porcelain() {
  const c = canvas(256, 128, (ctx, w, h) => {
    const rand = random(4424);
    const shadow = ctx.createRadialGradient(128, 54, 1, 128, 54, 62);
    shadow.addColorStop(0, '#fff6d0');
    shadow.addColorStop(0.54, '#b7ab8b');
    shadow.addColorStop(1, '#443833');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2200; i++) {
      ctx.fillStyle = '#160e0e29';
      ctx.fillRect(85 + rand() * 89, rand() * 126, rand() * 1.7, rand() * 2.4);
    }
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#090508';
      ctx.beginPath();
      ctx.ellipse(128 + s * 16, 58, 9, 11, 0.11 * s, 0, pi * 2);
      ctx.fill();
      for (let i = 0; i < 11; i++)
        ctx.fillRect(128 + 16 * s - 6 + rand() * 12, 64, rand() * 1.35, rand() ** 3 * 33);
      ctx.fillStyle = '#fff9d1';
      ctx.fillRect(127 + s * 16, 57, 2.5, 2.7);
    }
    ctx.fillStyle = '#251313';
    ctx.beginPath();
    ctx.ellipse(128, 87, 4, 10, 0, 0, pi * 2);
    ctx.fill();
  });
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function sole() {
  const t = new T.CanvasTexture(
    canvas(64, 128, (ctx) => {
      const rand = random(762);
      ctx.fillStyle = 'white';
      for (const [x, y, w, h] of [
        [31, 42, 27, 39],
        [26, 71, 15, 29],
        [32, 103, 19, 21],
      ]) {
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, -0.12, 0, 2 * pi);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 16; i++) ctx.fillRect(0, 8 * i + 3, 64, 2);
      for (let i = 0; i < 470; i++) ctx.fillRect(rand() * 64, rand() * 128, 1 + rand() * 3, 1 + rand() * 3);
    }),
  );
  return t;
}

// Reuse a small pool of set pieces. Nothing in this group affects collision,
// reticle selection, or the physical path taken in the escape sequence.
function makeEffects() {
  const group = new T.Group();
  const basic = (options) => new T.MeshBasicMaterial({ transparent: true, depthWrite: false, ...options });
  // The centre of a sphere's UV map lies along +X. Our actors face +Z.
  const face = new T.SphereGeometry(1, 22, 16).rotateY(-pi / 2);
  const cord = new T.CylinderGeometry(0.007, 0.007, 7, 5);
  const mask = basic({ map: porcelain() }),
    fiber = basic({ color: 0xc6b899 });
  const shroud = basic({ color: 0x090609, side: T.DoubleSide });
  const cloth = new T.CylinderGeometry(0.23, 0.45, 1.72, 26, 5, true);
  const pts = cloth.attributes.position;
  for (let i = 0; i < pts.count; i++) {
    const x = pts.getX(i),
      z = pts.getZ(i),
      y = pts.getY(i),
      a = Math.atan2(x, z);
    const wave = 1 + 0.13 * sin(9 * a + y * 0.71) + 0.05 * sin(6 * a - y);
    pts.setXYZ(i, x * wave, y - (y < -0.7 ? 0.1 * (sin(6 * a) + sin(17 * a)) : 0), z * wave * 0.75);
  }
  function mesh(parent, geometry, material, x, y, z) {
    const m = new T.Mesh(geometry, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const masks = Array.from({ length: 5 }, () => {
    const actor = new T.Group();
    group.add(actor);
    mesh(actor, face, mask, 0, 0, 0.05).scale.set(0.197, 0.262, 0.184);
    mesh(actor, cloth, shroud, 0, -1, -0.018);
    mesh(actor, cord, fiber, 0, 3.7, 0);
    return actor;
  });
  const foot = new T.PlaneGeometry(0.22, 0.43),
    ink = basic({ map: sole(), color: 0x1b0806 });
  const tracks = Array.from({ length: 7 }, (_, i) => {
    const m = mesh(group, foot, ink, 0, 0.043, 0);
    m.scale.x = i % 2 ? 1 : -1;
    m.rotation.order = 'YXZ';
    m.rotation.x = -pi / 2;
    return m;
  });
  const eyes = new T.BufferGeometry();
  const rand = random(692);
  const coords = [];
  for (let row = 0; row < 3; row++)
    for (let x = -4; x <= 4; x++) {
      const cx = x * 0.89 + rand() * 0.25,
        cy = 1.35 + row * 0.55 + rand() * 0.23;
      for (let s of [-1, 1]) coords.push(cx + 0.078 * s, cy, (2 - row) * 0.85);
    }
  eyes.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  const gaze = new T.Points(
    eyes,
    new T.PointsMaterial({ color: 0xffeaba, transparent: true, size: 0.08, depthWrite: false }),
  );
  group.add(gaze);
  return { group, mask, shroud, fiber, masks, tracks, ink, gaze };
}

export class Haunt {
  constructor(game) {
    this.g = game;
    this.effects = makeEffects();
    this.seen = new Set();
  }
  reset() {
    this.clear();
    this.seen.clear();
    if (this.g.step < 2) this.g.scene.add(this.effects.group);
    // Reloading a checkpoint at a desk shouldn't replay the doorway scare.
    this.g.progress?.desk.forEach((desk, side) => {
      const id = 4 * this.g.ch + 2 * this.g.step + side;
      if (desk.read || desk.solved) this.seen.add(id + '-entry');
    });
    this.room = this.g.step;
    this.lastWrong = -Infinity;
    this.idleAt = this.g.t + 36;
    this.tension = this.g.danger = 0;
  }
  clear() {
    this.release();
    this.effects.group.removeFromParent();
    this.pending = null;
  }
  release() {
    this.effects.group.visible = false;
    this.effects.gaze.visible = false;
    for (const obj of [...this.effects.masks, ...this.effects.tracks]) obj.visible = false;
    if (this.event && apparition.has(this.event.type)) {
      const m = this.g.enemy.root;
      m.rotation.x = m.rotation.z = 0;
      if (!this.g.flee) m.visible = false;
    }
    this.event = null;
  }
  cue(kind, id) {
    const { t, step } = this.g;
    if (step >= 2) return;
    let type;
    if (kind === 'wrong') {
      if (t - this.lastWrong < 14 || this.pending || this.event) return;
      this.lastWrong = t;
      type = 'shutter';
    } else {
      const key = id + '-' + kind;
      if (this.seen.has(key) || !beats[id]) return;
      this.seen.add(key);
      if (kind !== 'entry') this.seen.add(id + '-entry');
      type = beats[id][kind === 'solved' ? 2 : kind === 'read' ? 1 : 0];
    }
    const delay = kind === 'solved' ? 0.66 : kind === 'entry' ? 0 : 0.18;
    this.pending = { type, id, earliest: t + delay, until: t + 10, next: t };
  }

  // Search only while a beat is pending. The ray is tested at head height,
  // then the anchor's footprint is checked against low props too.
  places(type) {
    const { cam, world, step } = this.g,
      p = cam.position;
    if (Math.abs(cam.rotation.x) > 0.73) return null;
    const halfWidth = min(0.61, Math.atan(0.52 * cam.aspect));
    const preferred = type === 'shutter' ? 4.3 : type === 'audience' ? 9 : 7.8;
    const ray = new T.Ray(new T.Vector3(p.x, 1.6, p.z));
    const bounds = new T.Box3(),
      hit = new T.Vector3();
    for (const offset of [0, -0.58, 0.58, -1, 1]) {
      const yaw = cam.rotation.y + offset * halfWidth;
      const f = ray.direction.set(-sin(yaw), 0, -Math.cos(yaw));
      let limit = preferred;
      for (const b of world.blocks) {
        if (b.height < 1.6) continue;
        bounds.min.set(b.x - b.w / 2, 0, b.z - b.d / 2);
        bounds.max.set(b.x + b.w / 2, b.height, b.z + b.d / 2);
        if (ray.intersectBox(bounds, hit)) limit = min(limit, hit.distanceTo(ray.origin) - 0.8);
      }
      for (let distance = limit; distance >= 2.56; distance -= 0.65) {
        const x = p.x + f.x * distance,
          z = p.z + f.z * distance;
        if (Math.abs(z + step * 16) > 7.28 || Math.abs(x) > 35.26) continue;
        if (
          world.blocks.some(
            (b) => b.height && Math.abs(b.x - x) < b.w / 2 + 0.71 && Math.abs(b.z - z) < b.d / 2 + 0.71,
          )
        )
          continue;
        return { x, z, yaw, distance };
      }
    }
    return null;
  }

  trigger() {
    const { g, pending } = this;
    if (!pending || g.t < pending.earliest || g.t < pending.next) return;
    const expired = g.t >= pending.until;
    const type = expired ? 'footfall' : pending.type;
    let anchor = null;
    if (type !== 'outage' && type !== 'footfall') {
      anchor = this.places(type);
      if (!anchor) {
        pending.next = g.t + 0.18;
        return;
      }
    }
    this.pending = null;
    // At a short sightline a walking player may reach the apparition in
    // under a second. Let the reveal happen before they walk through it.
    const rate = anchor && !g.opts.quiet ? min(1.85, max(1, 7 / anchor.distance)) : 1;
    this.event = { type, id: pending.id, start: g.t, rate, anchor, played: new Set() };
    this.idleAt = g.t + 38;
    if (anchor) {
      this.effects.group.position.set(anchor.x, 0, anchor.z);
      this.effects.group.rotation.y = anchor.yaw;
      this.effects.group.visible = true;
    }
  }

  tick(dt) {
    const g = this.g,
      { cam, t, step, opts } = g;
    const out = { light: 1, puppet: false };
    if (step >= 2) return out;
    if (this.room !== step) {
      this.release();
      this.pending = null;
      this.room = step;
      this.idleAt = t + 36;
    }
    const wing = Math.abs(cam.position.x) > 9.35;
    const id = g.ch * 4 + step * 2 + Number(cam.position.x > 0);
    if (wing) {
      this.cue('entry', id);
      if (!this.pending && !this.event && t >= this.idleAt) {
        this.pending = { type: 'footfall', id, earliest: t, until: t + 5, next: t };
      }
    }
    g.danger = this.tension = T.MathUtils.damp(this.tension, 0, 5.6, dt);
    if (!this.event) this.trigger();
    if (!this.event) return out;
    const { event: e, effects: fx } = this;
    const { anchor: a, type, played } = e,
      age = (t - e.start) * e.rate,
      u = age / durations[type],
      quiet = opts.quiet;
    const near = a && type !== 'tracks' ? Math.hypot(a.x - cam.position.x, a.z - cam.position.z) : Infinity;
    if (u >= 1 || near < 1.48 || (!wing && e.id >= 0 && Math.abs(cam.position.x) < 7.75)) {
      this.release();
      return out;
    }

    const beat = (at, name, n = 0) => {
      if (age >= at && !played.has(at)) {
        played.add(at);
        g.s.fx(quiet && name === 'scare' ? 'static' : name, n);
      }
    };
    const fade = smooth(near, 1.48, 2.56);
    const envelope = sin(u * pi);
    const tension = apparition.has(type) ? 0.54 : type === 'footfall' ? 0.19 : 0.32;
    this.tension = g.danger = max(this.tension, fade * envelope * tension * (quiet ? 0.5 : 1));
    let loss = 0.48 * envelope;
    if (type === 'footfall') {
      for (let i = 0; i < 5; i++) beat(0.3 + i * 0.57, 'step', 0.13 + i * 0.29);
      beat(3.24, 'miss');
    } else if (type === 'outage') {
      beat(0, 'click');
      beat(0.61, 'slam');
      beat(2.74, 'static');
      loss = 0.91 * smooth(u, 0, 0.17) * (1 - smooth(u, 0.68, 1));
    } else if (type === 'tracks') {
      fx.ink.color.set(e.id === 8 ? 0xd3f4ff : e.id === 4 ? 0x103744 : 0x260c08);
      fx.ink.opacity = 0.91 * (1 - smooth(u, 0.72, 1));
      fx.tracks.forEach((obj, i) => {
        const contact = 0.05 + i * 0.36;
        obj.visible = age >= contact;
        const side = i % 2 ? 1 : -1;
        obj.position.set(side * 0.122, 0.043, i * min(0.69, (a.distance - 1.1) / 6));
        obj.rotation.y = pi - 0.09 * side;
        beat(contact, 'step', 1.54);
      });
    } else if (type === 'audience') {
      beat(0.18, 'tape');
      beat(1.37, 'miss');
      beat(3.45, 'slam');
      fx.gaze.visible = true;
      fx.gaze.scale.z = min(1, (a.distance - 1.8) / 1.7);
      fx.gaze.material.opacity = fade * smooth(u, 0.09, 0.24) * (1 - smooth(u, 0.76, 0.83));
      fx.gaze.geometry.setDrawRange(0, 2 * Math.ceil(27 * smooth(u, 0.08, 0.54)));
      loss = 0.88 * smooth(u, 0, 0.22) * (1 - smooth(u, 0.79, 1));
    } else if (apparition.has(type)) {
      const puppet = g.enemy.root;
      const hanging = type === 'hanging',
        bow = type === 'bow',
        turn = type === 'turn';
      const peak = hanging ? 0.31 : bow ? 0.48 : turn ? 0.55 : 0.16;
      beat(0.04, hanging ? 'return' : turn ? 'step' : 'static');
      beat(peak * durations[type], bow ? 'slam' : 'scare');
      beat(0.86 * durations[type], 'static');
      // Stay anchored in world space. Let the viewer run straight through.
      const end = smooth(u, 0.76, 0.98);
      const drop = quiet ? 0 : 1 - smooth(u, 0, 0.34) + end;
      const pitch = bow ? min(0.79, (near - 1.4) / 3) * envelope * (quiet ? 0.28 : 1) : 0;
      const yaw = turn ? pi * (1 - smooth(u, 0.28, quiet ? 0.83 : 0.56)) : 0;
      puppet.position.set(a.x, hanging ? 4.21 + drop * 3.35 : 0, a.z);
      puppet.rotation.set(pitch, a.yaw + yaw, hanging ? pi + 0.084 * sin(age * 3) : 0, 'YXZ');
      g.enemy.update(t, 0, clampGaze(cam.position, a));
      out.puppet = puppet.visible = u >= 0.066 && u < 0.91;
      loss = 0.7 * envelope + 0.2 * smooth(u, 0.74, 0.81) * (1 - smooth(u, 0.84, 1));
    } else {
      const sweep = type === 'sweep',
        wire = type === 'wire',
        negative = type === 'negative';
      const n = wire ? 1 : negative ? 3 : 5;
      beat(0.08, wire ? 'return' : negative ? 'static' : 'tape');
      beat(durations[type] * 0.71, sweep ? 'slam' : 'static');
      const alpha = fade * smooth(u, 0.03, 0.23) * (1 - smooth(u, 0.72, 0.94));
      fx.mask.opacity = alpha;
      fx.shroud.opacity = alpha * 0.95;
      fx.fiber.opacity = alpha * 0.75;
      fx.mask.color.set(negative ? 0x61b7ff : 0xffefcc);
      fx.masks.forEach((m, i) => {
        if (i >= n) return;
        m.visible = true;
        const side = i - (n - 1) / 2;
        const swing = quiet ? 0.035 : sweep ? 1.16 : wire ? 0.35 : 0.12;
        const shift = sweep ? sin((u - 0.5) * 3.2) : sin(2.34 * age + i * 0.7);
        const drop = quiet ? 0 : (wire ? 2.2 : 1.1) * (1 - smooth(u, 0.02, 0.24) + smooth(u, 0.71, 0.99));
        const lean = negative && !quiet ? min(1.4, near - 1.45) * smooth(u, 0.3, 0.68) : 0;
        m.position.set(
          side * 0.72 + swing * shift,
          2.02 + 0.12 * sin(i * 6.84) + drop,
          lean - 0.3 * Math.abs(side),
        );
        m.rotation.set(0.09, -side * 0.12, shift * (quiet ? 0.04 : 0.15 + swing * 0.2), 'YXZ');
      });
      loss = (negative ? 0.89 : 0.62) * envelope;
    }
    out.light = 1 - fade * loss * (quiet ? 0.36 : 1);
    return out;
  }
}

function clampGaze(p, a) {
  const angle = Math.atan2(p.x - a.x, p.z - a.z) - a.yaw;
  return T.MathUtils.clamp(Math.atan2(sin(angle), Math.cos(angle)), -0.51, 0.51);
}
