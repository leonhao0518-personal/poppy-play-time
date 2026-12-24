import { puzzles, openConsole } from './console.js';
import { logs, num, wings, tapeTags } from './script.js';

const host = document.getElementById('consoleHost');
const directions = ['West', 'East'];
const closeButton = '<button data-field="resume">Resume &nbsp; ×</button>';
const mapButton = '<button data-field="map">Map & notes</button>';
const tapeStrip = (ui) =>
  tapeTags
    .map(
      ({ word, dial }, i) =>
        '<span class="' +
        (ui.tapes.includes(i) ? 'heard' : '') +
        '">Tape ' +
        num(i + 1) +
        ' &nbsp; ' +
        (ui.tapes.includes(i) ? word + ' / ' + dial : '—') +
        '</span>',
    )
    .join('');

function display(ui, kind, contents, extra) {
  ui.page('field');
  host.innerHTML = '<div class="file ' + kind + '">' + contents + '</div>';
  host.scrollTop = 0;
  host.onclick = (e) => {
    let b = e.target.closest('button');
    if (!b) return;
    ui.s.fx('click');
    const { field } = b.dataset;
    if (field === 'resume') return ui.page('play');
    if (field === 'map') return ui.showMap();
    if (field === 'manual') return ui.showManual(+b.dataset.id);
    extra?.(b);
  };
}

