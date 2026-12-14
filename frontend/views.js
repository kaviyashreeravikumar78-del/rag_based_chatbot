import { icon } from './icons.js';
import { escapeHtml as e, markdown } from './services.js';
export const places = {
  garden: {
    name: 'The Garden',
    nav: 'Garden',
    icon: 'garden',
    keeper: 'Sprout & Pip',
    description: 'Every question is a little seed of knowledge.',
    action: 'Ask Sprout',
    target: 'ask',
  },
  greenhouse: {
    name: 'The Greenhouse',
    nav: 'Greenhouse',
    icon: 'house',
    keeper: 'Fern',
    description: 'Plant a document. Grow a collection you can ask about.',
    action: 'Plant a document',
    target: 'upload',
  },
  orchard: {
    name: 'Memory Orchard',
    nav: 'Orchard',
    icon: 'tree',
    keeper: 'Moss',
    description: 'Tend the things you want your garden to remember.',
    action: 'Inspect memory',
    target: 'workspace',
  },
  pond: {
    name: 'Research Pond',
    nav: 'Pond',
    icon: 'pond',
    keeper: 'Sprout & Pip',
    description: 'Follow a question from its first ripple to its answer.',
    action: 'Trace a question',
    target: 'journey',
  },
  shed: {
    name: 'Garden Shed',
    nav: 'Shed',
    icon: 'shed',
    keeper: 'Sprout',
    description: 'Set up the tools that keep your garden growing.',
    action: 'Adjust settings',
    target: 'workspace',
  },
};
export function button(action, label, symbol, cl = 'secondary', extra = '') {
  return (
    '<button type="button" aria-label="' +
    e(label) +
    '" data-action="' +
    action +
    '" class="' +
    cl +
    '" ' +
    extra +
    '>' +
    icon(symbol, 16) +
    '<span>' +
    e(label) +
    '</span></button>'
  );
}
const head = (title, symbol, tools = '') =>
  '<div class="panel-head"><div class="heading-with-icon">' +
  icon(symbol, 21) +
  '<h2>' +
  title +
  '</h2></div>' +
  tools +
  '</div>';
