{
const $ = id => document.getElementById(id), card = $('card'), READ = 3000, TIME = 25000;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
const load = (k,d) => { try { return JSON.parse(localStorage.getItem('dh.'+k)) ?? d; } catch(e) { return d; } };
const save = (k,v) => { try { localStorage.setItem('dh.'+k,JSON.stringify(v)); } catch(e) {} };
for (const t of load('learned2',[])) learn(t); // answers this player taught the game earlier
let hist = load('hist',{}), g = load('cur',null), raf = 0, shown = 0;
const fmt = n => n.toLocaleString('en-US'), pts = r => r.reduce((s,x) => s+(x.t?TIERS[x.t].p:0),0);
const fg = t => t===4||t>=5||!t ? '#fff' : '#2a0f1c', col = t => t ? TIERS[t].c : '#2a0f1c';
const label = o => o.by ? `${o.name} by ${o.by}` : o.name;
const show = (html,tall) => { cancelAnimationFrame(raf); card.className = tall?'tall':''; card.innerHTML = html; card.scrollTop = 0; };
function gauge(m,vis=true){ $('gauge').hidden = !vis; const from = shown, t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches; shown = m;
  const f = t => { const k = still?1:Math.min(1,(t-t0)/1700); $('depth').textContent = fmt(Math.round((from+(m-from)*(1-(1-k)**3))/10)*10); if (k<1 && shown===m) requestAnimationFrame(f); }; f(t0); }
function goto(m,vis){ sink(m); gauge(m,vis); Beat.depth(m); }
const dots = () => `<span class="dots" role="img" aria-label="Prompt ${Math.min(g.i+1,7)} of 7">${g.set.map((_,i) => { const r = g.res[i]; return `<i class="${r&&!r.t?'miss':''} ${!r&&i===g.i?'now':''}" ${r&&r.t?`style="--c:${col(r.t)}"`:''}></i>`; }).join('')}</span>`;

function stats(){ const ds = Object.keys(hist).map(Number).sort((a,b) => a-b), sc = ds.map(d => pts(hist[d].res)); let s = 0, d = dayNo(); if (!hist[d]) d--; while (hist[d]) { s++; d--; }
  return {n:ds.length, streak:s, best:Math.max(0,...sc), avg:ds.length?Math.round(sc.reduce((a,b)=>a+b)/ds.length):0}; }
const ladder = () => `<ul class="tiers">${TIERS.slice(1).map(t => `<li style="--c:${t.c};--w:${t.p}%"><b>${t.n}</b><i></i><span>${fmt(t.p*10)} W</span></li>`).join('')}</ul>`;

function home(){
  Beat.run(false); Beat.tension(false); goto(0,false);
  const s = stats(), n = dayNo(), done = hist[n], mid = g && !g.over && (g.day===n || !g.day);
  show(`<h1>Afters</h1><p>Seven house music prompts, 25 seconds each. The rarer your answer, the further you ride.</p>
  <div class="row"><button class="btn" id="go">${done?"See today's result":mid&&g.day?'Resume daily set':'Play daily set'}</button><button class="btn alt" id="free">${mid&&!g.day?'Resume practice':'Practice, no limit'}</button></div><p class="small" id="cd"></p>
  ${s.n?`<p class="small">${s.streak} day streak, best ${s.best} of 700, ${s.n} played</p>`:''}<details class="how" id="how"><summary>How to play</summary><p>You get 3 seconds to read each prompt, then 25 to answer it. One answer per prompt. Any correct answer scores, but the obvious ones barely nudge the fader. Small spelling slips are fine. If an answer isn't recognised the box clears and you can try again while the clock runs. Miss it and you score nothing.</p>${ladder()}<p class="small">Everyone gets the same daily set, one attempt a day, new at midnight. Each answer is checked live against Deezer and Wikipedia, so what you type is sent to them. The less popular it is there, the deeper it scores. The clock stops while we check.</p></details><p class="small foot">A fan-made tribute. Not affiliated with Krillion.</p>`);
  $('go').onclick = () => done ? results({...done,day:n}) : mid&&g.day ? resume() : start(n);
  $('free').onclick = () => mid&&!g.day ? resume() : start(0); countdown();
}
function start(day){ warm(); g = {day, set: day?daily(day):randomSet(), i:0, res:[]}; open(); }
function open(){ g.t0 = Date.now(); g.next = false; save('cur',g); ask(); }
function resume(){ warm(); g.next ? reveal() : ask(); }
function ask(){
  const q = BYID[g.set[g.i]]; Beat.run(true); goto(pts(g.res)*10);
  show(`<div class="top">${dots()}<span id="secs" class="read">3</span></div><h2>${esc(q.text)}</h2>${q.hint?`<p class="small">${esc(q.hint)}</p>`:''}
  <div class="bar" id="bar"><i></i></div><form id="f"><input id="ans" type="text" aria-label="Your answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="80" placeholder="Get ready"><button class="btn" id="send" disabled>Play</button></form>
  <p id="msg" class="small" role="status">Read the prompt</p><button id="pass" class="btn alt" style="min-height:44px;font-size:15px">Pass</button>`);
  $('ans').focus({preventScroll:true}); let begun = false, tense = false, busy = false;
  $('ans').onbeforeinput = e => { if (!begun) e.preventDefault(); };
  const loop = () => { const el = Date.now()-g.t0-READ, left = Math.max(0,TIME-Math.max(0,el));
    $('secs').textContent = el<0 ? Math.ceil(-el/1000) : Math.ceil(left/1000); $('bar').firstElementChild.style.transform = `scaleX(${left/TIME})`;
    if (el>=0 && !begun) { begun = true; $('secs').className = ''; $('send').disabled = false; $('ans').placeholder = 'Your answer'; $('msg').textContent = ''; }
    if (left<6000 && !tense) { tense = true; $('bar').classList.add('hot'); Beat.tension(true); }
    if (!left) { const v = $('ans').value.trim(), r = v && el<TIME+1500 ? judge(q,v) : {}; return finish(r.ok, v, true); }
    raf = requestAnimationFrame(loop); };
  loop();
  // Runs a lookup with the clock stopped. Null if the player left meanwhile.
  const pause = async (text,job) => { busy = true; cancelAnimationFrame(raf); $('send').disabled = $('pass').disabled = true; $('ans').readOnly = true; $('msg').textContent = text;
    const at = Date.now(), form = $('f'), out = await job(); if (!form.isConnected) return null;
    g.t0 += Date.now()-at; save('cur',g); busy = false; $('send').disabled = $('pass').disabled = false; $('ans').readOnly = false; loop(); return out; };
  $('f').onsubmit = async e => { e.preventDefault(); if (!begun || busy) return; const v = $('ans').value.trim(); if (!v) return; const r = judge(q,v); if (r.ok) { const m = await pause('Measuring how deep that is…', () => measure(r.ok)); return m && finish({...r.ok, ...m, tier:levelOf(m.depth)},v); }
    let l = {}, unknown = r.misfit ? r.misfit.learned : !r.shelf; if (unknown) r.misfit = null;
    if (unknown) {
      l = await pause('Checking the music databases…', () => analyse(q,v)); if (!l) return; note(v);
      if (l.ok) { const t = {...l.ok, tier:levelOf(l.ok.depth)}; if (learn(t)) save('learned2',[...load('learned2',[]),t].slice(-400)); return finish(t,v); }
    }
    $('msg').textContent = r.misfit ? `${label(r.misfit)}${r.misfit.years?` (${r.misfit.years[0]})`:''} is a good shout, but it doesn't fit this prompt. Try another.` : r.shelf ? `We know ${r.shelf.name} as ${NOUN[r.shelf.kind]}. This one wants ${NOUN[q.kind]}.`
      : l.why==='vague' ? `Lots of tracks are called "${v}". Add the artist's name.` : l.why==='fit' ? `We found ${l.name}${l.year?` (${l.year})`:''}, but it doesn't fit this prompt. Try another.` : l.why==='genre' ? `We found ${l.name}, but not as dance music. Try another.` : l.why==='facts' ? `We found ${l.name}, but couldn't confirm they fit. Try another.` : l.down ? `"${v}" isn't in our crates, and the music databases didn't answer. Try another.` : `We couldn't find "${v}" anywhere. Check the spelling or try another.`;
    $('ans').value = ''; $('ans').focus({preventScroll:true}); $('f').classList.remove('shake'); void $('f').offsetWidth; $('f').classList.add('shake'); };
  $('pass').onclick = () => finish(null,'');
}
function note(v){ g.miss = g.miss||[]; if (g.miss.length<10 && !g.miss.some(m => m.p===g.set[g.i] && m.a===v)) g.miss.push({p:g.set[g.i],a:v.replace(/\s+/g,' ')}); save('cur',g); }
const REPO = 'https://github.com/dj7969/krillionhouse';
const reportURL = m => `${REPO}/issues/new?title=${encodeURIComponent('Afters answers to check')}&body=${encodeURIComponent('Tap the green button to send these. A robot checks each one and replies here.\n\n'+m.map(x => `- ${x.p} | ${x.a}`).join('\n'))}`;
function finish(o,typed,late){ cancelAnimationFrame(raf); Beat.tension(false);
  g.res.push(o ? {t:o.tier,a:label(o),d:o.depth==null?BANK_DEPTH[o.tier]:o.depth,f:o.fact||''} : {t:0,a:typed,late:!!late}); g.next = true;
  if (g.res.length===7) { g.over = true; if (g.day) { hist[g.day] = {set:g.set,res:g.res,miss:g.miss}; save('hist',hist); } }
  save('cur',g); Beat.hit(o?o.tier:0); reveal(); }
function reveal(){
  const r = g.res[g.i], q = BYID[g.set[g.i]], T = r.t&&TIERS[r.t]; Beat.run(true); goto(pts(g.res)*10);
  const deep = answers(q).filter(o => o.tier>=5 && label(o)!==r.a), pick = deep[(g.i*7+g.t0)%deep.length];
  show(`<div class="top">${dots()}<b>${fmt(pts(g.res))} pts</b></div><div class="tier" style="--c:${col(r.t)};--fg:${fg(r.t)}"><div class="big">${T?T.n:r.late?"Time's up":'Passed'}</div><p>${T?`+${T.p} points, ${fmt(T.p*10)} more watts`:'No points, the fader stays put'}</p></div>
  ${T?`<p><b>${esc(r.a)}</b><br>${T.d}</p>${r.d==null?'':`<div class="meter"><div class="lv">${LEVEL_AT.map((x,i) => `<i style="--c:${TIERS[i+1].c};flex:${(LEVEL_AT[i+1]||100)-x}"></i>`).join('')}<s style="left:${r.d}%"></s></div><p class="small">Depth ${r.d} of 100${r.f?`. ${esc(r.f)}`:''}</p></div>`}`:''}${pick&&r.t<6?`<p class="small">Would have gone further: ${esc(label(pick))}</p>`:''}
  <div class="row"><button class="btn" id="nx">${g.over?'See your result':'Next prompt'}</button></div>`);
  $('nx').onclick = () => { if (g.over) return results(g); g.i++; open(); }; $('nx').focus({preventScroll:true});
}
const rank = p => p>=600?'Living legend':p>=480?'Selector':p>=350?'Crate digger':p>=220?'Resident DJ':p>=100?'Warm-up act':'Stuck at the door';
const share = x => `Afters ${x.day?'#'+x.day:'practice'}\n${x.res.map(r => r.t?TIERS[r.t].e:'⬛').join('')}\n${fmt(pts(x.res)*10)} watts, ${pts(x.res)}/700${location.protocol==='https:'&&!/claude/.test(location.hostname)?'\n'+location.origin+location.pathname:''}`;
function results(x){
  const p = pts(x.res), s = stats(); goto(p*10);
  show(`<p class="small">${x.day?'Daily set #'+x.day:'Practice set'}</p><h1>${fmt(p*10)} W</h1><p><b>${rank(p)}</b>, ${p} of 700 points</p><div class="dots" style="margin:14px 0">${x.res.map(r => `<i style="--c:${col(r.t)};width:32px;height:32px"></i>`).join('')}</div>
  <div class="row"><button class="btn" id="cp">Copy result</button><button class="btn alt" id="again">${x.day?'Practice, no limit':'Another practice set'}</button><button class="btn alt" id="hm">Home</button></div><div id="cpx"></div>
  ${x.day?`<div class="nums"><div><b>${s.n}</b>played</div><div><b>${s.streak}</b>day streak</div><div><b>${s.best}</b>best</div><div><b>${s.avg}</b>average</div></div><p class="small" id="cd"></p>${x.day<dayNo()?FRESH:''}`:''}
  ${x.miss&&x.miss.length?`<div class="miss"><b>Answers we didn't have</b><p>${x.miss.map(m => esc(m.a)).join(', ')}</p><a class="btn alt" href="${esc(reportURL(x.miss))}" target="_blank" rel="noopener">Report them on GitHub</a><p class="small">Think we got it wrong? Reports are public and need a free GitHub account.</p></div>`:''}
  <h2 style="font-size:22px;margin:18px 0 8px">What you could have said</h2>
  ${x.set.map((id,i) => { const q = BYID[id], r = x.res[i]; return `<details style="--c:${col(r.t)}"><summary><span class="sw"></span><span class="rec">${esc(q.text)}<small>${r.t?`${esc(r.a)}, ${TIERS[r.t].p} points`:'No score'}</small></span></summary><div class="list">${[6,5,4,3,2,1].map(t => { const l = answers(q).filter(o => o.tier===t); return l.length?`<div style="--c:${col(t)}"><b>${TIERS[t].n}, ${TIERS[t].p}</b><br>${l.map(o => esc(label(o))).join('; ')}</div>`:''; }).join('')}</div></details>`; }).join('')}`,true);
  $('again').onclick = () => start(0); $('hm').onclick = home;
  $('cp').onclick = async () => { try { await navigator.clipboard.writeText(share(x)); $('cp').textContent = 'Copied'; } catch(e) { $('cpx').innerHTML = '<textarea id="copybox" readonly aria-label="Your result, ready to copy"></textarea>'; $('copybox').value = share(x); $('copybox').select(); } };
  if (x.day) { fresh(); countdown(); }
}
const FRESH = '<div class="row"><button class="btn" id="fresh">Play the new daily set</button></div>', fresh = () => { if ($('fresh')) $('fresh').onclick = () => hist[dayNo()] ? home() : start(dayNo()); };
function countdown(){ const e = $('cd'); if (!e) return; const n = new Date(), m = new Date(n.getFullYear(),n.getMonth(),n.getDate()+1), s = Math.max(0,Math.floor((m-n)/1000)), z = v => String(v).padStart(2,'0');
  e.textContent = `New questions in ${z(Math.floor(s/3600))}:${z(Math.floor(s/60)%60)}:${z(s%60)}`; }
// At midnight where the player is, an open page moves on to the new questions by itself. A set in progress is left alone.
let today = dayNo();
function tick(){ if (document.hidden) return; countdown(); if (today===dayNo()) return; today = dayNo(); if ($('go')) home(); else if ($('cd') && !$('fresh')) { $('cd').insertAdjacentHTML('afterend',FRESH); fresh(); } }
setInterval(tick,1000); document.addEventListener('visibilitychange',tick);
const nav = () => { $('home').textContent = $('ans')||$('nx') ? 'Exit' : 'Home'; };
new MutationObserver(nav).observe(card,{childList:true});
const sndUI = () => { $('snd').textContent = Beat.on?'Music on':'Music off'; $('snd').setAttribute('aria-pressed',Beat.on); };
Beat.set(load('snd',true)); sndUI();
$('snd').onclick = () => { Beat.set(!Beat.on); save('snd',Beat.on); sndUI(); };
$('home').onclick = home;
addEventListener('resize',() => { fit(); sink(shown); });
// A dive left over from an earlier day is dropped; a live one waits behind "Resume".
if (g && (!Array.isArray(g.set) || g.set.some(id => !BYID[id]) || (g.day && g.day!==dayNo()) || g.over)) g = null;
home();
}
