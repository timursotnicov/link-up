/* A small offline controller for the sites lab. Only the documented exercises are interpreted. */
(G => {
const port = 'GigabitEthernet0/1', path = '/restconf/data/ietf-interfaces:interfaces/interface=GigabitEthernet0%2F1';
const inventory = `[edge]
R1 ansible_host=10.12.0.1 peer=R2
R2 ansible_host=10.12.0.2 peer=R1

[edge:vars]
ansible_connection=ansible.netcommon.network_cli
ansible_network_os=cisco.ios.ios`;
const play = `---
- name: Label office links
  hosts: edge
  gather_facts: false
  tasks:
    - name: Label the uplink
      cisco.ios.ios_interfaces:
        config:
          - name: GigabitEthernet0/1
            description: "TO-{{ peer }}"
        state: merged`;
const offline = `---
- name: Preview labels offline
  hosts: edge
  gather_facts: false
  tasks:
    - name: Print one label per host
      ansible.builtin.debug:
        msg: "{{ inventory_hostname }} Gi0/1 TO-{{ peer }}"`;
const run = 'ansible-playbook -i hosts.ini links.yml';
const rpc = (id, body) => `<rpc xmlns="urn:ietf:params:xml:ns:netconf:base:1.0" message-id="${id}">
  ${body}
</rpc>`;
const edit = rpc(19, `<edit-config>
    <target><candidate/></target>
    <config>
      <interfaces xmlns="urn:ietf:params:xml:ns:yang:ietf-interfaces">
        <interface>
          <name>${port}</name>
          <description>OFFICE-B</description>
        </interface>
      </interfaces>
    </config>
  </edit-config>`);
const body = JSON.stringify({'ietf-interfaces:interface':[{name:port, description:'OFFICE-A'}]}, null, 2);
const files = {
  snapshot: ['snapshot.json', '{"name":"Gi0/1","enabled":"true","oper":"down"}', '{"name":"Gi0/1","enabled":true,"oper":"down"}'],
  yang: ['config.json', '{"ietf-interfaces:interfaces":{"interface":[{\n  "name":"GigabitEthernet0/1",\n  "enabled":true,\n  "oper-status":"down"\n}]}}', '{"ietf-interfaces:interfaces":{"interface":[{\n  "name":"GigabitEthernet0/1",\n  "enabled":true\n}]}}'],
  inventory: ['hosts.ini', inventory.replace('peer=R1','peer=___'), inventory],
  play: ['links.yml', play.replace('hosts: edge','hosts: ___').replace('TO-{{ peer }}','___').replace('state: merged','state: ___'), play],
  list: ['Terminal', 'ansible-inventory -i hosts.ini ', 'ansible-inventory -i hosts.ini --graph'],
  debug: ['preview.yml', offline.replace('{{ peer }}','{{ ___ }}'), offline],
  local: ['Terminal', 'ansible-playbook -i hosts.ini preview.yml ', 'ansible-playbook -i hosts.ini preview.yml -e ansible_connection=local'],
  syntax: ['Terminal', run + ' ', run + ' --syntax-check'],
  preview: ['Terminal', run + ' ', run + ' --limit R1 --check --diff'],
  first: ['Terminal', run + ' ', run + ' --limit R1'],
  fleet: ['Terminal', run + ' --limit R1', run],
  again: ['Terminal', '', run],
  lock: ['RPC · R1', rpc(18,'<lock><target><___/></target></lock>'), rpc(18,'<lock><target><candidate/></target></lock>')],
  edit: ['RPC · R1', edit.replace('OFFICE-B','___'), edit],
  validate: ['RPC · R1', rpc(20,'<validate><source><___/></source></validate>'), rpc(20,'<validate><source><candidate/></source></validate>')],
  commit: ['RPC · R1', rpc(21,'<___/>'), rpc(21,'<commit/>')],
  unlock: ['RPC · R1', rpc(22,'<unlock><target><___/></target></unlock>'), rpc(22,'<unlock><target><candidate/></target></unlock>')],
  get: ['HTTPS · R2', 'GET '+path.replace('%2F','/'), 'GET '+path],
  patch: ['HTTPS · R2', 'PATCH '+path+'\nContent-Type: application/yang-data+json\nIf-Match: "r6"\n\n'+body.replace('OFFICE-A','___'), 'PATCH '+path+'\nContent-Type: application/yang-data+json\nIf-Match: "r7"\n\n'+body],
  read: ['HTTPS · R2', 'GET ', 'GET '+path]
};
const tips = {
  snapshot: ['В JSON строки пишут в кавычках. Исправь тип enabled, сохрани остальные поля снимка.', 'JSON strings use quotes. Fix the type of enabled and preserve the other fields.'],
  yang: ['Собери конфигурацию из снимка. Удали поле только для чтения oper-status и лишнюю запятую. Оставь name и enabled.', 'Build configuration from the snapshot. Remove read-only oper-status and the extra comma. Keep name and enabled.'],
  inventory: ['Создай hosts.ini. В группе [edge] слева имя узла, ansible_host задаёт адрес SSH, peer хранит имя соседа. Во второй строке узлов замени ___ на R1, соседа R2.', 'Create hosts.ini. Under [edge], each alias has an SSH address and a peer variable. Replace ___ with the name of R2’s neighbor.'],
  list: ['Проверь состав группы до подключения. Добавь --graph к ansible-inventory. Параметр -i указывает файл инвентаря.', 'Check group membership before connecting. Add --graph to ansible-inventory. The -i option selects the inventory file.'],
  play: ['Создай links.yml. В hosts укажи группу edge. В description собери TO- и переменную {{ peer }}. Для state выбери merged, чтобы сохранить IP. Используй пробелы для отступов.', 'Create links.yml. Target edge in hosts. Combine TO- with {{ peer }} for description. Use merged to preserve the IP address. Indent with spaces.'],
  debug: ['Начни с простого playbook. Модуль debug выводит сообщение. inventory_hostname берёт имя узла из hosts.ini. Вставь peer между фигурными скобками, чтобы получить имя соседа.', 'Start with a small playbook. The debug module prints a message. inventory_hostname is the inventory alias. Put peer between the braces to print the neighbor.'],
  local: ['Запусти preview.yml. Добавь -e ansible_connection=local для локального запуска. Параметр -e переопределяет переменную из инвентаря на этот запуск.', 'Run preview.yml. Append -e ansible_connection=local to run locally. The -e option overrides the inventory variable for this run.'],
  syntax: ['Добавь --syntax-check. Это проверка структуры сценария до запуска. Доступность устройств проверяется отдельно.', 'Append --syntax-check to check the play structure before execution. Reachability is a separate test.'],
  preview: ['Добавь --limit R1 --check --diff. Ограничь запуск одним узлом, посмотри прогноз и сравни строки. Конфигурация пока не изменится.', 'Append --limit R1 --check --diff. Target one router, preview the change and compare the lines. Nothing is written yet.'],
  first: ['Примени план только на R1. Оставь --limit R1, убери режим проверки. Затем проверь порт через IOS.', 'Apply only to R1. Keep --limit R1 and leave check mode. Then verify the port in IOS.'],
  fleet: ['Запусти тот же playbook для всей группы. Убери ограничение --limit R1. Какой роутер изменится?', 'Run the same playbook across the group. Remove --limit R1. Which router will change?'],
  again: ['Запусти playbook на группе ещё раз. Проверь, что оба узла уже соответствуют файлу.', 'Run the playbook across the group again. Both devices should already match the file.'],
  lock: ['Учебная SSH-сессия открыта. candidate совпадает с running. Заблокируй candidate через lock, чтобы другие сессии не меняли черновик.', 'The lab SSH session is open. Candidate matches running. Lock candidate so other sessions cannot edit the draft.'],
  edit: ['В edit-config задай OFFICE-B. target выбирает хранилище, config содержит данные модели. Пока меняется только черновик.', 'Set OFFICE-B in edit-config. The target selects a datastore and config holds model data. Only the draft changes.'],
  validate: ['Проверь черновик через validate. В source укажи candidate. Успешная проверка ещё не применяет правку.', 'Validate the draft. Set source to candidate. Validation alone does not apply it.'],
  commit: ['Вставь commit вместо ___. После этого running получит проверенную конфигурацию.', 'Replace ___ with commit to apply the validated configuration to running.'],
  unlock: ['Освободи candidate через unlock, чтобы с ним могла работать следующая сессия.', 'Release candidate with unlock so another session can edit it.'],
  get: ['Запроси Gi0/1. Замени слеш внутри имени порта на %2F, чтобы он остался частью ключа. Запомни ETag из ответа.', 'Read Gi0/1. Encode the slash inside the port name as %2F to keep it in the key. Note the response ETag.'],
  patch: ['Вставь OFFICE-A в description и свежий ETag в If-Match. Пустая строка отделяет заголовки от JSON. Попробуй отправить старую версию.', 'Set description to OFFICE-A and use the latest ETag in If-Match. A blank line separates headers and JSON. Try sending the stale version.'],
  read: ['Повтори GET того же ресурса. Сравни новое описание и ETag с первым ответом.', 'Repeat GET on the same resource. Compare the description and ETag with the first response.']
};
const eq = (a,b) => a === b || !!a && !!b && typeof a === 'object' && typeof b === 'object' &&
  Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length &&
  Object.keys(b).every(k => Object.hasOwn(a,k) && eq(a[k],b[k]));
function execute(T, id, raw) {
  const [, , answer] = files[id] || [], text = raw.trim(), state = T.controller ||= {};
  if (Object.hasOwn(devOps,id)) return devOps[id](state,text);
  const tr = (r,e) => G.LANG === 'ru' ? r : e;
  const fail = (r,e) => { throw Error(tr(r,e)); };
  const label = d => T.net.sec(d,'interface '+port)?.l.find(x => x.startsWith('description '))?.slice(12) || '';
  function apply(d, value) {
    const cli = new G.NetSim.Cli(T.net,d);
    for (const l of ['configure terminal','interface '+port,'description '+value,'end']) cli.run(l);
    if (label(d) !== value) fail('Проверь конфигурацию Gi0/1.', 'Check Gi0/1 configuration.');
  }
  function json(input,expected) {
    let data;
    try { data = JSON.parse(input); } catch { fail('Ошибка JSON. Проверь кавычки, скобки и запятые.', 'Invalid JSON. Check quotes, brackets and commas.'); }
    if (id === 'yang' && input.includes('"oper-status"')) fail('oper-status доступен только для чтения. Удали его вместе с запятой перед ним.', 'oper-status is read-only. Remove it and the preceding comma.');
    if (!eq(data,JSON.parse(expected))) fail(...tips[id]);
    return data;
  }
  if (id === 'snapshot' || id === 'yang') {
    const data = json(text,answer);
    return id === 'snapshot' ? 'enabled: boolean · oper: '+data.oper : port+' · enabled: true · config ✓';
  }
  if (['inventory','debug','play'].includes(id)) {
    const clean = s => s.split('\n').map(x => x.trimEnd()).filter(x => x.trim() && !x.trim().startsWith('#'));
    const lines = clean(text), ref = clean(answer);
    // The guided editor keeps a fixed layout, but names and Jinja spacing may vary.
    if (id !== 'inventory') {
      if (lines[0] !== '---') ref.shift();
      for (const [i,line] of lines.entries()) {
        if (/^(    )?- name: [\w .-]+$/.test(line) && line.split(':')[0] === ref[i]?.split(':')[0]) ref[i] = line;
        if (/^\s+(description|msg): /.test(line)) lines[i] = line.replace(/{{\s*(peer|inventory_hostname)\s*}}/g,'{{ $1 }}').replace(/: '([^']+)'$/,': "$1"');
      }
    }
    for (let i=0; i<Math.max(lines.length,ref.length); i++) {
      const line = lines[i] || '';
      if (line === ref[i]) continue;
      if (id !== 'inventory' && line.trim() === ref[i]?.trim()) fail('Проверь отступ перед '+line.trim(), 'Check indentation before '+line.trim());
      throw Error(tr('Строка шаблона ','Template line ')+(i+1)+'. '+tr(...tips[id]));
    }
    if (id === 'inventory') state.hosts = Object.fromEntries(lines.slice(1,3).map(l => [l.split(' ')[0],l.split('peer=')[1]]));
    else if (id === 'play') state.pattern = lines.find(x => x.trim().startsWith('description:')).split('"')[1];
    state[id] = text;
    return files[id][0]+' · '+tr('файл сохранён в задании','saved in this exercise');
  }
  if (files[id]?.[0] === 'Terminal') {
    const parse = cmd => {
      const [bin,...args] = cmd.split(/\s+/), flags = [];
      while (args.length) {
        const flag = args.shift();
        flags.push(['-i','--limit','-e'].includes(flag) ? flag+' '+args.shift() : flag);
      }
      return [bin,...flags.sort()];
    };
    const flags = parse(text);
    if (!eq(flags,parse(answer))) fail(...tips[id]);
    if (!state.hosts) fail('Сначала сохрани hosts.ini.', 'Save hosts.ini first.');
    if (id === 'list') return '@all:\n  |--@ungrouped:\n  |--@edge:\n     |--'+Object.keys(state.hosts).join('\n     |--');
    if (id === 'local' && state.debug) return Object.entries(state.hosts).map(([d,peer]) => d+' Gi0/1 TO-'+peer).join('\n');
    if (!state.pattern) fail('Сначала сохрани links.yml.', 'Save links.yml first.');
    if (id === 'syntax') return 'playbook: links.yml';
    const recap = deploy(state.pattern, flags.includes('--limit R1') ? ['R1'] : Object.keys(state.hosts), flags.includes('--check'), flags.includes('--diff'));
    if (id === 'again' && recap.includes('changed=1')) throw Error(recap+'\n'+tr('Обнаружено расхождение. Теперь повтори запуск до changed=0.', 'Drift corrected. Run again to confirm changed=0.'));
    return recap;
  }
  function deploy(pattern, targets, check, diff) {
    return targets.map(d => {
      const old = label(d), value = pattern.replace(/{{\s*peer\s*}}/g,state.hosts[d]).replace(/{{\s*inventory_hostname\s*}}/g,d);
      const change = old !== value;
      if (change && !check) apply(d,value);
      return (check ? 'CHECK · ' : '')+d+' : ok=1 changed='+Number(change)+' failed=0'+
        (diff && change ? '\n- description '+(old || '∅')+'\n+ description '+value : '')+
        '\nGi0/1 · '+(label(d) || '∅');
    }).join('\n');
  }
  if (id === 'sandbox') {
    const lines = text.split('\n'), command = lines.pop().trim(), template = lines.join('\n').trim();
    const match = /^            description: "([^"]+)" *$/m.exec(template);
    if (!match || template.replace(match[0], '            description: "TO-{{ peer }}"') !== play)
      fail('Меняй только значение description в кавычках. Остальные строки оставь как в примере.', 'Edit only the quoted description. Keep the rest of the example intact.');
    const pattern = match[1], literal = pattern.replace(/{{\s*(peer|inventory_hostname)\s*}}/g,'X');
    if (!/^[a-zA-Z0-9_ .:/-]{1,48}$/.test(literal) || literal.trim() !== literal)
      fail('Используй латиницу, цифры, пробелы, {{ peer }} или {{ inventory_hostname }}.', 'Use letters, digits, spaces, {{ peer }} or {{ inventory_hostname }}.');
    const args = command.split(/\s+/);
    if (args.splice(0,3).join(' ') !== 'ansible-playbook -i hosts.ini' || args.shift() !== 'links.yml')
      fail('Начни с '+run, 'Start with '+run);
    let targets = ['R1','R2'], check = false, diff = false;
    while (args.length) {
      const opt = args.shift();
      if (opt === '--check') check = true;
      else if (opt === '--diff') diff = true;
      else if (opt === '--limit' && ['R1','R2'].includes(args[0])) targets = [args.shift()];
      else fail('Доступны --limit R1 или R2, --check и --diff.', 'Supported options are --limit R1 or R2, --check and --diff.');
    }
    return deploy(pattern, targets, check, diff);
  }
  if (['get','read','patch'].includes(id)) {
    const [header,...parts] = text.split(/\n\s*\n/), [request,...headers] = header.split('\n');
    if (request !== answer.split('\n')[0]) fail('Проверь метод и путь к Gi0/1. Слеш в ключе кодируется как %2F.', 'Check the method and Gi0/1 path. Encode the slash in the key as %2F.');
    if (id !== 'patch' && (headers.length || parts.length)) fail('Для чтения оставь только строку GET.', 'For this read enter just the GET line.');
    const tag = version(T);
    if (id !== 'patch') return '200 OK\nETag: '+tag+'\n'+JSON.stringify({'ietf-interfaces:interface':[{name:port,description:label('R2')}]},null,2);
    if (headers.length !== 2) fail('Нужны Content-Type и If-Match, затем пустая строка.', 'Include Content-Type and If-Match followed by a blank line.');
    if (!headers.some(h => h.replace(/^if-match:\s*/i,'') === tag && /^if-match:/i.test(h))) {
      throw Error('412 Precondition Failed. '+tr('Сравни свежий GET с исходным перед повтором.', 'Compare the refreshed GET with the original before retrying.')+'\n'+execute(T,'get',files.get[2]));
    }
    if (!headers.some(h => /^content-type:\s*application\/yang-data\+json$/i.test(h))) fail('415 · Проверь Content-Type.', '415 · Check Content-Type.');
    apply('R2',json(parts.join('\n'),body)['ietf-interfaces:interface'][0].description);
    version(T); return '204 No Content';
  }
  const xml = s => new DOMParser().parseFromString(s.replace(/>\s+</g,'><'),'application/xml').documentElement;
  const root = xml(text);
  if (!root.isEqualNode(xml(answer))) fail('rpc-error · Сверь XML с шаблоном. '+tips[id][0], 'rpc-error · Check the XML template. '+tips[id][1]);
  if (id === 'lock') state.lock = true;
  if (!state.lock) fail('Сначала lock.', 'Lock candidate first.');
  if (id === 'edit') state.draft = root.getElementsByTagNameNS('*','description')[0].textContent;
  if (id === 'validate') state.valid = !!state.draft;
  if (id === 'commit') {
    if (!state.valid) fail('Сначала validate.', 'Validate candidate first.');
    apply('R1',state.draft);
  }
  if (id === 'unlock') state.lock = false;
  return '<rpc-reply xmlns="urn:ietf:params:xml:ns:netconf:base:1.0" message-id="'+root.getAttribute('message-id')+'"><ok/></rpc-reply>\nrunning: '+(label('R1') || '∅')+' · candidate: '+(state.draft || '∅');
}
function version(T) {
  const state = T.controller ||= {}, current = JSON.stringify(T.net.sec('R2','interface '+port)?.l);
  if (state.resource !== current) {
    state.resource = current;
    state.revision = (state.revision ?? 6) + 1;
  }
  return '"r'+state.revision+'"';
}
G.Workshop = {files,execute, solution(T,id) {
  return id === 'patch' ? files.patch[2].replace('"r7"',version(T)) : files[id][2];
}, sandbox() {
  const T = {net:G.NetSim.make(G.LABS.find(l => l.id === 'sites'),0)};
  execute(T,'inventory',inventory);
  return (yaml,line) => execute(T,'sandbox',yaml+'\n'+line);
}};
const lesson = id => G.LESSONS.find(l => l.id === id);
function task(work,ru,en,ios) {
  return {...ios, work, do:tips[work], ok:[ru,en]};
}
const intro = lesson('automation'), yang = lesson('yang'), ans = lesson('ansible'), nc = lesson('netconf'), rest = lesson('restconf');
intro.read.splice(1,0,['**Откуда берутся данные**. Контроллер запрашивает состояние устройства. В ответе JSON ключ стоит слева от двоеточия, значение справа. В объекте { } ищи поле по имени, в массиве [ ] может быть несколько портов. Сначала проверь типы, потом сравни снимок с живой сетью.', '**Where data comes from**. A controller reads a device. JSON puts keys before colons and values after them. Look up fields by name in an object { }. An array [ ] can hold many ports. Check types, then compare the snapshot with the live network.']);
intro.read.splice(2,0,['**Сначала прочитай, потом меняй**. Приложение обращается к контроллеру по northbound API. GET читает ресурс, PATCH меняет часть полей. До записи сравни план с текущими данными. В Terraform план показывает terraform plan. В Ansible для поддерживаемых задач используй --check. После изменения снова запроси состояние и проверь трафик.', '**Read before writing**. Applications use the controller’s northbound API. GET reads a resource and PATCH updates selected fields. Compare the plan with current data. Use terraform plan in Terraform or --check with supported Ansible tasks. Read again and test traffic after the change.']);
intro.steps.unshift(task('snapshot','Теперь программа видит логическое значение. Строка "false" тоже непустая и в Python считалась бы истинной.','The value is now Boolean. Even the string "false" is nonempty and would be truthy in Python.'));
yang.read.splice(1,0,['**Читай дерево сверху вниз**. Контейнер interfaces объединяет порты. Внутри списка interface найди запись по name. enabled отвечает за разрешение работы. oper-status отражает реальность: если отключить кабель, enabled может остаться true. В запрос на запись переноси только настраиваемые поля.', '**Follow the tree**. The interfaces container holds a list called interface. Select a row by name. enabled permits operation. oper-status reports reality. Unplugging a cable can leave enabled true. Send only configurable fields in a write request.']);
yang.steps.splice(-3,0,task('yang','Модель пропускает такой фрагмент конфигурации. Теперь выясни через IOS, поднялась ли линия.','This configuration fragment passes the exercise. Check the live link in IOS.'));
ans.min = 15;
ans.example = '';
ans.samples = {2:['inventory','debug'],4:['play']};
ans.offline = ['pipx install ansible-core',files.list[2],files.local[2]].join('\n');
ans.read = [
  ['**Задача**. Ansible выполняет список задач с одного управляющего компьютера. На роутеры не нужно устанавливать агент. Два офиса соединены через Gi0/1. Подпиши каждый конец именем соседа. Сначала проверь один роутер. Затем используй тот же файл на обоих.', '**Goal**. Ansible runs tasks from one control computer without installing an agent on the routers. Two offices share a Gi0/1 link. Label each end with its neighbor’s name. Test one router, then reuse the file on both.'],
  ['**1. Где запускать**. На управляющем компьютере с Linux или macOS создай папку и файлы hosts.ini и preview.yml из примеров ниже. В практике есть свой редактор. Он исполняет учебный шаблон на виртуальных R1 и R2 без SSH. Полный Ansible запускается на компьютере.', '**1. Where to run**. On a Linux or macOS control computer create a folder and hosts.ini and preview.yml from the examples below. Practice includes an editor and runs the exercise template against virtual R1 and R2 without SSH. Use a computer for full Ansible.'],
  ['**2. Кого менять**. В hosts.ini секция [edge] объединяет устройства. ansible_host нужен для подключения. peer меняется от узла к узлу. В [edge:vars] задаём общий способ связи network_cli через SSH и платформу cisco.ios.ios.', '**2. Targets**. In hosts.ini, [edge] groups devices. ansible_host is the connection address. peer varies per host. [edge:vars] selects network_cli over SSH and the Cisco IOS platform for the group.'],
  ['**Первый запуск без сети**. Playbook это список действий в файле YAML. Начни с preview.yml. Сохрани файлы как обычный текст без расширения .txt. В терминале открой их папку через cd, например cd ~/Downloads. Если есть pipx, установи ansible-core первой командой. Запусти вторую и третью. Ожидай R1 Gi0/1 TO-R2 и R2 Gi0/1 TO-R1. Если группа пуста, проверь путь после -i и секцию [edge].', '**First offline run**. A playbook lists actions in YAML. Start with preview.yml. Save as plain text without a .txt suffix. In a terminal use cd to open their folder, for example cd ~/Downloads. With pipx installed, use the first command to install ansible-core. Run the next two. Expect R1 Gi0/1 TO-R2 and R2 Gi0/1 TO-R1. If the group is empty, check the path after -i and the [edge] section.'],
  ['**3. Как читать YAML**. Дефис начинает элемент списка. Отступ показывает вложенность. hosts выбирает группу. gather_facts: false отключает автоматический сбор фактов. В tasks один модуль ios_interfaces получает список config. В нём name выбирает порт, а description подставляет peer каждого узла. merged сохраняет остальные параметры.', '**3. Reading YAML**. A dash starts a list item. Indentation marks nesting. hosts selects the group. gather_facts: false skips automatic fact gathering. In tasks, ios_interfaces takes a config list. name selects the port and description uses each host’s peer. merged preserves other settings.',ans.read[0][2]],
  ['**4. Настоящий стенд**. В папке с файлами выполни команды ниже. Пример для Linux и macOS с pipx. Замени адреса на доступные адреса своего стенда. Проверь имена портов, SSH и ключи хостов, настрой вход по ключу и права на конфигурацию. Замени labuser на свой логин. При необходимости enable добавь --become --become-method enable --ask-become-pass.', '**4. Real lab**. Run the commands below in the folder containing both files. This example assumes pipx on Linux or macOS. Use reachable lab IPs, verify interface names and SSH host keys, and configure key-based access with configuration privileges. Replace labuser with your login. For enable mode add --become --become-method enable --ask-become-pass.',['Ansible · IOS','https://docs.ansible.com/ansible/latest/network/user_guide/platform_ios.html']]
];
ans.commands = ['pipx inject ansible-core ansible-pylibssh','ansible-galaxy collection install cisco.ios ansible.netcommon',files.list[2],files.syntax[2],files.preview[2]+' -u labuser'].join('\n');
ans.read.push(['**5. Применение**. После проверки diff убери --check и --diff, оставь --limit R1. Проверь show interfaces description на R1. Только затем убери --limit R1. Повтори запуск. При changed=0 задача ничего не изменила. При unreachable проверь адрес и SSH, при failed прочитай ошибку модуля.', '**5. Apply**. Review the diff, then remove --check and --diff but keep --limit R1. Verify show interfaces description on R1. Only then remove --limit R1. Run again. changed=0 means no change. For unreachable check the address and SSH. For failed read the module error.']);
const [baseline,firstWrite,firstRead,secondWrite,secondRead,repeat,ping] = ans.steps;
ans.steps = [baseline,
  task('inventory','Файл хранит адреса и данные для подстановки. Проверь, какие имена видит Ansible.','The file maps names to addresses and variables. Check what Ansible sees.'),
  task('list','В edge два узла. Опечатка в имени группы оставила бы play без целей.','Both devices are in edge. A typo in the group name could leave the play without targets.'),
  task('debug','Двойные фигурные скобки отмечают выражение Jinja. Для каждого узла Ansible подставит его значение.','Double braces mark a Jinja expression. Ansible evaluates it separately for each host.'),
  task('local','Сравни две строки. Это вывод на контроллере, конфигурация роутеров пока прежняя.','Compare both lines. This output is local. Router configuration has not changed.'),
  task('play','Один шаблон даст TO-R2 на R1 и TO-R1 на R2. YAML различает уровни по отступам.','One template produces TO-R2 on R1 and TO-R1 on R2. YAML uses indentation for nesting.'),
  task('syntax','Синтаксис шаблона принят. До подключения неизвестно, верны ли адрес и права.','Template syntax accepted. Connectivity and permissions still need testing.'),
  task('preview','В режиме проверки changed означает прогноз. Посмотри на имя соседа перед записью.','In check mode changed is a prediction. Confirm the neighbor before applying.'),
  task('first','Изменён только running-config R1. Проверь строку Gi0/1.','Only R1 running-config was targeted. Check Gi0/1.',firstWrite),firstRead,
  task('fleet','На R1 уже нужное описание. Сверь результат R2 с именем его соседа.','R1 already has its label. Compare R2 with its neighbor.',secondWrite),secondRead,
  task('again','Повторный запуск не внёс изменений. Это идемпотентность. Для сохранения после перезагрузки нужен отдельный шаг.','The rerun made no changes. This is idempotence. Persistence across reboot is a separate step.'),repeat,ping];
