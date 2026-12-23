const icons = {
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
