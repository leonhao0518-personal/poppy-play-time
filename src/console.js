// Service terminals in Channel 09's twelve side rooms. Each module has a
// reversible mechanical state. The only input is a press on a labeled control.
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const number = (n) => String(n).padStart(2, '0');
const all = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const pct = (a, b) => ((100 * a) / b).toFixed(2) + '%';
const press = (id, label, body, cls = '', extra = '') =>
  `<button type="button" class="da-key ${cls}" data-part="${id}" aria-label="${label}" ${extra}>${body}</button>`;
const note = (t) => `<div class="da-stat">${t}</div>`;
const coords = (i, n) => letters[Math.floor(i / n)] + ((i % n) + 1);
const grid = (n, fn, extra = '') =>
  `<div class="da-grid ${extra}" style="--count:${n}">${all(n * n, fn)}</div>`;
const svg = (body) => `<svg aria-hidden="true" viewBox="0 0 100 100">${body}</svg>`;
const rotate = (piece, n) => ((piece << n) | (piece >> (4 - n))) & 15;
function wiring(hard) {
  const n = hard ? 4 : 3;
  // Sockets facing N E S W are bits 0..3 clockwise. The feed enters
  // tile A1 on the west, and the rightmost tile in each exit row is a sink.
  const wired = hard
    ? [10, 10, 12, 6, 6, 14, 9, 5, 5, 3, 10, 9, 3, 10, 10, 10]
    : [10, 10, 12, 6, 10, 9, 3, 10, 10];
  const clicks = hard ? [1, 0, 3, 2, 2, 3, 1, 0, 1, 3, 1, 2, 3, 1, 0, 1] : [1, 0, 2, 3, 1, 1, 2, 1, 0];
  const exits = hard ? [3, 15] : [8];
  const initial = wired.map((p, i) => rotate(p, 4 - clicks[i]));
  function check(tiles) {
    const live = new Set();
    const open = tiles[0] & 8 ? [0] : [];
    while (open.length) {
      const i = open.pop();
      if (live.has(i)) continue;
      live.add(i);
      [i - n, i + 1, i + n, i - 1].forEach((other, d) => {
        if (other < 0 || other >= tiles.length) return;
        if ((d === 1 && i % n === n - 1) || (d === 3 && i % n === 0)) return;
        if (tiles[i] & (1 << d) && tiles[other] & (1 << ((d + 2) % 4))) open.push(other);
      });
    }
    const outputs = exits.filter((i) => live.has(i) && tiles[i] & 2).length;
    return { live, outputs, ok: live.size === n * n && outputs === exits.length };
  }
  return {
    title: hard ? 'Storm Circuit' : 'Studio Patch',
    brief: hard ? 'Split the signal across two aerials.' : 'Reconnect the studio feed.',
    clue: hard
      ? 'Both outlets need a signal. The splitter at B2 sends one branch down and one to the left.'
      : 'The feed enters A1 from the left. It runs across the entire top row before turning down.',
    how:
      'Press a tile to turn it clockwise. Light every tile and connect the striped outlet' +
      (hard ? 's.' : '.'),
    hints: [
      'Light travels only between touching wire ends. At the edges, only the marked ports lead outside.',
      hard
        ? 'Turn the splitter so its missing arm is on top. One branch must run along the bottom row.'
        : 'Connect the middle row from right to left. The last bend is at C1.',
      'From reset, turn each tile this many times, left to right. ' +
        all(n, (i) => letters[i] + ' [ ' + clicks.slice(i * n, i * n + n).join(' ') + ' ] '),
    ],
    initial,
    act(s, i) {
      s[i] = rotate(s[i], 1);
    },
    solved: (s) => check(s).ok,
    render(s) {
      const { live, outputs } = check(s);
      return (
        grid(
          n,
          (i) => {
            const active = live.has(i),
              tile = s[i],
              sides = ['N', 'E', 'S', 'W'].filter((v, d) => tile & (1 << d));
            const path = all(4, (d) =>
              tile & (1 << d) ? 'M50 50L' + ['50 0', '100 50', '50 100', '0 50'][d] : '',
            );
            return press(
              i,
              coords(i, n) + ' ' + sides.join(' ') + ' ' + (active ? 'powered' : 'dark'),
              svg('<path d="' + path + '"/><circle cx="50" cy="50" r="11"/>') +
                '<small>' +
                coords(i, n) +
                '</small>',
              'da-wire ' +
                (active ? 'da-on ' : '') +
                (i === 0 ? 'da-supply ' : '') +
                (exits.includes(i) ? 'da-output' : ''),
            );
          },
          'da-paths',
        ) +
        note(
          live.size + ' / ' + s.length + ' powered &nbsp; · &nbsp; ' + outputs + ' / ' + exits.length + ' out',
        )
      );
    },
  };
}

