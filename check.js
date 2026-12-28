const fs=require('fs');const src=fs.readFileSync(__dirname+'/data.js','utf8')+'\n'+fs.readFileSync(__dirname+'/community.js','utf8')+fs.readFileSync(__dirname+'/engine.js','utf8');
eval(src+`
for(const q of ALL){const c=[0,0,0,0,0,0,0];answers(q).forEach(o=>c[o.tier]++);console.log(q.id.padEnd(5),answers(q).length,c.slice(1).join(' '))}
for(const k in POOL){const s=new Set;POOL[k].forEach(o=>{if(!(o.tier>=1&&o.tier<=6))console.log('BAD',o);const i=o.name+(o.by||'');if(s.has(i))console.log('dup',k,i);s.add(i)})}
for(let n=1;n<400;n++){const d=daily(n);if(new Set(d).size<7)console.log('repeat in day',n,d)}
const T=[['na','fred again'],['na','chris stussy'],['nuk','barry cant swim'],['nuk','carl cox'],['fred','delilah'],['fred','kyle'],['calv','one kiss'],['calv','we found love'],['shm','one'],['shm','more than you know'],['disc','latch'],['t20','nanana'],['t20','rumble'],['t05','pjanoo'],['mlove','kick push'],['t10','loosing it'],['drm','909'],['syn','303'],['gen','house'],['gen','deep'],['cuk','hacienda'],['de','ame'],['t90','finally'],['nw','peggy goo'],['t20','girls'],['n1','zhu'],['m1','one more time'],['t15','tr 909'],['shm','in my mind'],['t20','fly away xtc'],['t20','fly away xtc kettama'],['t20','Fly Away XTC by Kettama'],['t20','kettama - fly away'],['calv','one kiss calvin harris'],['t10','one kiss dua lipa'],['t20','it gets better kettama'],['t20','peach sammy virji'],['t20','yosemite']];
for(const [i,t] of T){const r=judge(BYID[i],t);console.log(i,t,'->',r.ok?r.ok.name+' T'+r.ok.tier:r.misfit?'misfit '+r.misfit.name:'none')}
`);
