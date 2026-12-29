// A small house loop made with Web Audio. More parts join as you get deeper.
const Beat = (() => {
  let ac, out, lp, noise, timer, next = 0, step = 0, depth = 0, on = false, playing = false;
  const S = 60/122/4, hz = m => 440*2**((m-69)/12);
  const boot = () => { ac = new (window.AudioContext||window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; lp = ac.createBiquadFilter(); lp.frequency.value = 9000; lp.connect(out);
    const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination);
    noise = ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate); const d = noise.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1; };
  const env = (t,v,l,to=lp) => { const g = ac.createGain(); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+l); g.connect(to); return g; };
  const osc = (type,f,t,l,v,cut) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; let g = env(t,v,l); if (cut) { const b = ac.createBiquadFilter(); b.frequency.setValueAtTime(cut,t); b.frequency.exponentialRampToValueAtTime(200,t+l); b.Q.value = 5; b.connect(g); g = b; } o.connect(g); o.start(t); o.stop(t+l); return o; };
  const hiss = (t,l,v,f,type='highpass') => { const s = ac.createBufferSource(); s.buffer = noise; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; s.connect(b).connect(env(t,v,l)); s.start(t); s.stop(t+l); };
  const chords = [[57,60,64,67],[53,57,60,64],[50,53,57,60],[52,55,59,62]], bass = [1,0,0,1,0,0,1,0,0,0,1,0,0,1,0,0];
  function play(n,t){
    const b = n%16, ch = chords[(n>>4)%4], r = ch[0]-24;
    if (b%4===0) { const o = osc('sine',150,t,.32,.95); o.frequency.exponentialRampToValueAtTime(45,t+.11); }
    if (depth>=150 && b%4===2) hiss(t,.09,.22,8000);
    if (depth>=700 && b%8===4) hiss(t,.16,.35,1500,'bandpass');
    if (depth>=1300 && bass[b]) osc('sawtooth',hz(r+(b===10?12:0)),t,.2,.3,700);
    if (depth>=2200 && (b===3||b===6||b===11)) ch.forEach(m => osc('sawtooth',hz(m),t,.24,.07,2200));
    if (depth>=3200) hiss(t,.03,b%2?.08:.04,9500);
    if (depth>=4300 && (b*5+n>>4)%3===0) osc('square',hz(ch[b%4]+12),t,.12,.045,3000);
  }
  function tick(){ while (next < ac.currentTime+.15) { play(step++,next); next += S; } }
  function sync(){ const want = on && playing && !document.hidden; if (want && !timer) { if (!ac) boot(); ac.resume(); next = ac.currentTime+.05; timer = setInterval(tick,40); } if (!want && timer) { clearInterval(timer); timer = 0; } }
  document.addEventListener('visibilitychange',sync);
  return { set(v){ on = v; try { sync(); } catch(e) { on = false; } }, get on(){ return on; }, run(v){ playing = v; try { sync(); } catch(e) {} }, depth(d){ depth = d; },
    tension(v){ if (ac) lp.frequency.setTargetAtTime(v?500:9000,ac.currentTime,v?1.2:.05); },
    dive(){ if (!on||!ac) return; const t = ac.currentTime+.02, s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = .8; b.frequency.setValueAtTime(300,t); b.frequency.exponentialRampToValueAtTime(3200,t+.5); b.frequency.exponentialRampToValueAtTime(260,t+2.2); v.gain.setValueAtTime(.001,t); v.gain.exponentialRampToValueAtTime(.2,t+.35); v.gain.exponentialRampToValueAtTime(.001,t+2.2); s.connect(b).connect(v).connect(out); s.start(t); s.stop(t+2.3); }, // the rush of a dive
    pass(tier){ if (on&&ac) osc('triangle',hz(62+tier*3),ac.currentTime+.01,.22,.16); },
    hit(tier){ if (!on||!ac) return; const t = ac.currentTime+.02; if (!tier) return void osc('sawtooth',90,t,.4,.3,500); for (let i=0;i<=tier;i++) osc('triangle',hz(69+[0,3,7,10,12,15,19][i]),t+i*.07,.35,.2); } };
})();
