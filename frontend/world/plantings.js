import { T, group, plant, batch, ball, branch, shape, flower } from './clay.js';

const gold = new T.MeshBasicMaterial({ color: '#ffdb75' });
const colors = ['#ecae50', '#e28664', '#f4e3ac', '#c698ad'];
function sapling(parent, i) {
  ball(parent, '#95734e', 0, 0.056, 0, 0.25, 0.078, 0.22);
  branch(parent, '#7b583b', [0, 0.05, 0], [0.022, 0.61, 0], 0.052);
  for (const s of [-1, 1]) {
    branch(parent, '#7b583b', [0, 0.24, 0], [0.15 * s, 0.53, 0], 0.028);
    ball(parent, s < 0 ? '#64884c' : '#91a953', s * 0.103, 0.55, 0.02, 0.14, 0.204, 0.184);
    ball(parent, colors[i % 4], s * 0.105, 0.55, 0.18, 0.063, 0.071, 0.061);
  }
  ball(parent, '#759650', 0, 0.73, 0, 0.186, 0.207, 0.175);
  ball(parent, '#9cb453', 0.07, 0.944, 0.01, 0.103, 0.056, 0.06, 0, 0, 0.52);
}
function discard(root) {
  root.traverse((node) => {
    if (node.isInstancedMesh) node.dispose();
  });
  root.removeFromParent();
}

// Use the same IDs as the document and memory panels. Shared clay materials stay cached.
export function plantings(scene, desk, host, pick, targets) {
  let plots = [],
    key = '',
    matches = new Set(),
    bouquet,
    flight;
  const destination = new T.Vector3(-1.14, 1.285, -0.28);
  function passages(ids, count, time) {
    matches = new Set(ids);
    if (bouquet) discard(bouquet);
    bouquet = group(desk);
    bouquet.position.copy(destination);
    flight = null;
    const source = plots.find((plot) => matches.has(plot.id));
    if (count && source) {
      const from = desk.worldToLocal(source.root.position.clone());
      from.y += 0.9;
      const middle = from.clone().lerp(destination, 0.5);
      middle.y = 3.1;
      flight = { start: time, curve: new T.QuadraticBezierCurve3(from, middle, destination) };
    }
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = 0.055 * Math.sqrt(i);
      flower(
        bouquet,
        r * Math.cos(a),
        0,
        r * Math.sin(a),
        1.03 + 0.13 * (i % 3),
        colors[i % 4],
        a * 0.23,
      );
    }
    if (count) batch(bouquet);
    host.dataset.passages = count;
    for (const { ring, id } of plots) ring.visible = matches.has(id);
  }
  function sync(docs, facts, time, grow) {
    const signature = JSON.stringify([
      docs.map((d) => d.id),
      facts.map((f) => [f.id, f.text || f.value]),
    ]);
    if (key === signature) return false;
    key = signature;
    const existing = new Map(plots.map((p) => [p.id, p.label]));
    for (const { root } of plots) {
      targets.delete(root);
      discard(root);
    }
    plots = [];
    function add(item, i, isTree) {
      const row = Math.floor(i / 6),
        col = i % 6;
      const x = isTree ? -4.29 - col * 0.52 : 3.52 + col * 0.46;
      const z = isTree ? 3.81 + row * 0.54 : -0.95 + row * 0.53;
      const root = group(scene, x, 0.045, z);
      if (isTree) sapling(root, i);
      else {
        plant(root, 0, 0, 0, 0.61, ['#568c59', '#7c9352', '#668773'][i % 3]);
        flower(root, 0, 0.37, 0, 0.74, colors[i % 4]);
      }
      batch(root);
      const ring = shape(root, 'ring', '#ffda73', 0, 0.08, 0, 0.26, 0.259, 0.11, Math.PI * 0.5);
      ring.material = gold;
      ring.visible = matches.has(item.id);
      const label = isTree ? item.text || item.value : item.filename;
      pick(root, isTree ? 'fact' : 'doc', label, item);
      const fresh = grow && existing.get(item.id) !== label;
      plots.push({ root, id: item.id, label, ring, born: fresh ? time : -1 });
    }
    docs.forEach((d, i) => add(d, i, false));
    facts.forEach((f, i) => add(f, i, true));
    host.dataset.plants = docs.length;
    host.dataset.trees = facts.length;
    return true;
  }
  function update(time, snap) {
    if (flight) {
      const progress = snap ? 1 : Math.min(1, (time - flight.start) / 1.16);
      flight.curve.getPoint(progress, bouquet.position);
      if (progress === 1) flight = null;
    }
    let highlighted = 0;
    for (const plot of plots) {
      const { root, ring, born } = plot;
      if (snap) plot.born = -1;
      const age = snap ? 1 : Math.min(1, (time - born) * 1.65);
      root.scale.y = 0.12 + 0.88 * (1 - (1 - age) ** 3);
      if (ring.visible) {
        highlighted++;
        const pulse = 0.27 + 0.026 * Math.sin(time * 4);
        ring.scale.set(pulse, pulse, 0.12);
        root.scale.y += 0.16;
      }
    }
    if (host.dataset.highlighted !== String(highlighted)) host.dataset.highlighted = highlighted;
  }
  return { passages, sync, update };
}