nc.read.splice(1,0,['**Как идёт обмен**. Клиент открывает сеанс NETCONF по SSH (обычно порт 830). В hello стороны сообщают возможности. RPC это запрос в XML. В ответе ищи тот же message-id и ok, данные или rpc-error. В этой лаборатории есть отдельный черновик candidate. В рабочей сети сначала согласуй доступ, заблокируй хранилище и сравни черновик с running. При ошибке не делай commit, разберись с правкой и освободи блокировку.', '**The exchange**. A client opens NETCONF over SSH (usually port 830). Both sides advertise capabilities in hello. Each XML RPC has a matching reply with data, ok or rpc-error. This lab supports a candidate draft. On a shared network coordinate access, lock the datastore and compare the draft with running. On error stop before commit, resolve the change and release the lock.']);
nc.steps.splice(-3,1,
  task('lock','Другая сессия не может записать изменения в заблокированный черновик.','Other sessions cannot write the locked draft.'),
  task('edit','Сравни candidate и running в ответе тренажёра. Описание пока есть только в candidate.','Compare the simulated stores. Only candidate has the new description.'),
  task('validate','Проверка модели прошла. Связность проверим отдельно.','Validation passed. Reachability needs a separate test.'),
  task('commit','Теперь описание видно в running.','The description is now in running.',nc.steps.at(-3)),
  task('unlock','Блокировка снята. Прочитай состояние порта через IOS.','Lock released. Verify the interface in IOS.'));
