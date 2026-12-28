import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { onRequest } from '../functions/api/progress.js';

const sql = new DatabaseSync(':memory:');
const db = {
  prepare(query) {
    return { query, args: [], bind(...args) { this.args = args; return this; } };
  },
  async batch(list) {
    sql.exec('BEGIN');
    try {
      const result = list.map(({ query, args }) => {
        const stmt = sql.prepare(query);
        return query.startsWith('SELECT') ? { results: stmt.all(...args) } : { meta: stmt.run(...args) };
      });
      sql.exec('COMMIT');
      return result;
    } catch (error) { sql.exec('ROLLBACK'); throw error; }
  }
};
const key = 'a'.repeat(43);
function send(body, token = key, env = { PROGRESS: db, SYNC_KEY: key }, url = 'https://test/api/progress') {
  const request = new Request(url, { method: body === undefined ? 'GET' : 'PUT',
    headers: { Authorization: 'Bearer ' + token }, body: JSON.stringify(body) });
  return onRequest({ request, env });
}
assert.equal((await send(undefined, key, {})).status, 503);
assert.equal((await send(undefined, key, { PROGRESS: db, SYNC_KEY: 'abc' })).status, 503);
assert.equal((await send(undefined, 'wrong')).status, 401);
assert.equal((await send(undefined, key, undefined, 'http://test/api/progress')).status, 400);
assert.equal((await send(undefined, key, undefined, 'http://localhost:8788/api/progress')).status, 200);
const empty = await send();
assert.equal(empty.headers.get('Cache-Control'), 'no-store');
assert.equal(empty.headers.has('Access-Control-Allow-Origin'), false);
const first = await empty.json(), id = first.db;
assert.match(id, /^[0-9a-f]{32}$/);
assert.deepEqual(first, { version: 0, db: id, docs: {} });
const inputs = [1,2].map(t => ({ version: 0, db: id, docs: { me: { t }, c_test: { a: 2 } } }));
const race = await Promise.all(inputs.map(v => send(v)));
assert.deepEqual(race.map(r => r.status).sort(), [200,409]);
const winner = race.findIndex(r => r.status === 200);
assert.deepEqual(await race[winner].json(), { version: 1, db: id });
const got = { version: 1, db: id, docs: inputs[winner].docs };
assert.deepEqual(await (await send()).json(), got);
// Снимок от другой (пересозданной) базы не принимается даже с тем же номером версии.
assert.equal((await send({ version: 1, db: 'f'.repeat(32), docs: {} })).status, 409);
assert.equal((await send({ version: 1, docs: {} })).status, 400);
assert.deepEqual(await (await send()).json(), got);
assert.equal((await send(null)).status, 400);
for (const docs of [[], { me: [] }, { bad: {} }, { me: { constructor: {} } }]) {
  assert.equal((await send({ version: 1, db: id, docs })).status, 400);
}
assert.equal((await send({ version: 1, db: id, docs: { me: { s: 'я'.repeat(1600000) } } })).status, 413);
assert.equal((await send({ version: 1, db: id, docs: Object.fromEntries(Array.from({length:30001}, (_,i)=>['c_'+i,{}])) })).status, 413);
sql.exec("CREATE TRIGGER fail BEFORE INSERT ON link_progress_docs BEGIN SELECT RAISE(ABORT, 'failure'); END");
assert.equal((await send(got)).status, 503);
assert.deepEqual(await (await send()).json(), got);
sql.exec('DROP TRIGGER fail');
const docs = { intro: {}, les: {}, calc: {}, day: {}, cards: {}, free: {}, c_one: { sgf: 'a'.repeat(1100000) }, c_two: { sgf: 'b'.repeat(1100000) } };
assert.equal((await send({ version: 1, db: id, docs })).status, 200);
assert.deepEqual(await (await send()).json(), { version: 2, db: id, docs });
assert.equal((await send({version:2, db: id, docs:{}})).status, 200);
assert.deepEqual(await (await send()).json(), { version: 3, db: id, docs: {} });
sql.close();
console.log('Cloud API: auth, CAS race, rollback, size limits and deletion passed');
