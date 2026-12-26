/* node check-resume.js: поломка переживает выход из тикета и возврат (сохранить и собрать сеть заново) */
const fs = require('fs'); require('./engine.js'); require('./cli.js'); for (const f of fs.readdirSync('./clients')) require('./clients/' + f);
const S = NetSim; let bad = 0, n = 0;
for (const cl of CLIENTS) for (const [k, list] of [...cl.tasks.map((t, k) => [k, [t]]), ...cl.wild.map(w => [cl.tasks.length - 1, [w]])]) {
  const T = [...S.checks(cl, k), ...(list[0].tests || [])], a = S.make(cl, k); S.fault(a, list[0].apply); n++;
  let net = a, was = T.map(t => +net.test(t)).join(''); for (let i = 0; i < 2; i++) { net = S.make(cl, k, JSON.parse(JSON.stringify(S.save(net)))); const now = T.map(t => +net.test(t)).join(''); if (now !== was) { bad++; console.log(list[0].id, 'возврат', i + 1, was, '→', now); } }
}
console.log(n, 'поломок, ошибок:', bad); process.exitCode = bad ? 1 : 0;
