// Mellow deep house made with Web Audio: warm keys, a soft kick and a round bass. More parts join as you get deeper.
// Three moods take turns from set to set, and the keys never play quite the same pattern twice.
const Beat = (() => {
  let ac, out, lp, duck, room, noise, timer, next = 0, step = 0, depth = 0, on = false, playing = false, quiet = false, mood, turn = 0;
  const hz = m => 440*2**((m-69)/12), LOUD = .5;
  // Two bars on each chord. root is the bass note, notes are the keys, scale is what the little sounds are made from
  const MOODS = [
    {bpm:118, chords:[[33,[55,60,64,71]],[29,[57,60,64,67]],[36,[55,59,64,67]],[31,[57,59,62,66]]], scale:[69,72,74,76,79,81,84], keys:[0,6,11]},
    {bpm:120, chords:[[38,[57,60,64,65]],[31,[57,59,65,64]],[36,[55,59,62,64]],[33,[55,60,64,59]]], scale:[62,65,67,69,72,74,77], keys:[3,8,14]},
    {bpm:116, chords:[[28,[55,59,62,66]],[36,[55,59,64,62]],[33,[55,60,64,59]],[35,[57,62,66,64]]], scale:[64,67,69,71,74,76,79], keys:[2,7,10]}];
  mood = MOODS[0];
  const len = () => 60/mood.bpm/4;
  const boot = (ctx, to) => { ac = ctx; out = ac.createGain(); out.gain.value = LOUD; lp = ac.createBiquadFilter(); lp.frequency.value = 7000; lp.Q.value = .3; lp.connect(out); const c = ac.createDynamicsCompressor(); out.connect(c).connect(to||ac.destination);
    noise = ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate); const d = noise.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
    duck = ac.createGain(); duck.connect(lp); // keys and bass dip a little under each kick
    room = ac.createConvolver(); const r = ac.createBuffer(2,ac.sampleRate*1.8,ac.sampleRate); for (let k=0;k<2;k++) { const x = r.getChannelData(k); let y = 0; for (let i=0;i<x.length;i++) { y += (Math.random()*2-1-y)*.35; x[i] = y*(1-i/x.length)**3; } } room.buffer = r; const w = ac.createGain(); w.gain.value = .35; room.connect(w).connect(duck); };
  // A volume shape that rises for `a` seconds and fades over the rest, so nothing clicks
  const env = (t,v,l,to,a=.006) => { const g = ac.createGain(); g.gain.value = .0001; g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(v,t+a); g.gain.exponentialRampToValueAtTime(.0001,t+l); g.connect(to); return g; };
  const osc = (type,f,t,l,v,to=lp,a) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(env(t,v,l,to,a)); o.start(t); o.stop(t+l+.02); return o; };
  const hiss = (t,l,v,f,type='highpass',to=lp) => { const s = ac.createBufferSource(); s.buffer = noise; const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; s.connect(b).connect(env(t,v,l,to,.003)); s.start(t,Math.random()*.2); s.stop(t+l); };
  const key = (m,t,l,v) => { osc('sine',hz(m),t,l,v,duck); osc('sine',hz(m)*2.003,t,l*.35,v*.16,duck); osc('sine',hz(m),t,l,v*.6,room); };
  const pad = (m,t,l,v) => { for (const d of [-.05,.05]) osc('triangle',hz(m+d),t,l,v,duck,.7); };
  function play(n,t){
    const b = n%16, bar = n>>4, [root,ch] = mood.chords[(bar>>1)%4], S = len(), start = n%32===0;
    if (b%4===0) { const o = osc('sine',105,t,.26,.5); o.frequency.exponentialRampToValueAtTime(46,t+.09); duck.gain.setTargetAtTime(.62,t,.012); duck.gain.setTargetAtTime(1,t+.07,S*.9); }
    if (start) ch.forEach(m => pad(m,t,S*34,.024));
    if (mood.keys.includes(b) && (b===mood.keys[0] || Math.random()<.72)) { const some = b===mood.keys[0] ? ch : ch.filter(() => Math.random()<.6); some.forEach((m,i) => key(m,t+i*.009,.9,.075)); }
    if (depth>=300 && b%4===2) hiss(t,.06,.045,7500);
    if (depth>=700 && b%8===4) { hiss(t,.13,.1,1700,'bandpass'); hiss(t,.13,.06,1700,'bandpass',room); }
    if (depth>=1200 && (b===0 || b===6 || b===11 && bar%2)) { osc('sine',hz(root+12),t,S*3.2,.24,duck,.012); osc('triangle',hz(root+12),t,S*2.4,.05,duck,.012); }
    if (depth>=2400) hiss(t+(b%2 ? S*.12 : 0),.035,b%2 ? .016 : .009,9000);
    if (depth>=3400 && b%2===1 && Math.random()<.22) { const m = mood.scale[Math.floor(Math.random()*5)]; osc('sine',hz(m),t,.5,.03,duck); osc('sine',hz(m),t,.6,.045,room); }
  }
  function tick(){ while (next < ac.currentTime+.15) { play(step++,next); next += len(); } }
  function sync(){ const want = on && playing && !quiet && !document.hidden; if (want && !timer) { if (!ac) boot(new (window.AudioContext||window.webkitAudioContext)()); ac.resume(); out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(LOUD,ac.currentTime,.25); next = ac.currentTime+.05; timer = setInterval(tick,40); } if (!want && timer) { clearInterval(timer); timer = 0; out.gain.cancelScheduledValues(ac.currentTime); out.gain.setTargetAtTime(0,ac.currentTime,.08); } }
  document.addEventListener('visibilitychange',sync);
  const live = () => on && ac && !quiet;
  return { set(v){ on = v; try { sync(); } catch(e) { on = false; } }, get on(){ return on; }, run(v){ playing = v; try { sync(); } catch(e) {} }, depth(d){ depth = d; },
    hush(v){ quiet = v; try { sync(); } catch(e) {} }, // silent while the mic is listening
    fresh(){ mood = MOODS[turn++%3]; step = 0; }, start(n){ turn = n; },
    tension(v){ if (ac) lp.frequency.setTargetAtTime(v?1100:7000,ac.currentTime,v?1.2:.1); },
    dive(){ if (!live()) return; const t = ac.currentTime+.02, s = ac.createBufferSource(), b = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = .7; b.frequency.setValueAtTime(250,t); b.frequency.exponentialRampToValueAtTime(1500,t+.6); b.frequency.exponentialRampToValueAtTime(220,t+2.2); v.gain.setValueAtTime(.001,t); v.gain.exponentialRampToValueAtTime(.12,t+.45); v.gain.exponentialRampToValueAtTime(.001,t+2.2); s.connect(b).connect(v).connect(out); s.start(t); s.stop(t+2.3); }, // the rush of a dive
    pass(tier){ if (live()) key(mood.scale[tier],ac.currentTime+.01,.4,.12); },
    hit(tier){ if (!live()) return; const t = ac.currentTime+.02; if (!tier) { const o = osc('sine',150,t,.35,.2); o.frequency.exponentialRampToValueAtTime(85,t+.25); return; } for (let i=0;i<=tier;i++) key(mood.scale[i],t+i*.075,.7,.13); },
    // For tests: draw some seconds of it without playing
    async render(secs, d, m){ const keep = [ac,out,lp,duck,room,noise,mood,depth], c = new OfflineAudioContext(1,secs*44100,44100); boot(c); mood = MOODS[m]; depth = d; for (let n=0,t=.02;t<secs-.1;n++,t+=len()) play(n,t); const r = await c.startRendering(); [ac,out,lp,duck,room,noise,mood,depth] = keep; return r.getChannelData(0); } };
})();
