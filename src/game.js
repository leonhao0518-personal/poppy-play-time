import * as T from 'three';
import { createRig, createDisplayRig } from './rig.js';
import { createPuppet } from './puppet.js';
import { buildWorld, tunnel } from './world.js';
import { touch, setAction } from './touch.js';
import { Haunt } from './haunt.js';
import { chapters, num, wings, feeds, tapeTags } from './script.js';

const V = T.Vector3,
  clamp = T.MathUtils.clamp,
  el = (id) => document.getElementById(id);
const handName = ['LEFT', 'RIGHT'];
const initialArm = () => ({ device: null, point: new V(), amount: 0, mode: 'idle', time: 0 });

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
    if (touch) {
      const target = new T.Mesh(
        new T.RingGeometry(0.27, 0.33, 40),
        new T.MeshBasicMaterial({ color: 0x92ffdf, transparent: true, opacity: 0.9, depthWrite: false }),
      );
      target.rotation.x = -Math.PI / 2;
      target.visible = false;
      this.scene.add(target);
      this.destination = target;
      this.tapRay = new T.Raycaster();
    }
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
    this.carrier = createDisplayRig(this.rig);
    this.carrier.position.set(-23.27, 1.55, -0.55);
    this.carrier.rotation.y = Math.PI / 2;
    this.scene.add(this.carrier);
    this.haunt = new Haunt(this);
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
    const { clientWidth: width, clientHeight: height } = el('display');
    if (!width || !height) return;
    this.cam.aspect = width / height;
    // Keep both studio sockets in view on a vertical tablet, with a cap
    // on the field of view for especially narrow Split View windows.
    if (touch) this.cam.fov = clamp(T.MathUtils.radToDeg(2 * Math.atan(0.66 / this.cam.aspect)), 68, 84);
    this.cam.updateProjectionMatrix();
    if (this.software && this.restAspect !== this.cam.aspect) {
      this.restAspect = this.cam.aspect;
      this.rest.width = Math.min(1440, width * devicePixelRatio);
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
      Math.sqrt((this.software ? 375000 : touch ? 1250000 : 1850000) / (width * height)),
    );
    this.renderer.setSize(
      Math.round(width * scale * this.scale),
      Math.round(height * scale * this.scale),
      false,
    );
  }
  start(ch, step = 0, saved = null, practice = false) {
    this.practice = practice;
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
    this.t = this.lastStep = this.walk = this.pace = this.caught = this.danger = 0;
    this.step = step;
    this.a = [initialArm(), initialArm()];
    this.resetInput();
    this.light.visible = true;
    el('lightButton').setAttribute('aria-pressed', 'true');
    this.cam.rotation.set(0, 0, 0, 'YXZ');
    this.cam.position.set(0, 1.66, [6.2, -9.4, tunnel.start, tunnel.end][step]);
    this.ending = undefined;
    this.flee = false;
    this.trail = [];
    this.rise = -10;
    this.lastZone = null;
    this.progress = saved || this.blankProgress();
    if (saved?.spot && step < 2) {
      const [x, z, yaw, pitch] = saved.spot;
      this.cam.position.set(x, 1.66, z);
      this.cam.rotation.set(pitch, yaw, 0, 'YXZ');
    }
    for (let [i, g] of this.world.gates.entries()) {
      g.open = (step === 2 && i === 1) || (step === i && !!this.progress.open);
      g.shutter.position.y = g.open ? 3.85 : 0;
      g.led.material.color.set(g.open ? 0x62fac6 : 0xff3d2c);
      g.collider.height = g.open ? 0 : 3.7;
    }
    for (let d of this.world.devices) {
      d.done = (d.room < step && d.room < 2) || (d.room === step && d.ring && this.progress.open);
      d.lit = 0;
      if (d.type === 'link' && d.room === step && this.progress.links > 0 && d.pair === (d.index === 0 ? 1 : 0))
        d.done = true;
    }
    this.enemy.root.visible = false;
    this.enemy.root.rotation.set(0, 0, 0);
    this.haunt.reset();
    this.targetEl.textContent = '';
    this.say('', 0);
    this.hint('', 0);
    this.hintLevel = 0;
    if (step === 0 && !saved) this.say(this.data.intro, 6.3);
    if (step === 2) this.chase();
    this.setGoal();
    this.save();
    this.update(0.001);
  }
  blankProgress() {
    return { gear: this.ch > 0 || this.step > 0, desk: [{}, {}], open: false, links: 0, sequence: [] };
  }
  save() {
    if (this.practice) return;
    const p = this.cam.position;
    this.progress.spot = [p.x, p.z, this.cam.rotation.y, this.cam.rotation.x];
    this.ui.save(this.ch, this.step, this.progress);
  }
  get zone() {
    if (this.step > 1) return -1;
    return Math.abs(this.cam.position.x) > 9 ? Number(this.cam.position.x > 0) : -1;
  }
  get ready() {
    return this.progress.desk.every((k) => k.solved);
  }
  get feed() {
    return feeds[this.ch * 2 + this.step];
  }
  get offset() {
    return 4 * this.ch + 2 * this.step;
  }
  get central() {
    return this.world.devices.filter((k) => k.room === this.step && k.ring);
  }
  get equipment() {
    return this.progress.gear;
  }
  setGoal() {
    const { step, data, zone, progress } = this;
    const kind = data.types[step];
    let name = data.rooms[step],
      goal = '',
      count = 0,
      total = 0;
    this.lastZone = zone;
    this.defaultTip = touch
      ? 'Tap floor to walk   •   Swipe to look   •   Tap objects'
      : 'W  Walk   •   Mouse  Look   •   E  Use   •   M  Map   •   H  Hint';
    if (step === 2) {
      name = this.practice ? 'Practice  /  Escape' : 'Service tunnel';
      goal = this.running
        ? 'Keep holding to escape!'
        : touch
          ? 'Hold the screen when you’re ready.'
          : 'Hold to run when you’re ready.';
      this.defaultTip = touch
        ? 'HOLD THE SCREEN   /   Auto-steering'
        : 'HOLD LEFT CLICK OR W   /   Auto-steering';
    } else if (step === 3) {
      name = 'Master feed';
      goal = 'Choose a switch or investigate the return monitor.';
      this.defaultTip = touch
        ? 'Tap a switch to choose   •   Tap the monitor to inspect it'
        : 'Aim and fire at a switch  •  E for the monitor';
    } else {
      if (zone >= 0) name = wings[this.offset + zone];
      const current = progress.desk[zone];
      total = 4;
      count = progress.desk.reduce((n, d) => n + Number(!!d.read) + Number(!!d.solved), 0);
      if (progress.open) {
        total = count = 1;
        goal =
          step === 0
            ? 'Go through the open studio shutter.'
            : touch
              ? 'Enter the tunnel. Hold the screen to run.'
              : 'Enter the tunnel. Hold one button to run.';
      } else if (!this.equipment) {
        goal =
          zone === 0
            ? 'Find the twin launchers in the Tool Crib.'
            : 'Find the launchers in the west Prop Workshop.';
      } else if (this.ready) {
        if (zone >= 0) goal = 'Return to ' + data.rooms[step] + ' and use both clues.';
        else {
          total = this.feed.code?.length || this.central.length / 2;
          count = this.feed.code ? progress.sequence.length : progress.links;
          goal =
            kind === 'link'
              ? 'Wire the studio sockets using both field notes.'
              : kind === 'reel'
                ? 'Pull the reels in the order hidden in your notes.'
                : 'Decode your field notes and play the chimes.';
          this.defaultTip = touch
            ? 'Tap a target to fire   •   Map for clues'
            : 'LMB / RMB  Fire   •   M  Read clues   •   H  Hint';
        }
      } else if (zone >= 0 && !current.solved) {
        goal = current.read ? 'Find the green terminal and repair it.' : 'Find and read the yellow manual.';
      } else if (count >= 2 && progress.desk.some((a) => a.solved)) {
        const next = progress.desk[0].solved ? 1 : 0;
        goal = 'Restore ' + wings[this.offset + next] + ' in the ' + (next ? 'east' : 'west') + ' wing.';
      } else goal = 'Restore both wings. Find each manual and terminal.';
    }
    el('room').textContent = 'CH. ' + num(this.ch + 1) + '   /   ' + name;
    el('goal').textContent = goal;
    el('meter').innerHTML = Array.from(
      { length: total },
      (_, i) => '<i class="' + (i < count ? 'on' : '') + '"></i>',
    ).join('');
    el('mapButton').hidden = step === 2;
    el('runBar').hidden = step !== 2;
    el('touch').hidden = step === 2;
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
    if (this.step >= 2 || this.progress.open) return this.hint(this.defaultTip);
    if (!this.equipment)
      return this.say(
        'Follow the west doorway into the workshop. The twin launchers are on a rack under the TOOL CRIB sign, past the manual.',
        6,
      );
    if (!this.ready) return this.ui.showMap();
    const card = this.feed;
    const answer = card.solution || card.code.join('   •   ');
    this.say(
      this.hintLevel++ === 0
        ? card.hint + (touch ? '  Tap Hint again for the solution.' : '  Press H again for the solution.')
        : answer,
      8,
    );
  }
  nearbyItem() {
    const p = this.cam.position;
    return this.world.devices.find(
      (k) =>
        k.room === this.step &&
        k.marker &&
        p.distanceTo(k.hit) < 2.25 &&
        k.norm.dot(p.clone().sub(k.hit)) > 0 &&
        !(k.type === 'kit' && this.equipment),
    );
  }
  use() {
    if (this.caught || this.flee) return;
    const { d } = this.aim();
    if (d?.marker || d?.type === 'return') return this.open(d);
    if (d?.type === 'tape') return this.playTape();
    const nearby = this.nearbyItem();
    if (nearby) return this.open(nearby);
    if (this.step === 0 && Math.abs(this.cam.position.x) < 9) this.playTape();
    else this.hint('Look directly at a manual or terminal and move closer.');
  }
  open(d) {
    const { type, id } = d;
    if (type === 'return') return this.ui.returnSignal();
    if (this.cam.position.distanceTo(d.hit) > 4.6) return this.hint('Move closer to interact.');
    if (type === 'kit') {
      if (this.equipment) return;
      this.progress.gear = true;
      this.s.fx('catch');
      this.s.fx('unlock');
      this.setGoal();
      this.save();
      this.say(
        touch
          ? 'Launchers equipped. Tap a target to fire the matching cable.'
          : 'Twin launchers equipped. Left click fires cyan. Right click fires orange.',
        5,
      );
      this.hint('Equipment saved', 3);
      return;
    }
    const desk = this.progress.desk[id % 2];
    if (type === 'manual') {
      if (!desk.read) {
        this.haunt.cue('read', id);
        desk.read = true;
        this.save();
        this.setGoal();
      }
      this.s.fx('tape');
      this.ui.showManual(id);
      return;
    }
    if (!this.equipment) return this.clue();
    if (!desk.read)
      return this.say('The service instructions are missing. Find the yellow manual in this wing first.', 5);
    if (desk.solved) return this.ui.showMap();
    this.ui.terminal(id, desk);
  }
  solved(id) {
    const desk = this.progress.desk[id % 2];
    desk.solved = true;
    delete desk.draft;
    this.s.fx('unlock');
    this.haunt.cue('solved', id);
    this.setGoal();
    this.save();
    this.ui.showSlip(id);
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
    this.hint('Tape label    /    ' + tapeTags[this.ch].word + '   ' + tapeTags[this.ch].dial, 7);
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
    this.ui.controls.reset();
    this.stopWalking();
    this.keys.clear();
    this.runHeld = false;
    this.walkButton = false;
    this.stick = [0, 0];
  }
  look(x, y) {
    if (this.caught || this.flee) return;
    let k = 0.0022 * this.opts.speed;
    this.cam.rotation.y -= x * k;
    this.cam.rotation.x = clamp(this.cam.rotation.x - y * k, -1.24, 1.18);
  }
  aim(v = this.cam.getWorldDirection(new V())) {
    const p = this.cam.position,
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
    const floor = v.y < -0.001 ? -p.y / v.y : Infinity;
    distance = Math.min(distance, floor);
    if (v.y > 0.001) distance = Math.min(distance, (5.7 - p.y) / v.y);
    for (const d of this.world.devices) {
      if (this.step === 2 || d.room !== (this.step === 3 ? 2 : this.step) || d.done) continue;
      if (d.norm) {
        if (d.type === 'kit' && this.equipment) continue;
        if (d.norm.dot(p.clone().sub(d.hit)) <= -0.02 || v.dot(d.norm) > -0.06) continue;
      } else if (d.hit.z - 0.06 > p.z) continue;
      let r = ray.distanceToPoint(d.hit),
        dist = p.distanceTo(d.hit);
      if (
        r < d.radius + (touch ? 0.18 : 0.01) &&
        r < score &&
        dist < distance + (d.marker ? 0.18 : 0.6) &&
        dist < (d.marker ? 8.4 : 13)
      ) {
        score = r;
        choice = d;
      }
    }
    return {
      d: choice,
      hit: choice?.hit || ray.at(Math.max(0.75, distance - 0.1), new V()),
      floor: distance === floor ? floor : null,
    };
  }
  stopWalking() {
    if (this.destination) this.destination.visible = false;
  }
  turnAround() {
    if (this.caught || this.flee) return;
    this.stopWalking();
    this.cam.rotation.set(0, this.cam.rotation.y + Math.PI, 0, 'YXZ');
  }
  tap(x, y) {
    if (!this.tapRay || this.caught || this.flee || this.ending !== undefined) return;
    this.stopWalking();
    // Shoot a ray through the fingertip instead of moving the camera. The same
    // wall checks and tool ranges apply as when aiming with the crosshair.
    this.cam.updateMatrixWorld();
    this.tapRay.setFromCamera({ x, y }, this.cam);
    const result = this.aim(this.tapRay.ray.direction);
    if (result.d) return this.act(result);
    if (!result.floor || this.step > 1 || this.stick[0] || this.stick[1]) return;
    this.tapRay.ray.at(result.floor, this.destination.position);
    this.destination.position.y = 0.045;
    this.destination.visible = true;
  }
  // A centered action remains useful for small or partially offscreen items.
  touchTarget(d) {
    if (d || this.step > 1) return d;
    const item = this.nearbyItem();
    if (item || this.step !== 0 || this.ui.tapes.includes(this.ch)) return item;
    return this.world.devices.find((k) => k.type === 'tape' && this.cam.position.distanceTo(k.hit) <= 5.75);
  }
  act(result) {
    if (this.caught || this.flee || this.ending !== undefined) return;
    this.stopWalking();
    const aimed = result || this.aim();
    const d = result ? result.d : this.touchTarget(aimed.d);
    if (d?.marker || d?.type === 'return') return this.open(d);
    if (d?.type === 'tape') return this.playTape();
    if (!this.equipment) return this.clue();
    const held = this.a.findIndex((a) => a.mode === 'hold');
    const hand = d?.type === 'link' ? d.index : !d && held !== -1 ? held : this.a[0].mode === 'idle' ? 0 : 1;
    if (this.a[hand].mode === 'hold' && d && this.a[hand].device !== d) {
      this.hint('Tap the connected socket to release its cable.');
      return;
    }
    this.fire(hand, aimed);
  }
  fire(i, aimed) {
    if (this.caught || this.flee || this.ending !== undefined) return;
    const { d, hit } = aimed || this.aim();
    if (d?.marker || d?.type === 'return') return this.open(d);
    if (d?.type === 'tape') return this.playTape();
    if (!this.equipment) {
      this.hint('Find the launchers in the Prop Workshop to the west.', 3);
      return;
    }
    let a = this.a[i];
    if (a.mode === 'hold') {
      this.retract(i);
      this.hint('Cable released.', 1.1);
      return;
    }
    if (a.mode !== 'idle') return;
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
    if (!this.ready) {
      this.s.fx('wrong');
      this.hint('No power. Restore both wing terminals first.', 4);
      return;
    }
    if (type === 'link') {
      if (index !== i) {
        this.s.fx('wrong');
        this.hint('Use the ' + handName[index] + ' claw for this socket.');
        return;
      }
      if (this.ch === 1 && d.pair !== (index === 0 ? 1 - this.progress.links : this.progress.links)) {
        this.s.fx('wrong');
        this.haunt.cue('wrong', -1);
        this.hint('Wrong circuit. Check the relay slips in your map.');
        return;
      }
      this.s.fx('catch');
      a.mode = 'hold';
      if (other.mode !== 'hold') {
        this.hint(
          touch
            ? 'Cable locked. Tap the other socket.'
            : 'Cable locked. Fire the ' + handName[1 - i] + ' claw.',
          5,
        );
        return;
      }
      for (let j = 0; j < 2; j++) {
        this.a[j].device.done = true;
        this.retract(j);
      }
      this.progress.links++;
      this.s.fx('link');
      this.hint('Circuit connected.', 1.8);
      if (!this.central.every((k) => k.done)) {
        this.save();
        this.setGoal();
        return;
      }
    } else {
      const seq = this.progress.sequence;
      if (type === 'tone') this.s.fx('chime', index);
      else this.s.fx('catch');
      if (index + 1 !== this.feed.code[seq.length]) {
        seq.length = 0;
        this.s.fx('wrong');
        this.haunt.cue('wrong', -1);
        this.hint('Wrong order. Sequence reset. Consult the two slips on your map.', 4.4);
      } else {
        seq.push(index + 1);
        this.hint('PLAYBACK   /   ' + seq.join('  •  '), 3.5);
      }
      if (seq.length !== this.feed.code.length) {
        this.setGoal();
        this.save();
        return;
      }
    }
    for (let k of this.central) k.done = true;
    this.progress.open = this.world.gates[d.room].open = true;
    this.s.fx('unlock');
    this.s.fx('static');
    this.rise = this.t;
    this.hint('Shutter unlocked. Checkpoint saved.', 3);
    this.setGoal();
    this.save();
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
    if (this.flee) return this.run(dt);
    const p = this.cam.position,
      k = (key) => Number(this.keys.has(key));
    const angle = (k('ArrowLeft') - k('ArrowRight')) * dt * 1.9;
    this.cam.rotation.y += angle;
    this.cam.rotation.x = clamp(this.cam.rotation.x + dt * (k('ArrowUp') - k('ArrowDown')) * 1.38, -1.24, 1.18);
    let a = k('KeyD') - k('KeyA') + this.stick[0],
      b = Math.max(k('KeyW'), k('Space'), Number(this.walkButton)) - k('KeyS') + this.stick[1],
      length = Math.hypot(a, b);
    if (length) this.stopWalking();
    // Walk toward a tapped floor mark in world space. Turning to look is safe.
    const dest = this.destination?.visible ? this.destination.position : null;
    let remaining = 0;
    if (dest) {
      const dx = dest.x - p.x,
        dz = dest.z - p.z,
        yaw = this.cam.rotation.y;
      remaining = Math.hypot(dx, dz);
      if (remaining < 0.16) this.stopWalking();
      else {
        a = (Math.cos(yaw) * dx - Math.sin(yaw) * dz) / remaining;
        b = (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / remaining;
        length = 1;
      }
    }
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
    if (this.step > 0) p.z = Math.min(p.z, [-1, -8.6, -24.6, tunnel.end + 1.15][this.step]);
    if (dest && Math.hypot(dest.x - p.x, dest.z - p.z) >= remaining - 0.001) this.stopWalking();
    p.y =
      1.66 +
      (this.opts.quiet ? 0 : Math.sin(this.walk * 2) * 0.029 * this.pace + Math.sin(this.t * 1.93) * 0.008);
    if (this.step === 0 && p.z < -8.7) this.advance(1);
    if (this.step === 1 && p.z < -24.7) this.advance(2);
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
    this.stopWalking();
    this.step = step;
    this.progress = this.blankProgress();
    this.hintLevel = 0;
    this.setGoal();
    this.save();
    if (step === 1) {
      this.closeGate(0);
      this.hint('Checkpoint saved', 2);
    }
    if (step === 2) this.chase();
    if (step === 3) {
      this.s.mode('play', this.ch);
      this.s.fx('slam');
      this.say('JUNE   /   Please, Rae. You know what to do.', 4);
      this.hint(this.defaultTip, 1);
    }
  }
  chase() {
    this.haunt.clear();
    if (touch) this.resetInput();
    this.flee = true;
    this.running = false;
    this.runHeld = false;
    this.releaseTime = 0;
    // A walking key carried through the doorway may be released while
    // reading the prompt. Give it a moment before it starts the pursuit.
    this.walkingIn = this.keys.has('KeyW') || this.keys.has('Space') || this.stick[1] > 0.1;
    this.entryTime = this.t;
    this.cam.position.set(0, 1.66, tunnel.start);
    this.cam.rotation.set(0, 0, 0);
    this.setGoal();
    this.hint(this.defaultTip, 0.1);
    this.say(
      touch
        ? this.practice
          ? 'Practice is safe. Lift your finger to stop.'
          : 'Keep one finger down until you reach the exit.'
        : this.practice
          ? 'Practice is safe. Hold one button to run, release it to stop.'
          : 'The door is closing behind you. Hold one button to run.',
      3.5,
    );
    this.enemy.root.position.set(0, 0, -19.2);
    this.enemy.root.rotation.set(0, Math.PI, 0);
    this.enemy.root.visible = !this.practice;
    this.trail = [new V(0, 0, -22), new V(0, 0, tunnel.start)];
    this.s.mode('chase', this.ch);
    if (!this.practice) this.s.fx('scare');
  }
  run(dt) {
    const held =
      this.runHeld ||
      this.keys.has('KeyW') ||
      this.keys.has('Space') ||
      this.keys.has('ArrowUp') ||
      this.stick[1] > 0.1;
    const p = this.cam.position;
    if (this.walkingIn) {
      if (!held || this.runHeld || this.t - this.entryTime >= 0.45) this.walkingIn = false;
      else return;
    }
    if (held && !this.running) {
      this.running = true;
      this.delay = this.t + 0.6;
      this.setGoal();
      this.say('', 0);
    }
    if (held) {
      this.releaseTime = 0;
      p.z = Math.max(tunnel.end, p.z - tunnel.speed * dt);
      // Smoothly steer into the wide side of the gap, and back to centre.
      const turn = this.world.turns[0];
      const u = T.MathUtils.smoothstep(Math.abs(p.z - turn.z), 1.55, 7.6);
      p.x = -turn.s * 2.35 * (1 - u);
      this.walk += dt * 13.4;
      if (this.walk - this.lastStep > Math.PI) {
        this.s.fx('step', 1.6);
        this.lastStep = this.walk;
      }
    } else if (this.running) {
      this.releaseTime += dt;
      el('goal').textContent = 'Hold again to keep running!';
    }
    if (held) el('goal').textContent = 'Keep holding to escape!';
    this.pace = T.MathUtils.damp(this.pace, held ? 1.55 : 0, 12, dt);
    p.y = 1.66 + (this.opts.quiet ? 0 : Math.sin(this.walk * 2) * 0.028 * this.pace);
    el('runBar').firstElementChild.style.width =
      (100 * (tunnel.start - p.z)) / (tunnel.start - tunnel.end) + '%';
    if (p.z <= tunnel.end) {
      this.enemy.root.visible = this.flee = this.runHeld = false;
      this.danger = 0;
      if (this.practice) {
        this.ending = -1;
        this.ui.practiceEnd();
        return;
      }
      if (this.ch === 2) {
        this.advance(3);
        this.resetInput();
      } else {
        this.ending = -1;
        this.ui.finish(-1);
      }
    }
  }
  monster(dt) {
    const m = this.enemy.root,
      p = this.cam.position;
    this.danger = 0;
    const effect = this.haunt.tick(dt);
    this.exposure = effect.light;
    this.world.strings.visible = false;
    if (!this.flee) {
      if (effect.puppet) return;
      m.visible = false;
      if (this.step === 0 && this.ch === 0 && this.zone < 0) {
        const rise = this.progress.open ? (this.t - this.rise) * 5 : 0;
        m.visible = rise < 5.8;
        m.position.set(0, 0.33 + rise, -5.65);
        m.rotation.set(0, Math.atan2(p.x, p.z + 5.65) * 0.38, 0);
        this.world.strings.visible = m.visible;
        this.world.strings.position.y = m.position.y;
        if (m.visible) this.enemy.update(this.t, 0, 0.14 * Math.sin(this.t * 0.9));
      }
      return;
    }
    if (this.practice) return;
    if (!this.running) {
      this.enemy.update(this.t, 0, 0);
      return;
    }
    const trail = this.trail;
    const toPlayer = new V(p.x, 0, p.z);
    if (!trail.length || trail.at(-1).distanceTo(toPlayer) > 0.18) trail.push(toPlayer);
    let left =
      this.t < this.delay || (this.releaseTime > 0 && this.releaseTime < 0.9)
        ? 0
        : dt * [4.4, 4.8, 5.15][this.ch];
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
      if (this.zone !== this.lastZone) this.setGoal();
      this.monster(dt);
      this.hands(dt);
      if (this.ending !== undefined) return;
      const d = this.aim().d;
      this.ret.classList.toggle('hot', !!d);
      if (touch && !this.flee) setAction(this, this.touchTarget(d));
      let label = '';
      if (d) {
        const action = touch ? 'TAP' : 'CLICK / E';
        if (d.marker)
          label =
            (d.hit.distanceTo(this.cam.position) > 4.6 ? 'MOVE CLOSER' : action) +
            '   ·   ' +
            { terminal: 'TERMINAL', manual: 'READ MANUAL', kit: 'EQUIP LAUNCHERS' }[d.type];
        else if (d.type === 'tape') label = action + '   ·   PLAY TAPE';
        else if (d.type === 'return') label = action + '   ·   RETURN';
        else if (this.step < 2 && !this.ready) label = 'OFFLINE   /   RESTORE BOTH WINGS';
        else if (d.type === 'link') label = handName[d.index] + '   /   LINK ' + (d.pair ? 'B' : 'A');
        else if (d.type === 'choice') label = d.index ? 'BROADCAST' : 'CUT SIGNAL';
        else label = (d.type === 'tone' ? 'CHIME   ' : 'REEL   ') + (d.index + 1);
      }
      if (this.targetEl.textContent !== label) this.targetEl.textContent = label;
    }
    this.ambient.intensity = 0.71 * this.opts.light * this.exposure;
    this.light.intensity = 24 * this.opts.light * (0.28 + 0.72 * this.exposure);
    this.scene.fog.density = 0.05 + (1 - this.exposure) * 0.046;
    this.world.update(
      this.t,
      dt,
      this.opts.quiet,
      this.step,
      this.light.visible,
      this.opts.light * this.exposure,
      this.cam.position.x,
    );
    this.carrier.visible = !this.equipment && this.cam.position.x < -8.5;
    for (let d of this.world.devices)
      if (d.marker) {
        const entry = this.progress.desk[d.id % 2];
        d.marker.visible =
          d.room === this.step &&
          !(d.type === 'kit' ? this.equipment : d.type === 'manual' ? entry.read : entry.solved);
        d.marker.position.y = 3.55 + (this.opts.quiet ? 0 : 0.082 * Math.sin(this.t * 3));
      }
    if (this.progress.open || this.step >= 2 || this.zone < 0 || !this.ready) el('route').textContent = '';
    else el('route').textContent = 'RETURN TO STUDIO';
    if (this.t > this.sayUntil && this.sayEl.textContent) this.sayEl.textContent = '';
    if (this.t > this.tipUntil && this.helpEl.textContent !== this.defaultTip)
      this.helpEl.textContent = this.defaultTip;
    el('alarm').style.opacity = this.caught ? 0.73 : this.danger * 0.55;
    this.rig.root.visible = this.equipment && !this.caught;
    if (this.software) {
      this.rest.hidden = !this.equipment || !!this.caught || this.a.some((a) => a.mode !== 'idle');
      this.rig.root.visible = this.equipment && this.rest.hidden && !this.caught;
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
