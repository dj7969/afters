// Parsing, matching and prompt definitions. No DOM here.
const TIERS = [null,
  {n:'Radio Edit', p:10, c:'#d8cfc0', e:'⬜', d:'Everyone says it.'},
  {n:'Too Clever', p:15, c:'#f6c62d', e:'🟨', d:'You felt clever. So did everybody else.'},
  {n:'Floor Filler', p:30, c:'#f2892b', e:'🟧', d:'Solid. Plays every Friday.'},
  {n:'Rare', p:60, c:'#e5402c', e:'🟥', d:'You had to flip through a few boxes.'},
  {n:'Deep Cut', p:85, c:'#c02c73', e:'🟪', d:'Heads will turn and ask for the ID.'},
  {n:'One in a Million', p:100, c:'#2743c9', e:'🟦', d:'One copy exists and you brought it.'}];
const words = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/ø/g,'o').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/ß/g,'ss').replace(/[&+]/g,' and ').replace(/\$/g,' dollar ').replace(/['’‘.`"“”]/g,'')
  .replace(/[^a-z0-9]+/g,' ').trim().replace(/^the /,'');
const STRIP = {artists:/^(dj|mr) /, tracks:/ (original mix|remix)$/, daft:/ (by )?daft punk$/,
  labels:/ (records?|recordings|music|label|rec)$/, clubs:/^club | (nightclub|night club|club|london|berlin|nyc|new york|ibiza|chicago)$/,
  genres:/ (house )?music$| house$/, drums:/^(roland|korg|akai|yamaha|boss|e mu|emu|elektron|casio|alesis|oberheim|behringer|arturia|linn) (tr )?|^tr /,
  synths:/^(roland|korg|yamaha|moog|oberheim|sequential|sequential circuits|novation|access|behringer|arturia|ensoniq|waldorf|kawai|casio|e mu|emu) (tb )?|^tb /, fests:/ (music festival|festival|music fest|fest|weekender)$/};
function keysFor(kind, s){
  const w = words(s), out = [w.replace(/ /g,'')], t = w.replace(STRIP[kind],'').trim().replace(/^the /,'');
  if (t && t !== w && t !== 'e' && t.length > 1) out.push(t.replace(/ /g,''));
  return out.filter(Boolean);
}
const POOL = {};
for (const kind in DATA) POOL[kind] = DATA[kind].split(';').map(r => r.trim()).filter(Boolean).map(r => {
  const f = r.split('|'), tr = kind === 'tracks', o = {kind, name:f[0].trim()};
  if (tr) { o.by = f[1]; o.years = f[2].split('/').map(Number); o.tier = +f[3]; }
  else o.tier = +f[1];
  o.tags = (f[tr?4:2]||'').split(' ').filter(Boolean);
  const names = [o.name, ...(f[tr?5:3]||'').split(',').filter(Boolean)];
  if (/\(/.test(o.name)) names.push(o.name.replace(/\s*\([^)]*\)\s*/g,' ').trim());
  const ks = new Set(names.flatMap(n => keysFor(kind, n)));
  if (tr) for (const n of names) { const a = words(o.by).replace(/ /g,''), k = words(n).replace(/ /g,''); o.full = (o.full||[]).concat(k+a, k+'by'+a, a+k); }
  o.keys = [...ks];
  return o;
}).filter(o => o.tier < 7);

function dist(a, b, max){
  if (Math.abs(a.length-b.length) > max) return 99;
  let p2, p = [...Array(b.length+1).keys()];
  for (let i=1;i<=a.length;i++){ const c=[i]; let lo=i;
    for (let j=1;j<=b.length;j++){ const x=a[i-1]===b[j-1]?0:1;
      c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+x);
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) c[j]=Math.min(c[j],p2[j-2]+1);
      if(c[j]<lo) lo=c[j]; }
    if (lo>max) return 99; p2=p; p=c; }
  return p[b.length];
}
const STOP = new Set('house,housemusic,festival,musicfestival,club,nightclub,drummachine,synth,label,records,music,dj,track,song'.split(','));
const digits = s => s.replace(/\D/g,'');
// -> {ok:item} | {misfit:item} | {}
function judge(q, text){
  const ks = keysFor(q.kind, text).filter(k => !STOP.has(k)); if (!ks.length) return {};
  const pool = POOL[q.kind], fits = answers(q), exact = l => l.filter(o => o.full && o.full.includes(ks[0])).concat(l.filter(o => o.keys.includes(ks[0])), l.filter(o => o.keys.some(k => ks.includes(k))));
  let hit = exact(fits)[0]; if (hit) return {ok:hit};
  const miss = exact(pool)[0]; if (miss) return {misfit:miss};
  let best = 99;
  for (const o of fits) for (const k of o.keys.concat(o.full||[])) for (const t of ks) {
    const max = Math.min(k.length,t.length) >= 9 ? 2 : Math.min(k.length,t.length) >= 5 ? 1 : 0;
    if (!max || digits(k) !== digits(t)) continue;
    const d = dist(k,t,max); if (d<=max && d<best) { best=d; hit=o; }
  }
  if (hit) return {ok:hit};
  for (const kind in POOL) { // right scene, wrong shelf
    if (kind === q.kind) continue;
    const k = keysFor(kind, text).filter(k => k.length>2 && !STOP.has(k)), o = POOL[kind].find(o => o.keys.some(x => k.includes(x)));
    if (o) return {shelf:o};
  }
  return {};
}
const NOUN = {artists:'an artist',tracks:'a track',daft:'a Daft Punk track',labels:'a label',clubs:'a club',genres:'a style',drums:'a drum machine',synths:'a synth',fests:'a festival'};
const has = (...t) => o => t.some(x => o.tags.includes(x));
const act = f => o => !o.tags.includes('V') && f(o);
const first = l => o => words(o.name)[0] === l;
const dec = y => o => o.years.some(v => v>=y && v<y+10);
const word = re => o => re.test(' '+words(o.name)+' ');
const P = (id, kind, text, f, hint) => ({id, kind, text, f, hint});
const DECKS = {
A: [
  P('chi','artists','Name a house DJ, producer or group from the Chicago scene',act(has('chi'))),
  P('fr','artists','Name a French house DJ, producer or group',act(has('fr'))),
  P('w','artists','Name a woman who DJs or produces house',act(has('w'))),
  P('uk','artists','Name a British house DJ, producer or group',act(has('uk'))),
  P('det','artists','Name a DJ, producer or group from the Detroit scene',act(has('det')),'House or techno both count'),
  P('d','artists','Name a duo or group that makes house music',act(has('d'))),
  P('za','artists','Name a South African house or amapiano artist',has('za')),
  P('v','artists','Name a singer who has featured on a house record',has('v')),
  P('de','artists','Name a house DJ, producer or group from the German scene',act(has('de'))),
  P('m','artists','Name a house artist whose name starts with M',first('m')),
  P('nyc','artists','Name a house DJ, producer or group from New York or New Jersey',act(has('nyc'))),
  P('dj','artists','Name a house artist whose stage name begins with "DJ"',o=>/^DJ /.test(o.name)),
  P('nl','artists','Name a Dutch house DJ, producer or group',act(has('nl'))),
  P('far','artists','Name a house artist from outside the US and Europe',o=>has('za','ca','au','br','jp','ar','cl','il','cf')(o)&&!has('de','fr')(o)),
  P('it','artists','Name an Italian house DJ, producer or group',act(has('it'))),
  P('d1','artists','Name a house artist whose name starts with D',first('d'),'DJ names count'),
  P('nord','artists','Name a house artist from Sweden, Norway, Denmark, Finland or Iceland',has('nord')),
  P('one','artists','Name a house artist with a one-word name',o=>!/\s/.test(o.name))],
T: [
  P('t90','tracks','Name a house track from the 1990s',dec(1990)),
  P('love','tracks','Name a house track with "love" in the title',word(/ (love|luv) /),'"Luv" counts'),
  P('t80','tracks','Name a house track from the 1980s',dec(1980)),
  P('daft','daft','Name a Daft Punk track',()=>true,'Any studio album or single'),
  P('t00','tracks','Name a house track from the 2000s',dec(2000)),
  P('t1','tracks','Name a house track with a one-word title',o=>!/\s/.test(o.name.replace(/\s*\([^)]*\)/g,'').trim())),
  P('t20','tracks','Name a house track from the 2020s',dec(2020)),
  P('tfr','tracks','Name a French house track',has('fr')),
  P('you','tracks','Name a house track with "you", "your" or "U" in the title',word(/ (you|your|u) /)),
  P('t10','tracks','Name a house track from the 2010s',dec(2010)),
  P('hjb','tracks','Name a house track with "house", "jack" or "body" in the title',word(/ (house|jack|body) /)),
  P('ts','tracks','Name a house track whose title starts with S',first('s')),
  P('me','tracks','Name a house track with "me", "my" or "I" in the title',word(/ (me|my|i|im|ill|ive) /),'"I\'ll", "I\'m" and "I\'ve" count')],
