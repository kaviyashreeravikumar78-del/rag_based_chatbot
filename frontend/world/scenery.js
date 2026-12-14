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
    const radius = 1.44 - h * 1.11;
    const dot = ball(
      g,
      i % 3 ? '#e5bb91' : '#f4d2a8',
      Math.cos(a) * radius,
      2.104 + h * 1.11,
      Math.sin(a) * radius,
      0.082 + (i % 3) * 0.034,
      0.058,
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

// A continuous strip follows the curve, so the path stays smooth at any zoom.
function trail(parent, points, width, rng) {
  const curve = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0.025, z)));
  const vertices = [],
    indices = [];
  for (let i = 0; i <= 60; i++) {
    const p = curve.getPoint(i / 60),
      tangent = curve.getTangent(i / 60);
    const w = width * (1 + 0.056 * Math.sin(i * 0.34));
    for (const side of [-1, 1])
      vertices.push(p.x + side * tangent.z * w, 0.026, p.z - side * tangent.x * w);
    const j = i * 2;
    if (i) indices.push(j - 2, j - 1, j, j - 1, j + 1, j);
    if (i % 3 === 1) {
      const side = rng() > 0.5 ? 1 : -1;
      ball(
        parent,
        '#bfa47c',
        p.x + side * tangent.z * w,
        0.036,
        p.z - side * tangent.x * w,
        0.046 + rng() * 0.047,
        0.028,
        0.053,
      );
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshStandardMaterial({ color: '#e6c99a', side: T.DoubleSide }),
  );
  geometry.computeVertexNormals();
  mesh.receiveShadow = true;
  parent.add(mesh);
}

function lamp(parent, x, z) {
  branch(parent, '#6b5039', [x, 0.01, z], [x, 1.1, z], 0.045);
  box(parent, '#6d5140', x, 0.94, z, 0.25, 0.06, 0.25);
  box(parent, '#ffe5a1', x, 1.09, z, 0.184, 0.28, 0.18);
  for (const side of [-1, 1])
    box(parent, '#71523f', x + side * 0.098, 1.09, z + 0.093, 0.026, 0.28, 0.026);
  shape(parent, 'cone', '#52604a', x, 1.29, z, 0.228, 0.198, 0.228, 0, 0.785);
  ball(parent, '#986942', x, 1.41, z, 0.038, 0.055, 0.038);
}

