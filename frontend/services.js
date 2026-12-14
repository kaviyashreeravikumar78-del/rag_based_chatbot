export const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
async function checked(path, options) {
  const res = await fetch('/api' + path, options);
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const detail = Array.isArray(data.detail) ? data.detail.map((x) => x.msg).join('. ') : data.detail;
    throw Error(detail || data.message || 'The workspace could not complete this request.');
  }
  return res;
}
export async function api(path, method = 'GET', data) {
  const res = await checked(path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined,
  });
  return res.status === 204 ? null : res.json();
}
export async function stream(path, data, onEvent) {
  const form = data instanceof FormData;
  const res = await checked(path, {
    method: 'POST',
    headers: form ? {} : { 'Content-Type': 'application/json' },
    body: form ? data : JSON.stringify(data),
  });
  const reader = res.body.getReader(),
    decoder = new TextDecoder();
  let pending = '',
    failure = '';
  function parse(line) {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    onEvent(event);
    if (event.event === 'operation_failed') failure = event.message || 'Processing failed.';
  }
  while (true) {
    const { done, value } = await reader.read();
    pending += decoder.decode(value, { stream: !done });
    const lines = pending.split('\n');
    pending = lines.pop();
    lines.forEach(parse);
    if (done) {
      parse(pending);
      break;
    }
  }
  if (failure) throw Error(failure);
}
export function markdown(value) {
  // Escape all source characters before introducing a fixed subset of markup.
  const chunks = String(value).split(/^```[^\n]*$/m);
  return chunks
    .map((part, i) => {
      if (i % 2) return '<pre><code>' + escapeHtml(part.trimEnd()) + '</code></pre>';
      const inline = (line) =>
        escapeHtml(line)
          .replace(/`([^`]+)`/g, '<code>$1</code>')
          .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
          .replace(/\*([^*]+)\*/g, '<em>$1</em>');
      let result = '',
        list = '';
      const close = () => {
        if (list) {
          result += '</' + list + '>';
          list = '';
        }
      };
      for (const line of part.split('\n')) {
        const item = line.match(/^\s*([-*]|\d+\.)\s+(.+)/);
        if (item) {
          const kind = /\d/.test(item[1]) ? 'ol' : 'ul';
          if (kind !== list) {
            close();
            list = kind;
            result += '<' + kind + '>';
          }
          result += '<li>' + inline(item[2]) + '</li>';
          continue;
        }
        close();
        if (/^#{1,6}\s/.test(line)) result += '<h3>' + inline(line.replace(/^#+\s/, '')) + '</h3>';
        else if (line.trim()) result += '<p>' + inline(line) + '</p>';
      }
      close();
      return result;
    })
    .join('');
}
