// Local +Z on every stand faces the center aisle. All geometry goes into the
// room's shared batches so the dozens of small mechanical details stay cheap.
const { sin, cos, PI } = Math;
const rubber = 0x1a1b20, iron = 0x353943, alloy = 0x8b8e85, dark = 0x12151a;
const gold = 0xd68e32, ivory = 0xeedcaa, red = 0x9c2a2e, teal = 0x287578;
const lime = '+78ffc4', tally = '+ff3721', amber = '+ffba46';

function stand(kit, x, z, yaw, chapter) {
  const sx = sin(yaw), cx = cos(yaw);
  const pos = (u, y, v) => [x + u * cx + v * sx, y, z + v * cx - u * sx];
  function box(u, y, v, w, h, d, color, roll = 0) {
    kit.box(...pos(u, y, v), w, h, d, color, yaw, 0, roll);
  }
  function rod(a, b, c, d, e, f, radius, color) {
    kit.rod(...pos(a, b, c), ...pos(d, e, f), radius, color);
  }
  function disc(u, y, v, radius, depth, color) {
    rod(u, y, v - depth / 2, u, y, v + depth / 2, radius, color);
  }
  function tv(u, y, v, width, mode, tilt = 0) {
    kit.tv(...pos(u, y, v), width, yaw + tilt, mode);
  }
  function base(w, d, h) {
    const ww = Math.abs(w * cx) + Math.abs(d * sx);
    const dd = Math.abs(d * cx) + Math.abs(w * sx);
    kit.block(x, z, ww, dd, h);
    kit.shadow(x, z, ww + .42, dd + .42);
  }
  return { box, rod, disc, tv, base, chapter };
}

function tripod(s, y) {
  for (const side of [-1, 1]) {
    s.rod(side * .76, .09, .52, 0, y, 0, .048, alloy);
    s.rod(side * .56, .09, -.57, 0, y, 0, .048, alloy);
    s.rod(side * .76, .09, .52, side * .56, .09, -.57, .041, iron);
    s.box(side * .76, .065, .52, .17, .13, .16, rubber);
    s.box(side * .56, .065, -.57, .17, .13, .16, rubber);
  }
  s.rod(-.76, .09, .52, .76, .09, .52, .036, iron);
  s.rod(0, .58, 0, 0, y + .12, 0, .09, iron);
  s.rod(0, y - .17, 0, 0, y + .12, 0, .135, rubber);
}

function camera(s) {
  tripod(s, 1.43);
  s.base(1.46, 1.35, 2.5);
  s.box(0, 1.54, 0, .53, .15, .73, iron);
  s.box(0, 1.91, -.14, .69, .64, 1.08, 0x778487);
  s.box(0, 2.25, -.16, .73, .072, 1.15, iron);
  s.box(0, 1.64, -.16, .73, .082, 1.15, rubber);
  for (const i of [-1, 1]) {
    s.box(i * .347, 1.81, -.14, .017, .065, 1.07, red);
    for (let j = 0; j < 7; j++)
      s.box(i * .349, 2.09, -.57 + j * .052, .018, .14, .024, dark);
    s.rod(i * .26, 1.57, -.31, i * .42, 1.32, -.98, .025, alloy);
    s.rod(i * .42, 1.32, -.98, i * .48, 1.24, -1.16, .047, rubber);
  }
  s.box(0, 2.38, -.47, .45, .27, .52, rubber);
  s.box(0, 2.38, -.737, .36, .19, .024, 0x405759);
  s.box(0, 2.45, -.755, .065, .016, .016, tally);
  s.box(0, 2.34, .22, .23, .095, .16, tally);
  s.box(0, 1.96, -.689, .47, .24, .03, iron);
  for (let j = 0; j < 5; j++)
    s.disc(j * .08 - .16, 1.98, -.72, .028, .05, [rubber, alloy, rubber, red, gold][j]);
  s.disc(0, 1.97, .51, .2, .33, rubber);
  s.disc(0, 1.97, .62, .217, .044, gold);
  s.box(0, 1.97, .755, .57, .49, .18, rubber);
  s.disc(0, 1.97, .85, .215, .03, iron);
  s.disc(0, 1.97, .88, .18, .04, 0x102433);
  s.disc(.06, 2.04, .902, .035, .018, 0x6198aa);
  s.rod(.12, 1.85, -.69, .12, .47, -.76, .03, dark);
  s.rod(.12, .47, -.76, .48, .032, -.8, .03, dark);
}