rest.read.splice(1,0,['**Как читать запрос**. Клиент отправляет метод и путь по HTTPS. GET читает ресурс. В ответе запомни ETag, метку версии. Для PATCH помести её в If-Match. Content-Type сообщает формат данных после пустой строки. При 412 прочитай ресурс заново и сравни правки. При 204 тело пустое, поэтому результат проверь повторным GET.', '**Reading a request**. Over HTTPS, send a method and path. GET reads a resource. Record its ETag version marker and pass it in If-Match on PATCH. Content-Type describes the data after the blank line. On 412 read again and reconcile changes. A 204 has no body, so verify with another GET.']);
rest.steps.splice(-3,1,
  task('get','Сохрани "r7" для условной записи. Если версия изменится, сервер отклонит старую правку.','Keep "r7" for the conditional write. A stale version will be rejected.'),
  task('patch','204 подтверждает обработку. Проверь, что теперь хранится на R2.','204 confirms processing. Read back the value on R2.',rest.steps.at(-3)),
  task('read','Проверь описание также через независимый интерфейс IOS.','Cross-check the description through IOS.'));
for (const l of [intro,yang,ans,nc,rest]) {
  l.min = Math.max(9,l.min);
  l.read.push(['**В игре**. Редактор принимает учебный шаблон и команды этого задания. Запросы обрабатываются локально. Для проверки результата открой консоль устройства.', '**In the game**. The editor accepts this exercise’s template and commands. Requests run locally. Verify the result in the device console.']);
}
// Local exercises share a real Python program and a small captured API response.
const sample = JSON.stringify({interfaces:[
  {name:'Gi0/0',enabled:true,oper:'up'},
  {name:'Gi0/1',enabled:true,oper:'down'},
  {name:'Gi0/2',enabled:false,oper:'down'}
]},null,2);
const script = `import json
from pathlib import Path


def alarms(data):
    return [p["name"] for p in data["interfaces"]
            if p["enabled"] and p["oper"] == "down"]


if __name__ == "__main__":
    data = json.loads(Path("ports.json").read_text())
    if not isinstance(data, dict) or not isinstance(data.get("interfaces"), list):
        raise ValueError("Expected an interfaces list")
    for port in data["interfaces"]:
        if not (isinstance(port, dict)
                and isinstance(port.get("enabled"), bool)
                and isinstance(port.get("name"), str)
                and isinstance(port.get("oper"), str)):
            raise ValueError("Check name, enabled and oper")
    for name in alarms(data):
        print(name)`;
