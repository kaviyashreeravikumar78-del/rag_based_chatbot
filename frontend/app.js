import { api, stream, escapeHtml as e } from './services.js';
import { icon } from './icons.js';
import { places, button, journal, greenhouse, orchard, pond, shed } from './views.js';

const $ = (sel) => document.querySelector(sel);
const state = {
  place: 'garden',
  mode: 'general',
  session: null,
  sessions: [],
  messages: [],
  context: {},
  docs: [],
  bench: 0,
  grove: 0,
  facts: [],
  metrics: {},
  settings: {},
  models: [],
  selection: [],
  status: '',
  error: '',
  busy: false,
  draft: '',
  slider: null,
  ready: false,
};
const views = { chat: journal, greenhouse, orchard, pond, shed };
let stage,
  stageKey = '',
  currentView,
  noticeTimer,
  modelRequest = 0;
function notice(text) {
  clearTimeout(noticeTimer);
  $('#notice').hidden = false;
  $('#notice').textContent = text;
  noticeTimer = setTimeout(() => {
    $('#notice').hidden = true;
  }, 5400);
}
const pins = $('#pins'),
  workspace = $('#workspace'),
  menu = $('#nav');
const names = {
  chat: 'Chat with Sprout',
  shed: 'Settings',
  greenhouse: 'Greenhouse',
  orchard: 'Memory Orchard',
  pond: 'Research Pond',
};
pins.innerHTML = Object.entries(names)
  .map(
    ([key, label]) =>
      '<a href="#' +
      key +
      '" class="pin" data-pin="' +
      key +
      '">' +
      icon(places[key].icon, 17) +
      label +
      '</a>',
  )
  .join('');
menu.innerHTML =
  Object.entries(places)
    .map(([key, p]) => '<a href="#' + key + '">' + icon(p.icon) + p.name + '</a>')
    .join('') +
  button('history', 'Garden journal', 'book', 'menu-item') +
  button('sprout', 'Meet Sprout', 'sprout', 'menu-item') +
  button('pip', 'Play with Pip', 'leaf', 'menu-item');
$('#dock').innerHTML =
  '<a href="#chat">' +
  icon('chat', 19) +
  'Chat</a><a href="#greenhouse">' +
  icon('file', 18) +
  'Documents</a>' +
  button('history', 'Journal', 'book', 'journal-link');
$('#zoom').innerHTML =
  button('zoom-out', 'Zoom out', 'minus', 'round') + button('zoom-in', 'Zoom in', 'plus', 'round');
