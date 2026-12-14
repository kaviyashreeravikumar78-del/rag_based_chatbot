import { T, group, ball, shape, box, branch, batch, plant } from './clay.js';

export function workstation(parent) {
  const desk = group(parent, 0, 0.035, 2.35);
  desk.rotation.y = -0.22;
  const wood = group(desk);
  const walnut = '#875238',
    oak = '#bb8054',
    brass = '#c9904f',
    ink = '#384e43';
  for (const side of [-1, 1]) {
    for (const edge of [-1, 1]) {
      branch(wood, walnut, [side * 1.22, 0, edge * 0.47], [side * 1.12, 0.93, edge * 0.42], 0.078);
    }
    box(wood, walnut, side * 1.15, 0.36, 0, 0.085, 0.11, 0.94);
    box(wood, walnut, 0, 0.8, side * 0.47, 2.53, 0.16, 0.1);
    for (const x of [-1.09, 1.09]) ball(wood, brass, x, 0.79, side * 0.529, 0.036, 0.036, 0.018);
  }
  for (let i = 0; i < 5; i++) {
    const z = (i - 2) * 0.246;
    box(wood, i % 2 ? '#c28b5e' : '#cb9567', 0, 0.952, z, 2.89, 0.13, 0.236);
    for (const x of [-1.445, 1.445]) ball(wood, oak, x, 0.952, z, 0.048, 0.065, 0.118);
    box(wood, oak, 0, 1.021, z + 0.054, 2.76, 0.003, 0.009);
  }
  const chair = group(wood, 0.17, 0, 0.94);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1])
      branch(chair, walnut, [side * 0.33, 0, end * 0.32], [side * 0.27, 0.54, end * 0.26], 0.043);
    branch(chair, oak, [side * 0.29, 0.48, 0.28], [side * 0.31, 1.12, 0.38], 0.052);
  }
  box(chair, oak, 0, 0.52, 0, 0.77, 0.1, 0.68);
  ball(chair, '#a6b08a', 0, 0.59, 0, 0.37, 0.077, 0.34);
  for (const y of [0.92, 1.1]) box(chair, oak, 0, y, 0.35, 0.71, 0.105, 0.07);
  plant(wood, -1.14, 1.024, -0.28, 0.56);
  const mug = group(wood, 0.86, 1.035, 0.19);
  shape(mug, 'rod', '#fff0cc', 0, 0.13, 0, 0.126, 0.25, 0.126);
  shape(mug, 'rod', '#6a432e', 0, 0.257, 0, 0.104, 0.007, 0.104);
  shape(mug, 'ring', '#ffedcb', 0.137, 0.14, 0, 0.075, 0.077, 0.075);
  shape(mug, 'rod', '#c47755', 0, 0.07, 0, 0.127, 0.037, 0.127);
  const lamp = group(wood, 1.16, 1.026, -0.38);
  shape(lamp, 'rod', ink, 0, 0.038, 0, 0.17, 0.077, 0.17);
  branch(lamp, brass, [0, 0.065, 0], [0.09, 0.61, 0], 0.031);
  branch(lamp, brass, [0.09, 0.61, 0], [-0.18, 0.93, 0], 0.031);
  ball(lamp, ink, 0.09, 0.61, 0, 0.062, 0.062, 0.062);
  shape(lamp, 'pot', ink, -0.24, 0.874, 0, 0.219, 0.209, 0.219, 0, 0, 2.66);
  ball(lamp, '#ffe8a5', -0.29, 0.795, 0, 0.122, 0.1, 0.119);
  const can = group(wood, -1.52, 0.04, 0.42);
  shape(can, 'rod', '#678f83', 0, 0.235, 0, 0.225, 0.42, 0.225);
  shape(can, 'ring', '#56776c', -0.212, 0.28, 0, 0.19, 0.187, 0.16);
  branch(can, '#678f83', [0.11, 0.09, 0], [0.52, 0.49, 0], 0.06);
  shape(can, 'pot', '#bba36d', 0.52, 0.5, 0, 0.104, 0.105, 0.1, 0, 0, -0.78);
  batch(wood);

  const notebook = group(desk, -0.94, 1.058, 0.23);
  notebook.rotation.y = 0.29;
  box(notebook, '#954f39', 0, 0, 0, 0.5, 0.07, 0.61);
  box(notebook, '#ffedc9', 0, 0.034, 0, 0.47, 0.035, 0.584);
  box(notebook, '#b46647', 0, 0.059, 0, 0.505, 0.023, 0.61);
  box(notebook, '#733f30', -0.187, 0.076, 0, 0.045, 0.01, 0.61);
  box(notebook, '#f1d198', 0.042, 0.077, -0.068, 0.257, 0.01, 0.164);
  for (let i = 0; i < 3; i++)
    box(notebook, walnut, 0.042, 0.084, -0.111 + i * 0.043, 0.164, 0.004, 0.011);
  branch(notebook, '#e1b349', [0.299, 0.024, -0.25], [0.317, 0.024, 0.26], 0.021);
  batch(notebook);

  const laptop = group(desk, 0, 1.04, -0.037);
  const base = group(laptop);
  box(base, '#41534e', 0, 0.015, 0, 1.15, 0.047, 0.72);
  box(base, '#9eafa5', 0, 0.05, 0, 1.142, 0.037, 0.718);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 11; i++)
      box(base, ink, (i - 5) * 0.092, 0.076, j * 0.077 - 0.212, 0.082, 0.017, 0.059);
  box(base, '#778f86', 0, 0.072, 0.221, 0.32, 0.012, 0.164);
  batch(base);
  const hinge = group(laptop, 0, 0.078, -0.32);
  box(hinge, '#344a44', 0, 0.396, 0, 1.15, 0.806, 0.055);
  const screen = box(hinge, '#a1ccaf', 0, 0.39, 0.032, 1.052, 0.693, 0.015);
  screen.material = new T.MeshStandardMaterial({
    color: '#92b9a4',
    emissive: '#fae5b3',
    emissiveIntensity: 0.25,
  });
  ball(hinge, '#394f40', 0, 0.761, 0.032, 0.018, 0.018, 0.012);
  branch(hinge, '#41644c', [0, 0.217, 0.054], [0, 0.454, 0.054], 0.016);
  ball(hinge, '#3c634a', -0.095, 0.417, 0.054, 0.125, 0.056, 0.015, 0, 0, -0.53);
  ball(hinge, '#507952', 0.1, 0.526, 0.054, 0.14, 0.063, 0.017, 0, 0, 0.54);
  const glow = new T.PointLight('#ffe6a8', 0, 2.7);
  glow.position.set(0, 0.66, 0.41);
  laptop.add(glow);
  return {
    laptop,
    notebook,
    desk,
    update(open, hover) {
      hinge.rotation.x = 0.41 - open * 0.63;
      screen.material.emissiveIntensity = 0.2 + open * 0.57 + (hover ? 0.24 : 0);
      glow.intensity = open * 0.83 + (hover ? 0.44 : 0);
    },
  };
}