export function side(s) {
  const link = (name, desc) =>
    '<a class="trail" href="#' +
    name +
    '"><span class="stamp">' +
    icon(places[name].icon, 21) +
    '</span><span><strong>' +
    places[name].name +
    '</strong><small>' +
    desc +
    '</small></span>' +
    icon('chev', 14) +
    '</a>';
  return (
    '<aside class="side"><div class="side-title">' +
    icon('book', 21) +
    '<h2>Garden almanac</h2></div><div class="ledger">' +
    [
      [s.metrics.indexed_documents, 'Documents'],
      [s.metrics.saved_memories, 'Memories'],
      [s.sessions.length, 'Journals'],
    ]
      .map(([v, label]) => '<div><strong>' + e(v ?? '—') + '</strong><small>' + label + '</small></div>')
      .join('') +
    '</div><div class="section-mark">Around the garden</div>' +
    link('greenhouse', 'Plant and explore documents') +
    link('orchard', 'Tend your saved memories') +
    link('pond', 'Follow the RAG journey') +
    '</aside>'
  );
}
export function sources(items = []) {
  if (!items.length) return '';
  return (
    '<div class="sources">' +
    items
      .map(
        (v, i) =>
          '<details><summary>' +
          e(v.label || '[' + (i + 1) + ']') +
          ' ' +
          e(v.filename) +
          (v.page ? ' · p. ' + e(v.page) : '') +
          ' · ' +
          Number(v.score ?? 0).toFixed(3) +
          '</summary><blockquote>' +
          e(v.text) +
          '</blockquote><small>Chunk ' +
          e(v.chunk_id) +
          '</small></details>',
      )
      .join('') +
    '</div>'
  );
}
export function message(m, i, copy = true) {
  const assistant = m.role === 'assistant';
  return (
    '<article class="message ' +
    (assistant ? 'assistant' : 'user') +
    '"><span class="micro">' +
    (assistant ? 'Sprout' : 'You') +
    '</span>' +
    markdown(m.content) +
    sources(m.sources || []) +
    (assistant && copy
      ? button('copy', 'Copy answer', 'copy', 'text-button copy', 'data-index="' + i + '"')
      : '') +
    '</article>'
  );
}
export function journal(s) {
  const mode = (id, name, symbol) =>
    button(
      'mode',
      name,
      symbol,
      'tab ' + (id === s.mode ? 'active' : ''),
      'aria-pressed="' + (id === s.mode) + '" data-id="' + id + '"',
    );
  const suggestions = ['How does RAG work?', 'Explain AI memory'];
  const docTips = ['Summarize my documents', 'What are the key ideas?'];
  const active = s.mode === 'document';
  const filters = active
    ? '<div class="doc-filter">' +
      (s.docs.length
        ? '<details><summary>' +
          e(s.selection.length ? s.selection.length + ' document(s) selected' : 'Search all documents') +
          '</summary>' +
          s.docs
            .map(
              (d) =>
                '<label><input type="checkbox" data-doc="' +
                e(d.id) +
                '" ' +
                (s.selection.includes(d.id) ? 'checked' : '') +
                '> ' +
                e(d.filename) +
                '</label>',
            )
            .join('') +
          '</details>'
        : '<a class="text-button" href="#greenhouse">Plant your first document in the greenhouse ' +
          icon('arrow', 14) +
          '</a>') +
      '</div>'
    : '';
  const opening =
    '<div class="welcome"><div class="speaker"><span class="avatar">' +
    icon('sprout', 23) +
    '</span> Sprout <span class="subtle">· Your garden guide</span></div><h3>What shall we grow today?</h3><p>' +
    (active
      ? 'Ask a question about the documents in your greenhouse.'
      : 'Ask a question, explore an idea, or learn from your documents.') +
    '</p><div class="suggestions">' +
    (active ? docTips : suggestions)
      .map((t) => button('suggest', t, 'leaf', 'chip', 'data-text="' + e(t) + '"'))
      .join('') +
    '</div></div>';
  return (
    '<section class="panel"><div class="journal-head"><div class="heading-with-icon">' +
    icon('book', 22) +
    '<h2>Garden journal</h2></div><div class="heading-tools">' +
    button('history', 'History', 'clock', 'text-button') +
    button('new', 'New chat', 'plus') +
    '</div></div><div class="tabs">' +
    mode('general', 'General chat', 'chat') +
    mode('document', 'Document chat', 'file') +
    '</div>' +
    filters +
    (s.messages.length
      ? '<div class="transcript" id="transcript" aria-label="Conversation">' +
        s.messages.map((m, i) => message(m, i)).join('') +
        '</div>'
      : opening) +
    (s.status ? '<p class="activity" role="status">' + e(s.status) + '</p>' : '') +
    (s.error ? '<p class="error" role="alert">' + e(s.error) + '</p>' : '') +
    '<form class="composer" id="ask-form"><div class="input-frame"><textarea rows="1" maxlength="12000" id="question" aria-label="Question for Sprout" placeholder="Ask Sprout a question…">' +
    e(s.draft) +
    '</textarea><button class="primary send" aria-label="Send question" ' +
    (s.busy ? 'disabled' : '') +
    '>' +
    icon('send', 18) +
    '</button></div><div class="footnote"><span>' +
    icon('seed', 13) +
    ' ' +
    e(s.metrics.active_model || 'Groq · model selected on first reply') +
    '</span><span>Enter to send</span></div></form></section>'
  );
}
export function greenhouse(s) {
  return (
    '<section class="panel">' +
    head('Planting bench', 'house') +
    '<div class="body"><button type="button" class="upload" id="drop" data-action="upload">' +
    icon('upload', 26) +
    '<strong>Drop documents here or browse files</strong><small>PDF, TXT and DOCX · 16 MiB per file · 64 MiB per batch</small></button><p class="help">Embeddings stay on this device. Document chat sends selected passages to Groq.</p>' +
    (s.status ? '<p class="activity" role="status">' + e(s.status) + '</p>' : '') +
    (s.error ? '<p class="error" role="alert">' + e(s.error) + '</p>' : '') +
    '<div class="row between"><h3>Your plants</h3>' +
    (s.docs.length > 12
      ? button(
          'next-bench',
          'Planting bench ' + (s.bench + 1) + ' of ' + Math.ceil(s.docs.length / 12),
          'rotate',
        )
      : '') +
    '</div><div class="entries">' +
    (s.docs.length
      ? s.docs
          .map(
            (d) =>
              '<div class="entry"><button class="list-row" data-action="doc" data-id="' +
              e(d.id) +
              '">' +
              icon('sprout', 22) +
              '<span><strong>' +
              e(d.filename) +
              '</strong><small>' +
              e(d.file_type) +
              ' · ' +
              e(d.chunk_count) +
              ' chunks · ' +
              e(d.status) +
              '</small></span>' +
              icon('chev', 15) +
              '</button></div>',
          )
          .join('')
      : '<p class="empty">Your planting spaces are open. Each indexed document grows a plant here.</p>') +
    '</div></div></section>'
  );
}
export function orchard(s) {
  const ctx = s.context || {},
    full = s.messages,
    turns = Math.floor(full.length / 2),
    window = s.settings.window_size || 3;
  const span = Math.min(s.slider ?? turns, turns),
    start = Math.max(0, span - window);
  const title = turns
    ? 'Inspect the window after turn ' + span
    : 'The first ' + window + ' turns will appear here';
  return (
    '<section class="panel">' +
    head('Memory notebook', 'memory', button('history', 'Sessions', 'clock', 'text-button')) +
    '<div class="body"><h3>Saved fact trees</h3><div class="entries">' +
    (s.facts.length
      ? s.facts
          .map(
            (f) =>
              '<div class="entry"><button class="list-row" data-action="fact" data-id="' +
              e(f.id) +
              '">' +
              icon('tree') +
              '<span>' +
              e(f.text || f.value) +
              '</span>' +
              icon('chev', 15) +
              '</button></div>',
          )
          .join('')
      : '<p class="empty">Introduce yourself in the garden. Moss can save a name or preference for later conversations.</p>') +
    '</div><h3>Sliding context window</h3><p class="help">Move through this journal to see which complete turns fit. Saved facts stay available at every position.</p><label class="field">' +
    e(title) +
    '<input type="range" min="0" max="' +
    turns +
    '" value="' +
    span +
    '" id="window-slider" ' +
    (!turns ? 'disabled' : '') +
    '></label><div class="window-bar">' +
    Array.from({ length: Math.min(span, 60) }, (_, i) => {
      const n = Math.max(0, span - 60) + i;
      return '<span class="' + (n >= start ? 'current' : '') + '">Turn ' + (n + 1) + '</span>';
    }).join('') +
    '</div>' +
    full
      .slice(start * 2, span * 2)
      .map((m) => message(m, 0, false))
      .join('') +
    '<details><summary>Rolling summary</summary><p>' +
    e(ctx.summary || 'A summary grows as older turns leave the window.') +
    '</p></details><details><summary>Full conversation history · ' +
    full.length +
    ' messages</summary>' +
    full.map((m) => message(m, 0, false)).join('') +
    '</details></div></section>'
  );
}
const stages = {
  question_received: 'Question received',
  retrieval_query: 'Search wording',
  retrieval_started: 'Search started',
  query_embedding_started: 'Encode the question',
  query_embedding_completed: 'Question vector ready',
  faiss_search_started: 'FAISS similarity search',
  retrieval_completed: 'Matching passages',
  prompt_augmented: 'Build the model context',
  generation_started: 'Prepare the answer',
  model_attempt: 'Groq request',
  model_fallback: 'Switch models',
  model_usage: 'Groq response',
  memory_saved: 'Save profile facts',
  generation_completed: 'Answer delivered',
  operation_failed: 'Processing stopped',
};