$('#menu').innerHTML = icon('menu', 20);
$('#reset').innerHTML = icon('rotate', 19);
$('#return').innerHTML = icon('close', 16) + ' Garden';
function toggleMenu(open) {
  menu.hidden = !open;
  $('#menu').setAttribute('aria-expanded', String(open));
}
function overview() {
  stage?.zoom(0);
  location.hash = 'garden';
  toggleMenu(false);
}
$('#reset').onclick = overview;
$('#return').onclick = overview;
$('#menu').onclick = () => toggleMenu(menu.hidden);
document.addEventListener('click', (event) => {
  if (!event.target.closest('#menu')) toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || $('#dialog').open) return;
  if (!menu.hidden) {
    toggleMenu(false);
    $('#menu').focus();
  } else if (state.place !== 'garden') overview();
});
function activate(action, item) {
  if (action === 'history') return history();
  if (action === 'doc') return doc(item.id).catch((err) => notice(err.message));
  if (action === 'fact') return fact(item.id);
  if (action === 'sprout')
    return modal(
      'Hello, I’m Sprout!',
      '<p>' +
        (state.docs.length
          ? 'I can help you explore the documents in your greenhouse.'
          : 'What shall we grow today? Ask me a question, or bring a document into the greenhouse.') +
        '</p>' +
        button('start-chat', 'Start chatting', 'chat', 'primary'),
    );
  if (action === 'pip') {
    stage?.play();
    notice('Pip is happy to see you.');
    return;
  }
  location.hash = action;
}
function updateMotion() {
  const motion = state.settings.animations !== false;
  $('#motion').innerHTML = icon(motion ? 'pause' : 'play', 15);
  $('#motion').title = $('#motion').ariaLabel = motion
    ? 'Pause garden animation'
    : 'Resume garden animation';
  document.body.dataset.motion = state.settings.reduced_motion || !motion ? 'off' : 'on';
}
function render() {
  const { place } = state;
  const changed = currentView !== place;
  const open = place !== 'garden';
  document.title = places[place].name + ' · Bloom';
  document.body.dataset.place = place;
  const animate =
    changed &&
    currentView &&
    state.settings.animations !== false &&
    !state.settings.reduced_motion &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pin = document.querySelector('[data-pin="' + place + '"]');
  const source = pin?.getBoundingClientRect();
  if (changed) {
    workspace.getAnimations().forEach((a) => a.cancel());
    workspace.inert = !open;
    if (open) {
      workspace.hidden = false;
      const x = source?.width ? source.left + source.width * 0.5 : innerWidth * 0.35;
      const y = source?.width ? source.bottom + (place === 'chat' ? 38 : 0) : innerHeight * 0.5;
      workspace.style.transformOrigin =
        x - workspace.offsetLeft + 'px ' + (y - workspace.offsetTop) + 'px';
      if (animate)
        workspace.animate(
          [
            { transform: 'scale(.17)', opacity: 0 },
            { transform: 'scale(1)', opacity: 1 },
          ],
          { duration: 495, easing: 'cubic-bezier(.2,.69,.23,1)' },
        );
    } else if (animate) {
      const closing = workspace.animate(
        [
          { transform: 'scale(1)', opacity: 1 },
          { transform: 'scale(.44)', opacity: 0 },
        ],
        { duration: 280, easing: 'ease-in' },
      );
      closing.onfinish = () => {
        if (state.place === 'garden') workspace.hidden = true;
      };
    } else workspace.hidden = true;
  }
  pins.hidden = open;
  $('#zoom').hidden = open;
  $('#dock').hidden = open;
  if (open) {
    $('#desk').innerHTML = views[place](state);
    if (changed) {
      $('#desk').scrollTop = 0;
      $('#return').focus({ preventScroll: true });
      if (place === 'chat') scrollMessages();
    }
  } else if (currentView && changed) {
    document.querySelector('[data-pin="' + currentView + '"]')?.focus({ preventScroll: true });
  }
  currentView = place;
  updateMotion();
  const key = JSON.stringify([
    place,
    state.bench,
    state.grove,
    state.docs.map((v) => v.id),
    state.facts.map((v) => [v.id, v.text || v.value]),
  ]);
  if (stage && stageKey !== key) {
    const offset = place === 'greenhouse' ? state.bench * 12 : 0;
    stage.visit(place);
    stage.sync(state.docs.slice(offset), state.facts.slice(place === 'orchard' ? state.grove * 12 : 0));
    stageKey = key;
  }
}
function scrollMessages() {
  const box = $('#transcript');
  if (box) box.scrollTop = box.scrollHeight;
}
async function refresh() {
  const [sessions, docs, facts, metrics, settings] = await Promise.all(
    ['/sessions', '/documents', '/facts', '/metrics', '/settings'].map((path) => api(path)),
  );
  Object.assign(state, { sessions, docs, facts, metrics, settings });
  if (state.grove * 12 >= facts.length) state.grove = 0;
  if (state.bench * 12 >= docs.length) state.bench = 0;
  state.selection = state.selection.filter((id) => docs.some((d) => d.id === id));
  stage?.configure(settings);
}
async function loadSession(id) {
  const [messages, context] = id
    ? await Promise.all([api('/sessions/' + id + '/messages'), api('/sessions/' + id + '/context')])
    : [[], {}];
  if (state.session !== id) stage?.event('session_changed');
  Object.assign(state, { session: id, messages, context, slider: null });
  if (id) localStorage.setItem('bloom.journal', id);
  else localStorage.removeItem('bloom.journal');
}
async function newSession() {
  const item = await api('/sessions', 'POST');
  state.sessions.unshift(item);
  await loadSession(item.id);
}
async function loadModels() {
  const request = ++modelRequest;
  try {
    const data = await api('/models');
    if (request === modelRequest) {
      state.models = data.models;
      state.modelNote = '';
    }
  } catch (err) {
    if (request === modelRequest) state.modelNote = err.message;
  }
  if (state.place === 'shed') {
    const select = $('[name="preferred_model"]');
    if (select) {
      const current = select.value;
      for (const model of state.models)
        if (![...select.options].some((o) => o.value === model)) select.add(new Option(model, model));
      select.value = current;
      if (state.modelNote) select.nextElementSibling.textContent = state.modelNote;
    }
  }
}
function route() {
  state.place = Object.hasOwn(places, location.hash.slice(1)) ? location.hash.slice(1) : 'garden';
  render();
  if (state.place === 'shed' && state.ready) loadModels();
}
function modal(title, body) {
  $('#dialog-title').textContent = title;
  $('#dialog-body').innerHTML = body;
  if (!$('#dialog').open) $('#dialog').showModal();
}
function close() {
  $('#dialog').close();
}
function noBusy() {
  if (state.busy) {
    notice('A garden operation is in progress.');
    return false;
  }
  return true;
}
function history() {
  modal(
    'Conversation history',
    state.sessions
      .map(
        (item) =>
          '<div class="entry row between"><button class="text-button" data-action="open-session" data-id="' +
          e(item.id) +
          '">' +
          icon('book', 16) +
          e(item.title || 'New conversation') +
          '</button>' +
          button(
            'delete-session',
            'Delete',
            'close',
            'text-button danger',
            'data-id="' + e(item.id) + '"',
          ) +
          '</div>',
      )
      .join('') || '<p class="empty">Your conversations will be kept here.</p>',
  );
}
async function doc(id) {
  const d = await api('/documents/' + encodeURIComponent(id));
  modal(
    d.filename,
    '<p class="subtle">' +
      [
        d.file_type,
        d.page_count ? d.page_count + ' pages' : '',
        d.chunk_count + ' chunks',
        Math.ceil(d.size_bytes / 1024) + ' KB',
        d.status,
      ]
        .filter(Boolean)
        .map(e)
        .join(' · ') +
      '</p><p class="help">Planted ' +
      e(d.uploaded_at) +
      '</p>' +
      (d.warnings || []).map((v) => '<p class="error">' + e(v) + '</p>').join('') +
      '<pre class="preview">' +
      e(d.preview || '') +
      '</pre><div class="button-row">' +
      button('use-doc', 'Chat with this document', 'chat', 'primary', 'data-id="' + e(id) + '"') +
      button('delete-doc', 'Remove plant', 'close', 'secondary danger', 'data-id="' + e(id) + '"') +
      '</div>',
  );
}
function fact(id) {
  const f = state.facts.find((x) => String(x.id) === String(id));
  if (!f) return;
  modal(
    'Tend a memory',
    '<form id="fact-form" data-id="' +
      e(id) +
      '"><label class="field">Saved fact<input class="edit-input" name="text" maxlength="240" value="' +
      e(f.text || f.value) +
      '" required></label><button class="primary">Save edit</button></form><p class="help">Removing a saved fact leaves the original conversation available. Purging also removes the historical sources linked to this memory.</p><div class="button-row">' +
      button(
        'delete-fact',
        'Remove saved fact',
        'close',
        'secondary danger',
        'data-id="' + e(id) + '"',
      ) +
      button(
        'purge-fact',
        'Purge historical sources',
        'close',
        'secondary danger',
        'data-id="' + e(id) + '"',
      ) +
      '</div>',
  );
}
const verbs = {
  question_received: 'Sprout has your question.',
  retrieval_started: 'Sprout is searching your plants…',
  retrieval_completed: 'Sprout collected the matching passages.',
  prompt_augmented: 'Sprout gathered the context.',
  generation_started: 'Sprout is preparing an answer…',
  model_fallback: 'Trying the next available Groq model…',
  upload_started: 'Fern is planting a document…',
  extraction_started: 'Extracting the document text…',
  chunking_started: 'Dividing the text into passages…',
  embedding_started: 'Encoding passages locally…',
  indexing_completed: 'A plant joined the greenhouse.',
  memory_saved: 'Moss saved a memory.',
};
function processing(ev) {
  stage?.event(ev.event, ev);
  let message = verbs[ev.event];
  if (ev.event === 'ocr_started') message = `Reading page ${ev.page} of ${ev.page_count} with local OCR…`;
  if (ev.event === 'retrieval_completed' && !ev.count) message = 'No matching passages found.';
  if (message) {
    state.status = message;
    const status = $('.activity');
    if (status) status.textContent = state.status;
  }
  if (ev.event === 'operation_failed') state.error = ev.message || 'The operation failed.';
}
let sound;
function chime() {
  if (!state.settings.sound || !sound) return;
  const osc = sound.createOscillator(),
    gain = sound.createGain(),
    t = sound.currentTime;
  osc.frequency.setValueAtTime(660, t);
  osc.frequency.exponentialRampToValueAtTime(880, t + 0.12);
  gain.gain.setValueAtTime(0.044, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
  osc.connect(gain).connect(sound.destination);
  osc.start();
  osc.stop(t + 0.26);
}
function audioReady() {
  if (state.settings.sound && window.AudioContext) {
    sound ??= new AudioContext();
    sound.resume().catch(() => {});
  }
}
async function send() {
  const q = state.draft.trim();
  if (!q || !noBusy()) return;
  audioReady();
  Object.assign(state, { busy: true, error: '', status: 'Opening the journal…' });
  let answered = false;
  try {
    if (!state.session) await newSession();
    state.messages.push({ role: 'user', content: q });
    state.draft = '';
    render();
    scrollMessages();
    await stream(
      '/chat',
      { session_id: state.session, question: q, mode: state.mode, document_ids: state.selection },
      (ev) => {
        processing(ev);
        if (ev.event === 'generation_completed') {
          answered = true;
          state.messages.push({ role: 'assistant', content: ev.answer, sources: ev.sources });
          chime();
        }
      },
    );
    if (!answered) throw Error('The response ended before an answer arrived.');
  } catch (err) {
    state.error = err.message;
    if (!answered) {
      state.draft = q;
      stage?.event('operation_failed');
    }
  } finally {
    try {
      await refresh();
      await loadSession(state.session);
    } catch (err) {
      state.error = state.error || err.message;
    }
    state.busy = false;
    state.status = '';
    render();
    scrollMessages();
    if (state.place === 'chat') $('#question')?.focus({ preventScroll: true });
  }
}
async function upload(files) {
  if (!files?.length || !noBusy()) return;
  audioReady();
  const form = new FormData();
  for (const f of files) form.append('files', f);
  Object.assign(state, { busy: true, error: '', status: 'Receiving documents…' });
  render();
  try {
    let indexed = 0;
    await stream('/documents', form, (event) => {
      if (event.event === 'indexing_completed') indexed++;
      processing(event);
    });
    if (indexed !== files.length) throw Error('The connection closed before all files were indexed.');
    state.bench = 0;
    chime();
    notice('Your documents are indexed.');
  } catch (err) {
    state.error = err.message;
    notice(err.message);
    stage?.event('operation_failed');
  } finally {
    state.busy = false;
    state.status = '';
    await refresh();
    render();
  }
}
const picker = document.createElement('input');
picker.type = 'file';
picker.multiple = true;
picker.accept = '.pdf,.txt,.docx';
picker.hidden = true;
document.body.append(picker);
picker.addEventListener('change', () => {
  upload([...picker.files]).catch((err) => notice(err.message));
  picker.value = '';
});
async function act(action, node) {
  const id = node.dataset.id;
  if (action === 'zoom-in' || action === 'zoom-out') {
    stage?.zoom(action === 'zoom-in' ? 0.12 : -0.12);
    return;
  }
  if (action === 'start-chat') {
    close();
    location.hash = 'chat';
    return;
  }
  if (action === 'sprout' || action === 'pip') {
    activate(action);
    return;
  }
  if (action === 'history') {
    history();
    return;
  }
  if (action === 'doc') {
    await doc(id);
    return;
  }
  if (action === 'fact') {
    fact(id);
    return;
  }
  if (action === 'copy') {
    await navigator.clipboard.writeText(state.messages[Number(node.dataset.index)].content);
    notice('Answer copied.');
    return;
  }
  if (!noBusy()) return;
  if (action === 'suggest') {
    state.draft = node.dataset.text;
    $('#question').value = state.draft;
    $('#question').focus();
    return;
  }
  if (action === 'upload') {
    picker.click();
    return;
  }
  if (action === 'next-grove') {
    state.grove = (state.grove + 1) % Math.ceil(state.facts.length / 12);
    render();
    return;
  }
  if (action === 'next-bench') {
    state.bench = (state.bench + 1) % Math.ceil(state.docs.length / 12);
    render();
    return;
  }
  if (action === 'mode') {
    state.mode = id;
    state.error = '';
    render();
    return;
  }
  if (action === 'new') {
    await newSession();
    state.error = '';
    state.draft = '';
    render();
    $('#question')?.focus();
    return;
  }
  if (action === 'open-session') {
    await loadSession(id);
    location.hash = 'chat';
    state.draft = '';
    state.error = '';
    close();
    render();
    scrollMessages();
    return;
  }
  if (action === 'use-doc') {
    state.mode = 'document';
    state.selection = [id];
    close();
    if (state.place === 'chat') render();
    else location.hash = 'chat';
    return;
  }
  const deletes = {
    'delete-doc': [
      'Remove this plant?',
      'Its document and searchable passages will be removed. Prior chat replies may contain quoted text.',
      '/documents/' + id,
    ],
    'delete-session': [
      'Delete this journal?',
      'This removes the session and its conversation history.',
      '/sessions/' + id,
    ],
    'delete-fact': [
      'Remove saved fact?',
      'Conversation history will retain the original mention.',
      '/facts/' + id,
    ],
    'purge-fact': [
      'Purge memory and its sources?',
      'Across all journals, this removes entire turns that recorded or mention this fact, including earlier versions of its value.',
      '/facts/' + id + '?purge=true',
    ],
  };
  if (deletes[action]) {
    const [title, description, path] = deletes[action];
    modal(
      title,
      '<p>' +
        description +
        '</p><div class="button-row">' +
        button('confirm-remove', 'Confirm removal', 'check', 'primary', 'data-path="' + e(path) + '"') +
        button('cancel', 'Cancel', 'close') +
        '</div>',
    );
    return;
  }
  if (action === 'confirm-remove') {
    await api(node.dataset.path, 'DELETE');
    if (node.dataset.path.startsWith('/documents/')) stage?.event('session_changed');
    close();
    await refresh();
    await loadSession(
      state.sessions.some((x) => x.id === state.session) ? state.session : state.sessions[0]?.id || null,
    );
    state.error = '';
    render();
    if (state.place === 'orchard') stage?.event('memory_saved');
    notice('Removed from the garden.');
    return;
  }
  if (action === 'cancel') {
    close();
    return;
  }
  if (action === 'rebuild') {
    state.busy = true;
    node.disabled = true;
    try {
      await stream('/documents/rebuild', {}, processing);
      await refresh();
      notice('The index was rebuilt.');
    } finally {
      state.busy = false;
      state.status = '';
      render();
    }
  }
}
document.addEventListener('click', (ev) => {
  const node = ev.target.closest('[data-action]');
  if (node) act(node.dataset.action, node).catch((err) => notice(err.message));
});
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'question') state.draft = ev.target.value;
  if (ev.target.id === 'window-slider') {
    state.slider = Number(ev.target.value);
    const fresh = document.createElement('template');
    fresh.innerHTML = orchard(state);
    for (const selector of ['#window-label', '#window-preview']) {
      $(selector).replaceWith(fresh.content.querySelector(selector));
    }
  }
});
document.addEventListener('change', (ev) => {
  if (ev.target.dataset.doc) {
    const id = ev.target.dataset.doc;
    state.selection = ev.target.checked
      ? [...state.selection, id]
      : state.selection.filter((v) => v !== id);
    ev.target.closest('details').querySelector('summary').textContent = state.selection.length
      ? state.selection.length + ' document(s) selected'
      : 'Search all documents';
  }
});
document.addEventListener('keydown', (ev) => {
  if (ev.target.id === 'question' && ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) {
    ev.preventDefault();
    send().catch((err) => notice(err.message));
  }
});
document.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  try {
    if (ev.target.id === 'ask-form') {
      await send();
      return;
    }
    if (!noBusy()) return;
    if (ev.target.id === 'settings-form') {
      const data = Object.fromEntries(new FormData(ev.target));
      for (const key of [
        'window_size',
        'input_budget',
        'output_budget',
        'temperature',
        'top_k',
        'threshold',
        'chunk_size',
        'chunk_overlap',
      ])
        data[key] = Number(data[key]);
      for (const key of ['animations', 'reduced_motion', 'sound'])
        data[key] = ev.target.elements[key].checked;
      state.settings = await api('/settings', 'PATCH', data);
      stage?.configure(state.settings);
      if (state.session) await loadSession(state.session);
      notice('Workbench settings saved.');
      render();
    }
    if (ev.target.id === 'fact-form') {
      await api('/facts/' + ev.target.dataset.id, 'PATCH', {
        text: new FormData(ev.target).get('text'),
      });
      close();
      stage?.event('memory_saved');
      await refresh();
      await loadSession(state.session);
      render();
      notice('Memory updated.');
    }
  } catch (err) {
    notice(err.message);
  }
});
for (const name of ['dragover', 'dragleave', 'drop'])
  document.addEventListener(name, (ev) => {
    const drop = ev.target.closest('#drop');
    if (!drop) return;
    ev.preventDefault();
    drop.classList.toggle('over', name === 'dragover');
    if (name === 'drop') upload([...ev.dataTransfer.files]).catch((err) => notice(err.message));
  });