function flood(s, lit) {
  tripod(s, 1.91);
  s.base(1.48, 1.14, 2.95);
  s.box(0, 2.03, 0, 1.09, .084, .16, alloy);
  for (const i of [-1, 1]) {
    s.box(i * .507, 2.29, 0, .08, .58, .16, alloy);
    s.rod(i * .27, 2.55, 0, i * .58, 2.55, 0, .082, iron);
    s.box(i * .426, 2.55, .63, .047, .81, .43, rubber);
    s.box(0, 2.55 + i * .413, .63, .824, .046, .43, rubber);
  }
  s.disc(0, 2.55, -.21, .34, .72, rubber);
  s.disc(0, 2.55, .21, .42, .4, iron);
  for (let i = 0; i < 4; i++) s.disc(0, 2.55, -.46 + i * .12, .375, .04, iron);
  s.disc(0, 2.55, .42, .39, .05, rubber);
  s.disc(0, 2.55, .455, .329, .035, lit ? '+ffcb81' : 0x615541);
  s.disc(0, 2.55, .476, .22, .025, lit ? '+fff7cf' : 0x736047);
  s.rod(0, 2.54, -.55, -.37, .37, -.64, .024, dark);
  s.rod(-.37, .37, -.64, -.56, .08, -.57, .024, dark);
}

function chest(s, x, y, w, h, color) {
  s.box(x, y + h * .5, 0, w, h, 1.14, color);
  for (const i of [-1, 1]) {
    s.box(x + i * (w / 2 - .047), y + h / 2, 0, .09, h, 1.17, alloy);
    s.box(x, y + h * .5 + i * (h / 2 - .04), 0, w, .08, 1.19, iron);
    s.box(x + i * w * .27, y + h * .72, .61, .12, .19, .077, alloy);
    s.box(x + i * w * .27, y + h * .72, .656, .065, .09, .03, rubber);
  }
  s.box(x, y + h * .75, .58, w, .035, .031, iron);
  s.box(x, y + h * .44, .59, .48, .17, .05, dark);
  s.box(x, y + h * .44, .63, .36, .057, .05, alloy);
}

function cases(s) {
  s.base(3.11, 1.25, 1.86);
  chest(s, -.64, 0, 1.81, .82, iron);
  chest(s, -.74, .82, 1.42, .67, s.chapter === 2 ? red : teal);
  chest(s, .96, 0, 1.25, 1.07, rubber);
  s.tv(1, 1.49, -.04, 1.05, s.chapter === 2 ? 'noise' : 'off', -.17);
  for (let i = 0; i < 6; i++) s.box(-.68 + sin(i) * .06, 1.535 + .095 * i, .17, .62, .089, .37, i === 1 ? gold : dark);
}

function marquee(s) {
  s.base(2.72, 1.2, 3.87);
  chest(s, 0, 0, 2.64, .85, red);
  s.rod(0, .84, -.26, 0, 3.55, -.26, .085, iron);
  s.disc(0, 2.38, -.04, .68, .17, gold);
  for (let i = 0; i < 5; i++) {
    const a = i * PI * .4;
    s.box(sin(a) * .71, 2.38 + cos(a) * .71, i * .004, .47, 1.03, .18, gold, -a);
    for (const side of [-1, 1]) {
      const b = a + side * PI * .2;
      const x = sin(a) * 1.48, y = 2.38 + cos(a) * 1.48;
      const u = sin(b) * .63, v = 2.38 + cos(b) * .63;
      s.rod(x, y, .136, u, v, .136, .108, 0xe58f27);
      for (const f of [.1, .44, .78]) {
        const tint = (i === 3 && side > 0) ? ivory : '+ffdf72';
        s.disc(x + f * (u - x), y + f * (v - y), .248, .061, .08, tint);
      }
    }
  }
  s.disc(0, 2.38, .118, .532, .133, red);
  s.disc(0, 2.38, .201, .422, .061, gold);
}

function screens(s, haunted = false) {
  s.base(3.28, 1.2, 3.65);
  s.box(0, .113, 0, 3.24, .22, 1.12, rubber);
  s.tv(-.83, .857, 0, 1.59, 'noise');
  s.tv(.83, .857, 0, 1.59, 'off');
  s.tv(-1.02, 1.889, 0, 1.01, 'off', .1);
  s.tv(.022, 1.889, 0, 1.01, haunted ? 'noon' : 'bars');
  s.tv(1.09, 1.889, 0, 1.01, 'noise', -.15);
  s.tv(-.407, 2.815, -.117, 1.31, haunted ? 'noise' : 'bars', -.047);
  s.tv(.835, 2.692, .076, .98, 'off', .128);
  for (const i of [-1, 1]) {
    s.rod(.71, 3.04, -.033, .71 + .52 * i, 3.87, -.033, .016, alloy);
    s.rod(i * 1.41, 1.77, -.33, i * 1.64, .65, .33, .027, dark);
    s.rod(i * 1.64, .65, .33, i * 1.28, .032, .75, .027, dark);
  }
}

