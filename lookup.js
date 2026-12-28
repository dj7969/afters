// The analyser. For any answer it asks open music databases: is it real, does it fit the prompt, how well known is it?
//   Deezer       tracks and artists: stream rank, fan count, release dates, genre
//   MusicBrainz  artists: country, group or solo, gender (robot only)
//   Wikipedia    the same artist facts, plus clubs, labels, gear, festivals, styles: what it is, where it is, daily page views
// Used by the game, by test.html and by the GitHub robot (tools/robot.js).

// THE SCORE CHART. Popularity on the left, depth (0 = everyone knows it, 100 = one in a million) on the right.
const CHART = {
  rank:  [[850000,0],[660000,10],[530000,25],[380000,50],[250000,72],[110000,90],[0,100]],          // Deezer track rank
  fans:  [[600000,0],[100000,10],[35000,25],[8000,50],[1500,72],[250,90],[10,100]],             // Deezer artist fans
  views: [[3000,0],[800,10],[250,25],[60,50],[15,72],[4,90],[0,100]]};                              // Wikipedia views a day
const LEVEL_AT = [0,10,25,50,72,90];             // depth where each of the six levels starts
const BANK_DEPTH = [null,5,17,37,61,81,95];      // depth of a level in our own crates
const levelOf = d => LEVEL_AT.reduce((l,at,i) => d>=at ? i+1 : l, 1);
function depthOf(kind, v){
  const c = CHART[kind], f = kind==='rank' ? x => x : x => Math.log(x+1); if (v>=c[0][0]) return 0;
  for (let i=1;i<c.length;i++) if (v>=c[i][0]) { const [a,da] = c[i-1], [b,db] = c[i]; return Math.round(da+(db-da)*(f(a)-f(v))/(f(a)-f(b))); }
  return 100;
}

// ---- Fetching. Deezer only answers web pages through script tags, so it runs in a sealed frame that can't touch the game.
const inBrowser = typeof document !== 'undefined';
let frame, seq = 0; const waiting = new Map();
function warm(){
  if (!inBrowser || frame) return; frame = document.createElement('iframe'); frame.setAttribute('sandbox','allow-scripts'); frame.hidden = true; frame.title = 'Music lookup';
  frame.ready = new Promise(ok => frame.onload = ok);
  frame.srcdoc = `<script>onmessage=e=>{const{id,url}=e.data,s=document.createElement('script'),n='cb'+id;window[n]=d=>{parent.postMessage({id,d},'*');delete window[n];s.remove()};s.onerror=()=>parent.postMessage({id,d:null},'*');s.src=url+(url.includes('?')?'&':'?')+'output=jsonp&callback='+n;document.head.append(s)}<\/script>`;
  addEventListener('message', e => { if (e.source!==frame.contentWindow || !e.data) return; const f = waiting.get(e.data.id); if (f) { waiting.delete(e.data.id); f(e.data.d); } });
  document.body.append(frame);
}
async function deezer(path){
  const url = 'https://api.deezer.com/'+path;
  if (!inBrowser) return json(url);
  warm(); await frame.ready; const id = ++seq;
  const d = await new Promise((ok,no) => { waiting.set(id,ok); setTimeout(() => { if (waiting.delete(id)) no(Error('Deezer did not answer')); },6000); frame.contentWindow.postMessage({id,url},'*'); });
  if (!d || d.error) throw Error('Deezer refused'); return d;
}
async function json(url){
  const r = await fetch(url, {signal:AbortSignal.timeout(6000), ...(inBrowser?{}:{headers:{'User-Agent':'krillionhouse-robot/1.0'}})});
  if (!r.ok) throw Error(new URL(url).hostname+' '+r.status); const d = await r.json(); if (d.error) throw Error('refused'); return d;
}
const within = (ms,p) => Promise.race([p, new Promise((_,no) => setTimeout(() => no(Error('too slow')),ms))]);
const enc = encodeURIComponent, squash = s => words(s).replace(/ /g,'');
const close = (a,b) => { const n = Math.min(a.length,b.length), m = n>=9?2:n>=5?1:0; return a===b || (m>0 && digits(a)===digits(b) && dist(a,b,m)<=m); };