function runOrder(hard) {
  const names = hard
    ? ['Key', 'Nest', 'Window', 'Static', 'Garden', 'Caller']
    : ['Shadows', 'Fan Mail', 'Magic', 'Weather', 'Curtain'];
  const constraints = hard
    ? [
        'One episode sits between Nest and Static, with Nest first.',
        'Caller airs three slots after Window.',
        'Static airs before Garden.',
        'Nest airs before Window.',
      ]
    : [
        'Fan Mail runs immediately before Magic.',
        'Curtain follows Weather with no break.',
        'Fan Mail airs after Shadows.',
      ];
  return {
    title: hard ? 'Lost Episodes' : 'Cue Sheet',
    brief: hard ? 'Restore the order of the missing episodes.' : 'Rebuild the order of the live acts.',
    clue: hard
      ? 'Exactly three episodes separate Key and Garden. The log does not say which came first.'
      : 'Weather airs three slots after Shadows.',
    how: 'Select two labels to swap them. Obey every scheduling note, including the one below.',
    hints: [
      hard
        ? 'Key and Garden can only occupy slots 1 and 5 or slots 2 and 6.'
        : 'Weather must leave room for Curtain after it.',
      hard
        ? 'Test Key in slot 1 and Garden in slot 5. Find a pair two slots apart for Nest and Static.'
        : 'Weather is in slot 4. Fan Mail and Magic must fit in the two gaps between Shadows and Weather.',
      'The correct order is ' + names.join(' → ') + '.',
    ],
    pair: true,
    initial: hard ? [4, 2, 5, 0, 3, 1] : [2, 0, 4, 3, 1],
    act(s, i, j) {
      [s[i], s[j]] = [s[j], s[i]];
    },
    solved: (s) => s.every((v, i) => i === v),
    render(s, selected) {
      return (
        '<div class="da-order"><div class="da-list">' +
        s
          .map((v, i) =>
            press(
              i,
              'Slot ' + (i + 1) + ', ' + names[v],
              '<small>' + number(i + 1) + '</small><b>' + names[v] + '</b><i></i>',
              'da-cue ' + (selected === i ? 'da-mark' : ''),
            ),
          )
          .join('') +
        '</div><div class="da-log"><strong>Studio log</strong>' +
        constraints.map((c) => '<p>' + c + '</p>').join('') +
        '</div></div>' +
        note(
          selected === null
            ? 'Select an entry'
            : names[s[selected]] + ' selected &nbsp; / &nbsp; Choose another',
        )
      );
    },
  };
}

