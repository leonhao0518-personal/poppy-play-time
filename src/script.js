export const chapters = [
  {
    title: 'The Last Show',
    rooms: ['Studio A', 'Control gallery'],
    intro: 'Channel 09 went dark twelve years ago. Tonight it aired the voice of your missing sister, June.',
    tape: 'Rae? It’s June. They cut the strings this morning. Mr. Noon still waved goodbye.',
    types: ['link', 'reel'],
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

// The two maintenance slips for each studio form a single instruction.
export const wings = [
  'Prop Workshop',
  'Wardrobe',
  'Film Lab',
  'Audience Hall',
  'Pump House',
  'Wind Tunnel',
  'Substation',
  'Lightning Lab',
  'Cold Storage',
  'Lost and Found',
  'Aerial Deck',
  'Furnace',
];
export const logs = [
  [
    'Property ticket · 03:45',
    'Returned one sun head and two sets of teeth. The teeth had to go in separate boxes. When you put them together they call for the floor manager.',
  ],
  [
    'Costume assistant · 04:10',
    'I took in June’s sleeves last night. Today there’s an extra inch of arm at each cuff. She made me promise never to cut the loose threads.',
  ],
  [
    'Lab report · 04:22',
    'Thirteen blank frames after the end credits. Under the loupe they’re a row of open mouths, getting closer to the lens.',
  ],
  [
    'Seat check · 04:50',
    'A woman in row C asked me to turn the applause down. I could still see the outline of her coat against the dust. The room had been empty for hours.',
  ],
  [
    'Maintenance · 05:02',
    'They built the rain tank out of the old sound booth. We keep finding human hair wound around the tape heads. June says to leave the water running.',
  ],
  [
    'Weather desk · 05:17',
    'I let the big fan spin down. A man inside the duct finished the sentence I’d started yesterday. He got the last word wrong.',
  ],
  [
    'Electrician · 05:34',
    'The main breaker is in my pocket. All the red lamps are still lit. When I cover my eyes with both hands I see one more.',
  ],
  [
    'Camera 3 · 05:41',
    'A flash lit the whole set. For a moment the people were hanging from wires and the puppets were working the cameras. Then the floor went dark again.',
  ],
  [
    'Vault clerk · 05:58',
    'June asked how long we could store a voice. I said thirty years, cold and dry. She asked how long we could store someone listening.',
  ],
  [
    'Unclaimed property · 06:13',
    'One brass key. Three milk teeth. A child’s drawing of Rae standing in this room, wearing two bright gloves. Dated twelve years from today.',
  ],
  [
    'Night engineer · 06:26',
    'The tower is receiving its own transmission twelve years late. June hid the return frequency on the labels of the three tapes. She thinks we can bring somebody back.',
  ],
  [
    'June · 06:29',
    'Rae, I can hear you at the switches. There’s another way out. Listen to all three recordings. Look between the switches for the little green screen.',
  ],
];
export const feeds = [
  {
    clues: [
      'Send power through the blue L socket with the left claw. Leave the cable attached.',
      'Complete the circuit with the orange R socket using the right claw.',
    ],
    hint: 'In Studio A, aim at L and left-click. Then aim at R and right-click.',
    solution: 'Left claw on L, right claw on R.',
  },
  {
    clues: [
      'Editor’s cut   /   1 · 3 · 1 · 2 · 3',
      'The film went through backwards. Pull the numbered reels from the LAST number to the first.',
    ],
    hint: 'Begin at the right end of the editor’s cut. The same reel can be pulled again.',
    code: [3, 2, 1, 3, 1],
  },
  {
    clues: [
      'Storm roll   /   FOG · RAIN · HAIL · WIND · RAIN · FOG',
      'Chime key   /   1 RAIN   ·   2 WIND   ·   3 FOG   ·   4 HAIL',
    ],
    hint: 'Read the storm roll from left to right, replacing each weather word with its chime.',
    code: [3, 1, 4, 2, 1, 3],
  },
  {
    clues: [
      'Left claw operates the L sockets. Start with L–B, then use L–A on the second circuit.',
      'The lines cross. Each L needs the R socket with the OTHER letter. Use the right claw for R.',
    ],
    hint: 'Both cables need to latch. Start with the blue socket in the back half of the hall, near the entrance.',
    solution: 'L–B + R–A first. Then L–A + R–B.',
  },
  {
    clues: [
      'Vault strip   /   2 · 1 · 3 · 2 · 3 · 1 · 2',
      'Start on the fourth mark. Run to the end, then loop back to the beginning. Read each mark once.',
    ],
    hint: 'Start at the fourth number, take four pulls, then read the first three numbers.',
    code: [2, 3, 1, 2, 2, 1, 3],
  },
  {
    clues: [
      'Aerial track   /   4 · 2 · 1 · 3     •     Play this track FORWARD.',
      'Furnace track   /   1 · 4 · 2 · 3     •     Play this track BACKWARD. Alternate tracks, starting with Aerial.',
    ],
    hint: 'Read one number from the left of the aerial track and one from the right of the furnace track. Repeat.',
    code: [4, 3, 2, 2, 1, 4, 3, 1],
  },
];
export const tapeTags = [
  { word: 'STRINGS', dial: 4 },
  { word: 'RAIN', dial: 9 },
  { word: 'FAMILY', dial: 2 },
];
endings.push([
  'Room Tone',
  'You switch to the return frequency. A woman steps out of the control booth with a strip of tape tied around her wrist. June has aged twelve years in the space of a single breath. Together you listen to the sound of an empty room.',
]);