const tests = `import unittest
from report import alarms


class TestReport(unittest.TestCase):
    def test_link(self):
        port = {"name": "Gi0/1", "enabled": True, "oper": "down"}
        self.assertEqual(alarms({"interfaces": [port]}), ["Gi0/1"])

    def test_shutdown(self):
        port = {"name": "Gi0/2", "enabled": False, "oper": "down"}
        self.assertEqual(alarms({"interfaces": [port]}), [])`;
const dockerfile = `FROM python:3.13-slim
WORKDIR /lab
COPY report.py ports.json ./
CMD ["python", "report.py"]`;
const devOps = {};
const file = (key,name,body) => { files[key] = [name,body,body]; };
file('ports','ports.json',sample);
file('report','report.py',script);
file('unit','test_report.py',tests);
file('dockerfile','Dockerfile',dockerfile);
function exercise(key, answer, starter, ru,en,why,whyEn,action) {
  const name = files[key]?.[0] || 'Terminal';
  files[key] = [name,starter,answer];
  tips[key] = [ru,en];
  devOps[key] = (state,txt) => {
    const norm = x => name === 'Terminal' ? x.trim().replace(/\s+/g,' ') : x.trim().replace(/[ \t]+$/gm,'');
    if (norm(txt) !== norm(answer)) {
      const i = norm(txt).split('\n').findIndex((l,i) => l !== norm(answer).split('\n')[i]);
      const line = i < 0 ? norm(txt).split('\n').length+1 : i+1;
      throw Error((name === 'Terminal' ? '' : (G.LANG==='ru'?'Строка ':'Line ')+line+'. ')+(G.LANG==='ru'?ru:en));
    }
    return action(state,norm(txt));
  };
  return task(key,why,whyEn);
}
function devLesson(id,t,sub,read,examples,steps,sum,source) {
  G.LESSONS.push({id,t,sub,g:['DevNet и CCNA Automation','DevNet and CCNA Automation'],lab:'sites',k:0,apply:{},min:10,
    read:[...read,['**На компьютере**. Скачай файлы в отдельную папку и открой в ней терминал. В игре команды выполняет учебная модель. Она принимает показанные шаблоны.','**On your computer**. Download the files into one folder and open a terminal there. In the game a simulation accepts the exercise templates.',source]],
    samples:{[read.length]:examples},example:examples.map(k => files[k][0]).join('  ·  '),steps,sum:[sum,sub]});
}
const reportOf = json => JSON.parse(json).interfaces.filter(p => p.enabled && p.oper === 'down').map(p => p.name).join('\n');
const savedFile = key => state => { state[key] = files[key][2]; return files[key][0]+' ✓'; };
devLesson('pythonJson',['Python · Поиск отказавших портов','Python · Detect failed links'],['От ответа API до юнит-теста','From an API response to a unit test'],[
  ['**Задача**. Мониторинг прислал снимок трёх портов. Gi0/0 работает. Gi0/1 включён, но линия упала. Gi0/2 выключен администратором. В отчёт должен попасть только Gi0/1.', '**Goal**. Monitoring returned three ports. Gi0/0 works. Gi0/1 is enabled but its link failed. Gi0/2 was shut down deliberately. Report only Gi0/1.'],
  ['**Чтение данных**. Path читает файл как текст. json.loads превращает объект в словарь, массив в список, true в True. Выражение data["interfaces"] выбирает список. В цикле p это словарь одного порта.', '**Reading data**. Path reads text. json.loads converts objects to dictionaries, arrays to lists and true to True. data["interfaces"] selects the list. Each p is a port dictionary.'],
  ['**Условие**. В списковом включении сначала выбери p["name"], затем укажи перебор через for и фильтр через if. Оператор and требует оба условия. Проверь результат через python3 report.py и python3 -m unittest -v. Нужен Python 3, внешних пакетов нет.', '**Condition**. In a list comprehension give the result p["name"], then the for loop and if filter. Both sides of and must hold. Run python3 report.py and python3 -m unittest -v. Only Python 3 is required.']
],['ports','report','unit'],[
  exercise('catPorts','cat ports.json','cat ','Прочитай ports.json командой cat. Сравни enabled и oper у двух неработающих портов.','Use cat to read ports.json. Compare enabled and oper on the two down links.','Только один из двух портов должен работать.','Only one of the two links is expected to be up.',s => s.input = sample),
  exercise('report',script,script.replace('data["interfaces"]','data["___"]').replace('p["enabled"] and','___ and'),'Впиши interfaces как ключ списка и p["enabled"] слева от and. Сохрани отступы.','Fill in interfaces as the list key and p["enabled"] before and. Preserve indentation.','Условие исключает административно выключенные порты.','This condition excludes intentionally disabled ports.',savedFile('report')),
  exercise('runReport','python3 report.py','python3 ','Запусти report.py через python3. Какой порт выведет программа?','Run report.py with python3. Which port should it print?','Gi0/1 требует диагностики. Через IOS проверь кабель и состояние соседа перед изменениями.','Gi0/1 needs investigation. Check the cable and peer in IOS before changing anything.',s => reportOf(s.input)),
  exercise('unit',tests,tests.replace('), [])','), ___)'),'Закончи test_shutdown. Для выключенного порта ожидается пустой список [].','Complete test_shutdown. A disabled port should produce an empty list [].','assertEqual сравнит фактический список с ожидаемым.','assertEqual compares the actual list with the expected one.',savedFile('unit')),
  exercise('runUnit','python3 -m unittest -v','python3 -m ','Запусти unittest с флагом -v. Имена файлов начинаются с test, имена тестов с test_.','Run unittest with -v. Test files start with test and test methods with test_.','Два случая защищают от пропуска отказа и ложной тревоги. Попробуй на компьютере удалить проверку enabled и повторить тест.','These cases catch a missed outage and a false alarm. On your computer remove the enabled check and run again.',() => 'test_link ... ok\ntest_shutdown ... ok\nRan 2 tests\nOK')
],['Проверяй типы данных и добавляй тест для случая, который легко перепутать с отказом.','Check data types and test a case that looks like an outage.'],['Python · unittest','https://docs.python.org/3/library/unittest.html']);
const patch = '-            if p["oper"] == "down"]\n+            if p["enabled"] and p["oper"] == "down"]';
devLesson('gitReview',['Git · Проверка перед коммитом','Git · Review before committing'],['Отдели исправление от данных','Separate a fix from data'],[
  ['**Сценарий**. В учебном репозитории исправлен фильтр в report.py, рядом лежит новый снимок ports.json. Снимки содержат данные сети. В коммит нужен только код.','**Scenario**. A lab repository contains a fix in report.py and a new ports.json snapshot. Snapshots contain network data. Commit only the code.'],
  ['**Три состояния**. Рабочая папка содержит текущие файлы. git add копирует выбранную версию в индекс. git commit сохраняет индекс в локальную историю. git diff показывает правки вне индекса, git diff --staged сравнивает индекс с последним коммитом.','**Three states**. The working tree holds current files. git add stages a specific version. git commit records the index in local history. git diff shows unstaged edits and git diff --staged compares the index with the previous commit.'],
  ['**Для повтора**. В пустой папке выполни git init. В скачанном report.py временно убери p["enabled"] and из условия, выполни git add report.py и git commit -m "Baseline". Верни условие. Нужна настроенная подпись автора Git.','**Reproduce it**. Run git init in an empty folder. Temporarily remove p["enabled"] and from the downloaded report.py condition. Run git add report.py and git commit -m "Baseline". Restore the condition. Configure your Git author identity first.']
],['report','ports'],[
  exercise('status','git status --short','git ','Запроси короткий статус через status --short.','Request status --short.','M справа означает правку вне индекса. Два знака вопроса отмечают новый файл.','M on the right means unstaged. Two question marks mean untracked.',s => {s.pending=patch;return ' M report.py\n?? ports.json';}),
  exercise('diff','git diff -- report.py','git diff -- ','Проверь разницу только для report.py.','Inspect the diff for report.py only.','Плюс отмечает добавленную строку. Условие enabled устраняет ложную тревогу.','The plus marks an addition. Checking enabled removes a false alarm.',s => s.pending),
  exercise('add','git add report.py','git add ','Добавь только report.py. Не захвати снимок через git add .','Stage report.py only. Avoid staging the snapshot with git add .','В индекс попала текущая версия скрипта. После новых изменений придётся снова вызвать add.','The current script is staged. Stage again after further edits.',s => {s.staged=s.pending; s.pending='';return '✓';}),
  exercise('staged','git diff --staged','git diff ','Сравни индекс с HEAD через --staged.','Compare the index with HEAD using --staged.','Видна только правка фильтра. Можно создавать коммит.','Only the filter change is staged. It is ready to commit.',s => s.staged),
  exercise('commitFix','git commit -m "Ignore disabled ports"','git commit -m ""','Вставь сообщение Ignore disabled ports между кавычками.','Use Ignore disabled ports as the quoted message.','Коммит локальный. Для публикации нужен отдельный push.','The commit is local. Publishing requires a separate push.',s => {s.staged='';return '1 file changed, 1 insertion(+), 1 deletion(-)';}),
  exercise('statusAfter','git status --short','','Проверь короткий статус ещё раз.','Check short status again.','Снимок остался на диске вне коммита.','The snapshot stays on disk outside the commit.',()=>'?? ports.json')
],['Перед коммитом сравни индекс с HEAD.','Review the staged diff before committing.'],['Git · diff','https://git-scm.com/docs/git-diff']);
// A session owns its image snapshots and stopped containers. No host commands run.
G.Workshop.docker = () => {
  const images = new Map(), containers = new Map();
  let build = 0;
  return (command, input=sample, recipe=dockerfile) => {
    const cmd = command.trim().replace(/\s+/g,' ');
    const bad = (ru,en) => { throw Error(G.LANG==='ru'?ru:en); };
    let m;
    if ((m = /^docker build -t ([a-z0-9][a-z0-9_.-]*:[\w.-]+) \.$/.exec(cmd))) {
      if (recipe.trim() !== dockerfile) bad('Проверь COPY и CMD в Dockerfile.', 'Check COPY and CMD in Dockerfile.');
      images.set(m[1],{revision:++build,input});
      return m[1]+' · build '+build;
    }
    if (cmd === 'docker image ls') return ['IMAGE   BUILD', ...Array.from(images,([name,v])=>name+'   '+v.revision)].join('\n');
    const ephemeral = cmd === mountRun || cmd === 'docker run --rm link-check:1';
    if (ephemeral || (m = /^docker run (--rm )?--name ([\w.-]+) (\S+)$/.exec(cmd))) {
      const [,remove,name,tag] = ephemeral ? [null,true,null,'link-check:1'] : m, image = images.get(tag);
      if (!image) bad('Нет локального образа '+tag+'. Сначала docker build.', 'No local image '+tag+'. Build it first.');
      if (containers.has(name)) bad('Имя занято. Проверь docker ps -a и выбери другое имя или удали старый контейнер.', 'Name in use. Check docker ps -a and pick another name or remove the old container.');
      let output, code = 0;
      try {
        const inputFile = cmd === mountRun ? latest : image.input;
        const data = JSON.parse(inputFile);
        if (!Array.isArray(data?.interfaces) || data.interfaces.some(p => !p || typeof p.name !== 'string' || typeof p.enabled !== 'boolean' || typeof p.oper !== 'string')) bad('ValueError: проверь поля name, enabled и oper.', 'ValueError: Check name, enabled and oper.');
        output = reportOf(inputFile);
      } catch(e) { output = e instanceof SyntaxError ? 'JSONDecodeError' : e.message; code = 1; }
      if (!remove) containers.set(name,{tag,output,code});
      return output || (G.LANG==='ru'?'Нет вывода':'No output');
    }
    if (cmd === 'docker ps' || cmd === 'docker ps -a') {
      const rows = cmd.endsWith(' -a') ? Array.from(containers,([name,c])=>c.tag+'   Exited ('+c.code+')   '+name) : [];
      return ['IMAGE   STATUS   NAMES',...rows].join('\n');
    }
    if ((m = /^docker (logs|rm) ([\w.-]+)$/.exec(cmd))) {
      const [,op,name] = m;
      if (!containers.has(name)) throw Error('No such container: '+name);
      if (op === 'logs') return containers.get(name).output || (G.LANG==='ru'?'Нет вывода':'No output');
      containers.delete(name);
      return name;
    }
    bad('Введи команду из списка. Для build нужна точка в конце.', 'Use a command from the list. Build needs a trailing dot.');
  };
};
const containerStep = state => {
  const shell = state.shell ||= G.Workshop.docker();
  return shell;
};
devLesson('dockerReport',['Docker · Отчёт в контейнере','Docker · Containerize a report'],['Собери образ и проверь завершившийся контейнер','Build an image and inspect a stopped container'],[
  ['**Зачем образ**. Нужно запускать отчёт с одинаковой версией Python. Образ хранит среду и файлы. Контейнер это экземпляр образа. Когда процесс Python заканчивает работу, контейнер останавливается. Для разового отчёта это нормально.', '**Why an image**. The report needs a consistent Python runtime. An image contains the environment and files. A container is an instance of it. When Python finishes, the container stops. This is normal for a one-off job.'],
  ['**Dockerfile**. FROM выбирает базовый образ. WORKDIR задаёт рабочую папку. COPY переносит два файла из контекста сборки в эту папку. CMD задаёт команду по умолчанию как JSON-массив. Изменил исходники после COPY? Собери образ снова и создай новый контейнер.', '**Dockerfile**. FROM chooses a base image. WORKDIR sets the working directory. COPY takes two files from the build context. CMD provides a default command as a JSON array. After editing the source, rebuild and create a new container.'],
  ['**На стенде**. Нужен работающий Docker Engine или Docker Desktop и доступ к базовому образу при первой сборке. Положи три файла в отдельную папку. Собирай из неё. Подставь свободное имя вместо link-report, если оно занято. Для обработки локального JSON публикация портов не нужна.', '**Lab setup**. Start Docker Engine or Docker Desktop. The initial build needs access to the base image. Place the three files in a dedicated folder and build there. Choose another name if link-report is taken. No published ports are needed for a local JSON file.']
],['report','ports','dockerfile'],[
  exercise('dockerfile',dockerfile,dockerfile.replace('COPY report.py ports.json ./','COPY ___ ./').replace('CMD ["python", "report.py"]','CMD [___]'),'В COPY впиши report.py ports.json. В CMD укажи "python", "report.py" внутри скобок.','Copy report.py ports.json. Put "python", "report.py" inside the CMD brackets.','Оба файла окажутся в /lab. Туда же перейдёт процесс перед запуском.','Both files land in /lab, the working directory of the process.',savedFile('dockerfile')),
  exercise('buildImage','docker build -t link-check:1 .','docker build ','Добавь -t link-check:1 и точку через пробел. Точка задаёт контекст сборки.','Append -t link-check:1 and a space followed by a dot for the build context.','Имя образа link-check, тег 1. Контейнера пока нет.','Image link-check now has tag 1. No container exists yet.',(s,cmd)=>containerStep(s)(cmd,sample,s.dockerfile)),
  exercise('runContainer','docker run --name link-report link-check:1','docker run ','Создай контейнер через --name link-report и укажи образ link-check:1. Не используй --rm, журнал понадобится позже.','Use --name link-report and the image link-check:1. Leave out --rm to keep the log.','Скрипт вывел имя проблемного интерфейса и завершился.','The script printed the affected interface and exited.',(s,cmd)=>containerStep(s)(cmd,sample,s.dockerfile)),
  exercise('running','docker ps','docker ','Проверь запущенные контейнеры командой ps.','List running containers with ps.','Заголовки без строк означают, что сейчас ничего не запущено. Проверь и остановленные контейнеры.','Headers alone mean nothing is running. Check stopped containers too.',(s,cmd)=>containerStep(s)(cmd,sample,s.dockerfile)),
  exercise('stopped','docker ps -a','docker ps ','Добавь -a, чтобы увидеть завершившиеся контейнеры.','Add -a to include stopped containers.','Exited (0) означает успешное завершение скрипта. Сам отчёт при этом может содержать аварии.','Exited (0) signals a successful script run. The report may still contain alarms.',(s,cmd)=>containerStep(s)(cmd,sample,s.dockerfile)),
  exercise('logs','docker logs link-report','docker logs ','Прочитай журнал по имени контейнера link-report.','Read logs by container name link-report.','Вывод сохранился после остановки. В нём указан Gi0/1.','Output survived the stop. It identifies Gi0/1.',(s,cmd)=>containerStep(s)(cmd,sample,s.dockerfile)),
  exercise('remove','docker rm link-report','docker rm ','Удали только остановленный учебный контейнер link-report.','Remove just the stopped lab container link-report.','Образ link-check:1 остался. Из него можно создать новый экземпляр.','Image link-check:1 remains available for a new instance.',(s,cmd)=>containerStep(s)(cmd,sample,s.dockerfile))
],['Различай образ, контейнер и результат проверки сети.','Distinguish an image, a container and the network result.'],['Docker · Dockerfile','https://docs.docker.com/reference/dockerfile/']);