function editor(s) {
  s.base(3.09, 1.24, 2.2);
  s.box(0, .52, 0, 3.09, 1.04, 1.23, 0x44382d);
  for (const i of [-1, 1]) {
    const x = i * .749;
    s.tv(x, 1.596, 0, 1.39, i < 0 ? 'off' : 'noise', -i * .09);
    for (let row = 0; row < 2; row++) {
      const y = .329 + row * .407;
      s.box(x, y, .625, 1.422, .368, .117, iron);
      s.box(x - .154, y + .064, .686, .776, .116, .049, dark);
      s.disc(x + .462, y, .718, .124, .076, alloy);
      s.disc(x + .462, y, .751, .096, .028, rubber);
      for (let j = 0; j < 7; j++)
        s.box(x - .543 + .115 * j, y - .091, .692, .083, .063, .045, j === 0 && row ? tally : alloy);
    }
  }
  // A loose loop of tape spills out of one of the decks.
  let last = [.27, .78, .74];
  for (let i = 1; i <= 13; i++) {
    const t = i / 13;
    const next = [.27 + .56 * t - .25 * sin(2 * PI * t), .78 - .71 * sin(PI * t), .74 + .16 * sin(PI * t)];
    s.rod(...last, ...next, .018, dark);
    last = next;
  }
}

function mixer(s) {
  s.base(3.14, 1.58, 2.15);
  s.box(0, .57, -.26, 2.86, 1.14, .96, iron);
  s.box(0, 1.14, .02, 3.16, .18, 1.64, rubber);
  s.box(0, 1.75, -.43, 3.07, 1.09, .61, iron);
  for (const side of [-1, 1]) {
    s.box(side * 1.5, 1.25, 0, .12, .35, 1.64, 0x88422b);
    s.box(side * .74, .58, .23, 1.32, .9, .04, rubber);
    s.tv(side * .869, 1.755, -.274, 1.17, side === 1 ? 'noise' : 'bars');
  }
  for (let i = 0; i < 13; i++) {
    const u = -1.23 + i * .203;
    s.box(u, 1.237, .548, .025, .016, .445, alloy);
    s.box(u, 1.26, .53 + sin(7.51 * i) * .173, .124, .061, .073, i < 10 ? ivory : red);
    s.box(u, 1.256, .212, .123, .05, .12, [lime, iron, red, dark, amber][i % 5]);
  }
  for (let i = 0; i < 8; i++) s.box(0, 1.44 + .094 * i, -.103, .22, .05, .07, i < 4 ? lime : i === 4 ? amber : rubber);
}

function windMachine(s) {
  s.base(2.94, 1.16, 3.1);
  s.box(0, 1.51, -.3, 2.91, 3.02, .63, iron);
  s.disc(0, 1.59, .05, 1.39, .24, gold);
  s.disc(0, 1.59, .18, 1.28, .11, dark);
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4;
    s.box(.72 * sin(a), 1.59 + .72 * cos(a), .28, .34, .99, .08, alloy, -a - .32);
    s.rod(1.28 * sin(a), 1.59 + 1.28 * cos(a), .44, 0, 1.59, .44, .034, iron);
  }
  s.disc(0, 1.59, .423, .29, .27, rubber);
  s.disc(0, 1.59, .58, .17, .07, red);
  for (let i = -6; i <= 6; i++) {
    const len = Math.sqrt(1.65 - i * i * .04);
    s.rod(-len, 1.59 + i * .2, .47, len, 1.59 + i * .2, .47, .014, iron);
  }
}

function forecast(s) {
  s.base(2.94, 1.18, 3.96);
  chest(s, 0, 0, 2.84, .69, teal);
  s.box(0, 2.17, -.26, .14, 3.06, .099, iron);
  for (const [u, y, r] of [[-.95,2.91,.57],[-.5,3.21,.62],[.12,3.28,.76],[.84,2.91,.66]]) {
    s.disc(u, y, -.109 + u * .02, r, .177, 0x8ac2d5);
    s.disc(u, y, u * .02, r - .064, .077, 0xbddad6);
  }
  s.box(0, 2.668, .025, 1.95, .65, .079, 0xbddad6);
  for (const i of [-1, 1]) {
    const x = i * .66;
    s.box(x + .117, 2.08, .12, .24, .96, .11, amber, -.52);
    s.box(x + .055, 1.73, .12, .53, .2, .11, amber, .13);
    s.box(x - .054, 1.323, .12, .168, 1.04, .11, amber, -.63);
  }
  for (let i = 0; i < 9; i++) {
    const u = i * .31 - 1.24, y = .85 + .08 * (i % 3);
    s.rod(u, y, -.04, u + .18, y + .427, -.04, .025, '+5ac2f2');
  }
}

