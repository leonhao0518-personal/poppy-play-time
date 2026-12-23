import * as T from 'three';
import { createRig } from './rig.js';
import { createPuppet } from './puppet.js';
import { buildWorld } from './world.js';
import { chapters, num } from './script.js';

const V = T.Vector3,
  clamp = T.MathUtils.clamp,
  el = (id) => document.getElementById(id);
const handName = ['LEFT', 'RIGHT'];
const initialArm = () => ({ device: null, point: new V(), amount: 0, mode: 'idle', time: 0 });
const touch = matchMedia('(pointer:coarse)').matches;
export class Game {
  constructor(ui) {
    this.ui = ui;
    this.s = ui.s;
    this.opts = ui.opts;
    this.renderer = new T.WebGLRenderer({
      canvas: el('scene'),
      antialias: false,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(68, 1, 0.035, 68);
    this.cam.rotation.order = 'YXZ';
    this.scene.add(this.cam);
    this.rig = createRig(this.cam);
    // Software rasterizers can reuse a high-resolution render of the resting
    // launchers. Shots and latched cables always use the articulated meshes.
    this.rest = document.createElement('canvas');
    this.rest.id = 'tools';
    el('scene').after(this.rest);
    this.rest.hidden = true;
    this.enemy = createPuppet();
    this.scene.add(this.enemy.root);
    this.ambient = new T.HemisphereLight(0xc6e3ff, 0x9d7b59, 0.72);
    this.scene.add(this.ambient);
    this.light = new T.SpotLight(0xfff0cd, 25, 17, 0.535, 0.69, 1.42);
    this.cam.add(this.light, this.light.target);
    this.light.position.set(0.08, -0.16, 0.1);
    this.light.target.position.set(0, -0.045, -5);
    this.keys = new Set();
    this.stick = [0, 0];
    this.sayEl = el('subtitle');
    this.helpEl = el('help');
    this.targetEl = el('target');
    this.ret = el('reticle');
    this.voice = new Audio();
    const gl = this.renderer.getContext();
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    this.software =
      !!info && /SwiftShader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    this.fastFrames = 0;
    this.scale = 1;
    this.resize();
  }
  resize() {
    this.cam.aspect = innerWidth / innerHeight;
    this.cam.updateProjectionMatrix();
    if (this.software && this.restAspect !== this.cam.aspect) {
      this.restAspect = this.cam.aspect;
      this.rest.width = Math.min(1440, innerWidth * devicePixelRatio);
      this.rest.height = this.rest.width / this.cam.aspect;
      this.renderer.setSize(this.rest.width, this.rest.height, false);
      this.rig.update(this.t || 0, 0, []);
      this.rig.root.visible = true;
      this.cam.updateMatrixWorld();
      this.renderer.render(this.rig.root, this.cam);
      this.rest.getContext('2d').drawImage(this.renderer.domElement, 0, 0);
    }
    const scale = Math.min(
      1.45,
      devicePixelRatio,
      Math.sqrt((this.software ? 375000 : 1850000) / (innerWidth * innerHeight)),
    );
    this.renderer.setSize(
      Math.round(innerWidth * scale * this.scale),
      Math.round(innerHeight * scale * this.scale),
      false,
    );
  }
  start(ch, step = 0) {
    if (this.ch !== ch) {
      if (this.world) {
        this.scene.remove(this.world.root);
        this.world.dispose();
      }
      this.ch = ch;
      this.data = chapters[ch];
      this.world = buildWorld(ch);
      this.scene.add(this.world.root);
      const color = [0x0b1516, 0x0d1e2a, 0x190c0e][ch];
      this.scene.fog = new T.FogExp2(color, 0.054);
      this.scene.background = new T.Color(color);
      this.voice.src = 'tape' + ch + '.mp3';
    }
    this.voice.pause();
    this.voice.currentTime = 0;
    this.voice.volume = this.opts.mute ? 0 : this.opts.volume;
    this.t = 0;
    this.lastStep = 0;
    this.walk = 0;
    this.pace = 0;
    this.step = step;
    this.a = [initialArm(), initialArm()];
    this.resetInput();
    this.light.visible = true;
    this.rig.root.visible = true;
    this.cam.rotation.set(0, 0, 0, 'YXZ');
    this.cam.position.set(0, 1.66, [6.2, -9.4, -24.75, -59.45][step]);
    this.ending = undefined;
    this.caught = 0;
    this.flee = false;
    this.spook = 0;
    this.danger = 0;
    this.chain = 0;
    this.trail = [];
    for (let [i, g] of this.world.gates.entries()) {
      g.open = step === 2 && i === 1;
      g.shutter.position.y = g.open ? 3.85 : 0;
      g.led.material.color.set(g.open ? 0x62fac6 : 0xff3d2c);
      g.collider.height = g.open ? 0 : 3.7;
    }
    for (let d of this.world.devices) {
      d.done = d.room < step && d.type !== 'choice';
      d.lit = 0;
    }
    this.enemy.root.visible = false;
    this.enemy.root.rotation.set(0, 0, 0);
    this.targetEl.textContent = '';
    this.say('', 0);
    this.hint('', 0);
    if (step === 0) this.say(this.data.intro, 6.3);
    if (step === 2) this.chase();
    this.setGoal();
    this.ui.save(ch, step);
    this.update(0.001);
  }
  setGoal() {
    const room = this.step,
      info = this.data,
      kind = info.types[room],
      gate = this.world.gates[room];
    const devices = this.world.devices.filter((d) => d.room === room && d.type === kind);
    let count = devices.filter((d) => d.done).length,
      total = devices.length;
    let name = info.rooms[room],
      goal = '';
    if (room === 2) {
      name = 'Service tunnel';
      goal = 'Run! Follow the green arrows.';
    } else if (room === 3) {
      name = 'Master feed';
      goal = 'Choose a switch with either claw.';
    } else if (gate.open) {
      goal = room === 0 ? 'Go through the open shutter.' : 'Enter the service tunnel. Be ready to run.';
      count = total;
    } else if (kind === 'link') {
      goal =
        devices.length > 2
          ? 'Connect both L / R pairs. Match A with A, B with B.'
          : 'Connect the L and R sockets with matching claws.';
    } else if (kind === 'reel') {
      goal = 'Pull the gold reels with either claw.  ' + count + ' / ' + total;
    } else if (kind === 'tone') {
      count = this.chain;
      total = info.codes.length;
      goal = 'Play the chimes in the order on the TV.';
    }
    el('room').textContent = 'CH. ' + num(this.ch + 1) + '   /   ' + name;
    el('goal').textContent = goal;
    el('meter').innerHTML = Array.from(
      { length: total },
      (_, i) => '<i class="' + (i < count ? 'on' : '') + '"></i>',
    ).join('');
    this.defaultTip = touch
      ? 'Swipe to look   •   L / R to fire   •   E for tapes'
      : room === 3
        ? 'AIM AT A SWITCH   •   CLICK TO CHOOSE'
        : room === 2
          ? 'SHIFT  Sprint     A / D  Dodge'
          : kind === 'tone'
            ? 'EITHER CLAW    /    H  Show sequence'
            : room === 1 && kind === 'reel'
              ? 'LMB / RMB  Pull reel     F  Light     H  Hint'
              : 'WASD  Move     LMB / RMB  Fire     E  Tape     H  Hint';
    if (gate?.open)
      this.defaultTip =
        room === 1 ? 'SHIFT  Sprint   •   Follow the green arrows' : 'WASD  Move   •   SHIFT  Sprint';
  }
  hint(text, secs = 3) {
    this.helpEl.textContent = text;
    this.tipUntil = this.t + secs;
  }
  say(text, secs = 3) {
    this.sayEl.textContent = text;
    this.sayUntil = this.t + secs;
  }
  clue() {
    const kind = this.data.types[this.step];
    if (this.step >= 2 || this.world.gates[this.step].open) return this.hint(this.defaultTip);
    this.hint(
      {
        reel: 'Look for glowing gold wheels beside the TV stacks.',
        tone: 'PLAYBACK   /   ' + this.data.codes.join('   •   '),
        link: 'Fire left at cyan L, then right at orange R. Use matching letters.',
      }[kind],
      6,
    );
  }
  playTape() {
    if (this.step > 1 || this.caught) return;
    const tape = this.world.devices.find((d) => d.type === 'tape');
    if (this.cam.position.distanceTo(tape.hit) > 5.75 || this.step !== 0)
      return this.hint('The cassette is in the first room, under the TV with static.');
    this.voice.currentTime = 0;
    this.voice.play().catch(() => {});
    this.s.fx('tape');
    this.say('JUNE   /   ' + this.data.tape, [7.8, 8.6, 9.15][this.ch]);
    this.ui.tape(this.ch);
  }
  pause() {
    this.resetInput();
    this.wasSpeaking = !this.voice.paused;
    this.voice.pause();
  }
  resume() {
    if (this.wasSpeaking) this.voice.play().catch(() => {});
    this.wasSpeaking = false;
  }
  resetInput() {
    this.keys.clear();
    this.stick = [0, 0];
    el('stick').firstElementChild.style.transform = 'none';
  }
  look(x, y) {
    if (this.caught) return;
    let k = 0.0022 * this.opts.speed;
    this.cam.rotation.y -= x * k;
    this.cam.rotation.x = clamp(this.cam.rotation.x - y * k, -1.24, 1.18);
  }
  aim() {
    const p = this.cam.position,
      v = this.cam.getWorldDirection(new V()),
      ray = new T.Ray(p, v);
    const point = new V(),
      box = new T.Box3();
    let distance = 13,
      choice = null,
      score = 20;
    for (let b of this.world.blocks) {
      if (!b.height) continue;
      box.min.set(b.x - b.w / 2, 0, b.z - b.d / 2);
      box.max.set(b.x + b.w / 2, b.height, b.z + b.d / 2);
      if (ray.intersectBox(box, point)) distance = Math.min(distance, p.distanceTo(point));
    }
    if (v.y < -0.001) distance = Math.min(distance, -p.y / v.y);
    if (v.y > 0.001) distance = Math.min(distance, (5.7 - p.y) / v.y);
    for (const d of this.world.devices) {
      if (d.room !== Math.min(1, this.step) && !(d.room === 2 && this.step === 3)) continue;
      if (this.step === 2 || d.done || d.hit.z - 0.06 > p.z) continue;
      let r = ray.distanceToPoint(d.hit),
        dist = p.distanceTo(d.hit);
      if (r < d.radius + (touch ? 0.18 : 0.01) && r < score && dist < distance + 0.6 && dist < 13) {
        score = r;
        choice = d;
      }
    }
    return { d: choice, hit: choice?.hit || ray.at(Math.max(0.75, distance - 0.1), new V()) };
  }
  fire(i) {
    if (this.caught || this.flee || this.ending !== undefined) return;
    let a = this.a[i];
    if (a.mode === 'hold') {
      this.retract(i);
      this.hint('Cable released.', 1.1);
      return;
    }
    if (a.mode !== 'idle') return;
    const { d, hit } = this.aim();
    if (d?.type === 'tape') {
      this.playTape();
      return;
    }
    a.mode = 'out';
    a.device = d;
    a.point.copy(hit);
    a.time = this.t;
    a.speed = 1 / (0.065 + this.cam.position.distanceTo(hit) * 0.014);
    this.s.fx('launch', i);
  }
  retract(i) {
    const arm = this.a[i];
    if (arm.mode === 'idle') return;
    arm.mode = 'back';
    this.s.fx('return', i);
  }
  impact(i) {
    if (this.ending !== undefined) return;
    const a = this.a[i],
      d = a.device,
      other = this.a[1 - i];
    a.mode = 'wait';
    a.time = this.t;
    if (!d || d.done) {
      this.s.fx('miss');
      return;
    }
    d.lit = this.t + 0.28;
    const { type, index } = d;
    if (type === 'choice') {
      this.s.fx('complete');
      this.ending = index;
      this.ui.finish(index);
      return;
    }
    if (this.world.gates[d.room]?.open) return;
    if (type === 'link') {
      if (index !== i) {
        this.s.fx('wrong');
        this.hint('Use the ' + handName[index] + ' claw for this socket.');
        return;
      }
      if (other.mode === 'hold' && other.device.pair !== d.pair) {
        this.s.fx('wrong');
        this.hint('These sockets belong to different pairs.');
        return;
      }
      this.s.fx('catch');
      a.mode = 'hold';
      if (other.mode !== 'hold') {
        this.hint('Cable locked. Now fire the ' + handName[1 - i] + ' claw at the matching socket.', 5);
        return;
      }
      for (let j = 0; j < 2; j++) {
        this.a[j].device.done = true;
        this.retract(j);
      }
      this.s.fx('link');
      this.hint('Circuit connected.', 1.8);
    }
    if (type === 'tone') {
      this.s.fx('chime', index);
      if (index + 1 !== this.data.codes[this.chain]) {
        this.chain = 0;
        this.s.fx('wrong');
        this.spook = this.t + 0.76;
        this.hint('Sequence reset   /   ' + this.data.codes.join('   •   '), 4.3);
      } else {
        this.chain++;
        this.hint('CHIME   ' + this.data.codes.slice(0, this.chain).join('  •  '), 1.9);
      }
      if (this.chain === this.data.codes.length)
        for (let dev of this.world.devices) if (dev.type === 'tone') dev.done = true;
    }
    if (type === 'reel') {
      d.done = true;
      this.s.fx('catch');
      this.hint('Reel engaged.', 1.3);
    }
    if (this.world.devices.filter((k) => k.room === d.room && k.type === type).every((k) => k.done)) {
      this.world.gates[d.room].open = true;
      this.s.fx('unlock');
      this.hint(d.room ? 'Service tunnel unlocked. Run when the lights turn red.' : 'Shutter unlocked.', 3);
      if (d.room === 0) {
        this.rise = this.t;
        this.s.fx('static');
      }
    }
    this.setGoal();
  }
  hands(dt) {
    const targets = this.a.map((a, i) => {
      if (a.mode === 'idle') return null;
      if (a.mode === 'out') {
        a.amount = Math.min(1, a.amount + dt * a.speed);
        if (a.amount >= 1) this.impact(i);
      } else if (a.mode === 'wait' && this.t > a.time + 0.13) this.retract(i);
      else if (a.mode === 'hold' && this.cam.position.distanceTo(a.point) > 14) {
        this.retract(i);
        this.hint('Out of cable range.');
      } else if (a.mode === 'back') {
        a.amount = Math.max(0, a.amount - dt * a.speed * 1.16);
        if (a.amount <= 0) {
          a.mode = 'idle';
          a.device = null;
          return null;
        }
      }
      return this.rig.getRest(i).lerp(a.point, 1 - (1 - a.amount) ** 2);
    });
    this.rig.update(this.t, this.opts.quiet ? 0 : this.pace, targets);
  }
  move(dt) {
    const p = this.cam.position,
      k = (key) => Number(this.keys.has(key));
    const angle = (k('ArrowLeft') - k('ArrowRight')) * dt * 1.9;
    this.cam.rotation.y += angle;
    this.cam.rotation.x = clamp(this.cam.rotation.x + dt * (k('ArrowUp') - k('ArrowDown')) * 1.38, -1.24, 1.18);
    let a = k('KeyD') - k('KeyA') + this.stick[0],
      b = k('KeyW') - k('KeyS') + this.stick[1],
      length = Math.hypot(a, b);
    const sprint = k('ShiftLeft') || k('ShiftRight') || Math.hypot(...this.stick) > 0.84;
    let target = Math.min(1, length) * (sprint ? 1.66 : 1);
    this.pace = T.MathUtils.damp(this.pace, target, 12, dt);
    this.walk += this.pace * dt * 8.3;
    if (length > 0) {
      let speed = ((sprint ? 6.95 : this.flee ? 5.15 : 3.86) * dt) / Math.max(1, length),
        y = this.cam.rotation.y;
      let xmove = (Math.cos(y) * a - Math.sin(y) * b) * speed,
        zmove = (-Math.sin(y) * a - Math.cos(y) * b) * speed;
      for (let axis of ['x', 'z']) {
        let delta = axis === 'x' ? xmove : zmove;
        p[axis] += delta;
        for (let block of this.world.blocks)
          if (
            block.height &&
            Math.abs(p.x - block.x) < block.w * 0.5 + 0.32 &&
            Math.abs(p.z - block.z) < block.d * 0.5 + 0.32
          ) {
            p[axis] -= delta;
            break;
          }
      }
      if (this.walk - this.lastStep > Math.PI) {
        this.s.fx('step', this.pace);
        this.lastStep = this.walk;
      }
    }
    if (this.step > 0) p.z = Math.min(p.z, [-1, -8.6, -24.6, -59.05][this.step]);
    p.y =
      1.66 +
      (this.opts.quiet ? 0 : Math.sin(this.walk * 2) * 0.029 * this.pace + Math.sin(this.t * 1.93) * 0.008);
    if (this.step === 0 && p.z < -8.7) this.advance(1);
    if (this.step === 1 && p.z < -24.7) this.advance(2);
    if (this.step === 2 && p.z < (this.ch === 2 ? -59.18 : -60.4)) {
      this.flee = false;
      this.danger = 0;
      this.enemy.root.visible = false;
      if (this.ch === 2) this.advance(3);
      else {
        this.ending = -1;
        this.ui.finish(-1);
      }
    }
  }
  closeGate(i) {
    const gate = this.world.gates[i];
    gate.open = false;
    gate.shutter.position.y = 0;
    gate.collider.height = 3.7;
    gate.led.material.color.set(0xff4234);
    this.s.fx('slam');
  }
  advance(step) {
    this.step = step;
    this.chain = 0;
    this.setGoal();
    this.ui.save(this.ch, step);
    if (step === 1) {
      this.closeGate(0);
      this.hint('Checkpoint saved', 2);
    }
    if (step === 2) this.chase();
    if (step === 3) {
      this.s.mode('play', this.ch);
      this.s.fx('slam');
      this.say('JUNE   /   Please, Rae. You know what to do.', 4);
    }
  }
  chase() {
    this.flee = true;
    this.s.mode('chase', this.ch);
    this.s.fx('scare');
    this.hint(
      touch ? 'Push the stick all the way to run!' : 'RUN   /   Hold SHIFT and follow the green arrows!',
      4,
    );
    const root = this.enemy.root;
    root.visible = true;
    root.position.set(0, 0, -16.5);
    root.rotation.y = Math.PI;
    this.trail = [new V(0, 0, -22), new V(this.cam.position.x, 0, -24.7)];
    this.delay = this.t + 0.85;
  }
  monster(dt) {
    const m = this.enemy.root,
      p = this.cam.position;
    if (!this.flee) {
      if (this.step === 0 && this.ch === 0) {
        let rise = this.world.gates[0].open ? (this.t - this.rise) * 5 : 0;
        m.visible = rise < 5.8;
        m.position.set(0, 0.33 + rise, -5.65);
        m.rotation.y = Math.atan2(p.x, p.z + 5.65) * 0.38;
      } else if (this.t < this.spook) {
        m.visible = true;
        m.position.set(0, 0, this.step ? -20.7 : -4.7);
        m.rotation.y = 0;
      } else m.visible = false;
      this.enemy.update(this.t, 0, 0.14 * Math.sin(this.t * 0.9));
      return;
    }
    const trail = this.trail;
    const toPlayer = new V(p.x, 0, p.z);
    if (!trail.length || trail.at(-1).distanceTo(toPlayer) > 0.18) trail.push(toPlayer);
    let left = this.t < this.delay ? 0 : dt * [4.38, 4.9, 5.32][this.ch];
    while (left > 0 && trail.length) {
      const v = trail[0].clone().sub(m.position),
        len = v.length();
      if (len < left) {
        m.position.copy(trail.shift());
        left -= len;
      } else {
        m.position.addScaledVector(v, left / len);
        left = 0;
      }
    }
    if (m.position.z < -24.95 && this.world.gates[1].open) {
      this.closeGate(1);
    }
    const v = toPlayer.clone().sub(m.position);
    m.rotation.y = Math.atan2(v.x, v.z);
    this.enemy.update(this.t, 1, 0);
    this.danger = clamp(1 - v.length() / 12, 0.075, 1);
    if (v.length() < 1.32) {
      this.caught = this.t;
      this.s.mode('dead', this.ch);
      this.s.fx('scare');
      this.rig.root.visible = false;
      this.enemy.update(this.t, 0, 0);
      this.resetInput();
    }
  }
  update(dt) {
    this.t += dt;
    this.ambient.intensity = 0.71 * this.opts.light;
    this.light.intensity = 24 * this.opts.light;
    if (this.caught) {
      const m = this.enemy.root;
      m.rotation.y = 0;
      this.cam.position.set(m.position.x, 2.56, m.position.z + 1.96 - (this.t - this.caught) * 0.56);
      this.cam.rotation.set(0.028, 0, this.opts.quiet ? 0 : 0.034 * Math.sin(this.t * 38), 'YXZ');
      if (this.t - this.caught > 0.87) {
        this.ui.lose();
        return;
      }
    } else {
      const steps = Math.ceil(dt / 0.04);
      for (let k = 0; k < steps && this.ending === undefined; k++) this.move(dt / steps);
      if (this.ending !== undefined) return;
      this.monster(dt);
      this.hands(dt);
      if (this.ending !== undefined) return;
      const d = this.aim().d;
      this.ret.classList.toggle('hot', !!d);
      this.targetEl.textContent = !d
        ? ''
        : d.type === 'tape'
          ? 'E   /   PLAY TAPE'
          : d.type === 'link'
            ? handName[d.index] + '   /   LINK ' + (d.pair ? 'B' : 'A')
            : d.type === 'tone'
              ? 'PLAY   ' + (d.index + 1)
              : d.type === 'choice'
                ? d.index
                  ? 'BROADCAST'
                  : 'CUT SIGNAL'
                : 'PULL REEL';
    }
    this.world.update(this.t, dt, this.opts.quiet, this.step, this.light.visible, this.opts.light);
    this.world.strings.visible = this.ch === 0 && this.step === 0 && this.enemy.root.visible;
    this.world.strings.position.y = this.enemy.root.position.y;
    if (this.t > this.sayUntil && this.sayEl.textContent) this.sayEl.textContent = '';
    if (this.t > this.tipUntil && this.helpEl.textContent !== this.defaultTip)
      this.helpEl.textContent = this.defaultTip;
    el('alarm').style.opacity = this.caught ? 0.73 : this.danger * 0.55;
    if (this.software) {
      this.rest.hidden = !!this.caught || this.a.some((a) => a.mode !== 'idle');
      this.rig.root.visible = this.rest.hidden && !this.caught;
      if (!this.rest.hidden) {
        let dx = Math.sin(this.walk) * 0.6 * this.pace,
          dy = Math.cos(this.walk * 2) * 0.45 * this.pace + 0.34 * Math.sin(this.t * 1.4);
        this.rest.style.transform = this.opts.quiet
          ? 'none'
          : 'translate(' + dx + '%,' + dy + '%) scale(1.026)';
      }
    }
    this.renderer.render(this.scene, this.cam);
  }
}
