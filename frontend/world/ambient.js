import { group, shape, ball, branch, batch } from './clay.js';

function butterfly(scene, hue) {
  const body = group(scene);
  ball(body, '#5d402c', 0, 0, 0, 0.028, 0.033, 0.126);
  const wings = [-1, 1].map((s) => {
    const wing = group(body);
    ball(wing, hue, s * 0.113, 0, -0.065, 0.125, 0.027, 0.107, 0, s * 0.5);
    ball(wing, hue, s * 0.089, 0, 0.071, 0.088, 0.022, 0.077);
    ball(wing, '#fff3d6', s * 0.15, 0.025, -0.071, 0.045, 0.009, 0.036);
    batch(wing);
    return wing;
  });
  return (t) => {
    wings[0].rotation.z = -0.65 - 0.61 * Math.sin(t * 12);
    wings[1].rotation.z = -wings[0].rotation.z;
    body.position.set(
      4.7 * Math.sin(t * 0.32),
      1.6 + 0.44 * Math.sin(t * 1.7),
      1.23 + 2.14 * Math.cos(t * 0.64),
    );
    body.rotation.y = Math.atan2(-1.5 * Math.cos(t * 0.32), 1.37 * Math.sin(t * 0.64));
  };
}

export function atmosphere(scene, canopy, beds, sun) {
  const butterflies = ['#ffb64a', '#faf0bd', '#e99365'].map((c) => butterfly(scene, c));
  const ripples = [0, 1, 2, 3].map((i) => {
    const ring = shape(
      scene,
      'ring',
      '#c3dabe',
      i < 2 ? 4.1 : 5.76,
      0.253,
      i < 2 ? 3.16 : 2.02,
      0.2,
      0.2,
      0.03,
      Math.PI * 0.5,
    );
    ring.castShadow = false;
    return ring;
  });
  const clouds = [-1, 1].map((s) => {
    const cloud = group(scene, s * 4, 5.3, -6.1);
    for (let i = -2; i <= 2; i++)
      ball(cloud, '#fff9e6', i * 0.55, -Math.abs(i) * 0.12, 0, 0.69, 0.65 - 0.16 * Math.abs(i), 0.41);
    batch(cloud);
    cloud.children.forEach((mesh) => {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    });
    return cloud;
  });
  const birds = [-1, 1].map((s) => {
    const bird = group(scene, s * 2, 1, -2.25);
    ball(bird, '#738da1', 0, 0.13, 0, 0.138, 0.147, 0.208);
    ball(bird, '#eac485', 0, 0.116, 0.09, 0.115, 0.131, 0.142);
    ball(bird, '#587a87', 0, 0.28, 0.089, 0.124, 0.12, 0.125);
    for (const side of [-1, 1]) {
      ball(bird, '#30433c', side * 0.076, 0.302, 0.178, 0.02, 0.02, 0.019);
      ball(bird, '#496166', side * 0.114, 0.17, -0.047, 0.058, 0.082, 0.152, -0.23);
    }
    branch(bird, '#e09541', [0, 0.261, 0.188], [0, 0.257, 0.282], 0.033);
    ball(bird, '#46677a', 0, 0.16, -0.212, 0.076, 0.034, 0.163, 0.37);
    batch(bird);
    return bird;
  });
  canopy.matrixAutoUpdate = beds.matrixAutoUpdate = false;
  return (time, light) => {
    canopy.matrix.makeShear(0, 0, Math.sin(time * 0.78) * 0.014, 0, 0, 0);
    beds.matrix.makeShear(0, 0, 0.072 * Math.sin(time * 1.69), 0, 0, 0);
    canopy.matrixWorldNeedsUpdate = beds.matrixWorldNeedsUpdate = true;
    sun.intensity = 2.1 + 0.13 * Math.sin(time * 0.24);
    ripples.forEach((ring, i) => {
      const size = 0.052 + 0.264 * ((time * 0.49 + i * 0.5) % 1);
      ring.scale.set(size, size, 0.032);
    });
    butterflies.forEach((fly, i) => fly((light && i > 0 ? 0 : time) + 2.7 + i * 6.7));
    clouds.forEach((cloud, i) => {
      cloud.position.x = (i ? 4 : -4) + Math.sin(time * 0.105 + i) * 2.1;
    });
    birds.forEach((bird, i) => {
      const t = time + i * 3;
      bird.rotation.y = Math.sin(t * 0.91) * 0.87;
      bird.rotation.x = Math.max(0, Math.cos(t * 3)) * 0.34;
      bird.position.set(-1.89 + 0.53 * i, 1.04 + Math.max(0, Math.sin(t * 4) - 0.62) * 0.35, -2.48);
    });
  };
}