function journeyStep(step) {
  const details = [];
  if (step.question) details.push(step.question);
  if (step.query) details.push(step.query);
  if (step.model) details.push(step.model);
  if (step.count != null) details.push('Items included · ' + step.count);
  if (step.dimensions) details.push('Vector dimensions · ' + step.dimensions);
  if (step.input_tokens != null)
    details.push(step.input_tokens + ' input tokens, ' + step.output_tokens + ' output tokens');
  if (step.answer) details.push(step.answer);
  const explanation = {
    retrieval_started: 'The search uses the documents selected in the journal.',
    query_embedding_started: 'MiniLM converts the search wording to a vector on this device.',
    faiss_search_started: 'FAISS compares normalized vectors and ranks passages by cosine similarity.',
    generation_started: 'The prompt includes the current question and the context that fits the budget.',
    operation_failed: 'The journal shows the error returned by the operation.',
  };
  if (explanation[step.event]) details.push(explanation[step.event]);
  return (
    '<details class="journey-step"><summary>' +
    e(stages[step.event] || step.event.replaceAll('_', ' ')) +
    '<small>+' +
    e(step.elapsed_ms) +
    ' ms</small></summary><p>' +
    details.map(e).join('<br>') +
    '</p></details>'
  );
}

export function pond(s) {
  const m = s.metrics;
  const items = [
    ['Indexed documents', 'indexed_documents'],
    ['Passages', 'total_chunks'],
    ['Vector dimensions', 'embedding_dimensions'],
    ['Saved facts', 'saved_memories'],
    ['API requests', 'api_requests'],
    ['Fallbacks', 'fallback_count'],
    ['Input tokens', 'input_tokens'],
    ['Output tokens', 'output_tokens'],
    ['Active model', 'active_model'],
    ['Retrieval (ms)', 'retrieval_latency_ms'],
    ['Generation (ms)', 'generation_latency_ms'],
  ];
  return (
    '<section class="panel">' +
    head('Observation log', 'pond') +
    '<div class="body"><div class="metrics">' +
    items
      .map(
        ([label, k]) =>
          '<div class="metric"><strong>' +
          e(m[k] ?? '—') +
          '</strong><small>' +
          label +
          '</small></div>',
      )
      .join('') +
    '</div><h3 id="journey" tabindex="-1">RAG journey</h3><p class="help">Inspect the recorded stages from the latest question.</p>' +
    ((m.journey || []).length
      ? '<div class="journey-line">' + m.journey.map(journeyStep).join('') + '</div>'
      : '<p class="empty">Ask Sprout a question to begin a journey.</p>') +
    sources(m.sources || []) +
    '</div></section>'
  );
}
const numeric = [
  [
    'window_size',
    'Conversation turns',
    'Complete question-and-answer pairs available as recent history.',
  ],
  [
    'input_budget',
    'Context token budget',
    'Estimated token allowance, including the reserved answer space.',
  ],
  ['output_budget', 'Output token reserve', 'Maximum tokens to reserve for each generated answer.'],
  ['temperature', 'Temperature', 'Lower values keep wording more consistent.'],
  ['top_k', 'Passages to retrieve', 'Maximum number of matching chunks to consider.'],
  ['threshold', 'Similarity threshold', 'Minimum cosine similarity for a passage to qualify.'],
  ['chunk_size', 'Chunk size', 'Tokenizer units in each indexed passage.'],
  ['chunk_overlap', 'Chunk overlap', 'Units shared between neighboring chunks.'],
];
export function shed(s) {
  const f = s.settings;
  const models = [...new Set([f.preferred_model, ...s.models].filter(Boolean))];
  return (
    '<section class="panel">' +
    head('Workbench settings', 'settings') +
    '<form id="settings-form" class="body"><label class="field"><span>Preferred Groq model</span><select name="preferred_model"><option value="">Automatic selection</option>' +
    models
      .map((id) => '<option ' + (id === f.preferred_model ? 'selected' : '') + '>' + e(id) + '</option>')
      .join('') +
    '</select><small>' +
    e(s.modelNote || 'BLOOM checks availability and falls back when a model cannot answer.') +
    '</small></label><div class="fields">' +
    numeric
      .map(
        ([key, label, help]) =>
          '<label class="field"><span>' +
          label +
          '</span><input name="' +
          key +
          '" type="number" step="' +
          (['threshold', 'temperature'].includes(key) ? '0.01' : '1') +
          '" required value="' +
          e(f[key]) +
          '" title="' +
          help +
          '"><small>' +
          help +
          '</small></label>',
      )
      .join('') +
    '</div><h3>Garden atmosphere</h3><label class="field"><span>Graphics quality</span><select name="graphics"><option value="full">Full miniature</option><option value="light" ' +
    (f.graphics === 'light' ? 'selected' : '') +
    '>Lightweight miniature</option></select></label>' +
    [
      ['animations', 'Animate the garden'],
      ['reduced_motion', 'Reduce motion'],
      ['sound', 'Play a sound on completion'],
    ]
      .map(
        ([k, label]) =>
          '<label class="field"><span><input type="checkbox" name="' +
          k +
          '" ' +
          (f[k] ? 'checked' : '') +
          '> ' +
          label +
          '</span></label>',
      )
      .join('') +
    '<p class="help">Chunk settings apply to new uploads. Rebuild existing plants to apply them across your collection.</p><div class="button-row"><button class="primary">Save settings</button>' +
    button('rebuild', 'Rebuild index', 'rotate') +
    '</div></form></section>'
  );
}
