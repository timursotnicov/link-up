/* node sh.js <client> <номер задачи с 0> [fix] DEV 'команда' DEV 'команда' ... : прогон команд в сломанной (или починенной) сети */
const fs=require('fs');require('./engine.js');require('./cli.js');const S=globalThis.NetSim;for(const f of fs.readdirSync('./clients'))if(f.endsWith('.js'))require('./clients/'+f);
let [id,k,...a]=process.argv.slice(2);const cl=CLIENTS.find(c=>c.id===id),net=S.make(cl,+k);S.fault(net,cl.tasks[k].apply);if(a[0]==='fix'){S.patch(net,cl.tasks[k].fix);a.shift()}const C={};
for(let i=0;i<a.length;i+=2){const c=C[a[i]]||=new S.Cli(net,a[i]);for(const l of a[i+1].split('\n')){console.log(c.prompt()+l);console.log(c.run(l))}}
for(const t of S.checks(cl,+k))console.log(net.test(t)?'OK  ':'FAIL',t.n);
