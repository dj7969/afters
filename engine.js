// Parsing, matching and prompt definitions. No DOM here.
const TIERS = [null,
  {n:'Radio Edit', p:10, c:'#8c93c9', e:'⬜', d:'Everyone says it.'},
  {n:'Too Clever', p:15, c:'#4a8dff', e:'🟦', d:'You felt clever. So did everybody else.'},
  {n:'Floor Filler', p:30, c:'#22c7e6', e:'🟩', d:'Solid. Plays every Friday.'},
  {n:'Rare', p:60, c:'#7a4dff', e:'🟪', d:'You had to flip through a few boxes.'},
  {n:'Deep Cut', p:85, c:'#b32de8', e:'🟥', d:'Heads will turn and ask for the ID.'},
  {n:'One in a Million', p:100, c:'#dd2580', e:'💎', d:'One copy exists and you brought it.'}];
const words = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  .replace(/ø/g,'o').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/ß/g,'ss').replace(/[&+]/g,' and ').replace(/\$/g,'s').replace(/['’‘.`"“”]/g,'')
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
function entry(kind, r){
  const f = r.split('|'), tr = kind === 'tracks', o = {kind, name:f[0].trim()};
  if (tr) { o.by = f[1]; o.years = f[2].split('/').map(Number); o.tier = +f[3]; }
  else o.tier = +f[1];
  o.tags = (f[tr?4:2]||'').split(' ').filter(Boolean);
  const names = [o.name, ...(f[tr?5:3]||'').split(',').filter(Boolean)];
  if (/\(/.test(o.name)) names.push(o.name.replace(/\s*\([^)]*\)\s*/g,' ').trim());
  const ks = new Set(names.flatMap(n => keysFor(kind, n)));
  // "title artist", "title by artist" and "artist title" all work, with the full credit or any one name from it
  if (tr) for (const n of names) for (const w of new Set([o.by, ...o.by.split(/, | & | vs /)])) { const a = words(w).replace(/ /g,''), k = words(n).replace(/ /g,''); if (a) o.full = (o.full||[]).concat(k+a, k+'by'+a, a+k); }
  o.keys = [...ks];
  return o;
}
for (const kind in DATA) POOL[kind] = DATA[kind].split(';').map(r => r.trim()).filter(Boolean).map(r => entry(kind,r)).filter(o => o.tier < 7);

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
// Spell check for what players type. Two or three wrong letters pass in a long name, fewer in a short one.
// Slips people really make (a wrong vowel, c for k, a doubled or silent letter) cost half, so random letters run out of room.
const ALIKE = ['aeiouy','ckqsxz','dt','mn','fvp','bp','gj'], swap = (a,b) => ALIKE.some(g => g.includes(a) && g.includes(b)) ? .5 : 1, vowels = s => s.replace(/[^aeiouy]/g,'');
function slips(a,b,most){
  const extra = (s,i) => s[i-1]===s[i-2] || s[i-1]===s[i] || 'aeiouh'.includes(s[i-1]) ? .5 : 1, add = (x,c) => [x[0]+c,x[1]+1], low = (x,y) => y[0]<x[0] || y[0]===x[0] && y[1]<x[1] ? y : x;
  let p = [[0,0]], pp, was = 0; for (let j=1;j<=b.length;j++) p.push(add(p[j-1],extra(b,j)));
  for (let i=1;i<=a.length;i++) { const c = [add(p[0],extra(a,i))]; for (let j=1;j<=b.length;j++) { let m = a[i-1]===b[j-1] ? p[j-1] : add(p[j-1],swap(a[i-1],b[j-1])); m = low(low(m,add(p[j],extra(a,i))),add(c[j-1],extra(b,j))); if (i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]) m = low(m,add(pp[j-2],1)); c.push(m); } pp = p; p = c; const least = Math.min(...c.map(x => x[0])); if (least>most && was>most) return [9,9]; was = least; }
  return p[b.length]; // [cost, letters changed]
}
// 0 = same, up to 3 = misspelled, 9 = different
function near(a,b){
  if (!a || !b) return 9; if (a===b) return 0; const n = Math.min(a.length,b.length); if (n<4 || digits(a)!==digits(b)) return 9;
  const [most,max] = n>=12 ? [3,4] : n>=10 ? [3,3] : n>=7 ? [2,3] : n>=5 ? [1,2] : [.5,1]; if (Math.abs(a.length-b.length)>max) return 9; const [cost,letters] = slips(a,b,most); if (n===4 && a.length===b.length && vowels(a)!==vowels(b)) return 9; return cost<=most && letters<=max ? cost : 9;
}
// The answer this was meant to be, spelled right, or null when it's already right or like nothing we know.
// It looks through everything of that kind, not just what fits the prompt, so it gives nothing away.
function fix(kind, text){
  const typed = keysFor(kind,text).filter(k => !STOP.has(k)); if (!typed.length) return null; let best = null, low = 9;
  for (const o of POOL[kind]) for (const [i,l] of [o.keys,o.full||[]].entries()) for (const k of l) for (const t of typed) { if (k===t) return null; if (i && t!==typed[0]) continue; const d = near(t,k); if (d<low) { low = d; best = i ? label(o) : o.name; } }
  if (best) for (const other in POOL) if (other!==kind) { const ks = keysFor(other,text).filter(k => k.length>2 && !STOP.has(k)); if (POOL[other].some(o => o.keys.some(k => ks.includes(k)))) return null; } // a real name, just not of this kind
  return best;
}
const label = o => o.by ? `${o.name} by ${o.by}` : o.name;
// -> {ok:item} | {misfit:item} | {}. strict: the player kept their own spelling, so don't guess
function judge(q, text, strict){
  const ks = keysFor(q.kind, text).filter(k => !STOP.has(k)); if (!ks.length) return {};
  const pool = POOL[q.kind], fits = answers(q), exact = l => l.filter(o => o.full && o.full.includes(ks[0])).concat(l.filter(o => o.keys.includes(ks[0])), l.filter(o => o.keys.some(k => ks.includes(k))));
  let hit = exact(fits)[0]; if (hit) return {ok:hit};
  const miss = exact(pool)[0]; if (miss) return {misfit:miss};
  let best = 99; if (!strict)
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
const since = y => o => !o.tags.includes('nh') && o.years.some(v => v>=y);
const between = (a,b) => o => !o.tags.includes('nh') && o.years.some(v => v>=a && v<=b);
const both = (f,g) => o => f(o) && g(o), fresh = f => act(both(has('n'),f)), any = () => true;
const by = re => o => re.test(' '+words(o.by)+' ');
const DECKS = {
// Modern artists: came through around 2010 or later
A: [
  P('na','artists','Name a house DJ or producer who broke through in the 2010s or 2020s',fresh(any)),
  P('nuk','artists','Name a British house act from the 2010s or 2020s',fresh(has('uk'))),
  P('nw','artists','Name a woman who DJs or produces house today',act(o=>has('w')(o)&&has('n')(o)),'Solo artists or duos'),
  P('za','artists','Name a South African house or amapiano artist',has('za')),
  P('nus','artists','Name an American house act from the 2010s or 2020s',fresh(has('us'))),
  P('nd','artists','Name a duo or group making house since 2010',fresh(has('d'))),
  P('fr','artists','Name a French house DJ, producer or group',act(has('fr'))),
  P('nv','artists','Name a singer on a house or dance track since 2010',both(has('n'),has('v'))),
  P('nl','artists','Name a Dutch house DJ, producer or group',act(has('nl'))),
  P('n1','artists','Name a 2010s or 2020s house act with a one-word name',fresh(o=>!/\s/.test(o.name))),
  P('de','artists','Name a house DJ, producer or group from the German scene',act(has('de'))),
  P('far','artists','Name a house artist from outside the US and Europe',o=>has('za','ca','au','br','jp','ar','cl','il','cf','ma','co')(o)&&!has('de','fr')(o)),
  P('ns','artists','Name a 2010s or 2020s house act starting with S',fresh(first('s'))),
  P('nord','artists','Name a house artist from Sweden, Norway, Denmark, Finland or Iceland',has('nord')),
  P('nm','artists','Name a 2010s or 2020s house act starting with M',fresh(first('m'))),
  P('nb','artists','Name a 2010s or 2020s house act starting with B',fresh(first('b'))),
  P('au','artists','Name an Australian house DJ, producer or group',act(has('au'))),
  P('nc','artists','Name a 2010s or 2020s house act starting with C',fresh(first('c'))),
  P('nwu','artists','Name a British woman who DJs or produces house',act(both(has('w'),has('uk')))),
  P('nk','artists','Name a 2010s or 2020s house act starting with K',fresh(first('k'))),
  P('n2','artists','Name a 2010s or 2020s house act with a two-word name',fresh(o=>words(o.name).split(' ').length===2)),
  P('nj','artists','Name a 2010s or 2020s house act starting with J',fresh(first('j'))),
  P('duk','artists','Name a British duo or group that makes house',act(both(has('d'),has('uk')))),
  P('nli','artists','Name a 2010s or 2020s house act starting with L',fresh(first('l'))),
  P('can','artists','Name a Canadian house DJ, producer or group',act(has('ca'))),
  P('ndd','artists','Name a 2010s or 2020s house act starting with D',fresh(first('d'))),
  P('na1','artists','Name a 2010s or 2020s house act starting with A',fresh(first('a'))),
  P('nt','artists','Name a 2010s or 2020s house act starting with T',fresh(first('t')))],
// Modern tracks: 2005 onwards
T: [
  P('t10','tracks','Name a house track from the 2010s',between(2010,2019)),
  P('t20','tracks','Name a house track from the 2020s',since(2020)),
  P('calv','tracks','Name a Calvin Harris track',by(/ calvin harris /),'As lead or guest artist'),
  P('mlove','tracks','Name a house track since 2005 with "love" in the title',both(since(2005),word(/ (love|luv|loved|lovin|loving) /)),'Loved, lovin\' and "luv" count'),
  P('t05','tracks','Name a house track released from 2005 to 2009',between(2005,2009)),
  P('fred','tracks','Name a Fred again.. track',by(/ fred again /),'As lead or guest artist'),
  P('m1','tracks','Name a house track since 2010 with a one-word title',both(since(2010),o=>!/\s/.test(o.name.replace(/\s*\([^)]*\)/g,'').trim()))),
  P('t15','tracks','Name a house track released from 2015 to 2019',between(2015,2019)),
  P('myou','tracks','Name a house track since 2005 with "you", "your" or "U" in the title',both(since(2005),word(/ (you|your|u|youre|youve) /))),
  P('disc','tracks','Name a Disclosure track',by(/ disclosure /)),
  P('t1014','tracks','Name a house track released from 2010 to 2014',between(2010,2014)),
  P('mme','tracks','Name a house track since 2005 with "me", "my" or "I" in the title',both(since(2005),word(/ (me|my|i|im|ill|ive|id) /)),'"I\'m", "I\'ll" and "I\'ve" count'),
  P('ms','tracks','Name a house track since 2005 starting with S',both(since(2005),first('s'))),
  P('shm','tracks','Name a track by Swedish House Mafia or one of its members',by(/ (swedish house mafia|axwell|steve angello|ingrosso) /),'Axwell, Steve Angello or Sebastian Ingrosso'),
  P('mfr','tracks','Name a French house track since 2005',both(since(2005),has('fr'))),
  P('mth','tracks','Name a house track since 2005 starting with T',both(since(2005),o=>/^t/i.test(o.name)),'"The" counts'),
  P('md','tracks','Name a house track since 2005 starting with D',both(since(2005),first('d'))),
  P('jsum','tracks','Name a John Summit track',by(/ john summit /),'As lead or guest artist'),
  P('t22','tracks','Name a house track released in 2022 or 2023',between(2022,2023)),
  P('mnig','tracks','Name a house track since 2005 with "night", "day" or "sun" in the title',both(since(2005),word(/ (night|nights|tonight|day|days|today|sun|sunday|sunrise|sunset|sunshine|midnight) /)),'"Tonight" and "sunrise" count'),
  P('fish','tracks','Name a FISHER track',by(/ fisher /),'The Losing It one'),
  P('mb','tracks','Name a house track since 2005 starting with B',both(since(2005),first('b'))),
  P('dom','tracks','Name a Dom Dolla track',by(/ dom dolla /),'As lead or guest artist'),
  P('t24','tracks','Name a house track released since 2024',since(2024)),
  P('kett','tracks','Name a KETTAMA track',by(/ kettama /),'As lead or guest artist'),
  P('mfee','tracks','Name a house track since 2005 with "feel", "heart" or "body" in the title',both(since(2005),word(/ (feel|feels|feeling|feelings|feelin|heart|hearts|heartless|heartbeat|heartbreak|body|bodies) /)),'"Feeling" counts'),
  P('guet','tracks','Name a David Guetta track',by(/ david guetta /),'As lead or guest artist'),
  P('t21','tracks','Name a house track released in 2020 or 2021',between(2020,2021)),
  P('virj','tracks','Name a Sammy Virji track',by(/ sammy virji /),'As lead or guest artist'),
  P('mw','tracks','Name a house track since 2005 starting with W',both(since(2005),first('w'))),
  P('lake','tracks','Name a Chris Lake track',by(/ chris lake /),'As lead or guest artist'),
  P('m3','tracks','Name a house track since 2010 with a three-word title',both(since(2010),o=>words(o.name.replace(/\s*\([^)]*\)/g,'')).split(' ').length===3)),
  P('gorg','tracks','Name a Gorgon City track',by(/ gorgon city /),'As lead or guest artist'),
  P('mup','tracks','Name a house track since 2005 with "up", "down", "on" or "off" in the title',both(since(2005),word(/ (up|down|on|off) /))),
  P('maup','tracks','Name a Mau P track',by(/ mau p /),'As lead or guest artist'),
  P('ml','tracks','Name a house track since 2005 starting with L',both(since(2005),first('l'))),
  P('mbad','tracks','Name a house track since 2005 with "good", "bad", "better" or "right" in the title',both(since(2005),word(/ (good|bad|better|best|right|alright|wrong) /)))],
X: [
  P('gen','genres','Name a style of house music',()=>true,'Close cousins count'),
  P('cuk','clubs','Name a UK club or club night, past or present',has('uk')),
  P('luk','labels','Name a UK label that has put out house music',has('uk')),
  P('drm','drums','Name a drum machine',()=>true,'Model name or number'),
  P('lus','labels','Name a US label that has put out house music',has('us')),
  P('fes','fests','Name a festival or event where house DJs play',()=>true),
  P('ibz','clubs','Name an Ibiza club or venue, past or present',has('ib')),
  P('syn','synths','Name a hardware synthesiser',()=>true,'Model name or number'),
  P('cus','clubs','Name a US club or party, past or present',has('us')),
  P('leu','labels','Name a label from mainland Europe that has put out house music',has('eu')),
  P('ceu','clubs','Name a club in mainland Europe, past or present',o=>has('eu')(o)&&!has('ib')(o),'Not Ibiza'),
  P('lab','labels','Name any record label that has put out house music',any),
  P('clb','clubs','Name any club or club night, anywhere in the world',any,'Past or present'),
  P('xdan','tracks','Name a house track with "dance", "music" or "party" in the title',word(/ (dance|dancing|dancin|dancer|dancefloor|music|party) /),'Any year. "Dancing" counts'),
  P('xmov','tracks','Name a house track with "move", "work", "jump" or "shake" in the title',word(/ (move|moves|movin|moving|work|workin|working|jump|jumpin|shake|shakin) /),'Any year'),
  P('xper','tracks','Name a house track with "girl", "boy", "baby" or "lady" in the title',word(/ (girl|girls|boy|boys|baby|babe|lady|ladies|man|men|woman|women) /),'Any year. "Man" and "woman" count too'),
  P('xwor','tracks','Name a house track with "world", "life", "time" or "dream" in the title',word(/ (world|life|time|times|dream|dreams|dreaming|dreamer) /),'Any year'),
  P('xq','tracks','Name a house track with "what", "why", "who", "where" or "how" in the title',word(/ (what|whats|why|who|whos|where|how|when) /),'Any year. "When" counts too'),
  P('xno','tracks','Name a house track with "no", "not" or "don\'t" in the title',word(/ (no|not|dont|cant|wont|never|nothing) /),'Any year. "Can\'t", "won\'t" and "never" count'),
  P('ohw','tracks','Name a track by a house one-hit wonder',by(/ (stardust|modjo|spiller|room 5|livin joy|supermen lovers|stonebridge|storm queen|route 94|wamdue project|m a r r s|deee lite|klingande|soulsearcher|bodyrox|michael gray|phats and small|kings of tomorrow|shapeshifters|cece rogers|mason) /),'An act known for one huge song')],
// The roots
C: [
  P('chi','artists','Name a house DJ, producer or group from the Chicago scene',act(has('chi'))),
  P('t80','tracks','Name a house track from the 1980s',dec(1980)),
  P('det','artists','Name a DJ, producer or group from the Detroit scene',act(has('det')),'House or techno both count'),
  P('t90','tracks','Name a house track from the 1990s',dec(1990)),
  P('nyc','artists','Name a house DJ, producer or group from New York or New Jersey',act(has('nyc'))),
  P('daft','daft','Name a Daft Punk track',()=>true,'Any studio album or single'),
  P('d','artists','Name a duo or group that makes house music',act(has('d'))),
  P('dj','artists','Name a house artist whose stage name begins with "DJ"',o=>/^DJ /.test(o.name)),
  P('it','artists','Name an Italian house DJ, producer or group',act(has('it'))),
  P('t00a','tracks','Name a house track released from 2000 to 2004',between(2000,2004)),
  P('hug','tracks','Name a house track with a number in it',o=>/\d/.test(o.name)||/ (one|two|three|four|five|six|seven|eight|nine|ten|million) /.test(' '+words(o.name)+' '),'"One" counts'),
  P('vsi','artists','Name a singer who has been on a house record',has('v')),
  P('t95','tracks','Name a house track released from 1995 to 1999',between(1995,1999))],
// Not drawn any more, kept so older saved results still open
OLD: [
  P('w','artists','Name a woman who DJs or produces house',act(has('w'))),
  P('d1','artists','Name a house artist whose name starts with D',first('d'),'DJ names count'),
  P('m','artists','Name a house artist whose name starts with M',first('m')),
  P('one','artists','Name a house artist with a one-word name',o=>!/\s/.test(o.name)),
  P('t00','tracks','Name a house track from the 2000s',dec(2000)),
  P('t1','tracks','Name a house track with a one-word title',o=>!/\s/.test(o.name.replace(/\s*\([^)]*\)/g,'').trim())),
  P('tfr','tracks','Name a French house track',has('fr')),
  P('hjb','tracks','Name a house track with "house", "jack" or "body" in the title',word(/ (house|jack|body) /)),
  P('ts','tracks','Name a house track whose title starts with S',first('s')),
  P('v','artists','Name a singer who has featured on a house record',has('v')),
  P('uk','artists','Name a British house DJ, producer or group',act(has('uk'))),
  P('love','tracks','Name a house track with "love" in the title',word(/ (love|luv) /),'"Luv" counts'),
  P('you','tracks','Name a house track with "you", "your" or "U" in the title',word(/ (you|your|u) /)),
  P('me','tracks','Name a house track with "me", "my" or "I" in the title',word(/ (me|my|i|im|ill|ive) /),'"I\'ll", "I\'m" and "I\'ve" count')]};
