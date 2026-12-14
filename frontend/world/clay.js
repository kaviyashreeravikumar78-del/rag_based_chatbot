import * as T from '../vendor/three.module.min.js';

export { T };
export const group = (parent, x = 0, y = 0, z = 0) => {
  const node = new T.Group();
  node.position.set(x, y, z);
  parent.add(node);
  return node;
};
const materials = new Map();
const geometries = {
  small: new T.SphereGeometry(1, 9, 6),
  ball: new T.SphereGeometry(1, 14, 9),
  box: new T.BoxGeometry(1, 1, 1, 2, 2, 2),
  pot: new T.CylinderGeometry(1, 0.72, 1, 18),
  rod: new T.CylinderGeometry(1, 1, 1, 14),
  cone: new T.ConeGeometry(1, 1, 20),
  ring: new T.TorusGeometry(1, 0.13, 8, 28),
};
function mat(color) {
  if (!materials.has(color)) {
    const clay = new T.MeshStandardMaterial({ color, roughness: 0.96 });
    // Coordinate noise gives the miniature a fine matte grain without texture files.
    clay.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying vec3 claySurface;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nclaySurface=position;',
        );
      shader.fragmentShader =
        'varying vec3 claySurface;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat grain=fract(sin(dot(floor(claySurface*185.0),vec3(48.2,31.7,79.1)))*1254.125); diffuseColor.rgb *= 0.962 + grain*0.065;',
        );
    };
    materials.set(color, clay);
  }
  return materials.get(color);
}
export function shape(parent, type, color, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) {
  if (type === 'ball' && Math.max(sx, sy, sz) < 0.22) type = 'small';
  const mesh = new T.Mesh(geometries[type], mat(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
const glazing = new T.MeshStandardMaterial({
  color: '#a2c8b9',
  opacity: 0.35,
  transparent: true,
  depthWrite: false,
  roughness: 0.35,
});
export function glaze(mesh) {
  mesh.material = glazing;
  mesh.castShadow = false;
}
export const ball = (p, c, x, y, z, w, h, d, ...r) => shape(p, 'ball', c, x, y, z, w, h, d, ...r);
export const box = (p, c, x, y, z, w, h, d, ...r) => shape(p, 'box', c, x, y, z, w, h, d, ...r);
export function branch(parent, color, a, b, r) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b),
    delta = end.clone().sub(start);
  const mid = start.add(end).multiplyScalar(0.5);
  const mesh = shape(parent, 'rod', color, mid.x, mid.y, mid.z, r, delta.length(), r);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
  return mesh;
}
export function seed(value) {
  let n = value;
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
// Bake scenery into instanced groups so hundreds of petals cost just a few draw calls.
export function batch(root) {
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert(),
    groups = new Map();
  root.traverse((m) => {
    if (!m.isMesh) return;
    const key = m.geometry.uuid + '-' + m.material.transparent;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  });
  const baked = [];
  for (const items of groups.values()) {
    const clear = items[0].material.transparent;
    const inst = new T.InstancedMesh(items[0].geometry, clear ? glazing : mat('#ffffff'), items.length);
    items.forEach((m, i) => {
      inst.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inverse, m.matrixWorld));
      if (!clear) inst.setColorAt(i, m.material.color);
    });
    inst.castShadow = !clear;
    inst.receiveShadow = true;
    baked.push(inst);
  }
  root.clear();
  root.add(...baked);
}
export function flower(p, x, y, z, size, color, angle = 0) {
  const f = group(p, x, y, z);
  f.scale.setScalar(size);
  f.rotation.y = angle;
  branch(f, '#4c7244', [0, 0, 0], [0.04, 0.53, 0], 0.022);
  ball(f, '#658440', -0.1, 0.2, 0, 0.13, 0.045, 0.06, 0, 0, -0.58);
  ball(f, '#7c9957', 0.1, 0.29, 0, 0.12, 0.04, 0.06, 0, 0, 0.56);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5;
    ball(
      f,
      color,
      0.04 + Math.sin(a) * 0.1,
      0.55 + Math.cos(a) * 0.072,
      Math.cos(a) * 0.07,
      0.071,
      0.078,
      0.056,
      0,
      0,
      -a,
    );
  }
  ball(f, '#dfa445', 0.04, 0.55, 0.052, 0.06, 0.062, 0.06);
}
export function plant(p, x, y, z, size, color = '#749553') {
  const g = group(p, x, y, z);
  g.scale.setScalar(size);
  shape(g, 'pot', '#bb7154', 0, 0.22, 0, 0.3, 0.42, 0.3);
  shape(g, 'rod', '#d48b66', 0, 0.42, 0, 0.33, 0.1, 0.33);
  ball(g, '#604c39', 0, 0.47, 0, 0.275, 0.035, 0.275);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    const leaf = group(g, 0, 0.49, 0);
    leaf.rotation.y = a;
    ball(
      leaf,
      i % 2 ? color : '#91a963',
      0.12,
      0.19 + (i % 3) * 0.06,
      0,
      0.105,
      0.29,
      0.055,
      0,
      0,
      -0.55,
    );
  }
  return g;
}