// ---- Tracks
const FILLER = new Set('remix mix edit by feat ft featuring version extended original radio club x and the with vs rework remaster remastered'.split(' '));
const JUNK = /karaoke|tribute|made famous|originally performed|in the style of|workout|lullaby/i, DANCE = /dance|electro|house|techno|trance|disco|garage/i;
const toks = s => words(s).split(' ').filter(t => t && !FILLER.has(t));
const core = s => s.replace(/\s*[([].*?[)\]]/g,' ').trim() || s;
// Every word of the title must be typed, and every other typed word must be an artist or part of the full title
function sameTrack(typed, title, artists){
  const want = toks(core(title)), left = toks(typed), eq = (a,b) => a===b || (Math.min(a.length,b.length)>=5 && digits(a)===digits(b) && dist(a,b,1)<=1);
  if (!want.length || !left.length) return null;
  if (close(squash(typed),squash(core(title)))) return {artist:false};
  for (const w of want) { const i = left.findIndex(t => eq(t,w)); if (i<0) return null; left.splice(i,1); }
  const names = toks(artists), rest = names.concat(toks(title)); if (!left.every(t => rest.some(r => eq(t,r)))) return null;
  return {artist:left.some(t => names.some(r => eq(t,r)))};
}
// Reissues carry a new release date, but a recording's ISRC code keeps the year it was first registered
function yearOf(t){ const y = +t.release_date.slice(0,4), c = /^[A-Z]{2}[A-Z0-9]{3}(\d\d)\d{5}$/i.exec((t.isrc||'').replace(/-/g,'')); if (!c) return y; const i = +c[1]+(+c[1]>=80?1900:2000); return i<y-1 ? i : y; }
const credit = t => (t.contributors||[]).length ? [...new Set(t.contributors.map(c => c.name))].join(' & ') : t.artist.name;
async function findTracks(text){
  const s = await deezer('search?limit=40&q='+enc(text)), hits = (s.data||[]).filter(t => t.title && t.artist && !JUNK.test(t.title+' '+t.artist.name+' '+(t.album?t.album.title:'')))
    .map(t => ({t, m:sameTrack(text, t.title, t.artist.name)})), direct = hits.filter(h => h.m);
  // A named remixer or guest is sometimes only in the full record, so look at the nearest few as well
  const look = [...direct, ...hits.filter(h => !h.m && toks(core(h.t.title)).every(w => toks(text).includes(w)))].slice(0,6);
  const full = await Promise.all(look.map(h => deezer('track/'+h.t.id).catch(() => null)));
  return full.filter(Boolean).map(t => ({t, m:sameTrack(text, t.title, credit(t))})).filter(h => h.m && h.t.release_date).map(({t,m}) => ({name:t.title.replace(/\s*[([](feat|ft|with)\b[^)\]]*[)\]]/gi,'').replace(/\s*[([](extended|original|radio)( mix| edit| version)?[)\]]/gi,'').trim(), by:credit(t), year:yearOf(t), rank:t.rank||0, album:t.album&&t.album.id, named:m.artist}));
}
async function checkTrack(q, text){
  const found = await findTracks(text); if (!found.length) return {why:'none'};
  for (const f of found) { const twins = found.filter(g => words(g.name)===words(f.name) && words(g.by)===words(f.by)); f.year = Math.min(...twins.map(g => g.year)); f.rank = Math.max(...twins.map(g => g.rank)); }
  const inYear = f => q.f({kind:'tracks',name:f.name,by:f.by,years:[f.year],tags:[]});
  if (!found.some(inYear)) { // still the wrong year: Wikipedia may know the song's real one ("1990 single by Robin S.")
    const f = found.find(x => x.named)||found[0], d = await json('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrlimit=6&prop=description&gsrsearch='+enc(`${core(f.name)} ${f.by.split(' & ')[0]} song`)).catch(() => ({}));
    for (const p of Object.values((d.query||{}).pages||{})) { const y = /\b(19|20)\d\d\b/.exec(p.description||''); if (y && squash(p.title.replace(/\s*\([^)]*\)/g,''))===squash(core(f.name)) && f.by.split(' & ').some(b => squash(p.description).includes(squash(b)))) { f.year = +y[0]; break; } }
  }
  const fits = found.filter(f => q.f({kind:'tracks',name:f.name,by:f.by,years:[f.year],tags:[]})).sort((a,b) => b.named-a.named || b.rank-a.rank);
  if (!fits.length) return {why:'fit', name:found[0].name, by:found[0].by, year:found[0].year};
  const sure = fits.find(f => f.named || / /.test(words(core(f.name)))); if (!sure) return {why:'vague'};
  // Dance music? Any one of: a remix, an artist from our crates, or a dance genre on the release
  const known = sure.by.split(' & ').some(a => POOL.artists.some(o => o.keys.includes(squash(a)))) || /remix|club mix|house/i.test(sure.name);
  if (!known && sure.album) { const g = ((await deezer('album/'+sure.album).catch(() => ({}))).genres||{}).data||[]; if (g.length && !g.some(x => DANCE.test(x.name))) return {why:'genre', name:sure.name, by:sure.by}; }
  return {ok:{kind:'tracks', name:sure.name, by:sure.by, year:sure.year, depth:depthOf('rank',sure.rank), fact:`Deezer rank ${sure.rank.toLocaleString('en-US')} of 1,000,000`}};
}

