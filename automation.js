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
})(typeof window === 'undefined' ? globalThis : window);