$('#close-dialog').innerHTML = icon('close', 16);
$('#close-dialog').onclick = close;
$('#brand-leaf').innerHTML = icon('sprout', 33);

$('#motion').onclick = async () => {
  try {
    state.settings = await api('/settings', 'PATCH', {
      animations: state.settings.animations === false,
    });
    stage?.configure(state.settings);
    if (state.place === 'shed')
      $('#settings-form').elements.animations.checked = state.settings.animations;
    updateMotion();
  } catch (err) {
    notice(err.message);
  }
};
window.addEventListener('hashchange', route);
route();
import('./world/stage.js')
  .then(({ createStage }) => {
    stage = createStage($('#stage'), activate);
    stage.configure(state.settings);
    render();
  })
  .catch(() => {
    document.body.classList.add('fallback');
    $('#stage').textContent = 'Bloom';
    $('#zoom').hidden = true;
  });
try {
  await refresh();
  const last = localStorage.getItem('bloom.journal');
  await loadSession(state.sessions.find((x) => x.id === last)?.id || state.sessions[0]?.id || null);
  state.ready = true;
  document.body.dataset.ready = 'true';
  render();
  if (state.place === 'shed') loadModels();
} catch (err) {
  state.error = err.message;
  render();
  notice('Workspace connection failed. ' + err.message);
}
