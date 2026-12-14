import { plantings } from './plantings.js';
import { atmosphere } from './ambient.js';
import { T } from './clay.js';
import { gardener, fieldmouse } from './characters.js';
import { buildScenery } from './scenery.js';
import { workstation } from './workstation.js';

// One continuous set. Positions are world-space points, also used by the HTML markers.
const cameraTilts = { chat: 0.51, greenhouse: 0.61, orchard: 0.73, pond: 0.81, shed: 0.75 };
const locations = {
  garden: [0, 0.78, 0.38, 16.3],
  chat: [0, 1.09, 2.57, 9.1],
  greenhouse: [3.78, 1.29, -2.07, 11.4],
  orchard: [-5.06, 1.16, 2.97, 11.6],
  pond: [4.72, 0.41, 2.56, 11.2],
  shed: [-4.31, 1.61, -2.11, 10.8],
};
const markerPoints = {
  chat: [0, 2.14, 2.2],
  greenhouse: [3.81, 3.64, -2.85],
  shed: [-4.38, 3.71, -2.26],
  orchard: [-5.01, 0.15, 4.57],
  pond: [4.78, 0.08, 4.38],
};
const poses = {
  question_received: 'thinking',
  retrieval_started: 'collecting',
  retrieval_completed: 'carrying',
  prompt_augmented: 'thinking',
  generation_started: 'typing',
  model_attempt: 'typing',
  model_fallback: 'thinking',
  generation_completed: 'presenting',
  operation_failed: 'resting',
};