// ---- Artists
const SCENE = {GB:'uk',US:'us',FR:'fr',DE:'de',NL:'nl',IT:'it',ZA:'za',CA:'ca',AU:'au',BR:'br',JP:'jp',AR:'ar',CL:'cl',MA:'ma',CO:'co',IL:'il',SE:'nord',NO:'nord',DK:'nord',FI:'nord',IS:'nord',IE:'ie',BE:'be',ES:'es',CH:'ch'};
const DANCE_IDS = new Set([106,107,108,109,110,111,113]); // Deezer's dance and electronic genres
async function findArtist(text){
  const typed = squash(text), alt = squash(text.replace(/^dj /i,'')), l = ((await deezer('search/artist?limit=15&q='+enc(text))).data||[]).filter(a => a.name);
  const is = f => l.filter(a => f(squash(a.name))).sort((a,b) => b.nb_fan-a.nb_fan)[0];
  return is(n => n===typed) || is(n => n===alt || n==='dj'+typed) || is(n => typed.length>=7 && dist(n,typed,1)<=1);
}
const UK = /\b(uk|united kingdom|british|english|scottish|welsh|england|scotland|wales|london|manchester|liverpool|leeds|glasgow|bristol|birmingham|sheffield|edinburgh|belfast|northern ireland|brighton|nottingham)\b/i, US = /\b(u\.s\.|usa|united states|american|new york|brooklyn|manhattan|chicago|detroit|los angeles|san francisco|miami|new jersey|las vegas|california|illinois|michigan|florida|philadelphia|washington)\b/i, IB = /ibiza/i,
  EU = /\b(german|germany|berlin|frankfurt|cologne|munich|hamburg|french|france|paris|dutch|netherlands|amsterdam|rotterdam|italian|italy|rome|milan|spanish|spain|barcelona|madrid|portug|lisbon|belgi|brussels|ghent|swiss|switzerland|zurich|austria|vienna|swed|stockholm|norw|oslo|danish|denmark|copenhagen|finland|finnish|helsinki|poland|polish|croatia|croatian|greek|greece|mykonos|romania|hungar|budapest|czech|prague|serbia)/i;
