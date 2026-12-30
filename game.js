{
const $ = id => document.getElementById(id), card = $('card'), READ = 3000, TIME = 25000;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
const load = (k,d) => { try { return JSON.parse(localStorage.getItem('dh.'+k)) ?? d; } catch(e) { return d; } };
const save = (k,v) => { try { localStorage.setItem('dh.'+k,JSON.stringify(v)); } catch(e) {} };
for (const t of load('learned2',[])) learn(t); // answers this player taught the game earlier
let hist = load('hist',{}), g = load('cur',null), raf = 0, shown = 0;
const fmt = n => n.toLocaleString('en-US'), pts = r => r.reduce((s,x) => s+(x.t?TIERS[x.t].p:0),0);
const fg = t => t===4||t>=5||!t ? '#fff' : '#0d0a1f', col = t => t ? TIERS[t].c : '#4a4278';
const show = (html,tall) => { cancelAnimationFrame(raf); card.className = tall?'tall':''; card.innerHTML = html; card.scrollTop = 0; };
function gauge(m,vis=true){ $('gauge').hidden = !vis; const from = shown, t0 = performance.now(), still = matchMedia('(prefers-reduced-motion:reduce)').matches; shown = m;
  const f = t => { const k = still?1:Math.min(1,(t-t0)/1700); $('depth').textContent = fmt(Math.round((from+(m-from)*(1-(1-k)**3))/10)*10); if (k<1 && shown===m) requestAnimationFrame(f); }; f(t0); }
function goto(m,vis){ Board.next(); gauge(m,vis); Beat.depth(m); }
// What the player has collected
const crate = load('crate',null) || Object.fromEntries(Object.values(hist).flatMap(h => h.res).filter(r => r.t).map(r => [r.a,r.t])); // first visit since the crate arrived: fill it from past daily sets
const record = () => { const v = Object.values(crate), days = Object.keys(hist).map(Number); return {a:v.length, m:v.filter(t => t===6).length, s:streaks(days,dayNo()).max, b:Math.max(0,...days.map(d => pts(hist[d].res)))}; };
let wear = load('wear',null)?.slice(-1) ?? null, owned = load('owned',[]);
function unlock(){ const r = record(), fresh = GEAR.filter(x => owns(x,r) && !owned.includes(x.id)); wear = wear||[]; for (const x of fresh) { owned.push(x.id); put(x,true); } if (fresh.length) { save('owned',owned); save('wear',wear); } dress(wear); return fresh; }
function put(x,on){ wear = on ? [x.id] : wear.filter(i => i!==x.id); }
const inRow = r => { let n = 0; while (n<r.length && r[r.length-1-n].t) n++; return n; };
const others = () => Math.max(0,...Object.keys(hist).filter(d => +d!==g.day).map(d => pts(hist[d].res)));
function chase(){ const p = pts(g.res), left = (7-g.res.length)*100, to = (g.beat!=null) ? g.beat : g.day ? others() : 0; if (!to || !left) return ''; const need = to-p+1, who = (g.beat!=null) ? 'to beat your friend' : 'for a new best';
  return need<=0 ? ((g.beat!=null) ? "You're past your friend. Keep going." : 'New best already. Keep going.') : need<=left ? `${need} more points ${who}.` : ''; }
const dots = () => `<span class="dots" role="img" aria-label="Prompt ${Math.min(g.i+1,7)} of 7">${g.set.map((_,i) => { const r = g.res[i]; return `<i class="${r&&!r.t?'miss':''} ${!r&&i===g.i?'now':''}" ${r&&r.t?`style="--c:${col(r.t)}"`:''}></i>`; }).join('')}</span>`;

function stats(){ const ds = Object.keys(hist).map(Number).sort((a,b) => a-b), sc = ds.map(d => pts(hist[d].res)); const k = streaks(ds,dayNo());
  return {n:ds.length, streak:k.n, k, best:Math.max(0,...sc), avg:ds.length?Math.round(sc.reduce((a,b)=>a+b)/ds.length):0}; }
const ladder = () => `<ul class="tiers">${TIERS.slice(1).map(t => `<li style="--c:${t.c};--w:${t.p}%"><b>${t.n}</b><i></i><span>${fmt(t.p*10)} W</span></li>`).join('')}</ul>`;

function home(){
  Mic.stop(); Beat.run(false); Beat.tension(false); goto(0,false); heat(0);
  const s = stats(), n = dayNo(), done = hist[n], mid = g && !g.over && (g.day===n || !g.day);
  show(`<h1>Afters</h1><p>${s.n&&!done?`Your best set is <b>${fmt(s.best*10)} W</b>. Beat it today.`:'The daily house music Krillion. Seven prompts, 25 seconds each. The rarer your answer, the deeper you dive.'}</p>
  <div class="row"><button class="btn" id="go">${done?"See today's result":mid&&g.day||held()?'Resume daily set':'Play daily set'}</button><button class="btn alt" id="free">${mid&&!g.day?'Resume practice':'Practice, no limit'}</button></div><p class="small" id="cd"></p>
  ${s.n?streakBox(s.k):''}<button id="crate" class="strip"><span><b>Your crate</b><small>${crateLine()}</small></span><i aria-hidden="true">›</i></button><details class="how" id="how"><summary>How to play</summary><p>You get 3 seconds to read each prompt, then 25 to answer it. One answer per prompt. Any correct answer scores, but the obvious ones barely get you moving. The rarer it is, the deeper you dive, and every dive adds watts to your score. Type it, or tap the mic and say it. If a name is misspelled by a letter or two, or three in a long one, we fix it in the box first, then you submit. If an answer isn't recognised the box clears and you can try again while the clock runs. Miss it and you score nothing.</p>${ladder()}<p class="small">Everyone gets the same daily set, one attempt a day, new at midnight. Each answer is checked live against Deezer and Wikipedia, so your answers are sent to them. If you use the mic, your browser turns your voice into text, and it may send the audio to Apple, Google or whoever makes it. The less popular it is there, the deeper it scores. The clock stops while we check.</p></details><p class="small foot">A fan-made tribute. Not affiliated with Krillion. We also make <a href="https://dj7969.github.io/banger/">Banger</a>, where you guess the song.</p>`);
  $('crate').onclick = collection; $('go').onclick = () => done ? results({...done,day:n}) : mid&&g.day ? resume() : start(n);
  $('free').onclick = () => mid&&!g.day ? resume() : start(0); countdown();
}
const crateLine = () => { const r = record(), next = GEAR.filter(x => !owns(x,r)).map(x => [x,x.at(r)]).sort((a,b) => b[1][0]/b[1][1]-a[1][0]/a[1][1])[0]; return `${fmt(r.a)} ${r.a===1?'answer':'answers'} collected${next?`. Next: ${next[0].n} light`:''}`; };
function collection(){
  const r = record(), s = stats(), all = Object.values(POOL).reduce((n,l) => n+l.length,0), top = Object.entries(crate).filter(([,t]) => t>=4).reverse().sort((a,b) => b[1]-a[1]).slice(0,30), counts = TIERS.map((t,i) => t && [t,Object.values(crate).filter(v => v===i).length]).filter(Boolean).reverse(), most = Math.max(1,...counts.map(c => c[1])); unlock(); goto(0,false);
  show(`<p class="small">Every correct answer you give is kept here</p><h1>Your crate</h1><p><b>${fmt(r.a)}</b> of about ${fmt(Math.floor(all/100)*100)} answers found</p>
  <ul class="tiers counts">${counts.map(([t,n]) => `<li style="--c:${t.c};--w:${Math.round(n/most*100)}%"><b>${t.n}</b><i></i><span>${fmt(n)}</span></li>`).join('')}</ul>
  <h2 class="sub">Fader lights</h2><div class="gear">${GEAR.map(x => { const own = owns(x,r), [h,n] = x.at(r), on = wear.includes(x.id); return `<button data-g="${x.id}" ${own?`aria-pressed="${on}"`:'disabled'}><i style="--g:${x.c}"></i><b>${x.n}</b><small>${own?(on?'On now':'Tap to use'):`${x.how}, ${fmt(Math.min(h,n))} so far`}</small></button>`; }).join('')}</div>
  ${s.n?streakBox(s.k):''}${top.length?`<h2 class="sub">Rarest finds</h2><div class="list">${top.map(([a,t]) => `<div style="--c:${col(t)}"><b>${esc(a)}</b><br>${TIERS[t].n}</div>`).join('')}</div>`:''}<div class="row"><button class="btn" id="hm">Home</button></div>`,true);
  $('hm').onclick = home; card.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const x = GEAR.find(q => q.id===b.dataset.g), y = card.scrollTop; put(x,!wear.includes(x.id)); save('wear',wear); dress(wear); collection(); card.scrollTop = y; card.querySelector(`[data-g="${x.id}"]`).focus({preventScroll:true}); });
}
// A friend's link carries their seven prompts and their score
function challenge(){
  const m = /^#v-([\w.]+)-(\d{1,3})$/.exec(location.hash); if (!m) return false; const set = m[1].split('.'), beat = +m[2]; history.replaceState(null,'',location.pathname+location.search);
  if (set.length!==7 || set.some(id => !Object.hasOwn(BYID,id)) || beat>700) return false;
  const n = dayNo(), day = set.join()===daily(n).join() && !hist[n] ? n : 0, mid = day && (g && !g.over && g.day===day ? g : held()); Beat.run(false); goto(beat*10,false); heat(0);
  show(`<p class="small">You've been challenged</p><h1>${fmt(beat*10)} W</h1><p>That's how far your friend rode, ${beat} points of 700. You get the same seven prompts.</p><div class="row"><button class="btn" id="take">Take the challenge</button><button class="btn alt" id="hm">Home</button></div>${day?'<p class="small">This is today\'s daily set, so it counts as your go for today.</p>':''}`);
  $('hm').onclick = home; $('take').onclick = () => { if (mid) { g = mid; g.beat = beat; save('held',null); save('cur',g); warm(); return resume(); } warm(); hold(); g = {day, set, beat, i:0, res:[]}; open(); }; return true;
}
// Practice and challenges put a daily set in progress aside, so it carries on where it was
const hold = () => { if (g && g.day && !g.over && g.day===dayNo()) save('held',g); }, held = () => { const h = load('held',null); return h && !h.over && h.day===dayNo() && !hist[h.day] && Array.isArray(h.set) && h.set.every(id => Object.hasOwn(BYID,id)) ? h : null; };
function start(day){ warm(); hold(); if (day && held()) { g = held(); save('held',null); save('cur',g); return resume(); } g = {day, i:0, res:[], ...(day ? {set:daily(day)} : practice())}; open(); }
// Practice never shows today's daily prompts, and brings back one you missed earlier
function practice(){
  const now = daily(dayNo()), seen = load('seen',[]), set = randomSet([...now,...seen]), decks = ['A','T','X','C'].map(k => DECKS[k].map(q => q.id)), again = load('lost',[]).find(id => decks.some(d => d.includes(id)) && ![...now,...seen,...set].includes(id));
  if (again) { const d = decks.find(d => d.includes(again)), at = set.findIndex((id,i) => i>1 && d.includes(id)); set[at<0 ? 3 : at] = again; } save('seen',[...set,...seen].slice(0,14)); return {set, again};
}
function open(){ if (!g.i) Beat.fresh(); g.t0 = Date.now(); g.next = false; save('cur',g); ask(); }
function resume(){ warm(); g.next ? reveal() : ask(); }
function ask(){
  const q = BYID[g.set[g.i]]; Beat.run(true); goto(pts(g.res)*10); heat(inRow(g.res));
  show(`<div class="top">${dots()}<span id="secs" class="read">3</span></div><h2>${esc(q.text)}</h2>${q.hint||g.again===q.id?`<p class="small">${g.again===q.id?'<b>Rematch.</b> ':''}${esc(q.hint||'You missed this one before')}</p>`:''}
  <div class="bar" id="bar"><i></i></div><form id="f"><input id="ans" type="text" aria-label="Your answer" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" maxlength="80" placeholder="Get ready">${Speech ? MIC : ''}<button class="btn" id="send" disabled>Play</button></form>
  <p id="msg" class="small" role="status">Read the prompt</p><button id="pass" class="btn alt" style="min-height:44px;font-size:15px">Pass</button>`);
  $('ans').focus({preventScroll:true}); let begun = false, tense = false, busy = false;
  $('ans').onbeforeinput = e => { if (!begun) e.preventDefault(); };
  const loop = () => { const el = Date.now()-g.t0-READ, left = Math.max(0,TIME-Math.max(0,el));
    $('secs').textContent = el<0 ? Math.ceil(-el/1000) : Math.ceil(left/1000); $('bar').firstElementChild.style.transform = `scaleX(${left/TIME})`;
    if (el>=0 && !begun) { begun = true; $('secs').className = ''; $('send').disabled = false; if ($('mic')) $('mic').disabled = false; $('ans').placeholder = 'Your answer'; $('msg').textContent = ''; }
    if (left<6000 && !tense) { tense = true; $('bar').classList.add('hot'); Beat.tension(true); }
    if (!left && !Mic.on) { const v = $('ans').value.trim(), r = v && el<TIME+1500 ? judge(q,fix(q.kind,v)||v) : {}; return finish(r.ok && !g.res.some(x => x.t && x.a===label(r.ok)) ? r.ok : null, v, true); }
    raf = requestAnimationFrame(loop); };
  loop();
  // Runs a lookup with the clock stopped. Null if the player left meanwhile.
  const pause = async (text,job) => { busy = true; if ($('mic')) $('mic').disabled = true; cancelAnimationFrame(raf); $('send').disabled = $('pass').disabled = true; $('ans').readOnly = true; $('msg').textContent = text;
    const at = Date.now(), form = $('f'), out = await job(); if (!form.isConnected) return null;
    g.t0 += Date.now()-at; save('cur',g); busy = false; if ($('mic')) $('mic').disabled = false; $('send').disabled = $('pass').disabled = false; $('ans').readOnly = false; loop(); return out; };
  // Spell check happens before an answer counts. Pause and it offers the right spelling; press Play and it fixes the box, then the next Play submits.
  let timer, mine = ''; const box = $('ans'), offer = (html,word,tap) => { const m = $('msg'); m.innerHTML = `${html} <button type="button" class="word">${esc(word)}</button>`; const b = m.lastElementChild; b.onpointerdown = b.onmousedown = e => e.preventDefault(); b.onclick = () => { clearTimeout(timer); m.textContent = ''; tap(); }; };
  box.oninput = () => { clearTimeout(timer); if ($('msg').querySelector('.word')) $('msg').textContent = ''; timer = setTimeout(() => { const v = box.value.trim(); if (!v || v===mine || busy || Mic.on || !box.isConnected) return; const f = fix(q.kind,v); if (f) offer('Did you mean',f,() => { box.value = f; }); },450); };
  const spell = v => { clearTimeout(timer); const f = v!==mine && fix(q.kind,v); if (!f) return false; box.value = f; offer('Fixed. Tap Play.','Undo',() => { box.value = mine = v; }); return true; };
  if ($('mic')) $('mic').onclick = () => {
    const b = $('mic'); if (Mic.on) return Mic.stop(); if (!begun || busy) return; clearTimeout(timer); Beat.hush(true); box.blur(); box.value = ''; box.placeholder = 'Listening…'; $('msg').textContent = ''; b.classList.add('on'); b.setAttribute('aria-pressed','true'); const here = () => box.isConnected;
    Mic.start({hear:t => { if (here()) box.value = t; }, fail:m => { if (here()) $('msg').textContent = m; }, done:() => { Beat.hush(false); b.classList.remove('on'); b.setAttribute('aria-pressed','false'); if (box.placeholder==='Listening…') box.placeholder = 'Your answer'; },
      say:l => { if (!here()) return; l = l.map(t => t.replace(/^((um|uh|oh|maybe|i think|is it|it's|it is) )+/i,'')); const real = l.find(t => judge(q,t,true).ok), near = real ? null : l.map(t => fix(q.kind,t)).find(Boolean); box.value = real || near || l[0]; $('msg').textContent = 'Heard that. Tap Play to submit.'; }});
  };
  $('f').onsubmit = async e => { e.preventDefault(); if (!begun || busy) return; const v = $('ans').value.trim(); if (!v) return; Mic.stop(); if (spell(v)) return; const r = judge(q,v,v===mine), used = o => g.res.some(x => x.t && x.a===label(o)), again = o => { $('msg').textContent = `You already used ${o.name} in this set. Try another.`; $('ans').value = ''; $('ans').focus({preventScroll:true}); }; if (r.ok && used(r.ok)) return again(r.ok); if (r.ok) { const m = await pause('Measuring how deep that is…', () => measure(r.ok)); return m && finish({...r.ok, ...m, tier:levelOf(m.depth)},v); }
    let l = {}, unknown = r.misfit ? r.misfit.learned : !r.shelf; if (unknown) r.misfit = null;
    if (unknown) {
      l = await pause('Checking the music databases…', () => analyse(q,v)); if (!l) return; note(v);
      if (l.ok && used(l.ok)) return again(l.ok); if (l.ok) { const t = {...l.ok, tier:levelOf(l.ok.depth)}; if (learn(t)) save('learned2',[...load('learned2',[]),t].slice(-400)); return finish(t,v); }
    }
    $('msg').textContent = r.misfit ? `${label(r.misfit)}${r.misfit.years?` (${r.misfit.years[0]})`:''} is a good shout, but it doesn't fit this prompt. Try another.` : r.shelf ? `We know ${r.shelf.name} as ${NOUN[r.shelf.kind]}. This one wants ${NOUN[q.kind]}.`
      : l.why==='vague' ? `Lots of tracks are called "${v}". Add the artist's name.` : l.why==='fit' ? `We found ${l.name}${l.year?` (${l.year})`:''}, but it doesn't fit this prompt. Try another.` : l.why==='genre' ? `We found ${l.name}, but not as dance music. Try another.` : l.why==='facts' ? `We found ${l.name}, but couldn't confirm they fit. Try another.` : l.down ? `"${v}" isn't in our crates, and the music databases didn't answer. Try another.` : `We couldn't find "${v}" anywhere. Check the spelling or try another.`;
    $('ans').value = ''; $('ans').focus({preventScroll:true}); $('f').classList.remove('shake'); void $('f').offsetWidth; $('f').classList.add('shake'); };
  $('pass').onclick = () => finish(null,'');
}
const MIC = '<button type="button" id="mic" aria-label="Say your answer" aria-pressed="false" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button>';
function note(v){ g.miss = g.miss||[]; if (g.miss.length<10 && !g.miss.some(m => m.p===g.set[g.i] && m.a===v)) g.miss.push({p:g.set[g.i],a:v.replace(/\s+/g,' ')}); save('cur',g); }
const REPO = 'https://github.com/dj7969/afters';
const reportURL = m => `${REPO}/issues/new?title=${encodeURIComponent('Afters answers to check')}&body=${encodeURIComponent('Tap the green button to send these. A robot checks each one and replies here.\n\n'+m.map(x => `- ${x.p} | ${x.a}`).join('\n'))}`;
function finish(o,typed,late){ Mic.stop(); cancelAnimationFrame(raf); Beat.tension(false);
  g.res.push(o ? {t:o.tier,a:label(o),d:o.depth==null?BANK_DEPTH[o.tier]:o.depth,f:o.fact||'',n:crate[label(o)]?0:1} : {t:0,a:typed,late:!!late}); g.next = true;
  const id = g.set[g.i]; save('lost',[...(o ? [] : [id]),...load('lost',[]).filter(x => x!==id)].slice(0,40));
  const last = g.res[g.res.length-1]; if (last.t) { crate[last.a] = Math.max(last.t,crate[last.a]||0); save('crate',crate); }
  if (g.res.length===7) { g.over = true; if (g.day) { hist[g.day] = {set:g.set,res:g.res,miss:g.miss,beat:g.beat}; save('hist',hist); } }
  save('cur',g); if (!o) Beat.hit(0); const got = unlock().map(x => x.n); if (got.length) { g.got = [...(g.got||[]),...got]; last.u = got; save('cur',g); } reveal(true); }
const easy = q => { const l = answers(q).filter(o => !o.learned), top = l.filter(o => o.tier<=Math.max(2,l[0] ? l[0].tier : 1)); return top.slice(0,2).map(label); }; // two well-known answers
function reveal(now){
  const r = g.res[g.i], q = BYID[g.set[g.i]], T = r.t&&TIERS[r.t]; Beat.run(true); const row = inRow(g.res), hunt = chase(), plunge = now && r.t; heat(row); if (!plunge) { gauge(pts(g.res)*10); Beat.depth(pts(g.res)*10); if (now) burst(0); }
  const deep = answers(q).filter(o => o.tier>=5 && label(o)!==r.a), pick = deep[(g.i*7+g.t0)%deep.length];
  show(`<div class="top">${dots()}<b>${fmt(pts(g.res))} pts</b></div><div class="tier ${now?'pop':''}" style="--c:${col(r.t)};--fg:${fg(r.t)}"><div class="big">${T?T.n:r.late?"Time's up":'Passed'}</div><p>${T?`+${T.p} points, ${fmt(T.p*10)} more watts`:'No points'}</p></div>${r.n||row>1||r.u?`<p class="tags">${r.u?`<b class="new">Unlocked: ${r.u.join(', ')}</b>`:''}${row>1?`<b>${row===7?'All seven':row+' in a row'}</b>`:''}${r.n?'<b>New in your crate</b>':''}</p>`:''}
  ${T?`<p><b>${esc(r.a)}</b><br>${T.d}</p>${r.d==null?'':`<div class="meter"><div class="lv">${LEVEL_AT.map((x,i) => `<i style="--c:${TIERS[i+1].c};flex:${(LEVEL_AT[i+1]||100)-x}"></i>`).join('')}<s style="left:${r.d}%"></s></div><p class="small">Depth ${r.d} of 100${r.f?`. ${esc(r.f)}`:''}${r.t<6&&LEVEL_AT[r.t]-r.d<=6?`. <b>So close: ${LEVEL_AT[r.t]-r.d} from ${TIERS[r.t+1].n}.</b>`:''}</p></div>`}`:''}${r.t?'':`<p class="small">You could have said <b>${esc(easy(q).join(' or '))}</b>.</p>`}${pick&&r.t<6?`<p class="small">Would have gone further: ${esc(label(pick))}</p>`:''}
  ${hunt?`<p class="small"><b>${hunt}</b></p>`:''}<div class="row stick"><button class="btn" id="nx">${g.over?'See your result':'Next prompt'}</button></div>`);
  $('nx').onclick = () => { if (g.over) return results(g); g.i++; open(); }; if (plunge) dive(r); else $('nx').focus({preventScroll:true});
}
// The card steps aside while the fader dives to the level this answer earned. A tap skips ahead
function dive(r){
  const btn = $('nx'), name = $('lvl'), skip = () => Board.skip(); card.classList.add('diving'); Beat.dive(); setTimeout(() => { if (card.classList.contains('diving')) document.addEventListener('pointerdown',skip); },250); gauge(pts(g.res)*10);
  Board.dive(r.d==null ? BANK_DEPTH[r.t] : r.d, r.t, t => { name.textContent = TIERS[t].n; name.style.setProperty('--c',TIERS[t].c); name.className = ''; void name.offsetWidth; name.className = 'on'; Beat.pass(t); },
    left => { document.removeEventListener('pointerdown',skip); name.className = ''; card.classList.remove('diving'); Beat.depth(pts(g.res)*10); if (left || !btn.isConnected) return; Beat.hit(r.t); burst(r.t); btn.focus({preventScroll:true}); });
}
const rank = p => p>=600?'Living legend':p>=480?'Selector':p>=350?'Crate digger':p>=220?'Resident DJ':p>=100?'Warm-up act':'Stuck at the door';
const share = x => `Afters ${x.day?'#'+x.day:'practice'}\n${x.res.map(r => r.t?TIERS[r.t].e:'⬛').join('')}\n${fmt(pts(x.res)*10)} watts, ${pts(x.res)}/700${location.protocol==='https:'&&!/claude/.test(location.hostname)?'\n'+location.origin+location.pathname:''}`;
const verdict = (x,p) => x.beat==null ? '' : p>x.beat ? `You beat your friend by ${p-x.beat}.` : p===x.beat ? 'You tied with your friend.' : `Your friend wins by ${x.beat-p}.`;
function results(x){
  const p = pts(x.res), s = stats(), web = location.protocol==='https:'&&!/claude/.test(location.hostname)||location.hostname==='localhost', old = x.day ? Math.max(0,...Object.keys(hist).filter(d => +d!==x.day).map(d => pts(hist[d].res))) : 0, tags = [x.day&&old&&p>old&&'New best', ...(x.got||[]).map(n => 'Unlocked: '+n)].filter(Boolean), nw = x.res.filter(r => r.n).length; goto(p*10); heat(0);
  show(`<p class="small">${x.day?'Daily set #'+x.day:x.beat!=null?'Challenge':'Practice set'}</p><h1>${fmt(p*10)} W</h1><p><b>${rank(p)}</b>, ${p} of 700 points</p>${tags.length?`<p class="tags">${tags.map(t => `<b class="new">${t}</b>`).join('')}</p>`:''}${x.beat==null?'':`<p><b>${verdict(x,p)}</b></p>`}<div class="dots" style="margin:14px 0">${x.res.map(r => `<i style="--c:${col(r.t)};width:32px;height:32px"></i>`).join('')}</div>
  <div class="row">${web?`${x.beat!=null?'<button class="btn" id="reply">Send your score back</button>':''}<button class="btn ${x.beat!=null?'alt':''}" id="duel">Challenge ${x.beat!=null?'someone else':'a friend'}</button>`:''}<button class="btn ${web?'alt':''}" id="pic">Share picture</button><button class="btn alt" id="again">${x.day?'Practice, no limit':'Practice again'}</button><button class="btn alt" id="hm">Home</button></div><div id="cpx"></div>
  ${x.day&&x.day===s.k.last?streakBox(s.k,true):''}<button id="crate" class="strip"><span><b>${nw?`${nw} new in your crate`:'Your crate'}</b><small>${crateLine()}</small></span><i aria-hidden="true">›</i></button>${x.day?`<div class="nums"><div><b>${s.n}</b>played</div><div><b>${s.best}</b>best</div><div><b>${s.avg}</b>average</div></div><p class="small" id="cd"></p>${x.day<dayNo()?FRESH:''}`:''}
  ${x.miss&&x.miss.length?`<div class="miss"><b>Answers we didn't have</b><p>${x.miss.map(m => esc(m.a)).join(', ')}</p><a class="btn alt" href="${esc(reportURL(x.miss))}" target="_blank" rel="noopener">Report them on GitHub</a><p class="small">Think we got it wrong? Reports are public and need a free GitHub account.</p></div>`:''}
  <h2 style="font-size:22px;margin:18px 0 8px">What you could have said</h2>
  ${x.set.map((id,i) => { const q = BYID[id], r = x.res[i]; return `<details style="--c:${col(r.t)}"><summary><span class="sw"></span><span class="rec">${esc(q.text)}<small>${r.t?`${esc(r.a)}, ${TIERS[r.t].p} points`:'No score'}</small></span></summary><div class="list">${[6,5,4,3,2,1].map(t => { const l = answers(q).filter(o => o.tier===t); return l.length?`<div style="--c:${col(t)}"><b>${TIERS[t].n}, ${TIERS[t].p}</b><br>${l.map(o => esc(label(o))).join('; ')}</div>`:''; }).join('')}</div></details>`; }).join('')}`,true);
  $('crate').onclick = collection; const me = $('pic'), drawn = poster({watts:fmt(p*10),points:p,rank:rank(p),tag:x.day?'Daily set #'+x.day:x.beat!=null?'Challenge':'Practice set',tiers:x.res.map(r => r.t)}).catch(() => null); // drawn early: a phone only shares straight after a tap
  me.onclick = async () => { const file = await drawn; if (!file) { me.textContent = 'Picture not available'; return; } const f = new File([file],'afters.png',{type:'image/png'}); try { if (navigator.canShare && navigator.canShare({files:[f]})) return await navigator.share({files:[f],text:share(x)}); } catch(e) { if (e.name==='NotAllowedError') me.textContent = 'Picture ready, tap again'; if (e.name==='NotAllowedError' || e.name==='AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = 'afters.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href),9999); me.textContent = 'Picture saved'; };
  const send = (id,done,text,url) => { const b = $(id); if (b) b.onclick = async () => { try { if (navigator.share) return await navigator.share({text,url}); await navigator.clipboard.writeText(text+'\n'+url); b.textContent = done; } catch(e) { if (e.name!=='AbortError') { $('cpx').innerHTML = '<textarea id="copybox" readonly aria-label="Your challenge link"></textarea>'; $('copybox').value = text+'\n'+url; $('copybox').select(); } } }; }, w = fmt(p*10)+' watts', url = location.origin+location.pathname;
  send('duel','Link copied',`I rode ${w} on Afters. Same seven prompts, beat that.`,`${url}#v-${x.set.join('.')}-${p}`);
  if (x.beat!=null) send('reply','Copied',p>x.beat ? `I beat your ${fmt(x.beat*10)} on Afters with ${w}. Send me another one.` : p===x.beat ? `We tied on ${w} on Afters. Send me another one.` : `You got me on Afters, ${fmt(x.beat*10)} to my ${w}. Rematch?`,url);
  $('again').onclick = () => start(0); $('hm').onclick = home;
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
Beat.start(dayNo()); Beat.set(load('snd',true)); sndUI();
$('snd').onclick = () => { Beat.set(!Beat.on); save('snd',Beat.on); sndUI(); };
$('home').onclick = home;
addEventListener('resize',() => { fit(); });
// A dive left over from an earlier day is dropped; a live one waits behind "Resume".
if (g && (!Array.isArray(g.set) || g.set.some(id => !BYID[id]) || (g.day && g.day!==dayNo()) || g.over)) g = null;
save('crate',crate); unlock(); addEventListener('hashchange',challenge); if (!challenge()) home();
}