function reels(s) {
  s.base(2.77, 1.25, 3.06);
  s.box(0, 1.53, -.21, 2.77, 3.06, .92, iron);
  s.box(0, 2.06, .25, 2.54, 1.78, .075, 0x97947d);
  s.box(0, .62, .263, 2.45, .92, .08, dark);
  for (const side of [-1, 1]) {
    const x = side * .628;
    s.disc(x, 2.23, .37, .583, .16, rubber);
    s.disc(x, 2.23, .47, .592, .076, alloy);
    for (let i = 0; i < 6; i++) {
      const a = i * PI / 3 + side * .16;
      s.disc(x + sin(a) * .376, 2.23 + cos(a) * .376, .512, .128, .018, rubber);
    }
    s.disc(x, 2.23, .541, .094, .087, red);
    s.rod(side * 1.146, 1.989, .341, side * .47, 1.332, .341, .038, rubber);
    s.disc(side * .475, 1.416, .37, .109, .164, iron);
    s.box(x, .788, .324, .831, .353, .08, '+ffbe73');
    s.box(x, .785, .37, .028, .311, .019, rubber, .46 * side);
    for (let i = 0; i < 6; i++) s.box(x + (i - 2.5) * .149, .398, .389, .116, .13, .134, i === 0 ? tally : alloy);
  }
  s.box(0, 1.324, .356, .914, .064, .131, dark);
  s.box(0, 1.376, .423, .43, .242, .21, iron);
}

function tapes(s) {
  s.base(3.28, 1, 3.83);
  s.box(0, 1.92, -.412, 3.25, 3.84, .12, dark);
  for (const x of [-1.58, 0, 1.58]) s.box(x, 1.92, 0, .095, 3.84, .95, iron);
  for (let row = 0; row <= 5; row++) {
    s.box(0, .09 + .74 * row, 0, 3.21, .09, .96, alloy);
    if (row === 5) break;
    for (let i = 0; i < 14; i++) {
      if ((7 * row + i) % 11 < 2) continue;
      const x = (i % 7 - 3) * .2 + (i < 7 ? -.8 : .8);
      const y = .44 + .74 * row, dz = .079 + .053 * sin(47 * i + row);
      s.box(x, y, dz, .181, .61, .66, (i + row) % 5 ? rubber : 0x524638);
      s.box(x, y + .113, dz + .34, .125, .252, .022, [ivory, red, ivory, teal, gold][(row + i) % 5]);
    }
  }
}

function rigging(kit, z, chapter) {
  // Two trusses with alternating diagonal braces and suspended lamp cans.
  for (const side of [-1, 1]) {
    const v = z + 4.84 * side;
    for (const h of [5.18, 5.72]) kit.rod(-8.91, h, v, 8.91, h, v, .069, iron);
    for (let i = 0; i < 20; i++) {
      const x = -8.8 + i * .88, y = i % 2 ? 5.18 : 5.72;
      kit.rod(x, y, v, x + .88, 10.9 - y, v, .044, iron);
    }
    for (const x of [-6, -2, 2, 6]) {
      kit.rod(x, 5.84, v, x, 5.02, v, .044, rubber);
      kit.rod(x, 5.23, v, x, 4.87, v, .24, rubber);
      kit.rod(x, 4.86, v, x, 4.83, v, .2, x * side > 0 ? [amber, '+95e1ff', tally][chapter] : 0x574537);
    }
    for (let i = 0; i < 3; i++) {
      const u = side * (6.5 + i * .32);
      kit.rod(u, 5.72, z - 7.9, u, 5.72, z + 7.9, .104, [iron, red, alloy][i]);
    }
  }
}

const lit = s => flood(s, true);
const unlit = s => flood(s, false);
const ghost = s => screens(s, true);
// The camera initially faces down -Z. Keep distinct silhouettes at either
// side of each entrance and break up the long walls with lower road cases.
const layouts = [
  [marquee, cases, lit, mixer, unlit, screens, cases, marquee],
  [cases, unlit, screens, reels, mixer, marquee, lit, cases],
  [windMachine, lit, forecast, cases, mixer, screens, unlit, windMachine],
  [ghost, mixer, cases, forecast, windMachine, forecast, reels, lit],
  [tapes, reels, cases, ghost, editor, tapes, mixer, unlit],
  [ghost, tapes, reels, cases, tapes, editor, reels, lit],
];

export function decorate(kit, chapter, room) {
  const z = -16 * room;
  const index = chapter * 2 + room;
  rigging(kit, z, chapter);
  layouts[index].forEach((draw, i) => {
    if (i % 4 === 1 || i % 4 === 2) return; // Keep the wing entrances clear.
    const side = i < 4 ? -1 : 1;
    const center = z + (i % 4 - 1.5) * 3.78;
    draw(stand(kit, 7.846 * side, center, -side * PI / 2, chapter));
  });
  if (index === 0) camera(stand(kit, -4.5, 3, PI, chapter));
}