const FROM = [['za',/south africa/i],['uk',UK],['nl',/\b(dutch|netherlands|amsterdam|rotterdam)\b/i],['fr',/\b(french|france|paris)\b/i],['de',/\b(german|germany|berlin|frankfurt|hamburg|cologne|munich)\b/i],['it',/\b(italian|italy|rome|milan|naples)\b/i],['nord',/\b(swedish|sweden|norwegian|norway|danish|denmark|finnish|finland|icelandic|iceland)\b/i],['ca',/\b(canadian|canada|toronto|montreal|vancouver)\b/i],['au',/\baustralian?\b/i],['br',/\bbrazil(ian)?\b/i],['jp',/\bjapan(ese)?\b/i],['ar',/\bargentin/i],['cl',/\bchile(an)?\b/i],['ma',/\bmorocc/i],['co',/\bcolombian?\b/i],['ie',/\b(irish|ireland)\b/i],['be',/\bbelgi/i],['es',/\b(spanish|spain|barcelona|madrid)\b/i],['ch',/\b(swiss|switzerland)\b/i],['us',US]];
// Scenes. Only counts where the artist is from or based, so "influenced by Chicago house" doesn't.
const CITY = {chi:'chicago', det:'detroit', nyc:'new york(?: city)?|nyc|brooklyn|queens|the bronx|harlem|manhattan|staten island|new jersey|newark|jersey city'};
const inScene = (t,city) => new RegExp(`\\b(?:from|based in|born in|born and raised in|raised in|grew up in|native of|hails from|formed in|founded in|resident of)\\s+(?:the )?(?:(?:south|west|north|east) side of )?(?:[\\w.]+, )?(?:${city})\\b(?! house| techno| records)|\\b(?:${city})(?:-based|-born| native| dj\\b| producer| duo| house (?:music )?(?:dj|producer|duo|musician|group))`,'i').test(t);
// Facts about an artist: {tags, dance}. Each source may be slow or missing, so neither is relied on alone.
async function wikiFacts(name){
  const d = await json('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&generator=search&gsrlimit=6&prop=description%7Cextracts&exintro=1&explaintext=1&exlimit=6&exchars=700&gsrsearch='+enc(name+' DJ record producer'));
  const p = Object.values((d.query||{}).pages||{}).sort((a,b) => a.index-b.index).find(p => squash(p.title.replace(/\s*\([^)]*\)/g,''))===squash(name) && /\bdjs?\b|producer|house|electronic|dance|singer|duo/i.test((p.description||'')+' '+(p.extract||'')));
  if (!p) return null; const all = (p.description||'')+'. '+(p.extract||''), desc = p.description||'', first = all.slice(0,300), tags = [];
  const c = FROM.find(([,re]) => re.test(desc)) || FROM.map(([t,re]) => [t,first.search(re)]).filter(x => x[1]>=0).sort((a,b) => a[1]-b[1])[0]; if (c) tags.push(c[0]);
  if (!c || c[0]==='us') for (const k in CITY) if (inScene(all,CITY[k])) { if (!tags.includes('us')) tags.push('us'); tags.push(k); }
  if (/\b(duo|trio|group|band|collective)\b/i.test(first)) tags.push('d'); else if ((all.match(/\b(she|her)\b/gi)||[]).length > (all.match(/\b(he|his)\b/gi)||[]).length) tags.push('w');
  return {tags, dance:/\bdjs?\b|house|techno|garage|electronic (dance )?music|dance music/i.test(desc) || /\bdjs?\b|house music|electronic (dance )?music (duo|producer|group|artist)|dance music/i.test(first)};
}
let mbDown = inBrowser; // MusicBrainz never answered web pages in phone tests, so only the robot uses it
async function mbFacts(name){
  if (mbDown) return null;
  try {
    const d = await within(10000, json('https://musicbrainz.org/ws/2/artist?fmt=json&limit=10&query='+enc(`artist:"${name.replace(/["\\]/g,'')}"`)));
    const same = (d.artists||[]).filter(m => squash(m.name)===squash(name)), electro = m => (m.tags||[]).some(t => DANCE.test(t.name)) || /\bdj\b|producer|house|electronic|techno/i.test(m.disambiguation||''), m = same.find(electro) || (same.length===1 ? same[0] : null);
    if (!m) return null; const tags = []; if (SCENE[m.country]) tags.push(SCENE[m.country]); if (m.type==='Group') tags.push('d'); if (m.gender==='female') tags.push('w');
    return {tags, dance:electro(m)};
  } catch(e) { mbDown = true; throw e; }
}
async function checkArtist(q, text){
  const a = await findArtist(text); if (!a) return {why:'none'};
  const quiet = p => p.catch(() => null), more = [quiet(wikiFacts(a.name)), quiet(mbFacts(a.name))];
  const al = (await deezer(`artist/${a.id}/albums?limit=100`).catch(() => ({}))).data||[];
  const years = al.map(x => +(x.release_date||'').slice(0,4)).filter(y => y>1950), gs = al.map(x => x.genre_id).filter(g => g>0);
  const tags = years.length && Math.min(...years)>=2008 ? ['n'] : []; let dance = gs.length>0 && gs.filter(g => DANCE_IDS.has(g)).length/gs.length>=.3, heard = false, placed = false;
  const fans = a.nb_fan||0, done = () => dance && q.f({kind:'artists',name:a.name,tags}) && {ok:{kind:'artists', name:a.name, tags, depth:depthOf('fans',fans), fact:`${fans.toLocaleString('en-US')} fans on Deezer`}};
  let r = done(); if (r) return r;
  for (const p of more) { const f = await p; if (!f) continue; heard = true; dance = dance||f.dance;
    for (const t of f.tags) { const place = t!=='d'&&t!=='w'&&!CITY[t]; if (place && placed) continue; if (place) placed = true; if (!tags.includes(t)) tags.push(t); }
    if (r = done()) return r; }
  return {why:!dance?'genre':heard?'fit':'facts', name:a.name};
}