// One drawing unit is one metre. Use the live collision geometry so paths
// through the plan always match the room, including the unlocked shutter.
function plan(g) {
  const p = g.cam.position,
    z0 = 16 * g.step;
  let blocks = '',
    icons = '';
  for (const b of g.world.blocks) {
    const z = b.z + z0;
    if (!b.height || Math.abs(z) > 8.3) continue;
    blocks +=
      '<rect x="' +
      (b.x - b.w / 2) +
      '" y="' +
      (z - b.d / 2) +
      '" width="' +
      Math.max(0.21, b.w) +
      '" height="' +
      Math.max(0.21, b.d) +
      '" fill="' +
      (b.height > 3 ? '#93afa0' : '#586f65') +
      '"/>';
  }
  for (const [side, desk] of g.progress.desk.entries()) {
    if (!desk.solved) continue;
    const route = g.world.trails[g.offset + side].map((p) => p.join(',')).join(' ');
    blocks +=
      '<polyline points="' +
      route +
      '" fill="none" stroke="#bfe6d7" opacity=".66" stroke-width=".17" stroke-dasharray=".4 .44"/>';
  }
  for (const d of g.world.devices) {
    if (d.room !== g.step || d.type === 'kit') continue;
    let c = '#e1ceb2';
    if (d.marker) {
      const desk = g.progress.desk[d.id % 2],
        note = d.type === 'manual';
      c = note ? '#ffd36b' : '#6effd3';
      const done = note ? desk.read : desk.solved;
      icons +=
        '<g transform="translate(' +
        d.hit.x +
        ' ' +
        (d.hit.z + z0) +
        ')" opacity="' +
        (done ? 0.5 : 1) +
        '"><circle r="1.14" fill="#050d0e" stroke="' +
        c +
        '" stroke-width=".14"/><text fill="' +
        c +
        '" y=".55" text-anchor="middle" font-size="1.63" font-family="Plex">' +
        (done ? '✓' : note ? 'M' : 'T') +
        '</text></g>';
    } else if (d.type === 'tape') {
      icons +=
        '<g transform="translate(' +
        d.hit.x +
        ' ' +
        (d.hit.z + z0) +
        ')"><rect x="-1.35" y="-.97" width="2.7" height="1.94" rx=".24" fill="#090f15" stroke="#edbe94" stroke-width=".13"/><path fill="#edbe94" d="M-.49 -.64L.76 0 -.49 .64Z"/></g>';
    } else icons += '<circle fill="' + c + '" cx="' + d.hit.x + '" cy="' + (d.hit.z + z0) + '" r=".38"/>';
  }
  return (
    '<svg class="plan" viewBox="-37.5 -9.5 75 19" role="img" aria-label="Studio plan facing north">' +
    '<defs><pattern id="grid" width="2" height="2" patternUnits="userSpaceOnUse"><path d="M0 2V0H2" fill="none" stroke="#afdace25" stroke-width=".08"/></pattern></defs>' +
    '<rect x="-36" y="-8" width="72" height="16" fill="#102327" stroke="#90af9e" stroke-width=".2"/>' +
    '<rect x="-36" y="-8" width="72" height="16" fill="url(#grid)"/>' +
    blocks +
    icons +
    '<path d="M-1.6 -7.94H1.6" stroke="' +
    (g.progress.open ? '#77ffd2' : '#ef5947') +
    '" stroke-width=".45"/>' +
    '<g transform="translate(' +
    p.x +
    ' ' +
    (p.z + z0) +
    ') rotate(' +
    (-g.cam.rotation.y * 180) / Math.PI +
    ')"><path d="M0 0L-2.4 -4Q0 -5.3 2.4 -4Z" fill="#ffc98562"/><path fill="#ff6445" stroke="#fff1d9" stroke-width=".14" d="M0 -1.4L1 1 0 .53 -1 1Z"/></g></svg>'
  );
}
function note(g, side) {
  const desk = g.progress.desk[side],
    id = g.offset + side;
  let message = desk.solved
    ? g.feed.clues[side]
    : desk.read
      ? 'Manual recovered. Repair the terminal.'
      : 'Follow the gold arrows to the manual.';
  if (!id && !g.equipment)
    message = desk.read
      ? 'Look under the Tool Crib sign for the twin launchers.'
      : 'Find the manual. Search the Tool Crib beyond it for the launchers.';
  return (
    '<section><small>' +
    directions[side] +
    ' &nbsp; / &nbsp; ' +
    (desk.solved ? 'Online' : 'Offline') +
    '</small><h3>' +
    wings[id] +
    '</h3><p>' +
    message +
    '</p>' +
    (desk.read ? '<button data-field="manual" data-id="' + id + '">Read manual</button>' : '') +
    '</section>'
  );
}
export const field = {
  showMap() {
    const g = this.game;
    if (g.step === 2 || g.caught) return;
    if (g.step === 3) return this.returnSignal();
    const hint = g.ready && !g.progress.open;
    display(
      this,
      'survey',
      '<div class="file-top"><small>CH 09 &nbsp; / &nbsp; Floor plan &nbsp; ' +
        num(g.ch * 2 + g.step + 1) +
        '</small>' +
        closeButton +
        '</div>' +
        '<h2>' +
        g.data.rooms[g.step] +
        '</h2>' +
        '<div class="axis"><span>W &nbsp; ' +
        wings[g.offset] +
        '</span><span>↑ &nbsp; Shutter</span><span>' +
        wings[g.offset + 1] +
        ' &nbsp; E</span></div>' +
        plan(g) +
        '<div class="legend"><b>▲ You</b><b>M · Manual</b><b>T · Terminal</b>' +
        (g.step === 0 ? '<b>▶ Tape</b>' : '') +
        '</div>' +
        '<div class="notes">' +
        note(g, 0) +
        note(g, 1) +
        '</div>' +
        (hint
          ? '<div class="hintbox"><div aria-live="polite">Combine both slips in the studio.</div><button data-field="hint">Get a hint</button></div>'
          : '') +
        '<div class="tapes">' +
        tapeStrip(this) +
        '</div>',
      (b) => {
        if (b.dataset.field !== 'hint') return;
        const reveal = b.dataset.reveal;
        host.querySelector('.hintbox div').textContent = reveal
          ? g.feed.solution || g.feed.code.join('  ·  ')
          : g.feed.hint;
        if (reveal) b.remove();
        else {
          b.textContent = 'Show answer';
          b.dataset.reveal = 'yes';
        }
      },
    );
  },
  showManual(id) {
    const [title, paragraph] = logs[id],
      puzzle = puzzles[id];
    display(
      this,
      'paper',
      '<div class="file-top"><small>CH 09 &nbsp; / &nbsp; Service manual</small><strong>№ ' +
        num(id + 1) +
        '</strong></div>' +
        '<h2>' +
        wings[id] +
        '</h2><div class="instruction"><small>' +
        puzzle.title +
        ' &nbsp; / &nbsp; ' +
        directions[id % 2] +
        '</small><p>' +
        puzzle.clue +
        '</p></div>' +
        '<div class="memo"><small>' +
        title +
        '</small><p>' +
        paragraph +
        '</p></div>' +
        '<p class="nudge">' +
        (id === 0 && !this.game.equipment
          ? 'Tools signed out to Prop Workshop. Check the rack marked PULSE in the Tool Crib.'
          : this.game.progress.desk[id % 2].solved
            ? 'Power restored. Your map shows the route back to the studio.'
            : 'This page is filed on your map. Follow the green arrows to the terminal.') +
        '</p>' +
        '<div class="file-foot">' +
        mapButton +
        closeButton +
        '</div>',
    );
  },
  terminal(id, desk) {
    this.page('field');
    openConsole(host, id, desk.draft, {
      solve: () => this.game.solved(id),
      close: () => this.page('play'),
      change: (draft) => {
        desk.draft = draft;
        this.game.save();
      },
      fx: (name, n) => this.s.fx(name, n),
    });
  },
  showSlip(id) {
    const g = this.game,
      side = id % 2;
    display(
      this,
      'receipt',
      '<div class="file-top"><small>CH 09 &nbsp; / &nbsp; ' +
        directions[side] +
        ' feed</small><strong>ONLINE</strong></div>' +
        '<h2>' +
        wings[id] +
        '</h2><div class="instruction"><small>Recovered slip &nbsp; / &nbsp; ' +
        num(side + 1) +
        '</small><p>' +
        g.feed.clues[side] +
        '</p></div>' +
        '<p>' +
        (g.ready
          ? 'Both feeds are live. Return to ' + g.data.rooms[g.step] + ' and combine your slips.'
          : 'Recover the other slip in ' + wings[g.offset + 1 - side] + '.') +
        ' Your map shows the way back.</p>' +
        '<div class="file-foot">' +
        mapButton +
        closeButton +
        '</div>',
    );
  },
  returnSignal() {
    const ready = this.tapes.length === tapeTags.length,
      order = [2, 0, 1];
    let entry = '';
    display(
      this,
      'monitor',
      '<div class="file-top"><small>CH 09 &nbsp; / &nbsp; Auxiliary input</small>' +
        closeButton +
        '</div><h2>Return signal</h2>' +
        '<div class="tapes">' +
        tapeStrip(this) +
        '</div>' +
        (ready
          ? '<p>Set the three digits in the order June left on the glass.</p><small>' +
            order.map((i) => tapeTags[i].word).join(' &nbsp; / &nbsp; ') +
            '</small>' +
            '<output>_ _ _</output><div class="keys">' +
            [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
              .map((n) => '<button data-digit="' + n + '">' + n + '</button>')
              .join('') +
            '</div>' +
            '<button data-field="erase">Clear</button>'
          : '<p>Signal incomplete. Play the tape under the static TV in the first studio of each chapter. Tape labels carry over when you replay a chapter.</p><p>The two master switches still work.</p>'),
      (b) => {
        const output = host.querySelector('output');
        if (b.dataset.field === 'erase') entry = '';
        if (b.dataset.digit) entry += b.dataset.digit;
        if (entry.length === 3) {
          if (entry === order.map((i) => tapeTags[i].dial).join('')) {
            this.game.ending = 2;
            this.finish(2);
            return;
          }
          entry = '';
          output.textContent = 'NO SIGNAL';
          this.s.fx('wrong');
          return;
        }
        output.textContent = entry.padEnd(3, '_').split('').join(' ');
      },
    );
  },
};
