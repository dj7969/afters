// Everything that carries over between sets: streaks, the crate of answers, the fader lights, the room lights and the share picture.
// ---- Streaks, worked out from the days played. Every 7th day in a row earns a free missed day, two at most.
function streaks(days, now){
  let n = 0, free = 0, max = 0, last = 0, got = {};
  for (const d of [...days].sort((a,b) => a-b)) { const missed = last ? d-last-1 : 0, saved = missed>0 && missed<=free; if (saved) free -= missed;
    n = last && (!missed || saved) ? n+1 : 1; const more = n%7===0 && free<2; if (more) free++; got = {saved, free:more}; max = Math.max(max,n); last = d; }
  return {n:last && now-last-1<=free ? n : 0, max, free, got, last};
}
const streakBox = (s, news) => { const on = s.n ? (s.n-1)%7+1 : 0, w = [news && s.got.saved && 'A free day saved your streak.', news && s.got.free ? 'You earned a free missed day.' : s.free && `${s.free} free missed ${s.free===1?'day':'days'} ready.`].filter(Boolean).join(' ') || `${7-on%7} more ${7-on%7===1?'day':'days'} for a free missed day.`;
  return `<section class="streak"><b>${s.n}</b><div><strong>day streak</strong><span class="pips" role="img" aria-label="${on} of 7 days towards a free missed day">${Array.from({length:7},(_,i) => `<i class="${i<on?'on':''}"></i>`).join('')}</span><p class="small">${w}</p></div></section>`; };

// ---- Fader lights, one at a time. `at` reads your record so far: a = answers in the crate, m = One in a Million finds, s = longest streak, b = best daily score.
const GEAR = [
  {id:'shades', n:'Ice', light:'ice', c:'#7be9ff', how:'25 answers in your crate', at:r => [r.a,25]},
  {id:'chain', n:'Gold', light:'gold', c:'#ffc94d', how:'100 answers in your crate', at:r => [r.a,100]},
  {id:'hat', n:'Ultraviolet', light:'uv', c:'#a45cff', how:'A 7 day streak', at:r => [r.s,7]},
  {id:'glow', n:'Acid', light:'acid', c:'#5cff9d', how:'5 One in a Million answers', at:r => [r.m,5]},
  {id:'cans', n:'White hot', light:'white', c:'#ffffff', how:'A 30 day streak', at:r => [r.s,30]},
  {id:'crown', n:'Prism', light:'prism', c:'linear-gradient(90deg,#ff5c8a,#ffc94d,#5cff9d,#7be9ff,#a45cff)', how:'600 points in a daily set', at:r => [r.b,600]}];
const owns = (g, r) => { const [have,need] = g.at(r); return have>=need; };
const dress = ids => Board.light((GEAR.find(g => g.id===ids[ids.length-1])||{}).light);

// ---- Lights. Answers in a row bring the room up, a miss takes it back down. One soft burst per big answer, never a strobe.
document.body.insertAdjacentHTML('afterbegin',`<div id="lights" aria-hidden="true">${'<u></u>'.repeat(4)}<b></b><div id="bits"></div></div>`);
const heat = n => { document.documentElement.dataset.heat = Math.min(4,n); Board.heat(Math.min(4,n)); };
function burst(tier){
  const b = document.querySelector('#lights b'), box = document.getElementById('bits'); b.className = ''; box.innerHTML = ''; void b.offsetWidth; Board.hit(tier);
  if (navigator.vibrate) navigator.vibrate(!tier ? 60 : tier===6 ? [40,40,40,40,140] : 20);
  if (!tier || tier<4) return; b.style.setProperty('--c',TIERS[tier].c); b.className = 'go';
  const cs = ['#6f8cff','#a45cff','#ff4fa3','#7be9ff','#ffffff','#d44bff'];
  box.innerHTML = Array.from({length:[0,0,0,0,14,30,60][tier]},(_,i) => { const a = i*2.4, d = 90+(i*53)%190; return `<i style="--x:${Math.round(Math.cos(a)*d*1.2)}px;--y:${Math.round(Math.sin(a)*d*.7-60)}px;--r:${(i*97)%720}deg;background:${cs[i%6]};animation-delay:${.5+(i%5)*.03}s;${i%3?'':'border-radius:50%'}"></i>`; }).join('');
}

// ---- The share picture. Shows the score and the colours, never the prompts or answers.
async function poster({watts, points, rank, tag, tiers}){
  const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), soft = '#b9aeea'; c.width = W; c.height = H;
  try { await Promise.all([document.fonts.load('700 100px Unbounded'),document.fonts.load('700 40px "Familjen Grotesk"')]); } catch(e) {}
  const big = (s,t,X,Y,m) => { x.font = `700 ${s}px Unbounded,sans-serif`; x.fillText(t,X,Y,m); }, txt = (s,t,X,Y,m) => { x.font = `700 ${s}px "Familjen Grotesk",sans-serif`; x.fillText(t,X,Y,m); };
  const d = Math.max(3,points*10/50); x.save(); Board.paint(x,W,H,{d,c:d,t:.02,top:760,horizon:105,heat:4,speed:0,light:Board.light_,bare:true}); x.restore(); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  const veil = x.createLinearGradient(0,690,0,900); veil.addColorStop(0,'#0d082400'); veil.addColorStop(1,'#0d0824f2'); x.fillStyle = veil; x.fillRect(0,690,W,H-690);
  x.textAlign = 'center'; x.fillStyle = '#fff'; big(120,'Afters',540,170,W-100); big(132,`${watts} W`,540,960,W-140); x.fillStyle = soft; txt(46,`${rank}, ${points} of 700`,540,1030,W-200);
  tiers.forEach((t,i) => { const X = 540+(i-3)*122; x.fillStyle = t ? TIERS[t].c : '#3a3166'; x.beginPath(); x.arc(X,1118,48,0,7); x.fill(); x.fillStyle = '#0d0824'; x.beginPath(); x.arc(X,1118,9,0,7); x.fill(); });
  x.fillStyle = '#fff'; txt(40,tag+'. Can you ride further?',540,1238,W-200); x.fillStyle = soft; txt(30,(location.host+location.pathname).replace(/\/(index\.html)?$/,''),540,1290,W-200);
  return new Promise(done => c.toBlob(done,'image/png'));
}
