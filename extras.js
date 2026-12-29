// Everything that carries over between sets: streaks, the crate of answers, the mole's gear, the lights and the share picture.
// ---- Streaks, worked out from the days played. Every 7th day in a row earns a free missed day, two at most.
function streaks(days, now){
  let n = 0, free = 0, max = 0, last = 0, got = {};
  for (const d of [...days].sort((a,b) => a-b)) { const missed = last ? d-last-1 : 0, saved = missed>0 && missed<=free; if (saved) free -= missed;
    n = last && (!missed || saved) ? n+1 : 1; const more = n%7===0 && free<2; if (more) free++; got = {saved, free:more}; max = Math.max(max,n); last = d; }
  return {n:last && now-last-1<=free ? n : 0, max, free, got, last};
}
const streakBox = (s, news) => { const on = s.n ? (s.n-1)%7+1 : 0, w = [news && s.got.saved && 'A free day saved your streak.', news && s.got.free ? 'You earned a free missed day.' : s.free && `${s.free} free missed ${s.free===1?'day':'days'} ready.`].filter(Boolean).join(' ') || `${7-on%7} more ${7-on%7===1?'day':'days'} for a free missed day.`;
  return `<section class="streak"><b>${s.n}</b><div><strong>day streak</strong><span class="pips" role="img" aria-label="${on} of 7 days towards a free missed day">${Array.from({length:7},(_,i) => `<i class="${i<on?'on':''}"></i>`).join('')}</span><p class="small">${w}</p></div></section>`; };

// ---- Gear. `at` reads your record so far: a = answers in the crate, m = One in a Million finds, s = longest streak, b = best daily score.
const GEAR = [
  {id:'shades', n:'Shades', how:'25 answers in your crate', at:r => [r.a,25], svg:'<path d="M42 60 H82 V65 Q81 73 73 73 Q66 73 64 65 H60 Q58 73 51 73 Q43 73 42 65Z" fill="#17090f"/><path d="M46 63 l7 0 M68 63 l7 0" stroke="#7fd6ff" stroke-width="3" stroke-linecap="round"/>'},
  {id:'chain', n:'Gold chain', how:'100 answers in your crate', at:r => [r.a,100], svg:'<path d="M42 88 Q62 116 82 88" fill="none" stroke="#2a0f1c" stroke-width="8"/><path d="M42 88 Q62 116 82 88" fill="none" stroke="#f6c62d" stroke-width="5" stroke-dasharray="6 2"/><circle cx="62" cy="107" r="9" fill="#2a0f1c"/><circle cx="62" cy="107" r="7" fill="#f6c62d"/><circle cx="62" cy="107" r="2" fill="#2a0f1c"/>'},
  {id:'hat', n:'Bucket hat', slot:'head', how:'A 7 day streak', at:r => [r.s,7], svg:'<path d="M42 50 Q40 24 62 24 Q84 24 82 50Z" fill="#2743c9"/><path d="M42 42 Q62 48 82 42 L83 50 Q94 54 96 60 Q62 48 28 60 Q30 54 41 50Z" fill="#1c3099"/><path d="M50 33 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4" stroke="#f6c62d" stroke-width="3" fill="none"/>'},
  {id:'glow', n:'Glow sticks', how:'5 One in a Million answers', at:r => [r.m,5], svg:'<path d="M20 74 L8 38" stroke="#5cff9d" stroke-width="16" opacity=".35" stroke-linecap="round"/><path d="M20 74 L8 38" stroke="#5cff9d" stroke-width="7" stroke-linecap="round"/><path d="M104 72 L116 36" stroke="#ff5cd0" stroke-width="16" opacity=".35" stroke-linecap="round"/><path d="M104 72 L116 36" stroke="#ff5cd0" stroke-width="7" stroke-linecap="round"/>'},
  {id:'cans', n:'Gold headphones', how:'A 30 day streak', at:r => [r.s,30], svg:'<path d="M34 68 Q34 36 62 36 Q90 36 90 68" fill="none" stroke="#f6c62d" stroke-width="8"/><rect x="26" y="56" width="15" height="26" rx="7" fill="#f6c62d"/><rect x="83" y="56" width="15" height="26" rx="7" fill="#d9a514"/><path d="M31 61 v9 M88 61 v9" stroke="#fff6ea" stroke-width="3" stroke-linecap="round"/>'},
  {id:'crown', n:'Crown', slot:'head', how:'600 points in a daily set', at:r => [r.b,600], svg:'<path d="M40 44 L36 16 L50 28 L62 10 L74 28 L88 16 L84 44Z" fill="#f6c62d" stroke="#2a0f1c" stroke-width="3" stroke-linejoin="round"/><circle cx="62" cy="34" r="4" fill="#e5402c"/><circle cx="48" cy="36" r="3" fill="#2743c9"/><circle cx="76" cy="36" r="3" fill="#2743c9"/>'}];