function racks(hard) {
  // Each rack is [fixed row or column, first movable coordinate, length, horizontal].
  const layout = hard
    ? [
        [2, 1, 2, 1],
        [1, 3, 2, 0],
        [5, 0, 3, 0],
        [4, 1, 3, 0],
        [0, 3, 2, 1],
        [4, 2, 2, 1],
        [5, 4, 2, 1],
        [5, 2, 2, 1],
        [4, 4, 2, 1],
        [1, 0, 2, 1],
        [2, 0, 2, 0],
        [0, 0, 2, 1],
      ]
    : [
        [2, 0, 2, 1],
        [2, 2, 2, 0],
        [1, 1, 2, 1],
        [5, 2, 2, 0],
        [4, 1, 2, 0],
        [2, 4, 2, 0],
        [5, 4, 2, 0],
        [4, 3, 2, 0],
      ];
  const name = (i) => (i ? letters[i - 1] : 'R');
  function can(s, i, d) {
    const [fixed, , len, h] = layout[i],
      move = s[i] + (d === 1 ? len : -1);
    if (move < 0 || move >= 6) return false;
    const x = h ? move : fixed,
      y = h ? fixed : move;
    return layout.every(([line, , span, horizontal], j) => {
      const e = horizontal ? x : y;
      return line !== (horizontal ? y : x) || e < s[j] || e >= s[j] + span;
    });
  }
  return {
    title: hard ? 'Vault Lift' : 'Reel Jam',
    brief: hard ? 'Get the master reel out of cold storage.' : 'Free the trapped red reel.',
    clue: hard
      ? 'To clear the long racks, first move R right one space. A can then slide up under its old position.'
      : 'B can move left. This lets A rise all the way to the top of the rack.',
    how: 'Press an arrow to slide a rack one space. Move the red R rack all the way to the right exit.',
    hints: [
      hard
        ? 'B and C both cross the exit row. They must descend, but B has to make room for C first.'
        : 'Slide each rack crossing the red row up out of the way.',
      hard
        ? 'Slide B down once. Pack the four short racks toward the left, moving F and G alternately.'
        : 'After moving A, push R twice to the right. C and D can now rise.',
      hard ? 'Reset, then R→ A↑ B↓ E←← G← F← G← F← H← B↓↓ H← C↓↓ R→→.' : 'Reset, then B← A↑↑ R→→ C↑↑ D↑ R→→.',
    ],
    initial: layout.map((a) => a[1]),
    act(s, part) {
      const i = Math.floor(part / 2),
        d = part % 2 ? 1 : -1;
      if (can(s, i, d)) s[i] += d;
    },
    solved: (s) => s[0] === 4,
    render(s) {
      return (
        '<div class="da-grid da-racks">' +
        layout
          .map(([line, , len, h], i) => {
            const control = (d) => {
              const sym = h ? (d < 0 ? '←' : '→') : d < 0 ? '↑' : '↓';
              return press(
                i * 2 + (d === 1 ? 1 : 0),
                name(i) + ' ' + sym,
                sym,
                'da-shift',
                can(s, i, d) ? '' : 'disabled',
              );
            };
            const a = s[i] + 1,
              b = line + 1;
            const style = h
              ? 'grid-column:' + a + ' / span ' + len + ';grid-row:' + b
              : 'grid-column:' + b + ';grid-row:' + a + ' / span ' + len;
            return (
              '<div class="da-rack ' +
              (!h ? 'da-vert ' : '') +
              (!i ? 'da-red' : '') +
              '" style="' +
              style +
              '">' +
              control(-1) +
              '<b>' +
              name(i) +
              '</b>' +
              control(1) +
              '</div>'
            );
          })
          .join('') +
        '<i></i></div>' +
        note('Reel track &nbsp; / &nbsp; Row 03')
      );
    },
  };
}

function bulbs(hard) {
  const n = hard ? 4 : 3;
  const target = (hard ? '1111100110011111' : '111111111').split('').map(Number);
  return {
    title: hard ? 'Relay Array' : 'Tally Lamps',
    brief: hard ? 'Isolate the failed central relays.' : 'Light the audience sign.',
    clue: hard
      ? 'Only the outside border should glow. The four lamps in the middle must stay dark.'
      : 'Every lamp must glow. Pressing the same switch twice cancels both presses.',
    how: 'Press a lamp to flip it and all its direct neighbors. Diagonal lamps stay as they are.',
    hints: [
      'Set the first row by experimenting. Then work downward, pressing under each lamp that needs changing.',
      hard
        ? 'Start with A1 and A4. Now fix row A by using row B, then continue down.'
        : 'Start with A1 and A2. Use row B to finish lighting row A.',
      hard
        ? 'From reset, press A1, A4, B2, C4, D1, D3 and D4 once each.'
        : 'From reset, press A1, A2, B2, C2 and C3 once each.',
    ],
    initial: (hard ? '0100111101010110' : '100101001').split('').map(Number),
    act(s, i) {
      for (let j = 0; j < s.length; j++)
        if (Math.abs((i % n) - (j % n)) + Math.abs(Math.floor(i / n) - Math.floor(j / n)) < 2) s[j] ^= 1;
    },
    solved: (s) => s.every((v, i) => v === target[i]),
    render: (s) =>
      grid(
        n,
        (i) =>
          press(
            i,
            coords(i, n) + (s[i] ? ' on' : ' off'),
            '<i></i><small>' + coords(i, n) + '</small>',
            'da-bulb ' + (s[i] ? 'da-on' : ''),
          ),
        'da-lamps',
      ) + note(s.filter((v, i) => v === target[i]).length + ' / ' + s.length + ' aligned'),
  };
}

