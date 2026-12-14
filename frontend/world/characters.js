import { group, ball, shape, box, branch, batch, flower } from './clay.js';

const palettes = {
  Sprout: ['#bf845f', '#46332b', '#708455', '#d2a452', '#536c50'],
  Fern: ['#915c40', '#362820', '#d9b56c', '#bd795e', '#ad6850'],
  Moss: ['#d7a17b', '#d2caba', '#667852', '#b29c78', '#756552'],
};
export function gardener(parent, name, x, z) {
  const [skin, hair, hat, shirt, overalls] = palettes[name];
  const root = group(parent, x, 0.08, z),
    body = group(root),
    head = group(body, 0, 1.29, 0);
  const legs = [-1, 1].map((s) => {
    const leg = group(body, s * 0.14, 0.55, 0);
    ball(leg, overalls, 0, -0.16, 0, 0.132, 0.249, 0.138);
    ball(leg, '#644d3e', 0, -0.39, 0.048, 0.144, 0.14, 0.196);
    batch(leg);
    return leg;
  });
  ball(body, shirt, 0, 0.88, 0, 0.295, 0.36, 0.203);
  ball(body, overalls, 0, 0.65, 0.014, 0.301, 0.22, 0.216);
  box(body, overalls, 0, 0.85, 0.184, 0.368, 0.28, 0.04);
  for (const s of [-1, 1]) {
    box(body, overalls, s * 0.15, 1.01, 0.159, 0.065, 0.29, 0.055, -0.35, 0, s * 0.13);
    ball(body, '#d5ac64', s * 0.15, 0.935, 0.206, 0.031, 0.031, 0.02);
  }
  const arms = [-1, 1].map((s) => {
    const arm = group(body, s * 0.257, 1.044, 0);
    ball(arm, shirt, s * 0.056, -0.09, 0, 0.116, 0.17, 0.119, 0, 0, s * 0.18);
    ball(arm, skin, s * 0.095, -0.26, 0.032, 0.084, 0.13, 0.086);
    batch(arm);
    return arm;
  });
  ball(head, skin, 0, 0, 0.015, 0.316, 0.322, 0.278);
  for (const s of [-1, 1]) {
    ball(head, skin, s * 0.3, -0.007, 0.012, 0.07, 0.086, 0.065);
    ball(head, '#362f27', s * 0.115, 0.035, 0.264, 0.027, 0.034, 0.021);
    ball(head, '#fcf4da', s * 0.113 - 0.007, 0.045, 0.28, 0.007, 0.007, 0.005);
    ball(head, '#c88472', s * 0.18, -0.053, 0.232, 0.054, 0.028, 0.015);
    ball(head, hair, s * 0.119, 0.104, 0.246, 0.053, 0.014, 0.015, 0, 0, s * 0.12);
    if (name === 'Moss') shape(head, 'ring', '#615746', s * 0.118, 0.042, 0.272, 0.104, 0.089, 0.053);
  }
  ball(head, skin, 0, -0.024, 0.292, 0.066, 0.053, 0.062);
  branch(head, '#915e4f', [-0.052, -0.112, 0.263], [0, -0.123, 0.272], 0.009);
  branch(head, '#915e4f', [0, -0.123, 0.272], [0.052, -0.111, 0.265], 0.009);
  for (let i = 0; i < 13; i++) {
    const a = i * 0.483;
    ball(head, hair, Math.cos(a) * 0.245, 0.15 + (i % 3) * 0.013, Math.sin(a) * 0.21, 0.1, 0.098, 0.09);
  }
  if (name === 'Moss') ball(head, hair, 0, -0.102, 0.255, 0.096, 0.036, 0.035);
  ball(head, hat, 0, 0.231, -0.005, 0.425, 0.066, 0.38, -0.06, 0, -0.07);
  ball(head, hat, -0.02, 0.32, -0.015, 0.296, 0.185, 0.27, 0, 0, -0.1);
  ball(head, name === 'Fern' ? '#a37846' : '#596741', 0, 0.259, 0, 0.312, 0.047, 0.279);
  ball(head, '#789851', 0.195, 0.384, 0.101, 0.066, 0.152, 0.041, 0, 0, -0.69);
  batch(head);
  const gift = group(arms[1], 0.09, -0.3, 0.1);
  if (name === 'Moss') box(gift, '#78543c', 0, 0.04, 0.06, 0.23, 0.3, 0.06);
  else if (name === 'Fern') {
    ball(gift, '#92ac95', 0, 0.04, 0.08, 0.2, 0.17, 0.16);
    branch(gift, '#849e89', [0.1, 0.02, 0.08], [0.34, 0.2, 0.08], 0.05);
    shape(gift, 'ring', '#788e76', -0.14, 0.12, 0.08, 0.11, 0.12, 0.07);
  } else
    for (let i = 0; i < 3; i++)
      flower(gift, (i - 1) * 0.063, 0, 0, 0.46, ['#d98d7d', '#e2b453', '#e9ddbd'][i]);
  batch(gift);
  return {
    root,
    name,
    update(t, state, seated = false, carrying = false) {
      const walk = ['walking', 'collecting', 'carrying'].includes(state);
      const stride = walk ? Math.sin(t * 7) : 0;
      body.position.y =
        Math.sin(t * (walk ? 7 : 2)) * (walk ? 0.032 : 0.012) +
        (state === 'celebrating' ? Math.abs(Math.sin(t * 6)) * 0.14 : 0);
      head.rotation.z = state === 'thinking' ? 0.13 + Math.sin(t * 2) * 0.03 : Math.sin(t * 1.7) * 0.025;
      body.rotation.x = state === 'working' ? 0.18 + Math.sin(t * 4) * 0.08 : 0;
      legs[0].rotation.x = seated ? -1.12 : stride * 0.38;
      legs[1].rotation.x = seated ? -1.12 : -stride * 0.38;
      arms[0].rotation.x = stride * 0.32;
      arms[1].rotation.x =
        state === 'presenting'
          ? -1.1
          : state === 'thinking'
            ? -1.48
            : state === 'working'
              ? -0.6 + Math.sin(t * 4) * 0.27
              : -stride * 0.32;
      arms[0].rotation.z = state === 'celebrating' ? -1.6 : 0;
      if (seated && state === 'collecting') {
        body.rotation.y = 0.6;
        arms[1].rotation.x = -1.35 + Math.cos(t * 5) * 0.19;
      } else body.rotation.y = state === 'presenting' ? -0.59 : 0;
      if (seated && ['working', 'typing', 'idle'].includes(state)) {
        const motion = state === 'idle' ? 0 : Math.sin(t * 14) * 0.18;
        arms[0].rotation.x = -1.27 + motion;
        arms[1].rotation.x = -1.27 - motion;
        body.rotation.x = 0.12;
      }
      gift.visible = name !== 'Sprout' || (carrying && ['carrying', 'presenting'].includes(state));
    },
  };
}
export function fieldmouse(p, x, z) {
  const g = group(p, x, 0.08, z);
  ball(g, '#ab744f', 0, 0.23, 0, 0.24, 0.23, 0.32);
  ball(g, '#c58d64', 0, 0.44, 0.18, 0.215, 0.21, 0.2);
  const eyes = group(p);
  for (const s of [-1, 1]) {
    ball(g, '#af7959', s * 0.167, 0.61, 0.16, 0.104, 0.14, 0.062, 0, 0, -s * 0.3);
    ball(g, '#d79b8b', s * 0.168, 0.617, 0.207, 0.071, 0.09, 0.027, 0, 0, -s * 0.3);
    ball(eyes, '#312b24', s * 0.089, 0.45, 0.354, 0.025, 0.031, 0.018);
    ball(g, '#aa7451', s * 0.15, 0.08, 0.15, 0.08, 0.068, 0.12);
  }
  ball(g, '#d4a487', 0, 0.391, 0.36, 0.085, 0.068, 0.094);
  ball(g, '#784d42', 0, 0.405, 0.444, 0.039, 0.033, 0.024);
  branch(g, '#a47766', [0, 0.17, -0.23], [0.19, 0.065, -0.48], 0.028);
  branch(g, '#a47766', [0.19, 0.065, -0.48], [0.33, 0.1, -0.52], 0.022);
  batch(g);
  batch(eyes);
  g.add(eyes);
  let step = 0,
    last = 0;
  return {
    root: g,
    update(t, state) {
      const resting = state === 'resting' || (state === 'idle' && t % 18 > 11);
      eyes.scale.y = resting ? 0.19 : 1;
      eyes.position.y = 0.45 * (1 - eyes.scale.y);
      if (!resting && state === 'idle') step += t - last;
      last = t;
      g.scale.y = resting ? 0.68 + Math.sin(t * 2) * 0.025 : 1 + Math.sin(t * 2.7) * 0.021;
      g.rotation.y = resting ? 0.36 : Math.cos(step * 0.55) * 1.19;
      g.position.y = 0.07 + (state === 'celebrating' ? Math.abs(Math.sin(t * 7)) * 0.16 : 0);
      g.position.x = x + Math.sin(step * 0.55) * 0.68;
      g.position.z = z + Math.cos(step * 0.55) * 0.28 - 0.39;
      if (state === 'stretching') {
        g.scale.y = 0.74;
        g.scale.z = 1.27;
      } else g.scale.z = 1;
    },
  };
}