// Both files are served from the same loopback-only lab directory.
const pageOne = JSON.stringify({items:[{name:'R1'},{name:'R2'}],next:2},null,2);
const pageTwo = JSON.stringify({items:[{name:'SW1'}],next:null},null,2);
const client = `import requests

page = 1
seen = set()
while page is not None:
    if type(page) is not int or page < 1 or page in seen:
        raise ValueError("Invalid page number")
    seen.add(page)
    url = f"http://127.0.0.1:8765/{page}.json"
    response = requests.get(url, timeout=5)
    response.raise_for_status()
    data = response.json()
    for device in data["items"]:
        print(device["name"])
    page = data["next"]`;
file('one','1.json',pageOne);
file('two','2.json',pageTwo);
file('fetchPages','inventory.py',client);
devLesson('pagination',['Python · Все страницы API','Python · API pagination'],['Почему HTTP 200 не гарантирует полный список','Why HTTP 200 can leave devices out'],[
  ['**Инцидент**. В отчёте есть R1 и R2, но исчез SW1. Сервер делит инвентарь на страницы. В нашем учебном API items содержит записи, а next указывает номер следующей страницы. Только null означает конец. У другого API вместо номера может быть ссылка или курсор.', '**Incident**. R1 and R2 appear in the report but SW1 is missing. In this lab API, items holds records and next gives the next page number. Only null marks the end. Other APIs may return a link or cursor.'],
  ['**Запрос**. requests.get отправляет GET. timeout=5 ограничивает ожидание соединения и паузы чтения. Это не общий срок на весь цикл. raise_for_status() обнаружит ошибку HTTP до разбора JSON. response.json() превращает объект в словарь, а null в None. Множество seen помогает заметить повтор страницы.', '**Request**. requests.get sends GET. timeout=5 limits connection and read waits, not total loop duration. raise_for_status() catches HTTP errors before JSON parsing. response.json() maps an object to a dictionary and null to None. The seen set detects repeated pages.'],
  ['**Локальный стенд**. Сохрани три файла в пустую папку. В первом терминале из этой папки запусти python3 -m http.server 8765 --bind 127.0.0.1. Во втором используй виртуальную среду Python 3, установи python3 -m pip install requests и запусти python3 inventory.py. Останови сервер через Ctrl+C. В игре оба терминала имитируются.', '**Local lab**. Save all three files in an empty directory. From there run python3 -m http.server 8765 --bind 127.0.0.1 in terminal one. In terminal two use a Python 3 virtual environment, run python3 -m pip install requests and python3 inventory.py. Stop the server with Ctrl+C. Both terminals are simulated in game.']
],['one','two','fetchPages'],[
  exercise('servePages','python3 -m http.server 8765 --bind 127.0.0.1','python3 -m http.server ','В первом терминале задай порт 8765 и --bind 127.0.0.1.','In terminal one use port 8765 and --bind 127.0.0.1.','Сервер доступен в пределах компьютера. Дальше используй второй терминал.','The server listens on loopback. Continue in terminal two.',s=>{s.pages=[null,pageOne,pageTwo];return 'Serving HTTP on 127.0.0.1 port 8765';}),
  exercise('page1','curl -i http://127.0.0.1:8765/1.json','curl -i http://127.0.0.1:8765/','Запроси 1.json. Флаг -i покажет заголовки вместе с телом.','Request 1.json. The -i option includes headers.','Статус 200 относится к одной странице. next равен 2, продолжай.','Status 200 covers this page only. Follow next to page 2.',s=>'HTTP/1.0 200 OK\nContent-Type: application/json\n\n'+s.pages[1]),
  exercise('page2','curl -i http://127.0.0.1:8765/2.json','curl -i http://127.0.0.1:8765/','Используй значение next для выбора второго файла.','Use next to select the second file.','Нашёлся SW1. Значение null завершает обход.','SW1 is here. The null value ends the traversal.',s=>'HTTP/1.0 200 OK\nContent-Type: application/json\n\n'+s.pages[2]),
  exercise('fetchPages',client,client.replace('timeout=5','timeout=___').replace('raise_for_status','___').replace('data["next"]','data["___"]'),'Добавь таймаут 5, метод raise_for_status и ключ next в конце цикла.','Fill in timeout 5, method raise_for_status and the next key at the end of the loop.','Номер страницы обновляется после обработки всех записей.','Advance the page after processing all records.',savedFile('fetchPages')),
  exercise('runPages','python3 inventory.py','python3 ','Запусти inventory.py и сравни вывод с обеими страницами.','Run inventory.py and compare with both pages.','Три устройства получены за два запроса. Если next повторится, скрипт остановится с ValueError.','Two requests returned three devices. Repeating next would trigger ValueError.',s=>{
    const names=[],seen=new Set();
    for(let page=1;page!==null;) {
      if(!s.pages[page] || seen.has(page)) throw Error('Invalid page number');
      seen.add(page);
      const data=JSON.parse(s.pages[page]); names.push(...data.items.map(x=>x.name)); page=data.next;
    }
    return names.join('\n');
  })
],['Сверяй статус, формат данных и признак последней страницы.','Check status, data shape and the end-of-pages signal.'],['Requests · Quickstart','https://requests.readthedocs.io/en/stable/user/quickstart/']);