function tanks(hard) {
  const cap = hard ? [16, 11, 6, 5] : [8, 5, 3];
  const n = cap.length;
  return {
    title: hard ? 'Cooling Loop' : 'Rain Tanks',
    brief: hard ? 'Stabilize the furnace coolant.' : 'Balance the storm reservoirs.',
    clue: hard
      ? 'Leave 8 L each in A and B. Empty both smaller tanks. C holds one liter more than D.'
      : 'Leave 4 L each in A and B. Empty C. Filling C from a full B leaves 2 L in B.',
    how: 'Choose a source tank and then a destination. Flow stops when the source empties or the destination fills.',
    hints: [
      hard
        ? 'Put 6 L in B using C. Refill C. Empty five liters from B into D, leaving 1 L in B.'
        : 'Pour from A into B, then from B into C. Empty C into A to free it up.',
      hard
        ? 'Empty C into B and return D to A. B now has 7 L. Repeat the last four transfers.'
        : 'Put the 2 L from B into C. Refill B from A. There is now space for just 1 L in C.',
      hard
        ? 'From reset, A→C, C→B, A→C, B→D, C→B, D→A, A→C, B→D, C→B, D→A.'
        : 'From reset, A→B, B→C, C→A, B→C, A→B, B→C, C→A.',
    ],
    pair: true,
    initial: cap.map((v, i) => (i ? 0 : v)),
    act(s, i, j) {
      const poured = Math.min(s[i], cap[j] - s[j]);
      s[i] -= poured;
      s[j] += poured;
    },
    solved: (s) => s[0] === cap[0] / 2 && s[0] === s[1],
    render(s, selected) {
      return (
        '<div class="da-tanks">' +
        s
          .map((v, i) =>
            press(
              i,
              'Tank ' + letters[i] + ' ' + v + ' of ' + cap[i] + ' liters',
              '<b>' +
                letters[i] +
                '</b><span class="da-tube"><span class="da-glass" style="height:' +
                pct(cap[i], cap[0]) +
                ';--fill:' +
                pct(v, cap[i]) +
                ';--grad:' +
                pct(1, cap[i]) +
                '"><i></i></span></span><span class="da-volume">' +
                v +
                '<small> / ' +
                cap[i] +
                ' L</small></span>',
              'da-tank ' + (selected === i ? 'da-mark' : ''),
              (selected === null && !v) || (selected !== null && selected !== i && v === cap[i])
                ? 'disabled'
                : '',
            ),
          )
          .join('') +
        '</div>' +
        note(
          selected === null
            ? 'Select a source'
            : letters[selected] + ' selected &nbsp; / &nbsp; Choose a destination',
        )
      );
    },
  };
}

function dials(hard) {
  const target = hard ? [3, 5, 1, 4] : [2, 5, 3],
    n = target.length;
  return {
    title: hard ? 'Phase Lock' : 'Wind Servos',
    brief: hard ? 'Bring the broadcast aerials into phase.' : 'Aim the weather vanes.',
    clue: hard
      ? 'Set A to 3, B to 5, C to 1 and D to 4. A and D are neighbors across the ends.'
      : 'Set A to 2, B to 5 and C to 3. C drives A, so the chain loops around.',
    how: hard
      ? 'Press a dial to advance it and both neighboring dials by one. The scale wraps from 5 to 0.'
      : 'Press a dial to advance it and the next dial to its right by one. The scale wraps from 5 to 0.',
    hints: [
      hard
        ? 'Each dial press advances every dial except the one opposite it.'
        : 'A advances B. B advances C. C advances A. The order of your presses makes no difference.',
      hard
        ? 'Try a solution with eight presses in total. Skip A and press D only once.'
        : 'From reset, press A once. Use C twice to finish setting A. Only B needs more presses now.',
      hard
        ? 'From reset, press B twice, C five times and D once.'
        : 'From reset, press A once, B three times and C twice.',
    ],
    initial: hard ? [0, 4, 5, 4] : [5, 1, 4],
    act(s, i) {
      for (let k = hard ? -1 : 0; k <= 1; k++) {
        const idx = (i + k + n) % n;
        s[idx] = (s[idx] + 1) % 6;
      }
    },
    solved: (s) => s.every((v, i) => v === target[i]),
    render: (s) =>
      '<div class="da-dials ' +
      (hard ? 'da-quad' : '') +
      '">' +
      s
        .map((v, i) =>
          press(
            i,
            letters[i] + ' reads ' + v,
            '<b>' +
              letters[i] +
              '</b>' +
              svg(
                '<circle cx="50" cy="50" r="42"/>' +
                  all(6, (k) => '<path d="M50 10V18" transform="rotate(' + k * 60 + ' 50 50)"/>') +
                  '<g transform="rotate(' +
                  v * 60 +
                  ' 50 50)"><path d="M50 50V24"/><circle cx="50" cy="50" r="6"/></g>',
              ) +
              '<span>' +
              v +
              '</span>',
            'da-dial ' + (v === target[i] ? 'da-on' : ''),
          ),
        )
        .join('') +
      '</div>' +
      note(s.filter((v, i) => v === target[i]).length + ' / ' + s.length + ' aligned'),
  };
}
export const puzzles = [
  wiring(false),
  runOrder(false),
  racks(false),
  bulbs(false),
  tanks(false),
  dials(false),
  bulbs(true),
  wiring(true),
  racks(true),
  runOrder(true),
  dials(true),
  tanks(true),
];