X: [
  P('gen','genres','Name a style of house music',()=>true,'Close cousins count'),
  P('cuk','clubs','Name a UK club or club night, past or present',has('uk')),
  P('drm','drums','Name a drum machine',()=>true,'Model name or number'),
  P('lus','labels','Name a US label that has put out house music',has('us')),
  P('fes','fests','Name a festival or event where house DJs play',()=>true),
  P('ibz','clubs','Name an Ibiza club or venue, past or present',has('ib')),
  P('luk','labels','Name a UK label that has put out house music',has('uk')),
  P('syn','synths','Name a hardware synthesiser',()=>true,'Model name or number'),
  P('cus','clubs','Name a US club or party, past or present',has('us')),
  P('leu','labels','Name a label from mainland Europe that has put out house music',has('eu')),
  P('ceu','clubs','Name a club in mainland Europe, past or present',o=>has('eu')(o)&&!has('ib')(o),'Not Ibiza'),
  ]};
const ALL = [...DECKS.A, ...DECKS.T, ...DECKS.X], BYID = Object.fromEntries(ALL.map(q => [q.id,q]));
function answers(q){ return q.cache || (q.cache = POOL[q.kind].filter(q.f).sort((a,b) => a.tier-b.tier)); }
const EPOCH = Date.UTC(2026,11,28);
const dayNo = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-EPOCH)/864e5)+1;
function daily(n){
  const {A,T,X} = DECKS, i = n-1, at = (l,k) => l[((k%l.length)+l.length)%l.length].id;
  return [at(A,i*2), at(T,i*2), at(X,i*2), at(A,i*2+1), at(X,i*2+1), at(T,i*2+1), i%2 ? at(T,i*2+6) : at(A,i*2+9)];
}
function randomSet(){
  const pick = (l,k) => l.map(q => [Math.random(),q.id]).sort((a,b) => a[0]-b[0]).slice(0,k).map(x => x[1]);
  const [a,b,c] = pick(DECKS.A,3), [t,u] = pick(DECKS.T,2), [x,y] = pick(DECKS.X,2);
  return [a,t,x,b,y,u,c];
}
