const LIMIT = 5 * 1024 * 1024;
const encoder = new TextEncoder();
const reply = (status, body = {}, extra = {}) => Response.json(body, {
  status, headers: { 'Cache-Control': 'no-store', ...extra }
});

async function readBody(request) {
  if (+request.headers.get('Content-Length') > LIMIT) return undefined;
  const reader = request.body?.getReader();
  if (!reader) throw Error();
  let size = 0, text = '';
  const decoder = new TextDecoder('utf-8', { fatal: true });
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > LIMIT) { await reader.cancel(); return undefined; }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode(), (k, v) => {
    if (['__proto__', 'constructor', 'prototype', 'toString', 'valueOf'].includes(k) ||
        (typeof v === 'number' && !Number.isFinite(v))) throw Error();
    return v;
  });
}

const object = v => v && typeof v === 'object' && !Array.isArray(v);
async function save(db, request) {
  let data;
  try { data = await readBody(request); } catch { return reply(400); }
  if (data === undefined) return reply(413);
  if (!object(data)) return reply(400);
  const { version, db: base, docs } = data;
  if (!Number.isSafeInteger(version) || version < 0 || typeof base !== 'string' || !/^[0-9a-f]{32}$/.test(base) || !object(docs)) return reply(400);
  const entries = Object.entries(docs);
  if (entries.length > 30000 || encoder.encode(JSON.stringify(data)).length > LIMIT) return reply(413);
  // D1 limits individual SQL values. Keep each JSON parameter below the row limit.
  const chunks = [];
  let rows = [], bytes = 2;
  for (const [id, doc] of entries) {
    if (!/^(?:me|intro|day|cards|les|calc|free|c_[a-zA-Z0-9_-]{1,158})$/.test(id) || !object(doc) ||
        (doc.t != null && (!Number.isSafeInteger(doc.t) || doc.t < 0))) return reply(400);
    const row = JSON.stringify([id, doc]), n = encoder.encode(row).length + 1;
    if (n > 1800000) return reply(413);
    if (rows.length && bytes + n > 1000000) { chunks.push('[' + rows.join(',') + ']'); rows = []; bytes = 2; }
    rows.push(row); bytes += n;
  }
  if (rows.length) chunks.push('[' + rows.join(',') + ']');
  // D1 batch is transactional. Each write sees the same version until the final CAS.
  // db changes only when the database is recreated, so an old base never matches it.
  const guard = '(SELECT version FROM link_progress_meta WHERE id=1 AND db=?)=?';
  const result = await db.batch([
    db.prepare('DELETE FROM link_progress_docs WHERE ' + guard).bind(base, version),
    ...chunks.map(chunk => db.prepare(
      "INSERT INTO link_progress_docs(id,body) SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?) WHERE " + guard
    ).bind(chunk, base, version)),
    db.prepare('UPDATE link_progress_meta SET version=version+1 WHERE id=1 AND db=? AND version=?').bind(base, version)
  ]);
  return result.at(-1).meta.changes === 1 ? reply(200, { version: version + 1, db: base }) : reply(409);
}

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  if (url.protocol !== 'https:' && !['localhost', '127.0.0.1'].includes(url.hostname)) return reply(400);
  const { PROGRESS: db, SYNC_KEY: key } = env;
  if (!db || typeof key !== 'string' || !/^[A-Za-z0-9_-]{43,}$/.test(key)) return reply(503);
  const token = request.headers.get('Authorization') || '';
  const wanted = 'Bearer ' + key;
  let diff = wanted.length ^ token.length;
  for (let i = 0; i < wanted.length; i++) diff |= wanted.charCodeAt(i) ^ token.charCodeAt(i);
  if (diff) return reply(401, {}, { 'WWW-Authenticate': 'Bearer' });
  if (!['GET', 'PUT'].includes(request.method)) return reply(405, {}, { Allow: 'GET, PUT' });
  try {
    await db.batch([
      db.prepare('CREATE TABLE IF NOT EXISTS link_progress_meta (id INTEGER PRIMARY KEY, version INTEGER NOT NULL, db TEXT NOT NULL)'),
      db.prepare('CREATE TABLE IF NOT EXISTS link_progress_docs (id TEXT PRIMARY KEY, body TEXT NOT NULL)'),
      db.prepare('INSERT OR IGNORE INTO link_progress_meta(id,version,db) VALUES(1,0,lower(hex(randomblob(16))))')
    ]);
    if (request.method === 'PUT') return await save(db, request);
    const [meta, rows] = await db.batch([
      db.prepare('SELECT version,db FROM link_progress_meta WHERE id=1'),
      db.prepare('SELECT id,body FROM link_progress_docs')
    ]);
    const docs = Object.fromEntries(rows.results.map(r => [r.id, JSON.parse(r.body)]));
    return reply(200, { version: meta.results[0].version, db: meta.results[0].db, docs });
  } catch { return reply(503); }
}
