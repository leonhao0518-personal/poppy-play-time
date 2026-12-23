export const chapters = [
  {
    title: 'The Last Show',
    rooms: ['Studio A', 'Control gallery'],
    intro: 'Channel 09 went dark twelve years ago. Tonight it aired the voice of your missing sister, June.',
    tape: 'Rae? It’s June. They cut the strings this morning. Mr. Noon still waved goodbye.',
    types: ['link', 'reel'],
    codes: [],
    signs: ['CONTROL', 'SERVICE EXIT'],
    finish:
      'In the lift, a dead monitor begins to rain. June presses her palm against the glass from the other side. A floor number appears in the fog.',
  },
  {
    title: 'Rain on Cue',
    rooms: ['Weather stage', 'Relay hall'],
    intro:
      'The lift stops below the weather stage. The storm on the monitor is falling through a concrete roof.',
    tape: 'They wired our voices into the weather machine. When it rains, I can hear the whole crew.',
    types: ['tone', 'link'],
    codes: [3, 1, 4, 2],
    signs: ['RELAYS', 'TAPE VAULT'],
    finish:
      'The rain stops. You hear the crew counting down in unison. At zero, a red light blinks on beside a tape marked with your name.',
  },
  {
    title: 'Sign Off',
    rooms: ['Tape vault', 'Transmission'],
    intro: 'The reels have been recording your every breath. One last broadcast is scheduled for midnight.',
    tape: 'Please, Rae. Cut the signal. If you put us back on air, he goes home with every family watching.',
    types: ['reel', 'tone'],
    codes: [2, 4, 1, 3, 1],
    signs: ['ON AIR', 'TRANSMITTER'],
  },
];
export const endings = [
  [
    'Dead Air',
    'You pull the master fuse. Every screen goes black. For the first time in twelve years, June speaks without a trace of static. “You can go home now, Rae.” The sun rises outside.',
  ],
  [
    'Syndication',
    'The picture clears. June is back in her chair. Across town, a thousand living rooms light up. In each of them a small, gloved hand reaches through the glass.',
  ],
];
export const num = (n) => String(n).padStart(2, '0');