const owns = (g, r) => { const [have,need] = g.at(r); return have>=need; };
const dress = ids => { document.getElementById('gear').innerHTML = ['cans','shades','chain','hat','crown','glow'].filter(i => ids.includes(i)).map(i => GEAR.find(g => g.id===i).svg).join(''); };
const mole = () => { const s = document.querySelector('#rider svg').cloneNode(true); s.querySelectorAll(':scope > ellipse').forEach(e => e.remove()); s.removeAttribute('class'); return new XMLSerializer().serializeToString(s); }; // the mole without the record underneath

// ---- Lights. Answers in a row bring the room up, a miss takes it back down. One soft burst per big answer, never a strobe.
document.body.insertAdjacentHTML('afterbegin',`<div id="lights" aria-hidden="true">${'<u></u>'.repeat(4)}<b></b><div id="bits"></div></div>`);
const heat = n => { document.documentElement.dataset.heat = Math.min(4,n); };
function burst(tier){
  const b = document.querySelector('#lights b'), box = document.getElementById('bits'), r = document.getElementById('rider').firstElementChild; b.className = ''; box.innerHTML = ''; r.classList.remove('hop'); void b.offsetWidth;
  if (navigator.vibrate) navigator.vibrate(!tier ? 60 : tier===6 ? [40,40,40,40,140] : 20);
  if (!tier) return; r.classList.add('hop'); if (tier<4) return; b.style.setProperty('--c',TIERS[tier].c); b.className = 'go';
  const cs = ['#f6c62d','#e5402c','#f7a3b5','#2743c9','#1c8a86','#fff6ea'];
  box.innerHTML = Array.from({length:[0,0,0,0,14,30,60][tier]},(_,i) => { const a = i*2.4, d = 90+(i*53)%190; return `<i style="--x:${Math.round(Math.cos(a)*d*1.2)}px;--y:${Math.round(Math.sin(a)*d*.7-60)}px;--r:${(i*97)%720}deg;background:${cs[i%6]};animation-delay:${(i%5)*.03}s;${i%3?'':'border-radius:50%'}"></i>`; }).join('');
}

// ---- The share picture. Shows the score and the colours, never the prompts or answers.
async function poster({watts, points, rank, tag, tiers}){
  const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), dark = '#2a0f1c', cream = '#fff6ea'; c.width = W; c.height = H;
  try { await Promise.all([document.fonts.load('100px "Bowlby One"'),document.fonts.load('700 40px "Familjen Grotesk"')]); } catch(e) {}
  const big = (s,t,X,Y,m) => { x.font = `${s}px "Bowlby One",Impact,sans-serif`; x.fillText(t,X,Y,m); }, txt = (s,t,X,Y,m) => { x.font = `700 ${s}px "Familjen Grotesk",sans-serif`; x.fillText(t,X,Y,m); };
  const box = (X,Y,w,h,r,f) => { x.fillStyle = f; x.beginPath(); x.roundRect ? x.roundRect(X,Y,w,h,r) : x.rect(X,Y,w,h); x.fill(); }, disc = (X,Y,r,f) => { x.fillStyle = f; x.beginPath(); x.arc(X,Y,r,0,7); x.fill(); };
  x.fillStyle = '#f2892b'; x.fillRect(0,0,W,H); ['#e5402c','#f6c62d','#1c8a86','#f7a3b5','#2743c9'].forEach((f,i) => { x.fillStyle = f; x.fillRect(i*216,250,216,480); });
  disc(540,610,330,'rgba(42,15,28,.25)'); disc(540,590,330,'#17090f'); x.strokeStyle = '#3d2430'; x.lineWidth = 4; for (let r=150;r<330;r+=30) { x.beginPath(); x.arc(540,590,r,0,7); x.stroke(); } disc(540,590,120,'#f6c62d');
  const im = new Image(); im.src = 'data:image/svg+xml,'+encodeURIComponent(mole()); try { await im.decode(); x.drawImage(im,265,240,550,668); } catch(e) {}
  x.fillStyle = dark; x.fillRect(0,0,W,250); x.textAlign = 'center'; x.fillStyle = cream; big(170,'Afters',540,190,W-100);
  box(60,790,W-120,500,36,cream); x.fillStyle = dark; big(150,`${watts} W`,540,945,W-200); txt(44,`${rank}, ${points} of 700`,540,1010,W-200);
  tiers.forEach((t,i) => { const X = 540+(i-3)*122; disc(X,1095,50,t ? TIERS[t].c : dark); disc(X,1095,9,cream); });
  x.fillStyle = dark; txt(38,tag+'. Can you ride further?',540,1205,W-200); x.globalAlpha = .7; txt(30,(location.host+location.pathname).replace(/\/(index\.html)?$/,''),540,1255,W-200); x.globalAlpha = 1;
  return new Promise(done => c.toBlob(done,'image/png'));
}
