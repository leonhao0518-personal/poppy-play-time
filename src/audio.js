// DEAD AIR — procedural score and Foley. No downloads or background timers.
const clamp = x => Math.min(1, Math.max(0, Number(x) || 0));
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
const pitch = (base, steps) => base * 2 ** (steps / 12);
const tunes = {
  menu: [0, 7, 15, 14, 7, 8, 3, -1],
  play: [12, 7, 3, 8, 7, 0, 3, -1],
  end:  [0, 7, 15, 14, 7, 8, 7, 0],
};

export class Sound {
  constructor() {
    this.level = .7;
    this.state = 'menu';
    this.chapter = 0;
    this.foot = 1;
    this.danger = 0;
  }

  unlock() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context || this.disabled) return;
    try {
      if (!this.ctx) {
        this.ctx = new Context({ latencyHint: 'interactive' });
        this.setup();
      }
      if (this.ctx.state !== 'running') return this.ctx.resume().catch(() => {});
    } catch {
      // The game still works in browsers with Web Audio disabled.
      this.disabled = true;
      this.ctx?.close().catch(() => {});
      this.ctx = null;
    }
  }

  volume(level) {
    this.level = clamp(level);
    if (this.ctx) this.master.gain.setTargetAtTime(this.level, this.ctx.currentTime, .012);
  }

  gain(output, level = 1) {
    const node = this.ctx.createGain();
    node.gain.value = level;
    node.connect(output);
    return node;
  }

  pan(output, amount) {
    if (!amount || !this.ctx.createStereoPanner) return output;
    const node = this.ctx.createStereoPanner();
    node.pan.value = amount;
    node.connect(output);
    return node;
  }

  noiseSource() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    return src;
  }

  setup() {
    const c = this.ctx;
    this.master = this.gain(c.destination, this.level);
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -13;
    limiter.knee.value = 10;
    limiter.ratio.value = 10;
    limiter.attack.value = .003;
    limiter.release.value = .18;
    limiter.connect(this.master);
    const room = this.gain(limiter);
    // Off-axis echoes from the two ends of the sound stage.
    for (const [delay, pan] of [[.089, -.76], [.137, .76]]) {
      const echo = c.createDelay();
      echo.delayTime.value = delay;
      const wall = c.createBiquadFilter();
      wall.frequency.value = 2050;
      room.connect(echo).connect(wall);
      wall.connect(this.gain(this.pan(limiter, pan), .17));
      wall.connect(this.gain(echo, .31));
    }
    this.room = room;
    this.bed = this.gain(limiter, 0);
    this.music = this.gain(room, 0);
    this.threat = this.gain(room, 0);
    this.noise = c.createBuffer(1, c.sampleRate * 3, c.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = rand(-1, 1);
    // Mains hum, resonating machinery, monitor hiss and ventilation.
    this.drones = [60, 120.3, 55, 55.48].map((hz, i) => {
      const osc = c.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.value = hz;
      osc.connect(this.gain(this.pan(this.bed, i % 2 ? .36 : -.36), [.042, .013, .05, .043][i]));
      osc.start();
      return osc;
    });
    for (const [hz, level, pan] of [[2350, .015, .5], [185, .24, -.45]]) {
      const air = c.createBiquadFilter();
      air.type = 'bandpass';
      air.frequency.value = hz;
      air.Q.value = .94;
      const src = this.noiseSource();
      src.connect(air).connect(this.gain(this.pan(this.bed, pan), level));
      src.start(0, rand(0, 2));
      if (hz === 185) this.wind = air.frequency;
    }
    this.applyMode();
  }

  mode(name, chapter = this.chapter) {
    chapter = Math.min(2, Math.max(0, chapter | 0));
    if (this.state === name && this.chapter === chapter) return;
    this.state = name;
    this.chapter = chapter;
    if (this.ctx) this.applyMode();
  }

  applyMode() {
    const now = this.ctx.currentTime;
    const paused = this.state === 'pause';
    this.bed.gain.setTargetAtTime(paused ? .15 : this.state === 'dead' ? .35 : .64, now, .18);
    this.music.gain.setTargetAtTime(tunes[this.state] ? 1 : 0, now, .08);
    this.threat.gain.setTargetAtTime(0, now, .06);
    const root = [55, 49, 46.25][this.chapter];
    this.drones[2].frequency.setTargetAtTime(root, now, .6);
    this.drones[3].frequency.setTargetAtTime(root + .48, now, .6);
    this.nextUpdate = this.nextPulse = now;
    this.nextNote = now + .75;
    this.nextCreak = now + rand(5, 8);
    this.beat = this.note = 0;
    this.danger = 0;
  }

  // Each transient is fully scheduled on the audio clock and retires by itself.
  voice(type, hz, to, length, level, at, pan, attack, bus) {
    const noise = type === 'noise';
    const src = noise ? this.noiseSource() : this.ctx.createOscillator();
    const shape = noise ? this.ctx.createBiquadFilter() : src;
    if (noise) {
      shape.type = 'bandpass';
      shape.Q.value = .82;
      src.connect(shape);
    } else {
      src.type = type;
    }
    shape.frequency.setValueAtTime(hz, at);
    if (hz !== to) shape.frequency.exponentialRampToValueAtTime(to, at + length * .8);
    const env = this.gain(this.pan(bus, pan), 0);
    shape.connect(env);
    env.gain.setValueAtTime(0, at);
    env.gain.linearRampToValueAtTime(level, at + attack);
    env.gain.exponentialRampToValueAtTime(.00001, at + length);
    if (noise) src.start(at, rand(0, 2.9));
    else src.start(at);
    src.stop(at + length + .01);
  }

  bell(hz, at, level, pan, bus) {
    this.voice('sine', hz * 1.002, hz * .996, 2.1, level, at, pan, .005, bus);
    this.voice('sine', hz * 2.69, hz * 2.65, .58, level * .28, at, pan, .002, bus);
    this.voice('noise', 2800, 1200, .05, level * .7, at, pan, .002, bus);
  }

  update(t, danger = 0) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.level) return;
    const now = this.ctx.currentTime;
    if (now < this.nextUpdate) return;
    this.nextUpdate = now + .045;
    const chase = this.state === 'chase';
    const play = this.state === 'play';
    this.danger = chase ? .55 + clamp(danger) * .45 : play ? clamp(danger) : 0;
    const d = this.danger;
    this.threat.gain.setTargetAtTime(d, now, .09);
    this.wind.setTargetAtTime(180 + 42 * Math.sin(now * .47) + d * 240, now, .24);
    if (d > .08 && now >= this.nextPulse) {
      this.nextPulse = now + .93 - .53 * d;
      this.voice('sine', 92, 39, .34, .31, now, 0, .007, this.threat);
      this.voice('sine', 79, 42, .25, .19, now + .145, .12, .009, this.threat);
      if (chase) {
        const hz = pitch(92.5, [0, 0, 1, -5, 0, 0, 6, 1][this.beat++ % 8]);
        this.voice('triangle', hz, hz * .93, .52, .15, now, -.27, .041, this.threat);
        this.voice('noise', 270, 1900, .37, .16, now + .16, .38, .12, this.threat);
      }
    }
    if (now >= this.nextNote && tunes[this.state] && d < .28) {
      const n = this.note++ % 8;
      const hz = pitch(play ? [440, 392, 370][this.chapter] : 440, tunes[this.state][n]);
      this.bell(hz, now, play ? .031 : .069, Math.sin(n * 2) * .4, this.music);
      this.nextNote = now + [.66, .67, .35, 1.7, .68, .7, .82, 4.2][n] * (play ? 1.6 : 1);
      if (play && n % 4 === 3) this.nextNote += rand(9, 17);
    }
    if (play && now >= this.nextCreak) {
      const side = Math.random() > .5 ? .86 : -.86;
      this.voice('triangle', 390, 276, 1.4, .034, now, side, .36, this.room);
      this.voice('noise', 340, 120, .7, .21, now + .61, side, .008, this.room);
      this.nextCreak = now + rand(10, 19);
    }
  }

  fx(name, n = 0) {
    if (!this.ctx || !this.level) return;
    const now = this.ctx.currentTime;
    const hit = (type, hz, to, length, level, delay = 0, pan = 0, attack = .003) =>
      this.voice(type, hz, to, length, level, now + delay, pan, attack, this.room);
    const side = n === 1 ? .55 : -.55;
    switch (name) {
      case 'hover':
        hit('noise', 2200, 1100, .065, .081);
        hit('sine', 890, 810, .07, .026);
        break;
      case 'click':
      case 'tape':
        hit('noise', 830, 240, .13, .3);
        hit('triangle', 300, 86, .15, .13);
        hit('noise', 2100, 660, .116, .21, .065);
        if (name === 'tape') {
          hit('noise', 3000, 480, .87, .21, .15, -.4, .087);
          hit('sine', 350, 737, .46, .044, .19);
        }
        break;
      case 'step': {
        const weight = .75 + clamp(n / 1.6) * .48;
        this.foot *= -1;
        hit('sine', rand(102, 134), 48, .23, .13 * weight, 0, this.foot * .22, .01);
        hit('noise', rand(410, 620), 160, .26, .26 * weight, 0, this.foot * .27);
        hit('noise', rand(890, 1900), 440, .18, .085 * weight, .046, this.foot * .27);
        break;
      }
      case 'launch':
        hit('noise', 1100, 3300, .41, .32, 0, side);
        hit('sine', 192, 48, .24, .21, 0, side);
        hit('triangle', n ? 710 : 560, 133, .42, .11, .014, side);
        break;
      case 'catch':
      case 'miss':
      case 'slam': {
        const slam = name === 'slam';
        hit('noise', slam ? 390 : 790, 107, slam ? 1.1 : .31, slam ? .85 : .39);
        hit('sine', 133, 40, slam ? .95 : .31, slam ? .37 : .2);
        if (name === 'catch') hit('triangle', 1200, 670, .22, .08, .026);
        if (slam) hit('noise', 2100, 350, .69, .26, .12, .4);
        break;
      }
      case 'return':
        hit('triangle', 147, n ? 720 : 555, .32, .067, 0, side, .1);
        hit('noise', 320, 1420, .29, .21, .025, side, .115);
        hit('noise', 1020, 340, .1, .19, .21, side);
        break;
      case 'link':
        hit('sine', 407, 770, .29, .126);
        hit('sine', 785, 775, .4, .092, .1);
        break;
      case 'unlock':
        hit('noise', 480, 1380, .91, .32, 0, 0, .26);
        hit('triangle', 54, 109, 1.25, .123, 0, .32, .26);
        hit('noise', 875, 210, .25, .41, .51);
        this.bell(660, now + .15, .112, -.3, this.room);
        this.bell(880, now + .34, .118, .3, this.room);
        break;
      case 'wrong':
        for (const hz of [134, 142]) hit('triangle', hz, hz * .8, .64, .105, 0, 0, .043);
        break;
      case 'static':
        hit('noise', 3400, 690, .47, .31);
        hit('noise', 1040, 2200, .19, .25, .14, -.5);
        break;
      case 'scare':
        hit('sine', 124, 32, 1.4, .49);
        hit('noise', 990, 250, 1.4, .59);
        [171, 182, 356, 491, 707].forEach((hz, i) =>
          hit('triangle', hz, hz * .61, 1.6, .11, i * .012, i * .39 - .78, .058));
        break;
      case 'chime':
        this.bell([392, 494, 587, 784][n & 3], now, .19, 0, this.room);
        break;
      case 'complete':
        [330, 494, 659, 785].forEach((hz, i) =>
          this.bell(hz, now + i * .21, .138, -.45 + i * .3, this.room));
        break;
    }
  }
}