export function openConsole(host, id, saved, { close, solve, change, fx }) {
  const puzzle = puzzles[id],
    valid = (s) =>
      Array.isArray(s) &&
      s.length === puzzle.initial.length &&
      s.every((x) => Number.isInteger(x) && x >= 0 && x <= 16);
  let board = valid(saved?.board) ? saved.board.slice() : puzzle.initial.slice();
  let history = Array.isArray(saved?.history) ? saved.history.filter(valid).slice(-80) : [];
  let moves = Number.isSafeInteger(saved?.moves) ? saved.moves : 0;
  let selected = null,
    hints = 0,
    finished = false;
  const action = (name, label, extra = '') =>
    '<button type="button" data-op="' + name + '" ' + extra + '>' + label + '</button>';
  host.innerHTML = `<section class="da-case" aria-label="${puzzle.title}">
    <div class="da-head">
      <div><i></i> CH 09 <em>/</em> ${id % 2 ? 'EAST' : 'WEST'} <em>/</em> ${number(id + 1)}</div>
      ${action('leave', 'Leave &nbsp; ×')}
    </div>
    <div class="da-inside">
      <div class="da-info">
        <h2>${puzzle.title}</h2>
        <h3>${puzzle.brief}</h3>
        <p>${puzzle.how}</p>
        <aside><strong>Service note</strong>${puzzle.clue}</aside>
        <div class="da-guidance" aria-live="polite"></div>
      </div>
      <div class="da-display"><div class="da-field"></div></div>
    </div>
    <div class="da-foot">
      ${action('undo', '↶ &nbsp;Undo')}${action('reset', 'Reset')}
      <span class="da-moves"></span>
      ${action('hint', 'Hint')}
    </div>
  </section>`;
  host.scrollTop = 0;
  const field = host.querySelector('.da-field'),
    hintButton = host.querySelector('[data-op=hint]');
  function draw() {
    const prev = document.activeElement?.dataset?.part;
    field.innerHTML = puzzle.render(board, selected);
    host.querySelector('[data-op=undo]').disabled = !history.length && selected === null;
    host.querySelector('.da-moves').textContent = number(moves) + (moves === 1 ? ' move' : ' moves');
    if (prev !== undefined) field.querySelector('[data-part="' + prev + '"]')?.focus({ preventScroll: true });
  }
  function commit() {
    change({ board: board.slice(), history: history.slice(), moves });
    draw();
  }
  host.onclick = (e) => {
    const target = e.target.closest('button');
    if (!target || target.disabled || finished) return;
    const { op, part } = target.dataset;
    fx('click');
    if (op === 'leave') {
      host.onclick = null;
      close();
      return;
    }
    if (op === 'hint') {
      hints = (hints + 1) % 4;
      const guidance = host.querySelector('.da-guidance');
      guidance.innerHTML = hints
        ? '<strong>' + (hints === 3 ? 'Solution' : 'Hint ' + hints) + '</strong>' + puzzle.hints[hints - 1]
        : '';
      hintButton.textContent = ['Hint', 'Next hint', 'Show solution', 'Hide hints'][hints];
      if (hints) guidance.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (op === 'undo') {
      if (selected !== null) {
        selected = null;
        draw();
        return;
      }
      if (history.length) {
        board = history.pop();
        moves--;
        commit();
      }
      return;
    }
    if (op === 'reset') {
      board = puzzle.initial.slice();
      history = [];
      moves = 0;
      selected = null;
      commit();
      return;
    }
    if (part === undefined) return;
    const i = Number(part);
    if (puzzle.pair && (selected === null || selected === i)) {
      selected = selected === null ? i : null;
      draw();
      return;
    }
    history.push(board.slice());
    if (history.length > 80) history.shift();
    puzzle.act(board, selected ?? i, i);
    moves++;
    selected = null;
    if (puzzle.solved(board)) {
      finished = true;
      host.onclick = null;
      solve();
    } else commit();
  };
  draw();
}