export function buildScenery(root) {
  const r = seed(703),
    land = group(root),
    beds = group(root),
    canopy = group(root);
  const objects = {};
  function landmark(name, build) {
    const part = group(root);
    build(part);
    batch(part);
    objects[name] = part;
  }
  box(land, '#a9b676', 0, -0.12, 0, 56, 0.24, 48);
  // Low interlocking hummocks break up the lawn at the treeline.
  for (let i = 0; i < 56; i++) {
    const x = r() * 36 - 18,
      z = -5.6 - r() * 9;
    ball(land, leaves[i % 5], x, 0.01, z, 1.24 + r() * 2.53, 0.68 + r() * 1.55, 1.06 + r() * 1.86);
    if (i % 2 === 0) fir(land, x, z, 0.86 + r() * 1.34, leaves[(i + 2) % 5]);
  }
  for (const [x, z, size] of [
    [-7, -2, 1.2],
    [-6.1, -4, 1.38],
    [-2.25, -5, 0.92],
    [0.25, -5.9, 0.98],
    [6.38, -3.8, 1.37],
    [7.4, -1.2, 1.04],
    [-8, 2, 1.11],
    [8.15, 3.4, 0.96],
    [-7.5, 7.48, 0.95],
    [8.35, 7, 1.1],
    [-4.6, 8.8, 0.92],
    [4.8, 9.05, 0.9],
  ]) {
    tree(canopy, x, z, size, r);
  }
  for (let i = 0; i < 15; i++)
    fir(land, -10 + i * 1.48, -5.6 - r() * 1.9, 0.65 + r() * 0.9, leaves[i % 4]);
  for (const sign of [-1, 1])
    for (let i = 0; i < 14; i++) {
      const x = sign * (7.53 + r() * 3.6),
        z = i - 5;
      ball(land, leaves[i % 5], x, 0, z, 1.35, 0.59 + r() * 0.6, 1.25);
      fir(land, x, z, 1 + r() * 0.65, leaves[i % 4]);
    }
  for (const [points, width] of [
    [
      [
        [0.5, 24],
        [1, 19],
        [-0.5, 16],
        [0.28, 12],
        [-0.42, 10],
        [0.03, 7.1],
        [-1.41, 5.29],
        [-1.98, 3.47],
        [-1.61, 1.26],
        [-0.64, -0.26],
        [0.13, -2.67],
        [-0.62, -6.2],
      ],
      0.66,
    ],
    [
      [
        [-4.17, -1.18],
        [-3.73, 0.07],
        [-2.41, 0.51],
        [-1.32, 0.53],
        [0.58, 0.05],
        [2.04, -0.35],
        [3.47, -1.41],
      ],
      0.52,
    ],
    [
      [
        [0.53, 0.08],
        [1.54, 1.29],
        [2.45, 2.12],
        [3.52, 2.44],
        [5.7, 2.58],
        [8.14, 2.2],
      ],
      0.46,
    ],
    [
      [
        [-5.25, 5.87],
        [-4.1, 4.95],
        [-3, 4.29],
        [-1.47, 4.7],
        [0.68, 5.23],
        [2.65, 5.1],
        [4.94, 4.13],
      ],
      0.4,
    ],
  ])
    trail(root, points, width, r);
  ball(land, '#c5a777', 0, 0.035, 2.51, 2.14, 0.045, 1.6);
  ball(land, '#e4c89e', 0, 0.052, 2.51, 2.03, 0.045, 1.5);
  for (let i = 0; i < 24; i++) {
    const a = (2 * Math.PI * i) / 24;
    ball(
      land,
      i % 2 ? '#c9b491' : '#d7bf9b',
      2.02 * Math.cos(a),
      0.096,
      2.51 + 1.45 * Math.sin(a),
      0.235,
      0.07,
      0.153,
      0,
      -a,
    );
  }
  landmark('shed', (p) => {
    cottage(p, -4.36, -2.26, 1.11);
    cottage(p, -1.34, -4.28, 0.65);
  });
  landmark('greenhouse', (p) => greenhouse(p, 3.84, -2.89, 1.55));
  landmark('orchard', (p) => {
    tree(p, -5.8, 2.42, 0.95, r, true);
    tree(p, -4.37, 2.39, 0.68, r, true);
    tree(p, -6.88, 3.42, 0.79, r, true);
  });
  landmark('pond', (p) => pool(p, 4.79, 2.51, 1.5));
  fence(land, -6.5, -0.19, 6, -0.1);
  fence(land, 5.92, -1.49, 6, 0.18);
  fence(land, -7.5, 5.19, 7, 0.15);
  fence(land, 1.6, -4.36, 7, 0.08);
  for (const [x, z] of [
    [-3.17, -0.78],
    [2.45, -1.27],
    [-2.68, 3.98],
    [2.55, 2.85],
    [6.54, 3.26],
    [0.76, -3.01],
  ])
    lamp(land, x, z);
  const bench = group(land, -1.75, 0.01, -2.25);
  bench.rotation.y = 0.25;
  for (const side of [-1, 1]) {
    box(bench, '#80533d', side * 0.62, 0.265, 0, 0.135, 0.53, 0.43);
    box(bench, '#855f46', side * 0.62, 0.68, -0.22, 0.08, 0.73, 0.09);
  }
  for (let i = 0; i < 3; i++) box(bench, '#b98053', 0, 0.53, (i - 1) * 0.17, 1.6, 0.08, 0.15);
  for (const y of [0.78, 0.98]) box(bench, '#c38b5e', 0, y, -0.23, 1.61, 0.155, 0.09);
  // Clustered plantings leave clear sight lines to each door and to the desk.
  const patches = [
    [-6.47, -0.2],
    [-5.36, -0.56],
    [-3.23, -1.39],
    [-2.57, -0.97],
    [-1.97, -3.62],
    [0.98, -2.75],
    [1.76, -1.84],
    [6.62, -1.66],
    [6.49, -0.63],
    [6.68, 0.03],
    [-6.82, 1.25],
    [-3.11, 1.71],
    [-3.26, 2.64],
    [-7.05, 5.19],
    [-5.85, 5.44],
    [-4.49, 5.77],
    [-3.52, 5.89],
    [-2.6, 6.66],
    [-1.88, 7.4],
    [0.48, 4.73],
    [1.31, 4.15],
    [2.04, 3.77],
    [3.2, 3.85],
    [5.77, 4.14],
    [6.64, 4.11],
    [7.07, 4.8],
    [2.57, 0.47],
    [4.31, 0.67],
    [5.62, 0.81],
    [1.75, 6.6],
    [3.54, 6.02],
    [4.4, 6.58],
    [5.73, 6.49],
    [0.23, -4.24],
  ];
  for (let i = 0; i < patches.length; i++) {
    const [x, z] = patches[i],
      s = z > 5.8 ? 1.4 : 1;
    ball(land, '#889b5b', x, 0.036, z, 0.72 * s, 0.19 * s, 0.49 * s);
    for (let j = 0; j < 15; j++) {
      const a = j * 2.4;
      ball(
        land,
        leaves[j % 5],
        x + Math.cos(a) * 0.53 * s,
        0.22 * s,
        z + Math.sin(a) * 0.34 * s,
        0.133 * s,
        (0.13 + r() * 0.23) * s,
        0.109 * s,
        0,
        a,
        0.42,
      );
    }
    for (let j = 0; j < 6; j++)
      flower(
        beds,
        x + (r() - 0.5) * 0.94 * s,
        0.16 * s,
        z + (r() - 0.5) * 0.63 * s,
        (0.58 + r() * 0.74) * s,
        petals[(i + Math.floor(j / 4)) % 5],
        r() - 0.5,
      );
  }
  for (let i = 0; i < 255; i++) {
    const x = r() * 19 - 9.5,
      z = r() * 13 - 5;
    if (Math.abs(x) < 2.2 || Math.abs(z) < 0.72 || Math.hypot(x - 4.7, z - 2.5) < 2.5) continue;
    for (let j = -1; j <= 1; j++)
      ball(
        land,
        leaves[(i + 5 + j) % 5],
        x + j * 0.051,
        0.071,
        z,
        0.026,
        0.078 + r() * 0.09,
        0.029,
        0,
        0,
        -j * 0.45,
      );
  }
  for (let i = 0; i < 32; i++) {
    const a = i * 0.19635;
    ball(
      land,
      ['#99947a', '#b7af8e', '#c9b995'][i % 3],
      4.79 + Math.cos(a) * 2.38,
      0.135,
      2.51 + Math.sin(a) * 1.31,
      0.126 + r() * 0.129,
      0.112 + r() * 0.076,
      0.126,
    );
  }
  for (const [x, z] of [
    [-3.37, 0.99],
    [-2.61, 3.56],
    [1.76, -0.81],
    [6.31, 0.14],
  ]) {
    for (let k = 0; k < 3; k++) {
      const sub = group(land, x + 0.186 * k, 0.025, z + r() * 0.23);
      sub.scale.setScalar(0.64 + r() * 0.55);
      shape(sub, 'rod', '#f5dfbb', 0, 0.13, 0, 0.071, 0.26, 0.071);
      ball(sub, '#cc6948', 0, 0.28, 0, 0.168, 0.128, 0.168);
      for (let j = 0; j < 4; j++)
        ball(
          sub,
          '#ffedc9',
          Math.cos(j * 1.57) * 0.107,
          0.376,
          Math.sin(j * 1.57) * 0.107,
          0.025,
          0.019,
          0.025,
        );
    }
  }
  for (const sign of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const z = 9.5 + j * 2.1,
        x = sign * (3 + r() * 2.4);
      ball(land, leaves[j % 5], x, 0.04, z, 1.7, 0.29, 1.55);
      if (j % 2 === 1) tree(canopy, x, z, 1 + r() * 0.51, r, true);
      else fir(land, x, z, 0.93 + r() * 0.6, leaves[j % 5]);
      for (let k = 0; k < 6; k++)
        flower(beds, x - sign * (1.28 + r() * 0.72), 0.11, z + r() * 1.4, 1 + r(), petals[j % 5]);
    }
    fence(land, sign * 1.85, 8.45, 8, -1.51);
  }
  batch(land);
  batch(beds);
  batch(canopy);
  return { objects, beds, canopy };
}
