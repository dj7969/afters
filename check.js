const fs=require('fs');const src=fs.readFileSync(__dirname+'/data.js','utf8')+fs.readFileSync(__dirname+'/engine.js','utf8');
eval(src+`
for(const q of ALL){const c=[0,0,0,0,0,0,0];answers(q).forEach(o=>c[o.tier]++);console.log(q.id.padEnd(5),answers(q).length,c.slice(1).join(' '))}
for(const k in POOL){const s=new Set;POOL[k].forEach(o=>{if(!(o.tier>=1&&o.tier<=6))console.log('BAD',o);const i=o.name+(o.by||'');if(s.has(i))console.log('dup',k,i);s.add(i)})}
for(let n=1;n<400;n++){const d=daily(n);if(new Set(d).size<7)console.log('repeat in day',n,d)}
const T=[['chi','frankie knuckels'],['chi','mr fingers'],['chi','daft punk'],['drm','909'],['drm','tr-909'],['drm','808'],['drm','roland 707'],['drm','mpc 2000'],['syn','303'],['syn','dx7'],['syn','juno 106'],['gen','deep'],['gen','house'],['gen','tech house'],['t90','show me love by robin s'],['t90','finally'],['t00','finally'],['t90','Daft Punk around the world'],['cuk','hacienda'],['ibz','ibiza'],['lus','trax'],['luk','defected records'],['nord','lindstrom'],['t20','nanana'],['de','âme'],['de','ame'],['dj','koze'],['dj','dj koze'],['gen','asdf'],['nyc','kenny dope'],['cus','the club'],['fes','festival'],['w','peggy goo'],['nyc','robin s']];
for(const [i,t] of T){const r=judge(BYID[i],t);console.log(i,t,'->',r.ok?r.ok.name+' T'+r.ok.tier:r.misfit?'misfit '+r.misfit.name:'none')}
`);