const ALL = Object.values(DECKS).flat(), BYID = Object.fromEntries(ALL.map(q => [q.id,q]));
function answers(q){ return q.cache || (q.cache = POOL[q.kind].filter(q.f).sort((a,b) => a.tier-b.tier)); }
// Add a verified answer while playing. Returns its row (same format as data.js), or '' if we already had it.
function learn(t){
  const c = v => String(v==null?'':v).replace(/[|;]/g,' ').trim(), tr = t.kind==='tracks', tier = +t.tier;
  if (!POOL[t.kind] || !(tier>=1 && tier<=6) || !c(t.name)) return '';
  const row = tr ? `${c(t.name)}|${c(t.by)}|${+t.year}|${tier}` : `${c(t.name)}|${tier}|${(t.tags||[]).map(c).join(' ')}`, o = entry(t.kind,row);
  if (!o.keys.length || (tr && !o.years[0]) ) return '';
  const old = POOL[t.kind].find(p => p.name===o.name && p.by===o.by);
  if (old) { // learned earlier from another prompt: add any new facts
    const fresh = o.tags.filter(x => !old.tags.includes(x)); if (!old.learned || !fresh.length) return '';
    old.tags.push(...fresh); for (const q of ALL) if (q.kind===t.kind) q.cache = null; return row; }
  o.learned = true;
  POOL[t.kind].push(o); for (const q of ALL) if (q.kind===t.kind) q.cache = null; return row;
}
const EPOCH = Date.UTC(2026,11,28);
const dayNo = (d = new Date()) => Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-EPOCH)/864e5)+1;
// Five of the seven prompts look at 2005 onwards, one is general, one alternates between the roots and general.
function daily(n){
  const {A,T,X,C} = DECKS, i = n-1, x = i+(i>>1), at = (l,k) => l[((k%l.length)+l.length)%l.length].id;
  return [at(T,i*3), at(A,i*2), at(X,x), at(T,i*3+1), i%2 ? at(X,x+1) : at(C,i/2), at(A,i*2+1), at(T,i*3+2)];
}
// skip: prompts to leave out, such as today's daily set and the ones just practised
function randomSet(skip = []){
  const pick = (l,k) => l.filter(q => !skip.includes(q.id)).map(q => [Math.random(),q.id]).sort((a,b) => a[0]-b[0]).slice(0,k).map(x => x[1]);
  const [a,b] = pick(DECKS.A,2), [t,u,v] = pick(DECKS.T,3), [x,y] = pick(DECKS.X,2), [c] = pick(DECKS.C,1);
  return [t, a, x, u, Math.random()<.5 ? c : y, b, v];
}
