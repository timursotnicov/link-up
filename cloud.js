/* Один личный профиль. Ключ хранится отдельно от документов игры. */
window.linkCloud = function ({ tr, snapshot, receive, remember, changed, full, canon }) {
  const slot = 'link-up:cloud-key', valid = s => /^[A-Za-z0-9_-]{43,}$/.test(s);
  const read = () => { try { return localStorage.getItem(slot) || ''; } catch { return ''; } };
  let key = read(), busy = false, pending = false, timer, request, status = '', last = 0;
  const messages = () => ({
    busy: tr('Синхронизация…', 'Syncing…'),
    ok: tr('Синхронизировано', 'Synced') + ' · ' + new Date(last).toLocaleTimeString(),
    401: tr('Неверный ключ. Проверь его и попробуй снова.', 'Invalid key. Check it and try again.'),
    413: tr('Сохранение слишком большое для облака.', 'Save too large for cloud storage.'),
    503: tr('Облако не настроено или временно недоступно.', 'Cloud not configured or temporarily unavailable.'),
    storage: tr('Браузер не смог сохранить ключ.', 'The browser could not store the key.'),
    offline: key ? tr('Нет связи с облаком. Повторим автоматически.', 'Cloud unavailable. Will retry automatically.') : tr('Нет связи с облаком. Попробуй подключиться позже.', 'Cloud unavailable. Try connecting later.'),
    local: tr('Прогресс хранится в этом браузере.', 'Progress is stored in this browser.')
  });
  function message() {
    return (full() ? tr('Место в браузере закончилось. Не закрывай вкладку. ', 'Browser storage full. Keep this tab open. ') : '') + messages()[status || 'local'];
  }
  function panel() {
    const connected = !!key;
    return `<section id="cloud"><h2>${tr('Синхронизация', 'Cloud sync')}</h2>
      <p class="sm dim" role="status">${message()}</p>
      ${connected ? `<div class="row"><button class="btn" data-cloud="now">${tr('Сверить сейчас', 'Sync now')}</button><button class="btn alt" data-cloud="off">${tr('Отключить', 'Disconnect')}</button></div>` :
      `<p class="sm">${tr('Введи личный ключ Link Up на каждом устройстве. Игра сохранит его здесь и объединит прогресс, заметки и учебные настройки сети с облаком. Используй только свои устройства.', 'Enter the same personal Link Up key on each device. The game stores it here and merges progress, notes and lab configurations with the cloud. Use trusted devices only.')}</p>
      <label>${tr('Личный ключ', 'Personal key')}<input id="cloudKey" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="256"></label>
      <button class="btn" data-cloud="on">${tr('Подключить', 'Connect')}</button>
      <details><summary>${tr('Первое подключение', 'First time setup')}</summary>
      <p class="sm">${tr('Создай ключ один раз. Сохрани в менеджере паролей и добавь в Cloudflare как секрет SYNC_KEY. Любой, у кого есть ключ, может читать и менять прогресс.', 'Generate a key once. Save it in a password manager and set it as SYNC_KEY in Cloudflare. Anyone with this key can read and change progress.')}</p>
      <button class="btn alt" data-cloud="generate">${tr('Создать ключ', 'Generate key')}</button></details>`}
    </section>`;
  }
  function paint(reset = false) {
    const el = document.getElementById('cloud');
    if (!el) return;
    if (reset) el.outerHTML = panel();
    else el.querySelector('[role=status]').textContent = message();
    const button = document.querySelector('#cloud [data-cloud=on],#cloud [data-cloud=now]');
    if (button) button.disabled = busy;
  }
  function schedule(ms) {
    clearTimeout(timer);
    if (key) timer = setTimeout(() => run(), ms);
  }
  async function api(token, signal, data) {
    const res = await fetch('/api/progress', { method: data ? 'PUT' : 'GET', cache: 'no-store', redirect: 'error',
      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, signal,
      body: data ? JSON.stringify(data) : undefined });
    if (!res.ok) throw res.status;
    if (!res.headers.get('content-type')?.includes('application/json')) throw 503;
    return res.json();
  }
  async function run(token = key) {
    if (!token) return;
    if (busy) { pending = true; return; }
    clearTimeout(timer);
    const ctrl = request = new AbortController(), timeout = setTimeout(() => ctrl.abort(), 20000);
    busy = true; status = 'busy'; paint();
    try {
      const remote = await api(token, ctrl.signal);
      if (request !== ctrl) return;
      if (!Number.isSafeInteger(remote.version) || remote.version < 0 || !/^[a-f0-9]{32}$/.test(remote.db) ||
          !remote.docs || typeof remote.docs !== 'object' || Array.isArray(remote.docs)) throw 503;
      if (!key) {
        try { localStorage.setItem(slot, token); } catch { throw 'storage'; }
        key = token; paint(true);
      }
      const fresh = receive(remote.docs, remote.db);
      if (fresh.size) changed(fresh);
      const docs = snapshot();
      if (canon(JSON.parse(docs)) !== canon(remote.docs)) {
        const ack = await api(token, ctrl.signal, { db: remote.db, version: remote.version, docs: JSON.parse(docs) });
        if (request !== ctrl) return;
        if (ack.db !== remote.db || ack.version !== remote.version + 1) throw 503;
      }
      remember(remote.db, JSON.parse(docs));
      last = Date.now(); status = 'ok';
      if (snapshot() !== docs) pending = true;
    } catch (err) {
      if (request !== ctrl) return;
      status = [401, 413, 503, 'storage'].includes(err) ? err : 'offline';
      if (err === 401 && key) disconnect();
      else if (err !== 413) schedule(err === 409 ? 400 : 20000);
    } finally {
      clearTimeout(timeout);
      if (request === ctrl) {
        busy = false; request = null; paint();
        if (pending) { pending = false; schedule(500); }
      }
    }
  }
  function disconnect() {
    request?.abort(); request = null; busy = pending = false; clearTimeout(timer);
    try { if (read() === key) localStorage.removeItem(slot); } catch { status = 'storage'; }
    key = ''; paint(true);
  }
  document.addEventListener('click', e => {
    const act = e.target.closest('#cloud [data-cloud]')?.dataset.cloud;
    if (!act) return;
    const input = document.getElementById('cloudKey');
    if (act === 'generate') {
      input.value = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join('');
      input.type = 'text'; input.select();
    }
    if (act === 'off') { status = ''; disconnect(); }
    if (act === 'now') run();
    if (act === 'on') {
      const token = input.value.trim();
      input.type = 'password';
      if (valid(token)) run(token);
      else { status = 401; paint(); }
    }
  });
  addEventListener('storage', e => {
    if (e.key !== slot && e.key !== null) return;
    request?.abort(); request = null; busy = pending = false; clearTimeout(timer);
    key = read(); status = ''; paint(true); run();
  });
  addEventListener('online', () => run());
  return { panel, run: () => run() };
};
