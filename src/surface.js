import * as T from 'three';

export function random(seed = 359) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function canvas(w, h, paint) {
  const a = document.createElement('canvas');
  a.width = w;
  a.height = h;
  paint(a.getContext('2d'), w, h);
  return a;
}

export function patina() {
  const rand = random(57);
  function worn(c, w, h, count) {
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < count; i++) {
      c.globalAlpha = 0.15 + rand() * 0.85;
      let x = rand() * w,
        y = rand() * h,
        r = rand() ** 4 * 2;
      c.fillRect(x, y, rand() < 0.02 ? rand() * 40 : r + 0.3, rand() * 1.8);
      if (rand() < 0.12)
        for (let j = 0; j < 10; j++) c.fillRect(x + rand() * 8, y + rand() * 4, rand() * 2, rand() * 1.5);
    }
  }
  const wear = canvas(1024, 250, (c, w, h) => {
    c.fillRect(0, 0, w, h);
    worn(c, w, h, 7400);
    for (let i = 0; i < 23; i++) {
      c.globalAlpha = rand() * 0.65;
      c.fillRect(rand() * w, rand() * h, rand() * 350, 0.6 + rand());
    }
  });
  const paint = canvas(770, 160, (c, w, h) => {
    for (let y = 0; y < h; y++) {
      let left = rand() ** 3 * 9 + (y > 149 || y < 6 ? rand() * 24 : 0);
      c.fillRect(left, y, w - left - (y * 0.15 + rand() ** 3 * 15), 1);
    }
    worn(c, w, h, 2050);
  });
  const fuzz = canvas(220, 180, (c, w, h) => {
    const image = c.createImageData(w, h);
    for (let i = 0; i < image.data.length; i += 4) {
      const value = rand() * 255;
      image.data.set([value, value, value, 255], i);
    }
    c.putImageData(image, 0, 0);
  });
  for (const [name, img] of Object.entries({ wear, paint }))
    document.documentElement.style.setProperty('--' + name, 'url(' + img.toDataURL() + ')');
  for (const tag of ['noise', 'flash'])
    document.getElementById(tag).style.backgroundImage = 'url(' + fuzz.toDataURL() + ')';
}
export function maps(ch) {
  const rand = random(194);
  const textures = new Map();
  function make(key, w, h, fn, repeat = false) {
    if (!textures.has(key)) {
      let t = new T.CanvasTexture(canvas(w, h, fn));
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 1;
      t.wrapS = t.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping;
      textures.set(key, t);
    }
    return textures.get(key);
  }
  function dirt(c, w, h, strength = 1) {
    c.save();
    for (let i = 0; i < 650; i++) {
      let x = rand() * w,
        y = rand() * h;
      c.fillStyle = '#0f0f0e';
      c.globalAlpha = rand() * 0.13 * strength;
      c.fillRect(x, y, rand() ** 4 * 12 + 0.4, rand() ** 6 * 100 + 1);
    }
    for (let i = 0; i < 80; i++) {
      let x = rand() * w,
        y = rand() * h,
        r = rand() * 90 + 5;
      let g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, '#110b08');
      g.addColorStop(1, '#110b0800');
      c.globalAlpha = rand() * 0.29 * strength;
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.restore();
    const im = c.getImageData(0, 0, w, h);
    for (let i = 0; i < im.data.length; i += 4) {
      const d = (rand() - 0.52) * 42 * strength;
      for (let j = 0; j < 3; j++) im.data[i + j] += d;
    }
    c.putImageData(im, 0, 0);
  }
  const metal = make(
    'metal',
    256,
    256,
    (c, w, h) => {
      c.fillStyle = '#f6f5f2';
      c.fillRect(0, 0, w, h);
      dirt(c, w, h, 0.85);
    },
    true,
  );
  const floor = make(
    'floor',
    768,
    768,
    (c, w, h) => {
      c.fillStyle = '#171615';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) {
          let x = i * 128,
            y = j * 128;
          c.fillStyle =
            (i + j) % 2 ? ['#595852', '#344556', '#444543'][ch] : ['#978e78', '#596367', '#80715c'][ch];
          c.fillRect(x + 1, y + 1, 126, 126);
          c.strokeStyle = '#d7ceb454';
          c.strokeRect(x + 2, y + 2, 123, 124);
        }
      for (let i = 0; i < 390; i++) {
        let x = rand() * w,
          y = rand() * h;
        c.lineWidth = rand() ** 3 * 2 + 0.5;
        c.strokeStyle = rand() < 0.5 ? '#3f281931' : '#faebb222';
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + rand() * 135, y + rand() * 60 - 30);
        c.stroke();
      }
      dirt(c, w, h, 1.3);
    },
    true,
  );
  const wall = make(
    'wall',
    512,
    768,
    (c, w, h) => {
      c.fillStyle = ['#776f5c', '#394658', '#62584a'][ch];
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 48)
        for (let x = -(y % 96); x < w; x += 128) {
          c.strokeStyle = '#19161377';
          c.lineWidth = 2;
          c.strokeRect(x, y, 128, 48);
          c.fillStyle = 'rgba(0,0,0,' + rand() * 0.15 + ')';
          c.fillRect(x, y, 128, 48);
        }
      for (let [y, k, color] of [
        [450, 13, '#daae62'],
        [474, 36, '#9b3926'],
        [514, 254, ['#237170', '#294557', '#633732'][ch]],
        [724, 44, '#272423'],
      ]) {
        c.fillStyle = color;
        c.fillRect(0, y, w, k);
      }
      for (let y of [0, h]) {
        let g = c.createLinearGradient(0, y, 0, y === 0 ? 150 : h - 90);
        g.addColorStop(0, '#010407e9');
        g.addColorStop(1, '#01040700');
        c.fillStyle = g;
        c.fillRect(0, 0, w, h);
      }
      dirt(c, w, h, 1.7);
    },
    true,
  );
  function label(text, fg = '#ffe8b1', bg = '#261d19', ratio = 4, style = 'Anton') {
    const key = text + fg + bg + ratio + style;
    return make(key, Math.min(Math.round(128 * ratio), 1536), 128, (c, w, h) => {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
      c.strokeStyle = fg;
      c.lineWidth = 2;
      c.strokeRect(6, 6, w - 12, h - 12);
      c.fillStyle = fg;
      c.textBaseline = 'middle';
      c.textAlign = 'center';
      c.font = '82px ' + style;
      c.fillText(text, w / 2, h * 0.54, w * 0.9);
      dirt(c, w, h, 0.7);
    });
  }
  function screen(mode) {
    return make('tv' + mode, 320, 240, (c, w, h) => {
      c.fillStyle = '#191e20';
      c.fillRect(0, 0, w, h);
      if (mode === 'bars') {
        ['#e5dbc7', '#e3b348', '#4998a3', '#4b955a', '#9f4778', '#b6463b', '#3537a1'].forEach((a, i) => {
          c.fillStyle = a;
          c.fillRect((i * w) / 7, 0, w / 7 + 1, h * 0.76);
        });
        c.fillStyle = '#ccc';
        c.fillRect(58, 180, 52, 65);
      }
      if (mode === 'noise') {
        for (let i = 0; i < 25000; i++) {
          c.fillStyle = 'rgba(173,213,238,' + rand() * 0.85 + ')';
          c.fillRect(rand() * w, rand() * h, 3, 2);
        }
      }
      if (mode === 'noon') {
        c.fillStyle = '#bb7026';
        c.beginPath();
        c.arc(160, 139, 110, 0, 7);
        c.fill();
        c.fillStyle = '#110b0c';
        for (let x of [120, 200]) {
          c.beginPath();
          c.ellipse(x, 110, 24, 32, 0, 0, 7);
          c.fill();
        }
        c.beginPath();
        c.arc(160, 138, 76, 0.25, 2.89);
        c.quadraticCurveTo(160, 190, 234, 157);
        c.fill();
        c.fillStyle = '#ffefc3';
        for (let x of [120, 200]) c.fillRect(x - 4, 105, 8, 8);
      }
      if (mode.startsWith('cue')) {
        c.fillStyle = '#002520';
        c.fillRect(0, 0, w, h);
        c.textAlign = 'center';
        c.fillStyle = '#a9ffdf';
        c.font = '26px Plex';
        c.fillText('PLAYBACK', 160, 65);
        c.font = '76px Anton';
        c.fillText(mode.slice(3), 160, 155, 280);
      }
      const g = c.createRadialGradient(160, 120, 60, 160, 120, 190);
      g.addColorStop(0, '#01040900');
      g.addColorStop(1, '#020509d9');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#0004';
      for (let i = 0; i < h; i += 4) c.fillRect(0, i, w, 1);
      dirt(c, w, h, 0.5);
    });
  }
  const stripe = make(
    'stripe',
    256,
    64,
    (c, w, h) => {
      c.fillStyle = '#201e1d';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#e3a93d';
      c.transform(1, 0, -0.6, 1, 0, 0);
      for (let i = 0; i < 6; i++) c.fillRect(i * 64, 0, 32, 64);
      c.setTransform(1, 0, 0, 1, 0, 0);
      dirt(c, w, h);
    },
    true,
  );
  const blur = make('blur', 128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let [pos, a] of [
      [0, 1],
      [0.18, 0.65],
      [0.52, 0.2],
      [1, 0],
    ])
      g.addColorStop(pos, 'rgba(255,255,255,' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  return { label, screen, wall, floor, metal, stripe, blur, textures };
}
