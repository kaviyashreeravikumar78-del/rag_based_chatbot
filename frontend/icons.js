const shapes = {
  minus: 'M4 12h16',
  sprout: 'M12 21v-7c0-5 2-9 8-11 1 7-2 11-8 11M12 18C5 18 3 14 3 9c6 0 9 3 9 9',
  garden: 'M3 21h18M8 21v-7m7 7v-9M8 15c-4 0-5-3-5-6 5 0 6 3 5 6m7-2c-1-5 1-8 6-9 1 5-1 9-6 9',
  house: 'm2 11 10-8 10 8M4 10v11h16V10M9 21v-8h6v8M5 10h14',
  tree: 'M12 22v-8m0 3-4-3m4 1 4-3M7 17c-5 0-6-6-2-8-1-3 2-5 4-4 1-4 7-4 8 0 4 0 5 3 4 5 3 4-1 8-5 7',
  pond: 'M2 17q3-3 6 0t6 0t8 0M2 21q3-3 6 0t6 0t8 0M8 14V5m0 5-4-3m4 0 4-4m4 11V8l4-4',
  shed: 'm2 10 10-7 10 7M4 9v12h16V9M8 21v-8h8v8m-8-8 8 8',
  book: 'M3 4c4-1 6 0 9 2 3-2 6-3 9-2v15c-4-1-6 0-9 2-3-2-5-3-9-2Zm9 2v15',
  chat: 'M21 11a9 8 0 0 1-13 7l-5 2 1-5a8 8 0 1 1 17-4Z',
  leaf: 'M4 20c0-9 5-14 16-16 0 11-5 16-13 14m-3 2L15 9',
  sun: 'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  up: 'M5 19 19 5M7 5h12v12',
  chev: 'm9 5 7 7-7 7',
  plus: 'M12 4v16M4 12h16',
  clock: 'M3 11a9 9 0 1 1 1 6M3 5v6h6m3-4v6l4 2',
  send: 'm4 12 16-8-5 16-4-6-7-2Zm7 2 9-10',
  file: 'M5 2h9l5 5v15H5Zm9 0v6h5M8 12h8m-8 4h6',
  pause: 'M8 5v14m8-14v14',
  play: 'm7 4 13 8-13 8Z',
  rotate: 'M5 8a8 8 0 1 1-1 7M5 3v5h5',
  grid: 'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  spark: 'm12 3 2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2Z',
  memory: 'M6 3h12v18H6ZM3 7h5m-5 5h5m-5 5h5m3-9h4',
  close: 'm5 5 14 14M5 19 19 5',
  copy: 'M8 8h12v13H8ZM4 16H3V3h12v1',
  upload: 'M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5',
  tool: 'm3 21 9-9a6 6 0 0 1 7-8l-4 4 2 2 4-4a6 6 0 0 1-7 8l-9 9Z',
  check: 'm4 12 5 5L20 6',
  menu: 'M3 6h18M3 12h18M3 18h18',
  volume: 'M3 9h4l5-5v16l-5-5H3Zm12-1a6 6 0 0 1 0 8',
  seed: 'M6 18C2 13 8 5 18 3c2 9-2 17-9 16m-5 2 10-12',
  settings: 'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',
};
export function icon(name, size = 18) {
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    (shapes[name] || shapes.leaf) +
    '"/></svg>'
  );
}
