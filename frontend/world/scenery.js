import { T, group, shape, ball, box, branch, flower, plant, seed, batch, glaze } from './clay.js';

const leaves = ['#526d45', '#769155', '#668448', '#899e60', '#97ad70'];
const petals = ['#e7b343', '#d88369', '#eee4bd', '#a293b1', '#dda995'];
function tree(p, x, z, s, r, fruit = false) {
  const g = group(p, x, 0, z);
  g.scale.setScalar(s);
  branch(g, '#8b694c', [0, 0, 0], [0.06, 1.98, 0], 0.18);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4,
      dx = Math.cos(a) * 0.57,
      dz = Math.sin(a) * 0.57;
    branch(g, '#8d6d4c', [0.03, 1.01, 0], [dx, 2.14, dz], 0.092);
    ball(g, leaves[i], dx, 2.17 + r() * 0.23, dz, 0.74, 0.87, 0.71);
  }
  ball(g, '#7e9859', 0, 2.87, 0, 0.79, 0.75, 0.74);
  for (let i = 0; i < 78; i++) {
    const a = r() * 6.28,
      h = r() * 2 - 1,
      rad = Math.sqrt(1 - h * h);
    const leaf = ball(
      g,
      leaves[i % 5],
      rad * Math.cos(a) * 1.13,
      2.45 + h * 0.94,
      rad * Math.sin(a) * 1.1,
      0.12 + r() * 0.08,
      0.081,
      0.064,
      0,
      -a,
      -0.48 + r(),
    );
    if (fruit && i % 5 === 0)
      ball(g, '#ce7851', leaf.position.x, leaf.position.y - 0.12, leaf.position.z, 0.14, 0.15, 0.14);
  }
}
function fir(p, x, z, s, c) {
  const g = group(p, x, 0, z);
  g.scale.setScalar(s);
  shape(g, 'rod', '#866b49', 0, 0.33, 0, 0.12, 0.66, 0.12);
  for (let i = 0; i < 3; i++) {
    const w = 0.67 - i * 0.13;
    shape(g, 'cone', c, 0, 1.0 + i * 0.48, 0, w, 1.33 - i * 0.12, w, 0, i, 0);
  }
}
function windowBox(p, x, y, z) {
  ball(p, '#775f46', x, y, z, 0.29, 0.32, 0.08);
  ball(p, '#a9c5b4', x, y, z + 0.056, 0.23, 0.26, 0.055);
  box(p, '#f4deaf', x, y, z + 0.12, 0.036, 0.51, 0.026);
  box(p, '#f4deaf', x, y, z + 0.12, 0.45, 0.034, 0.026);
  box(p, '#996343', x, y - 0.3, z + 0.12, 0.66, 0.13, 0.24);
  for (let j = -1; j <= 1; j++)
    flower(p, x + j * 0.16, y - 0.23, z + 0.13, 0.34, petals[j + 1], j * 0.44);
}
function cottage(p, x, z, s) {
  const g = group(p, x, 0.02, z);
  g.scale.setScalar(s);
  g.rotation.y = 0.19;
  const profile = [
    [0, 0.01],
    [1.01, 0.01],
    [1.08, 0.2],
    [1, 1.03],
    [0.89, 1.68],
    [0.84, 1.85],
    [0, 1.86],
  ];
  function turn(points, c) {
    const geom = new T.LatheGeometry(
      points.map(([r, h]) => new T.Vector2(r, h)),
      48,
    );
    const mesh = new T.Mesh(geom, new T.MeshStandardMaterial({ color: c, roughness: 1 }));
    mesh.receiveShadow = mesh.castShadow = true;
    g.add(mesh);
  }
  turn(profile, '#efdbb7');
  turn(
    [
      [0, 1.69],
      [1.32, 1.66],
      [1.5, 1.76],
      [1.58, 1.88],
      [1.43, 2.08],
      [1.1, 2.39],
      [0.72, 2.76],
      [0.35, 3.0],
      [0.06, 3.06],
      [0, 3.05],
    ],
    '#be6346',
  );
  // Overlapping thumb-pressed shingles follow the sloping mushroom cap.
  for (let row = 0; row < 4; row++) {
    const count = 26 - row * 5,
      radius = 1.41 - row * 0.28;
    for (let j = 0; j < count; j++) {
      const a = ((j + row * 0.5) * Math.PI * 2) / count,
        tile = group(g, Math.cos(a) * radius, 1.94 + row * 0.25, Math.sin(a) * radius);
      tile.rotation.y = Math.PI / 2 - a;
      ball(
        tile,
        ['#b86348', '#c77858', '#c17150', '#ae624b'][(j + row) % 4],
        0,
        0,
        0,
        ((Math.PI * radius) / count) * 1.13,
        0.076,
        0.246,
        0.64,
      );
    }
  }
  for (let i = 0; i < 31; i++) {
    const a = i * 2.4,
      h = (i % 5) / 5;
    const radius = 1.45 - h * 1.2;
    const dot = ball(
      g,
      i % 3 ? '#e5bb91' : '#f4d2a8',
      Math.cos(a) * radius,
      1.97 + h * 1.15,
      Math.sin(a) * radius,
      0.082 + (i % 3) * 0.034,
      0.036,
      0.11,
    );
    dot.rotation.z = -Math.cos(a) * 0.7;
    dot.rotation.x = Math.sin(a) * 0.7;
  }
  shape(g, 'rod', '#b48769', -0.57, 2.72, -0.12, 0.165, 0.8, 0.165, 0, 0, -0.11);
  shape(g, 'rod', '#b47654', -0.61, 3.12, -0.12, 0.21, 0.12, 0.21);
  const door = group(g, 0, 0, 1.015);
  ball(door, '#9a7653', 0, 0.69, 0, 0.41, 0.68, 0.102);
  box(door, '#9a7653', 0, 0.36, 0, 0.82, 0.7, 0.13);
  ball(door, '#728c72', 0, 0.68, 0.08, 0.336, 0.57, 0.082);
  box(door, '#728c72', 0, 0.32, 0.09, 0.666, 0.63, 0.095);
  for (let i = -2; i <= 2; i++) box(door, '#687e62', i * 0.116, 0.45, 0.146, 0.012, 0.77, 0.018);
  ball(door, '#d8b66b', 0.205, 0.58, 0.178, 0.057, 0.057, 0.045);
  for (let j = 0; j < 11; j++) {
    const a = (j * Math.PI) / 10;
    box(
      door,
      '#d0b994',
      Math.cos(a) * 0.45,
      0.61 + Math.sin(a) * 0.71,
      0.062,
      0.135,
      0.17,
      0.12,
      0,
      0,
      a - 0.4,
    );
  }
  for (const side of [-1, 1]) {
    const face = group(g, 0, 0, 0);
    face.rotation.y = side * 0.97;
    windowBox(face, 0, 1.06, 0.94);
  }
  for (let i = 0; i < 3; i++)
    ball(g, '#c5ad86', 0, 0.13 - i * 0.045, 1.17 + i * 0.25, 0.61 + i * 0.04, 0.1, 0.26);
  const vine = group(g, -0.68, 0, 0.77);
  for (let i = 0; i < 13; i++)
    ball(
      vine,
      leaves[i % 5],
      Math.sin(i * 0.55) * 0.12,
      0.2 + i * 0.115,
      0,
      0.14,
      0.07,
      0.06,
      0,
      0,
      Math.sin(i) * 0.66,
    );
}
function greenhouse(p, x, z, s) {
  const g = group(p, x, 0.08, z);
  g.scale.setScalar(s);
  g.rotation.y = -0.13;
  const frame = '#e9dbb7',
    glass = '#a2c3b4';
  box(g, '#9d8467', 0, 0.1, 0, 2.55, 0.2, 1.72);
  glaze(box(g, glass, 0, 0.9, 0, 2.38, 1.48, 1.54));
  box(g, '#ae8865', 0, 0.68, -0.2, 2.24, 0.08, 0.74);
  for (let i = 0; i < 5; i++) plant(g, -0.88 + i * 0.44, 0.72, -0.22, 0.51 + (i % 2) * 0.16);
  for (const side of [-1, 1]) {
    glaze(box(g, '#b5cfc0', 0, 1.93, side * 0.4, 2.48, 0.083, 1.04, side * 0.62));
    for (let i = -2; i <= 2; i++) {
      box(g, frame, i * 0.59, 0.9, side * 0.79, 0.054, 1.56, 0.052);
      branch(g, frame, [i * 0.59, 1.66, side * 0.82], [i * 0.59, 2.22, 0], 0.036);
    }
    box(g, frame, 0, 1.65, side * 0.8, 2.5, 0.08, 0.08);
    box(g, frame, 0, 0.82, side * 0.8, 2.48, 0.055, 0.06);
    for (let j = -1; j <= 1; j++) box(g, frame, side * 1.2, 0.89, j * 0.75, 0.052, 1.5, 0.055);
  }
  box(g, '#859f85', 0.13, 0.66, 0.825, 0.57, 1.14, 0.045);
  box(g, '#a4bb9b', 0.13, 0.75, 0.862, 0.44, 0.86, 0.044);
  box(g, frame, 0, 2.22, 0, 2.53, 0.083, 0.083);
  ball(g, '#b79155', 0.32, 0.64, 0.91, 0.032, 0.032, 0.032);
  for (let i = 0; i < 2; i++) plant(g, -1.0 + i * 0.34, 0.2, 0.96, 0.55 + i * 0.14);
}
function bridge(p, x, z, s) {
  const g = group(p, x, 0, z);
  g.scale.setScalar(s);
  g.rotation.y = -0.34;
  const h = (i) => 0.34 + 0.26 * Math.sin((i / 8) * Math.PI);
  for (let i = 0; i <= 8; i++) {
    const dx = (i - 4) * 0.22;
    box(
      g,
      i % 2 ? '#b3875e' : '#c3996c',
      dx,
      h(i),
      0,
      0.208,
      0.113,
      0.78,
      0,
      0,
      Math.cos((i / 8) * Math.PI) * 0.32,
    );
    if (i % 2 === 0)
      for (const side of [-1, 1]) {
        branch(g, '#8f6c4f', [dx, h(i), side * 0.39], [dx, h(i) + 0.45, side * 0.39], 0.052);
        if (i < 8)
          branch(
            g,
            '#ae855f',
            [dx, h(i) + 0.43, side * 0.39],
            [dx + 0.44, h(i + 2) + 0.43, side * 0.39],
            0.046,
          );
      }
  }
}
function pool(p, x, z, s) {
  ball(p, '#9caa7e', x, 0.055, z, s * 1.72, 0.16, s * 0.97);
  ball(p, '#78aaa0', x, 0.125, z, s * 1.58, 0.14, s * 0.85);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4;
    ball(p, '#88aa77', x + Math.cos(a) * s, 0.251, z + Math.sin(a) * s * 0.53, 0.15, 0.026, 0.12);
  }
  bridge(p, x - 0.13, z + 0.02, s * 0.85);
}
function fence(p, x, z, count, angle = 0) {
  const g = group(p, x, 0, z);
  g.rotation.y = angle;
  for (let i = 0; i < count; i++) {
    box(g, '#b49970', i * 0.43, 0.39, 0, 0.11, 0.79, 0.11);
    shape(g, 'cone', '#b7a17e', i * 0.43, 0.81, 0, 0.098, 0.13, 0.098, 0, 0.79);
  }
  for (const h of [0.29, 0.58])
    box(g, '#c4ac86', (count - 1) * 0.215, h, 0, (count - 1) * 0.43, 0.074, 0.076);
}
function shed(p) {
  const g = group(p, 0, 0.02, -0.65);
  box(g, '#bd9a74', 0, 1, 0, 3.4, 2, 1.8);
  for (let i = -6; i <= 6; i++) box(g, '#aa8662', i * 0.25, 1, 0.91, 0.025, 1.97, 0.03);
  for (const side of [-1, 1]) {
    box(g, '#997457', 0, 2.3, side * 0.49, 3.82, 0.18, 1.36, side * 0.53);
    for (let i = 0; i < 14; i++)
      box(
        g,
        i % 2 ? '#ac8062' : '#b78968',
        -1.77 + i * 0.27,
        2.37,
        side * 0.49,
        0.25,
        0.11,
        1.34,
        side * 0.53,
      );
  }
  box(g, '#738673', -0.68, 0.73, 0.94, 0.82, 1.46, 0.1);
  windowBox(g, 0.63, 1.17, 0.93);
  for (let i = 0; i < 4; i++) plant(g, -1.32 + i * 0.82, 0, 1.4, 0.72);
  const bench = group(g, 1.93, 0, 0.68);
  box(bench, '#bb9068', 0, 0.68, 0, 1.06, 0.11, 0.58);
  for (const x of [-0.4, 0.4])
    for (const z of [-0.2, 0.2]) box(bench, '#926b4c', x, 0.33, z, 0.1, 0.66, 0.1);
  plant(bench, 0, 0.74, 0, 0.6);
}
export function buildScenery(root, place) {
  const r = seed(281),
    s = group(root),
    land = '#9aa46e';
  // Flattened, softly bevelled clay plinth with visible layers of soil and turf.
  for (const [y, width, height, depth, c] of [
    [-0.48, 6.23, 0.58, 3.35, '#aa8460'],
    [-0.28, 6.34, 0.47, 3.46, '#b79770'],
    [-0.14, 6.39, 0.38, 3.52, land],
  ]) {
    ball(s, c, 0, y, 0, width, height, depth);
  }
  for (let i = 0; i < 80; i++) {
    const a = r() * 6.28,
      rx = 5.9 + r() * 0.33,
      rz = 3.11 + r() * 0.2;
    ball(
      s,
      i % 3 ? '#a5a875' : '#82935f',
      Math.cos(a) * rx,
      -0.1,
      Math.sin(a) * rz,
      0.18 + r() * 0.21,
      0.13 + r() * 0.08,
      0.2,
    );
  }
  const path = new T.CatmullRomCurve3([
    new T.Vector3(-0.8, 0.2, -0.1),
    new T.Vector3(-0.94, 0.2, 1.08),
    new T.Vector3(-0.38, 0.2, 1.91),
    new T.Vector3(1.24, 0.13, 2.6),
    new T.Vector3(1.91, 0.01, 3.12),
  ]);
  for (let i = 0; i < 23; i++) {
    const v = path.getPoint(i / 22);
    ball(
      s,
      i % 3 ? '#d4be95' : '#cfb58c',
      v.x,
      v.y,
      v.z,
      0.47,
      0.073,
      0.24,
      0,
      Math.sin(i * 0.33) * 0.48,
    );
  }
  if (place === 'garden') {
    cottage(s, -1.23, -0.5, 1.06);
    greenhouse(s, 2.05, -1.47, 0.93);
    pool(s, 2.84, 0.96, 0.91);
    tree(s, -3.24, -1.18, 1.03, r);
    tree(s, 4.26, -0.88, 0.8, r);
  } else if (place === 'greenhouse') {
    greenhouse(s, 0.0, -0.56, 1.59);
    greenhouse(s, 3.18, -0.98, 0.82);
    tree(s, -3.76, -0.7, 0.93, r);
    for (let i = 0; i < 5; i++)
      shape(s, 'pot', '#be8264', -2.3 + i * 0.95, 0.25, 1.64, 0.26, 0.38, 0.26);
  } else if (place === 'orchard') {
    tree(s, -2.32, -0.75, 1.11, r, true);
    tree(s, 0.36, -1.86, 0.98, r, true);
    tree(s, 3.2, -0.48, 1.13, r, true);
    box(s, '#a68363', 1.24, 0.55, 0.77, 1.55, 0.13, 0.56);
    for (const x of [0.63, 1.84]) box(s, '#886c52', x, 0.31, 0.77, 0.16, 0.55, 0.44);
    box(s, '#a0604b', 1.38, 0.67, 0.78, 0.52, 0.08, 0.34, 0, -0.2);
  } else if (place === 'pond') {
    pool(s, 0.55, 0.02, 1.83);
    tree(s, -3.04, -1.3, 1.12, r);
    greenhouse(s, 2.91, -1.57, 0.71);
    const stand = group(s, -2.18, 0.2, 1.28);
    for (let i = 0; i < 3; i++)
      branch(
        stand,
        '#96754e',
        [0, 1.1, 0],
        [0.32 * Math.cos(i * 2.1), 0, 0.32 * Math.sin(i * 2.1)],
        0.045,
      );
    branch(stand, '#b09761', [-0.28, 1.02, -0.14], [0.41, 1.4, 0.23], 0.115);
  } else {
    shed(s);
    tree(s, -3.2, -1.29, 1.04, r);
    fir(s, 3.49, -0.99, 1.28, '#73865c');
  }
  fir(s, -4.6, -0.42, 0.86, '#83916b');
  fir(s, 0.2, -2.58, 1.3, '#7e936c');
  fir(s, 4.75, -0.25, 0.78, '#91a376');
  fence(s, -4.4, 0.69, 5, -0.17);
  fence(s, 2.5, -2.08, 5, -0.18);
  // Small edge stones, grass blades and a path lantern anchor the set to the turf.
  for (let i = 0; i < 44; i++) {
    const a = i * 2.3999,
      x = Math.cos(a) * (3.0 + r() * 2.7),
      z = Math.sin(a) * (1.7 + r() * 1.18);
    for (let j = 0; j < 3; j++)
      ball(
        s,
        ['#91a169', '#99a878', '#859b66'][j],
        x + j * 0.07,
        0.17,
        z,
        0.043,
        0.12 + r() * 0.09,
        0.032,
        0,
        a,
        (j - 1) * 0.4,
      );
    if (i % 4 === 0) ball(s, '#ada58d', x + 0.21, 0.12, z + 0.04, 0.16, 0.088, 0.11);
  }
  for (const [x, z] of [
    [0.34, 1.5],
    [-2.57, 0.57],
  ]) {
    branch(s, '#736344', [x, 0.12, z], [x, 0.98, z], 0.043);
    box(s, '#7b6748', x, 0.9, z, 0.24, 0.05, 0.22);
    box(s, '#e4bc75', x, 1.04, z, 0.17, 0.23, 0.15);
    for (const side of [-1, 1])
      branch(
        s,
        '#7c694a',
        [x + side * 0.086, 0.92, z + 0.085],
        [x + side * 0.086, 1.17, z + 0.085],
        0.014,
      );
    shape(s, 'cone', '#667256', x, 1.22, z, 0.19, 0.19, 0.19, 0, Math.PI / 4);
  }
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    const x = Math.cos(a) * 4.63,
      z = Math.sin(a) * 2.38;
    for (let k = 0; k < 7; k++) {
      const dx = (r() - 0.5) * 0.8,
        dz = (r() - 0.5) * 0.57;
      flower(s, x + dx, 0.08, z + dz, 0.43 + r() * 0.7, petals[i % 5], r() * 6.28);
    }
    for (let j = 0; j < 6; j++)
      ball(
        s,
        leaves[(j + i) % 5],
        x + (r() - 0.5) * 0.85,
        0.16,
        z + (r() - 0.5) * 0.62,
        0.13,
        0.16 + r() * 0.23,
        0.097,
        0,
        r() * 5,
        (r() - 0.5) * 0.6,
      );
  }
  for (let i = 0; i < 12; i++) {
    const x = -2.64 + r() * 0.98,
      z = 1 + r() * 0.53,
      h = 0.14 + r() * 0.19;
    shape(s, 'rod', '#e7d2aa', x, 0.15 + h / 2, z, 0.037, h, 0.037);
    ball(s, '#bf7558', x, 0.17 + h, z, 0.12, 0.072, 0.12);
  }
  batch(s);
}
