import { T, group, plant, batch, ball, branch, shape } from './clay.js';
import { gardener, fieldmouse } from './characters.js';
import { buildScenery } from './scenery.js';

const states = {
  upload_started: 'walking',
  extraction_started: 'working',
  chunking_started: 'working',
  embedding_started: 'thinking',
  indexing_completed: 'celebrating',
  retrieval_started: 'walking',
  retrieval_completed: 'collecting',
  prompt_augmented: 'carrying',
  generation_started: 'working',
  generation_completed: 'presenting',
  memory_saved: 'celebrating',
  model_fallback: 'thinking',
  operation_failed: 'resting',
};
export function createStage(host, selectPlant) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.outputColorSpace = T.SRGBColorSpace;
  host.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Interactive miniature botanical diorama');
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 4, -4, 0.1, 100);
  const light = new T.DirectionalLight('#ffedc9', 2.55);
  light.position.set(-6, 11, 6);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -8, right: 8, top: 7, bottom: -6 });
  light.shadow.normalBias = 0.022;
  light.shadow.bias = -0.0003;
  scene.add(light, new T.HemisphereLight('#fff5dc', '#c7ac87', 2.1));
  const floor = new T.Mesh(new T.PlaneGeometry(90, 90), new T.ShadowMaterial({ opacity: 0.12 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.02;
  floor.receiveShadow = true;
  scene.add(floor);
  let world,
    actors = [],
    mouse,
    bee,
    butterfly,
    bird,
    ripple,
    plantNodes = [],
    angle = 0.39,
    target = 0.39,
    place,
    settings = {},
    operation = 'idle',
    lastOperation = 0,
    raf = 0,
    visible = true,
    lastFrame = 0;
  function cameraFit() {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    const aspect = width / height,
      half = Math.max(3.36, 6.99 / aspect);
    Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
    camera.position.set(Math.sin(angle) * 16, 8.1, Math.cos(angle) * 16);
    camera.lookAt(0, 1.38, 0);
    camera.updateProjectionMatrix();
    if (
      renderer.domElement.width !== Math.floor(width * renderer.getPixelRatio()) ||
      renderer.domElement.height !== Math.floor(height * renderer.getPixelRatio())
    )
      renderer.setSize(width, height, false);
  }
  function disposeWorld() {
    if (!world) return;
    world.traverse((node) => {
      if (node.isInstancedMesh) node.dispose();
      if (node.geometry?.type === 'LatheGeometry') node.geometry.dispose();
    });
    scene.remove(world);
  }
  function rebuild(next, documents = [], facts = []) {
    if (place !== next) {
      target = 0.39;
      angle = 0.18;
      operation = 'idle';
    }
    disposeWorld();
    world = group(scene);
    place = next;
    host.dataset.place = place;
    buildScenery(world, place);
    const keeper = place === 'greenhouse' ? 'Fern' : place === 'orchard' ? 'Moss' : 'Sprout';
    actors = [gardener(world, keeper, -0.72, 1.62)];
    actors[0].root.scale.setScalar(0.89);
    actors[0].root.rotation.y = 0.29;
    mouse = fieldmouse(world, 0.07, 1.87);
    bee = group(world);
    ball(bee, '#c39543', 0, 0, 0, 0.089, 0.056, 0.058);
    for (const d of [-1, 1])
      ball(bee, '#e8debd', d * 0.046, 0.053, 0, 0.046, 0.047, 0.021, 0, 0, d * 0.32);
    batch(bee);
    plantNodes = [];
    butterfly = group(world);
    for (const sign of [-1, 1]) {
      const wing = group(butterfly);
      ball(wing, '#da884a', sign * 0.105, 0.01, 0, 0.11, 0.035, 0.12);
      ball(wing, '#e8af58', sign * 0.075, 0, 0.115, 0.072, 0.027, 0.079);
      ball(wing, '#784736', sign * 0.132, 0.035, -0.017, 0.027, 0.015, 0.035);
      batch(wing);
    }
    bird = group(world, -3.56, 0.99, 0.98);
    ball(bird, '#697e88', 0, 0, 0, 0.17, 0.14, 0.12);
    ball(bird, '#8194a1', 0.115, 0.12, 0, 0.11, 0.108, 0.1);
    ball(bird, '#dba162', 0.22, 0.107, 0.009, 0.074, 0.035, 0.043);
    ball(bird, '#333126', 0.146, 0.15, 0.085, 0.018, 0.018, 0.018);
    ball(bird, '#536e75', -0.168, 0.055, 0, 0.133, 0.046, 0.05, 0, 0, -0.33);
    batch(bird);
    ripple = shape(
      world,
      'ring',
      '#c0d4bb',
      place === 'pond' ? 1.89 : 3.55,
      0.265,
      place === 'pond' ? 0.52 : 1.16,
      0.2,
      0.1,
      0.025,
      Math.PI / 2,
    );
    ripple.visible = place === 'pond' || place === 'garden';
    const items =
      place === 'greenhouse'
        ? documents
        : place === 'orchard'
          ? facts
          : place === 'garden'
            ? documents.slice(0, 3)
            : [];
    items.slice(0, 12).forEach((item, i) => {
      const x = place === 'garden' ? 1.25 + i * 0.5 : -3.0 + (i % 6) * 0.96,
        z = place === 'garden' ? -0.12 : 1.68 + Math.floor(i / 6) * 0.62;
      const variation = parseInt(String(item.id).slice(0, 6), 16) || 0;
      const p = plant(
        world,
        x,
        0.13,
        z,
        0.72 + (variation % 7) * 0.04,
        ['#769352', '#718b81', '#99a268', '#4d7858', '#80a064'][variation % 5],
      );
      p.rotation.y = variation % 6;
      if (place === 'orchard') {
        branch(p, '#82674b', [0, 0.48, 0], [0, 1.32, 0], 0.085);
        for (let j = 0; j < 4; j++)
          ball(
            p,
            '#7c955e',
            Math.cos(j * 2) * 0.18,
            1.24 + j * 0.1,
            Math.sin(j * 2) * 0.18,
            0.29,
            0.33,
            0.26,
          );
      }
      batch(p);
      p.userData.item = item;
      plantNodes.push(p);
    });
    renderer.shadowMap.needsUpdate = true;
    draw(performance.now(), true);
  }
  function paused() {
    return (
      !visible ||
      document.hidden ||
      settings.animations === false ||
      settings.reduced_motion ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }
  function draw(now, force = false) {
    cancelAnimationFrame(raf);
    if (!world) return;
    const reduced = paused(),
      interval = settings.graphics === 'light' ? 100 : 40;
    if (force || now - lastFrame >= interval) {
      const t = reduced ? 0 : now / 1000;
      if (['presenting', 'celebrating', 'resting'].includes(operation) && now - lastOperation > 4200)
        operation = 'idle';
      actors.forEach((a) => a.update(t, operation));
      mouse.update(t, operation);
      bee.position.set(
        2 + Math.sin(t * 1.1) * 0.7,
        1.1 + Math.sin(t * 2.1) * 0.12,
        1.67 + Math.cos(t * 0.83) * 0.4,
      );
      butterfly.position.set(
        -2.93 + Math.cos(t * 0.68) * 0.68,
        1.45 + Math.sin(t * 1.2) * 0.33,
        1.46 + Math.sin(t * 0.58) * 0.56,
      );
      butterfly.children.forEach(
        (wing, i) => (wing.rotation.z = (i ? 1 : -1) * (0.64 + 0.47 * Math.sin(t * 11))),
      );
      bird.rotation.y = Math.sin(t * 0.85) * 0.38;
      bird.position.y = 0.997 + 0.025 * Math.sin(t * 3);
      ripple.scale.x = 0.22 + 0.052 * Math.sin(t * 2);
      ripple.scale.y = ripple.scale.x * 0.65;
      angle = reduced ? target : angle + (target - angle) * 0.15;
      cameraFit();
      renderer.render(scene, camera);
      lastFrame = now;
    }
    if (!reduced) raf = requestAnimationFrame(draw);
  }
  const observer = new ResizeObserver(() => draw(performance.now(), true));
  observer.observe(host);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    draw(performance.now(), true);
  }).observe(host);
  document.addEventListener('visibilitychange', () => draw(performance.now(), true));
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () =>
    draw(performance.now(), true),
  );
  let pointerStart = null;
  host.addEventListener('pointerdown', (e) => {
    if (e.target === renderer.domElement) pointerStart = e.clientX;
  });
  host.addEventListener('pointerup', (e) => {
    if (pointerStart === null) return;
    const dx = e.clientX - pointerStart;
    pointerStart = null;
    if (Math.abs(dx) > 8) {
      target += dx * 0.006;
      draw(performance.now(), true);
      return;
    }
    const b = host.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, (-(e.clientY - b.top) / b.height) * 2 + 1),
      camera,
    );
    for (const p of plantNodes)
      if (ray.intersectObject(p, true).length) {
        selectPlant(place === 'garden' ? 'greenhouse' : place, p.userData.item);
        return;
      }
    if (place === 'garden') {
      const pick = new T.Vector3();
      if (ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -0.7), pick)) {
        if (pick.x > 0.7 && pick.x < 3.6 && pick.z < -0.1 && pick.z > -2.7) location.hash = 'greenhouse';
        else if (pick.x > 1.2 && pick.x < 4.7 && pick.z > 0 && pick.z < 2.4) location.hash = 'pond';
        else if (pick.x < -2.5 && pick.x > -4.6 && Math.abs(pick.z) < 2) location.hash = 'orchard';
      }
    }
  });
  return {
    rebuild,
    configure(value) {
      settings = value;
      renderer.setPixelRatio(Math.min(devicePixelRatio, settings.graphics === 'light' ? 1 : 1.6));
      renderer.shadowMap.enabled = settings.graphics !== 'light';
      draw(performance.now(), true);
    },
    turn(d) {
      target += d * 0.38;
      draw(performance.now(), true);
    },
    event(name, payload = {}) {
      operation = states[name] || operation;
      lastOperation = performance.now();
      host.dataset.state = operation;
      if (name === 'model_fallback' && place === 'garden' && actors.length === 1) {
        const helper = gardener(world, 'Fern', 0.85, 1.29);
        helper.root.scale.setScalar(0.85);
        actors.push(helper);
      }
      if (name === 'question_received' && actors.length > 1) {
        const helper = actors.pop();
        helper.root.traverse((node) => {
          if (node.isInstancedMesh) node.dispose();
        });
        world.remove(helper.root);
      }
      if (name === 'retrieval_completed' || name === 'generation_completed') {
        const hits = new Set(payload.document_ids || (payload.sources || []).map((s) => s.document_id));
        plantNodes.forEach((p) => {
          if (p.userData.marker) p.userData.marker.visible = hits.has(p.userData.item.id);
          else if (hits.has(p.userData.item.id))
            p.userData.marker = shape(p, 'ring', '#e8bc65', 0, 0.5, 0, 0.44, 0.44, 0.22, Math.PI / 2);
        });
      }
      draw(performance.now(), true);
    },
  };
}