// ---- Everything else
const WHAT = {clubs:/night ?club|dance club|discoth|club night|music venue|superclub|rave|\bclub\b/i, labels:/record label|music label|\blabel\b/i, drums:/drum machine|rhythm machine|groovebox|sampler/i, synths:/synth/i, fests:/festival|music event|dance event|rave/i, genres:/genre|style of|form of|subgenre|electronic dance music|house music/i};
const PLACE = {cuk:UK, luk:UK, cus:US, lus:US, ibz:IB, leu:EU, ceu:EU};
async function checkThing(q, text){
  const typed = squash(text), hint = {clubs:'nightclub',labels:'record label',drums:'drum machine',synths:'synthesizer',fests:'music festival',genres:'house music genre'}[q.kind];
  const d = await json('https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1&generator=search&gsrlimit=8&prop=description%7Cextracts%7Cpageviews&exintro=1&explaintext=1&exlimit=8&exchars=600&gsrsearch='+enc(text+' '+hint));
  const strip = s => keysFor(q.kind, s.replace(/\s*\([^)]*\)/g,'')), mine = keysFor(q.kind,text), pages = Object.values((d.query||{}).pages||{}).sort((a,b) => a.index-b.index);
  const p = pages.find(p => strip(p.title).some(k => mine.some(t => close(k,t)))); if (!p || typed.length<2) return {why:'none'};
  const about = (p.description||'')+'. '+(p.extract||''), first = (p.description||'')+'. '+(p.extract||'').slice(0,250);
  if (!WHAT[q.kind].test(first)) return {why:'fit', name:p.title};
  if (['clubs','labels','fests','genres'].includes(q.kind) && !/house|dance|electronic|techno|rave|garage|disco|\bdjs?\b/i.test(about)) return {why:'genre', name:p.title};
  if (PLACE[q.id] && (!PLACE[q.id].test(first) || (q.id==='ceu' && IB.test(first)))) return {why:'fit', name:p.title};
  const v = Object.values(p.pageviews||{}).filter(x => x!=null), day = v.length ? v.reduce((a,b) => a+b,0)/v.length : 0;
  return {ok:{kind:q.kind, name:p.title.replace(/\s*\([^)]*\)$/,''), tags:[], depth:depthOf('views',day), fact:`About ${Math.round(day).toLocaleString('en-US')} Wikipedia views a day`}};
}

// Unknown answer -> {ok:{kind,name,by?,year?,tags?,depth,fact}} | {why, name?} | {down:true}
async function analyse(q, text, ms = 8000){
  try { return await within(ms, q.kind==='tracks' ? checkTrack(q,text) : q.kind==='artists' ? checkArtist(q,text) : q.kind==='daft' ? {why:'none'} : checkThing(q,text)); }
  catch(e) { return {down:true, error:String(e.message||e)}; }
}
// Answer already in our crates -> {depth, fact}: half our own rating, half live popularity
async function measure(o, ms = 2500){
  const own = BANK_DEPTH[o.tier]; let live = null, fact = '';
  try { await within(ms, (async () => {
    if (o.kind==='artists') { const a = await findArtist(o.name.replace(/"/g,'')); if (a) { live = depthOf('fans',a.nb_fan||0); fact = `${(a.nb_fan||0).toLocaleString('en-US')} fans on Deezer`; } }
    if (o.kind==='tracks' || o.kind==='daft') { const by = o.by||'Daft Punk', d = await deezer('search?limit=25&q='+enc(core(o.name)+' '+by.split(/, | & /)[0])), h = (d.data||[]).filter(t => !JUNK.test(t.title+t.artist.name) && sameTrack(core(o.name)+' '+t.artist.name,t.title,t.artist.name) && by.split(/, | & | vs /).some(b => close(squash(b),squash(t.artist.name)))).map(t => t.rank||0); if (h.length) { const r = Math.max(...h); live = depthOf('rank',r); fact = `Deezer rank ${r.toLocaleString('en-US')} of 1,000,000`; } }
  })()); } catch(e) {}
  return {depth:live==null ? own : Math.round((own+live)/2), fact};
}
