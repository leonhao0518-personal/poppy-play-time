const icons = {
  map: '<path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17"/>',
  light: '<path d="M5 6h14l-1 4-3 3v8H9v-8l-3-3zM7 10h10m-5 4v2M12 1v2M5 2l1.5 1.5M19 2l-1.5 1.5"/>',
  hint: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.83c-1 .4-1 1.1-1 2M12 17h.01"/>',
  turn: '<path d="M4 13V9a7 7 0 1 1 14 0v12m-9-12-5 5-3-5" transform="translate(1 0)"/>',
  use: '<path d="M6.6 13.3V5a1.55 1.55 0 0 1 3.1 0v5.5-7a1.55 1.55 0 0 1 3.1 0v7V5a1.55 1.55 0 0 1 3.1 0v6.4V7.6a1.55 1.55 0 0 1 3.1 0V15c0 4.6-2.5 7-6 7h-1.2c-2.8 0-4.4-1.5-5.4-3.3l-3.8-6.1c-.9-1.8 1-3.1 2.3-1.7l1.7 2.4Z"/>',
  fire: '<circle cx="12" cy="12" r="7.5"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
  read: '<path d="M3 5c4-2 7-1 9 1 2-2 5-3 9-1v15c-4-2-7-1-9 1-2-2-5-3-9-1zM12 6v15"/>',
  play: '<path fill="currentColor" d="M5 3.6v16.8L20 12Z"/>',
  rewind: '<path d="M4 4v16m15-16L7 12l12 8z" fill="currentColor"/>',
  chapters:
    '<rect x="2" y="4.5" width="20" height="15" rx="2"/><path d="M2 9h20M6 5v4m4-4v4m4-4v4m4-4v4M6 15h7"/>',
  settings:
    '<path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h3m4 0h11"/><circle cx="9" cy="6" r="2.3"/><circle cx="15" cy="12" r="2.3"/><circle cx="8" cy="18" r="2.3"/>',
  controls:
    '<path d="M9 6h6c4 0 5 1 6 6l1 5a2.33 2.33 0 0 1-4 2l-3-3H9l-3 3a2.33 2.33 0 0 1-4-2l1-5c1-5 2-6 6-6ZM6 11h4m-2-2v4m7-1h.05m2.5-2.5h.05"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM15 9q3 3 0 6m3-9q6 6 0 12"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m-6 0 6-6"/>',
  full: '<path d="M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6"/>',
  shrink: '<path d="M4 10h6V4m4 0v6h6M4 14h6v6m4 0v-6h6"/>',
  phones:
    '<path d="M3 17v-5a9 9 0 0 1 18 0v5M4 13h3v8H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 1-2m16 0h-3v8h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-1-2"/>',
  tape: '<g transform="translate(-3 0)"><circle cx="6" cy="11" r="5"/><circle cx="24" cy="11" r="5"/><path d="M6 16h18"/></g>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
  back: '<path d="M4 12h16M11 5l-7 7 7 7"/>',
  quit: '<path d="M9 4H4v16h5m-1-8h13m-6-6 6 6-6 6"/>',
  restart: '<path d="M4 11a8 8 0 1 1 3 7m-4-8h6M3 4v6"/>',
  next: '<path d="m5 4 11 8-11 8zm15 0v16" fill="currentColor"/>',
};
export const icon = (i) =>
  '<svg aria-hidden="true" viewBox="' +
  (i === 'tape' ? '-4 1 32 21' : '0 0 24 24') +
  '">' +
  icons[i] +
  '</svg>';