export function createStage(host, activate) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', 'Miniature garden with an outdoor laptop');
  host.prepend(canvas);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-8, 8, 5, -5, 0.1, 90);
  scene.background = new T.Color('#f5edd8');
  scene.fog = new T.Fog('#f6efdb', 24, 34);
  const sun = new T.DirectionalLight('#ffebcc', 2.18);
  sun.position.set(-7, 13, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 11, bottom: -11, near: 0.5, far: 40 });
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.016;
  sun.shadow.radius = 3;
  scene.add(sun, new T.HemisphereLight('#fff8e8', '#dbba94', 1.87));
  const { objects, canopy, beds } = buildScenery(scene);
  const station = workstation(scene);
  const ambient = atmosphere(scene, canopy, beds, sun);
  const sprout = gardener(scene, 'Sprout', -1.89, 1.19);
  const fern = gardener(scene, 'Fern', 2.69, -0.66);
  const moss = gardener(scene, 'Moss', -3.7, 3.47);
  const pip = fieldmouse(scene, 1.67, 3.21);
  fern.root.scale.setScalar(0.85);
  moss.root.scale.setScalar(0.88);
  fern.root.rotation.y = 0.46;
  moss.root.rotation.y = 0.75;
  const anchors = Object.entries(markerPoints).map(([name, xyz]) => ({
    element: document.querySelector('[data-pin="' + name + '"]'),
    point: new T.Vector3(...xyz),
  }));
  const targets = new Map();
  function pick(object, action, label, item) {
    object.userData.hit = { action, label, item };
    targets.set(object, object.userData.hit);
  }
  pick(station.laptop, 'chat', 'Chat with Sprout');
  pick(station.notebook, 'history', 'Garden journal');
  pick(sprout.root, 'sprout', 'Meet Sprout');
  pick(pip.root, 'pip', 'Play with Pip');
  pick(objects.greenhouse, 'greenhouse', 'Greenhouse');
  pick(objects.pond, 'pond', 'Research Pond');
  pick(objects.orchard, 'orchard', 'Memory Orchard');
  pick(objects.shed, 'shed', 'Garden settings');
  pick(fern.root, 'greenhouse', 'Visit Fern');
  pick(moss.root, 'orchard', 'Visit Moss');
  const collection = plantings(scene, station.desk, host, pick, targets);
  const pointer = new T.Vector2(),
    ray = new T.Raycaster();
  const tooltip = document.querySelector('#tooltip');
  let hovered = null;
  const bounds = new Map(Object.values(objects).map((part) => [part, new T.Box3().setFromObject(part)]));
  function hit(event) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(
      ((event.clientX - rect.left) * 2) / rect.width - 1,
      1 - ((event.clientY - rect.top) * 2) / rect.height,
    );
    ray.setFromCamera(pointer, camera);
    const nearest = ray.intersectObjects(
      [...targets.keys()].filter((obj) => !bounds.has(obj) || ray.ray.intersectsBox(bounds.get(obj))),
      true,
    )[0];
    if (!nearest) return null;
    let obj = nearest.object;
    while (obj && !obj.userData.hit) obj = obj.parent;
    return obj?.userData.hit;
  }
  function hover(item, e) {
    hovered = item;
    canvas.style.cursor = item ? 'pointer' : 'default';
    tooltip.hidden = !item;
    if (item) {
      tooltip.textContent = item.label;
      tooltip.style.left = Math.min(e.clientX + 14, innerWidth - 163) + 'px';
      tooltip.style.top = Math.max(6, e.clientY - 41) + 'px';
    }
  }
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') hover(hit(e), e);
  });
  canvas.addEventListener('pointerleave', () => hover(null));
  canvas.addEventListener('click', (e) => {
    const item = hit(e);
    hover(null);
    if (item) activate(item.action, item.item);
  });

  const path = new T.CatmullRomCurve3(
    [
      [-1.88, 0.045, 1.17],
      [-2.07, 0.05, 2.09],
      [-1.81, 0.086, 3.24],
      [-1.12, 0.112, 3.72],
      [-0.25, 0.13, 3.65],
      [-0.04, 0.18, 3.31],
    ].map((p) => new T.Vector3(...p)),
  );
  let place = 'garden',
    zoom = 1,
    settings = {},
    travel = 0,
    lid = 0,
    time = 0,
    lastTime = 0,
    frame = 0;
  let pose = 'idle',
    poseUntil = 0,
    fernPose = 'idle',
    fernUntil = 0,
    mossUntil = 0,
    pipUntil = 0;
  let pipPose = 'idle',
    playing = 0,
    docs = [],
    facts = [],
    retrieved = [],
    count = 0;
  function updatePlots() {
    const promote = (d) => Number(retrieved.includes(d.id));
    const visible = place === 'greenhouse' ? docs : [...docs].sort((a, b) => promote(b) - promote(a));
    if (
      collection.sync(
        visible.slice(0, 12),
        facts.slice(0, 12),
        time,
        time < fernUntil || time < mossUntil,
      )
    ) {
      renderer.shadowMap.needsUpdate = true;
    }
  }
  const view = new T.Vector3(...locations.garden.slice(0, 3));
  let span = 0,
    shift = 0,
    tilt = 0.59,
    yaw = 0.135;
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const paused = () => settings.animations === false || settings.reduced_motion || media.matches;
  function compose(dt, snap) {
    const width = host.clientWidth,
      height = host.clientHeight;
    if (!width || !height) return;
    const ratio = width / height,
      focus = place !== 'garden',
      mobile = width <= 760;
    const [x, y, z, size] = locations[place];
    const easing = snap ? 1 : 1 - Math.exp(-dt * 5.2);
    const desired = focus
      ? Math.max(size, ratio * 5.6)
      : Math.max(ratio < 0.79 ? 13.65 : 16.15, ratio * 10.24) / zoom;
    view.lerp(new T.Vector3(x, y, z), easing);
    span += (desired - span) * easing;
    const panelWidth = document.querySelector('#workspace').offsetWidth;
    shift += ((focus && !mobile ? (panelWidth + 24) / (2 * width) : 0) - shift) * easing;
    tilt += ((focus ? cameraTilts[place] : ratio < 1 ? 0.91 : 0.59) - tilt) * easing;
    yaw += ((place === 'chat' ? -0.56 : place === 'shed' ? 0.38 : 0.125) - yaw) * easing;
    camera.left = span * (-0.5 + shift);
    camera.right = span * (0.5 + shift);
    camera.top = span / (2 * ratio);
    camera.bottom = -camera.top;
    camera.position
      .set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt))
      .multiplyScalar(22)
      .add(view);
    camera.lookAt(view);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (focus) return;
    const positions = anchors.map(({ point, element }) => {
      const pos = point.clone().project(camera);
      const pad = element.offsetWidth / 2 + 8;
      const left = T.MathUtils.clamp(width * (pos.x * 0.5 + 0.5), pad, width - pad);
      const nearTools = left + pad > width - (mobile ? 154 : 184) || left - pad < (mobile ? 164 : 215);
      const minimum = element.offsetHeight + (nearTools ? (mobile ? 66 : 86) : 12);
      const below = ['pond', 'orchard'].includes(element.dataset.pin);
      const max =
        height - element.offsetHeight - (below && Math.abs(left - width * 0.5) < pad + 179 ? 83 : 17);
      return { element, left, top: T.MathUtils.clamp(height * (0.5 - pos.y * 0.5), minimum, max) };
    });
    for (const { element, left, top } of positions) {
      element.style.left = left + 'px';
      element.style.top = top + 'px';
    }
  }
  function move(dt, snap) {
    const goal = place === 'chat' ? 1 : 0;
    const previous = travel;
    travel = snap
      ? goal
      : travel + Math.sign(goal - travel) * Math.min(Math.abs(goal - travel), dt * 0.74);
    lid += (goal - lid) * (snap ? 1 : 1 - Math.exp(-dt * 6));
    station.update(lid, hovered?.action === 'chat' || (goal && travel < 1));
    const moving = travel !== goal;
    sprout.root.position.copy(path.getPointAt(travel));
    const direction = path.getTangentAt(travel);
    const turn = moving
      ? Math.atan2(direction.x, direction.z) + (travel < previous ? Math.PI : 0)
      : goal
        ? Math.PI - 0.22
        : 0.44;
    const change = turn - sprout.root.rotation.y;
    sprout.root.rotation.y +=
      Math.atan2(Math.sin(change), Math.cos(change)) * (snap ? 1 : 1 - Math.exp(-dt * 13));
    if (time > poseUntil) pose = 'idle';
    sprout.update(time, moving ? 'walking' : pose, travel === 1, count > 0);
    ambient(time, settings.graphics === 'light');
    collection.update(time, snap);
    fern.update(time, time < fernUntil ? fernPose : 'idle');
    const tending = time < mossUntil;
    moss.root.rotation.y +=
      ((tending ? -1.07 : 0.75) - moss.root.rotation.y) * (snap ? 1 : 1 - Math.exp(-dt * 5));
    moss.update(time, tending ? 'working' : 'idle');
    pip.update(time, time < pipUntil ? pipPose : 'idle');
    if (previous !== travel && (!moving || Math.floor(travel * 4) !== Math.floor(previous * 4)))
      renderer.shadowMap.needsUpdate = true;
    if (host.dataset.walking !== String(moving)) host.dataset.walking = String(moving);
  }
  function draw(now, force = false) {
    cancelAnimationFrame(frame);
    if (document.hidden || renderer.getContext().isContextLost()) return;
    const frozen = paused();
    if (force || now - lastTime >= (settings.graphics === 'light' ? 90 : 32)) {
      const dt = Math.min(0.25, (now - lastTime) / 1000);
      if (!frozen) time += dt;
      lastTime = now;
      const snap = frozen || !span;
      compose(dt, snap);
      move(dt, snap);
      renderer.render(scene, camera);
    }
    if (!frozen) frame = requestAnimationFrame(draw);
  }
  function redraw() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame((now) => draw(now, true));
  }
  function resize() {
    renderer.setSize(host.clientWidth, host.clientHeight, false);
    redraw();
  }
  new ResizeObserver(resize).observe(host);
  document.addEventListener('visibilitychange', redraw);
  media.addEventListener('change', redraw);
  canvas.addEventListener('webglcontextlost', () => {
    document.body.classList.add('fallback');
    hover(null);
  });
  canvas.addEventListener('webglcontextrestored', () => {
    document.body.classList.remove('fallback');
    renderer.shadowMap.needsUpdate = true;
    resize();
  });
  renderer.shadowMap.needsUpdate = true;
  return {
    configure(value) {
      const previous = settings;
      settings = value;
      if (previous.graphics === value.graphics && span) {
        if (previous.animations !== value.animations || previous.reduced_motion !== value.reduced_motion)
          redraw();
        return;
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio, value.graphics === 'light' ? 0.8 : 1.45));
      renderer.shadowMap.enabled = value.graphics !== 'light';
      renderer.shadowMap.needsUpdate = true;
      resize();
    },
    visit(next) {
      place = next;
      host.dataset.place = next;
      hover(null);
      redraw();
    },
    zoom(delta) {
      zoom = delta ? T.MathUtils.clamp(zoom + delta, 0.85, 1.42) : 1;
      redraw();
    },
    play() {
      pipPose = ['stretching', 'celebrating', 'resting'][playing++ % 3];
      pipUntil = time + 1.9;
      redraw();
    },
    sync(documents, memories) {
      docs = documents;
      facts = memories;
      updatePlots();
      redraw();
    },
    event(name, payload = {}) {
      if (name === 'retrieval_completed' || name === 'question_received' || name === 'session_changed') {
        retrieved = payload.document_ids || [];
        count = payload.count || 0;
        updatePlots();
        collection.passages(retrieved, count, time);
      }
      if (name === 'session_changed') {
        poseUntil = 0;
        pose = 'idle';
      }
      if (
        ['upload_started', 'extraction_started', 'chunking_started', 'embedding_started'].includes(name)
      ) {
        fernPose = name === 'embedding_started' ? 'thinking' : 'working';
        fernUntil = Infinity;
      }
      if (name === 'indexing_completed') {
        fernPose = 'working';
        fernUntil = time + 2.6;
        if (payload.document) {
          docs = [payload.document, ...docs.filter((d) => d.id !== payload.document.id)];
          updatePlots();
        }
      }
      if (name === 'memory_saved') mossUntil = time + 3;
      if (name === 'operation_failed') fernUntil = 0;
      if (name === 'generation_completed') {
        pipPose = 'celebrating';
        pipUntil = time + 1.4;
      }
      if (poses[name]) {
        pose = poses[name];
        poseUntil = ['generation_completed', 'operation_failed'].includes(name) ? time + 3 : Infinity;
        host.dataset.state = pose;
      }
      if (paused() && name !== 'model_usage') redraw();
    },
  };
}
