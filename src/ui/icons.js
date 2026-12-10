// Bimline's own simple line icons (24×24), drawn for this app.
const s = (body) => `<svg viewBox="0 0 24 24" fill="none" stroke="#3A3A3A" stroke-width="1.4" stroke-linejoin="round">${body}</svg>`;
const B = '#2878B0';

export const icons = {
  modify: s(`<path d="M6 3l12 9-5.5 1 3 6.5-2 1-3-6.5L6 17z" fill="#fff"/>`),
  wall: s(`<path d="M3 9h18v6H3z" fill="#E7EEF5"/><path d="M3 12h18" stroke="${B}"/><path d="M8 9v3M14 9v3M11 12v3M17 12v3" stroke-width="1"/>`),
  door: s(`<path d="M3 18h18" stroke-width="2.2"/><path d="M7 18V8" stroke="${B}" stroke-width="1.6"/><path d="M7 8a10 10 0 0 1 10 10" stroke-dasharray="2 1.5"/>`),
  window: s(`<path d="M3 10h4M17 10h4M3 14h4M17 14h4" stroke-width="2"/><path d="M7 10h10v4H7z" fill="#E3F0FA"/><path d="M7 11.4h10M7 12.6h10" stroke="${B}" stroke-width="0.9"/>`),
  level: s(`<path d="M3 12h13" stroke-dasharray="3 2"/><path d="M16 9l3 3-3 3" stroke="${B}"/><path d="M19 12h2"/>`),
  plan: s(`<path d="M4 4h16v16H4z" fill="#fff"/><path d="M4 11h9v9M13 4v4" stroke="${B}"/>`),
  view3d: s(`<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z" fill="#E7EEF5"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5" stroke="${B}"/>`),
  tile: s(`<path d="M3 5h8v14H3zM13 5h8v14h-8z" fill="#fff"/><path d="M13 5h8v14h-8z" stroke="${B}"/>`),
  move: s(`<path d="M12 3v18M3 12h18" stroke="${B}"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>`),
  undo: s(`<path d="M9 7H5v-4" /><path d="M5 7a8 8 0 1 1-1 6" stroke="${B}"/>`),
};