const latest = sample.replace('"Gi0/1"','"Gi0/7"');
file('latest','latest.json',latest);
const mountRun = 'docker run --rm --mount type=bind,src="$PWD/latest.json",dst=/lab/ports.json,readonly link-check:1';
devLesson('dockerMount',['Docker · Данные без пересборки','Docker · Fresh data without rebuilding'],['Сравни COPY и bind mount','Compare COPY with a bind mount'],[
  ['**Симптом**. В порту Gi0/7 теперь авария, а старый отчёт упорно показывает Gi0/1. Причина в COPY. В образе лежит снимок ports.json на момент сборки. Новый файл latest.json можно подключить только для одного запуска.', '**Symptom**. Gi0/7 now has a fault, but the report still shows Gi0/1. COPY placed a snapshot of ports.json in the image at build time. Mount latest.json for just one run.'],
  ['**Путь файла**. src указывает файл на компьютере Docker Engine. В Bash и zsh $PWD обозначает текущую папку. dst задаёт абсолютный путь в контейнере. В Dockerfile рабочая папка /lab, поэтому скрипт открывает /lab/ports.json. readonly запрещает контейнеру изменять подключённый файл.', '**Paths**. src names the file on the Docker Engine host. In Bash and zsh $PWD is the working directory. dst is absolute inside the container. WORKDIR is /lab, so the script reads /lab/ports.json. readonly prevents container writes to the mounted file.'],
  ['**Для повторения**. Используй локальный Docker Engine или Docker Desktop и Bash или zsh. Сохрани четыре файла в отдельной папке. --rm удаляет контейнер после выхода, образ остаётся. В этой модели подключается только учебный latest.json.', '**Try it locally**. Use a local Docker Engine or Docker Desktop and Bash or zsh. Save all four files in one directory. --rm removes the container on exit and keeps the image. This simulation mounts only the lab file latest.json.']
],['dockerfile','report','ports','latest'],[
  exercise('mountBuild','docker build -t link-check:1 .','docker build ','Собери образ с тегом link-check:1 из текущей папки.','Build link-check:1 from the current directory.','В COPY есть ports.json. Проверь исходный отчёт.','COPY includes ports.json. Establish a baseline.',(s,cmd)=>containerStep(s)(cmd)),
  exercise('baselineRun','docker run --rm link-check:1','docker run --rm ','Запусти link-check:1 без подключения файлов.','Run link-check:1 without mounts.','Встроенный снимок сообщает об аварии Gi0/1.','The bundled snapshot reports Gi0/1.',(s,cmd)=>containerStep(s)(cmd)),
  exercise('mountRead','cat latest.json','cat ','Прочитай latest.json на компьютере. Найди включённый порт с oper равным down.','Read latest.json on the host. Find the enabled port whose oper value is down.','Новый снимок указывает на Gi0/7. Используем его без новой сборки.','The updated snapshot points to Gi0/7. Use it without rebuilding.',()=>latest),
  exercise('mountOnce',mountRun,mountRun.replace('/lab/ports.json','___').replace('readonly','___'),'Укажи dst=/lab/ports.json и добавь readonly после запятой.','Set dst=/lab/ports.json and add readonly after the comma.','Появился Gi0/7. Файл временно перекрыл исходный путь.','Gi0/7 appeared. The mount temporarily hid the original file.',(s,cmd)=>containerStep(s)(cmd)),
  exercise('withoutMount','docker run --rm link-check:1','docker run ','Повтори запуск с --rm без --mount. Проверь, какой снимок остался в образе.','Run with --rm again without --mount. Which snapshot remains in the image?','Gi0/1 вернулся. Изменился источник данных только одного запуска.','Gi0/1 is back. Only one run used a different data source.',(s,cmd)=>containerStep(s)(cmd))
],['Разделяй код и входные данные. Подключай только нужный файл и ограничивай права записи.','Separate code from inputs. Mount only the required file and restrict writes.'],['Docker · Bind mounts','https://docs.docker.com/engine/storage/bind-mounts/']);

})(typeof window === 'undefined' ? globalThis : window);
