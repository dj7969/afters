// An endless DJ board running through a neon portal, seen from just behind the fader.
// Everything is drawn in perspective on one canvas. The board repeats every 20 units, so every dive starts from the same looking place.
const Board = (() => {
  const LOOP = 20, AT = 6.5, WIDE = 5.6, FAR = 40, DEEP = 110, BEAT = 60/122, NIGHT = 262;
  const hash = (a,b) => { const n = Math.sin(a*127.1+b*311.7)*43758.5453; return n-Math.floor(n); }, clamp = (v,a,b) => Math.max(a,Math.min(b,v)), mix = (a,b,k) => a+(b-a)*k;
  const hue = s => 250+26*Math.sin(s/LOOP*Math.PI*2); // blue to violet and back, once a loop
  const ink = (h,l,a=1,s=92) => `hsla(${h},${s}%,${l}%,${a})`;
  const LIGHTS = {ice:() => [188,100,74], gold:() => [43,100,64], uv:() => [285,100,66], acid:() => [142,100,68], white:() => [230,60,95], prism:(s,t) => [(s*14+t*70)%360,100,68]};
  const plain = s => [hue(s)+8,100,72];
  const part = (s,m) => { const p = s%LOOP; return p<10 ? 'pads' : p<15 ? 'jog' : m<0 ? 'knobs' : 'faders'; };
  // How far a dive goes: the deeper the answer (0 to 100), the further. Each level starts at its own ring
  const reach = depth => 8+depth*.72, RINGS = LEVEL_AT.map((x,i) => ({far:reach(x)-1.5, tier:i+1}));

  // Paints one frame. v = {d: fader, c: camera, t: seconds, S and hz: size and horizon, heat, speed, shake, waves, dim, light, rings}
  function paint(x, W, H, v){
    const S = v.S, hz = v.hz+(v.shake||0), f = 200*S, up = 2.5, cx = W/2, lamp = v.light || plain, beat = 1-(v.t/BEAT%1), pulse = beat*beat, near = Math.max(.7,f*up/(H-hz+60)), rush = clamp(v.speed/45,0,1);
    const X = (a,z) => cx+f*a/z, Y = (h,z) => hz+f*(up-h)/z;
    const quad = (x1,x2,z1,z2,h,fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(X(x1,z1),Y(h,z1)); x.lineTo(X(x2,z1),Y(h,z1)); x.lineTo(X(x2,z2),Y(h,z2)); x.lineTo(X(x1,z2),Y(h,z2)); x.fill(); };
    const block = (x1,x2,z1,z2,h,top,front) => { if (z1<14) { x.fillStyle = front; x.fillRect(X(x1,z1),Y(h,z1),X(x2,z1)-X(x1,z1),Y(0,z1)-Y(h,z1)); } quad(x1,x2,z1,z2,h,top); };
    const oval = (a,z,r,h,fill,line,w) => { if (z<.35) return; x.beginPath(); x.ellipse(X(a,z),Y(h,z),f*r/z,Math.max(.5,f*(up-h)*r/(z*z)),0,0,7); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = w; x.stroke(); } };
    const glow = (px,py,r,c,a,sq=1) => { x.save(); x.translate(px,py); x.scale(1,sq); const g = x.createRadialGradient(0,0,0,0,0,r); g.addColorStop(0,ink(c[0],c[2],a,c[1])); g.addColorStop(1,ink(c[0],c[2],0,c[1])); x.fillStyle = g; x.fillRect(-r,-r,2*r,2*r); x.restore(); };

    // One hoop of the portal, open where the board passes through it
    const hoop = (z,colour,wide,alpha) => { const r = f*6.4/z, y = Y(1.5,z), u = f/z; for (const [w,l] of [[wide*4,.16],[wide,.9]]) { x.globalAlpha = alpha*l; x.strokeStyle = colour; x.lineWidth = Math.max(.5,u*w); x.beginPath(); x.arc(cx,y,r,Math.PI-.236,Math.PI*2+.236); x.stroke(); } x.globalAlpha = 1; };

    // The dark, with light at the far end of the portal
    x.fillStyle = '#07051a'; x.fillRect(0,0,W,H); x.globalCompositeOperation = 'lighter';
    glow(cx,hz,230*S*(1+pulse*.04),[NIGHT,85,52],.42+.06*v.heat+.15*rush); glow(cx,hz,80*S*(1+pulse*.08),[NIGHT+34,95,66],.6+.3*rush);
    const first = Math.floor((v.c-AT+DEEP)/5)*5; for (let s=first;s>v.c-AT+FAR;s-=5) { const z = s-v.c+AT; hoop(z,ink(hue(s)+(s%10 ? 0 : 40),66),.12,clamp((DEEP-z)/50,0,1)*.7); }
    glow(cx,hz,26*S*(1+pulse*.12),[NIGHT+20,100,90],.95); x.globalCompositeOperation = 'source-over';

    // The board itself
    const shell = x.createLinearGradient(0,Y(0,DEEP),0,Y(0,near)); shell.addColorStop(0,'#5b36c4'); shell.addColorStop(.1,'#24184f'); shell.addColorStop(.4,'#17112f'); shell.addColorStop(1,'#110c26'); quad(-WIDE,WIDE,near,DEEP,0,shell);
    for (const s of [-1,1]) quad(s*WIDE,s*(WIDE+.1),near,DEEP,0,ink(NIGHT+16,66,.9));

    // What sits on it, from the far end back towards you
    const lit = (s,k) => { const gap = s-v.d, wash = Math.exp(-Math.abs(gap)/3.2)*.55, wake = gap<0 ? Math.exp(gap/9)*Math.min(1,v.speed/18) : 0, spark = hash(Math.floor(s)*3+k,Math.floor(v.t/BEAT/2))>.86-.09*v.heat ? .5*(.4+.6*pulse) : 0; return clamp(.16+.05*v.heat+wash+wake+spark,0,1)*(1-(v.dim||0)*.8); };
    const fader = () => { const z = AT+v.d-v.c, c = lamp(v.d,v.t), on = 1-(v.dim||0), px = X(v.side||0,z), py = Y(.1,z), u = f/z; x.globalCompositeOperation = 'lighter'; glow(px,py,u*(3.1+pulse*.3),c,.6*on,.42); x.globalCompositeOperation = 'source-over';
      const a = (v.side||0)-.86, b = (v.side||0)+.86, z1 = z-.52, z2 = z+.52, body = x.createLinearGradient(0,Y(.8,z1),0,Y(0,z1)); body.addColorStop(0,'#3b3265'); body.addColorStop(1,'#120d28');
      block(a,b,z1,z2,.8,'#574b8e',body); quad(a+.07,b-.07,z1+.1,z2-.1,.8,'#2d2553'); quad(a+.07,b-.07,z-.13,z+.13,.81,ink(c[0],c[2]+12*on,.35+.65*on,c[1]));
      const by = Y(.46,z1); x.fillStyle = ink(c[0],c[2]+10,.3+.7*on,c[1]); x.fillRect(X(a,z1)+u*.1,by,X(b,z1)-X(a,z1)-u*.2,Math.max(1.5,u*.12)); x.globalCompositeOperation = 'lighter'; glow(px,by,u*1.35,c,.5*on,.35); x.globalCompositeOperation = 'source-over'; };
    const things = {
      pads(s,z,m){ for (let k=0;k<4;k++) { const a = m*(1.25+k*1.05), b = a+m*.9, l = lit(s,k*m), h = hue(s)+(hash(s%LOOP,k*m)-.5)*50; block(Math.min(a,b),Math.max(a,b),z+.07,z+.93,.16,ink(h,20+l*48,1,45+l*50),ink(h,9+l*22,1,50)); } },
      knobs(s,z,m){ if (s%2) return; for (let k=0;k<3;k++) { const a = m*(1.85+k*1.4), l = lit(s,k*m), h = hue(s)+k*14, zz = z+1; oval(a,zz,.62,.02,null,ink(h,30+l*40,.95),Math.max(1,f*.07/zz)); oval(a,zz,.46,0,'#06040f'); oval(a,zz,.44,.34,'#2b2350'); oval(a,zz,.33,.36,'#3f3570'); const g = hash(s%LOOP,k*m)*4+v.t*.12*m; x.strokeStyle = ink(h,82); x.lineWidth = Math.max(1,f*.07/zz); x.beginPath(); x.moveTo(X(a,zz),Y(.36,zz)); x.lineTo(X(a+Math.cos(g)*.36,zz),Y(.36,zz+Math.sin(g)*.36)); x.stroke(); } },
      faders(s,z,m){ const n = s%5, L = Math.min(4.2,z+4.2-near-.05); if (n) return; for (let k=0;k<4;k++) { const a = m*(1.65+k*1.02), h = hue(s)+k*12, l = lit(s+2,k*m), z1 = Math.max(near,z+.3), z2 = z+4.4, at = z+.9+3*(.5+.5*Math.sin(hash(s%LOOP,k*m)*9+v.t*.35)); if (z2<near) continue; quad(a-.07,a+.07,z1,z2,.02,'#05030e'); if (at>z1) quad(a-.05,a+.05,z1,at,.03,ink(h,42+l*26)); if (at-.3>near) { block(a-.34,a+.34,at-.26,at+.26,.3,'#40366f','#191333'); quad(a-.34,a+.34,at-.05,at+.05,.31,ink(h,78)); } } },
      jog(s,z,m){ if (s%5!==2) return; const a = m*3.25, zz = z+.5, l = lit(s,m), h = hue(s); if (zz-2.1<near) { if (zz-2.1<.35) return; } oval(a,zz,2.02,.05,'#0a0718',ink(h,40+l*35),Math.max(1,f*.09/zz)); oval(a,zz,1.8,.2,'#1d163b'); oval(a,zz,1.42,.22,'#120d28',ink(h+20,34,.9),Math.max(.6,f*.03/zz)); oval(a,zz,.62,.23,ink(h+24,44+l*26)); const g = v.t*3.4*m+s; x.strokeStyle = ink(h+24,86); x.lineWidth = Math.max(1,f*.08/zz); x.beginPath(); x.moveTo(X(a+Math.cos(g)*.75,zz),Y(.23,zz+Math.sin(g)*.75)); x.lineTo(X(a+Math.cos(g)*1.72,zz),Y(.23,zz+Math.sin(g)*1.72)); x.stroke(); }
    };
    let done = false; const from = Math.floor(v.c-AT+FAR), to = Math.floor(v.c-AT+near)-4;
    for (let s=from;s>=to;s--) {
      const z = s-v.c+AT, fog = clamp((FAR-z)/16,0,1), row = Math.max(z,near); x.globalAlpha = fog;
      if (z+1>near) { // the track the fader rides in, lit up to where it is
        quad(-.5,.5,row,z+1,.01,'#05030e'); const c = lamp(s,v.t), on = s+.5<v.d ? 1 : 0; quad(-.09,.09,Math.max(row,z+.12),z+.88,.02,on ? ink(c[0],c[2]+8,1-(v.dim||0)*.7,c[1]) : ink(hue(s),40,.9,50)); if (on) quad(-.42,.42,row,z+1,.02,ink(c[0],c[2],.24,c[1])); }
      for (const m of [-1,1]) { const type = part(s,m); if (z>=near || type!=='pads' && z+4.4>near) things[type](s,z,m); }
      if (s%5===0 && z>near+.3) { const hot = Math.exp(-Math.abs(s-v.d)/2)*Math.min(1,v.speed/10); hoop(z,ink(hue(s)+(s%10 ? 0 : 40),68+20*hot),.1+.1*hot,clamp((z-2.6)/3,0,1)*(.55+.45*hot)); }
      for (const g of v.rings||[]) if (Math.floor(g.at)===s) { const zz = g.at-v.c+AT; if (zz<near+.5) continue; const T = TIERS[g.tier], hot = Math.exp(-Math.abs(g.at-v.d)/2), a = g.a*clamp((zz-2.6)/2.6,0,1)*clamp((FAR-zz)/10+.25,0,1); hoop(zz,T.c,.3+.2*hot,a); x.globalAlpha = a*clamp((zz-4)/5,0,.8); quad(-WIDE,WIDE,zz,zz+.14,.03,T.c); const u = f/zz; if (u*.8>7 && zz>6 && v.names) { x.globalAlpha = a*v.names*clamp((zz-6)/3,0,1); x.font = `700 ${u*.8}px Unbounded,sans-serif`; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText(T.n,cx,Y(5.6,zz)); } x.globalAlpha = 1; }
      if (!done && s<=v.d) { x.globalAlpha = 1; done = true; fader(); }
    }
    x.globalAlpha = 1; x.globalCompositeOperation = 'lighter';
    for (const w of v.waves||[]) { const k = w.k, z = AT+w.at-v.c, r = (1-(1-k)**3)*w.r; if (k<0 || k>1 || z<near) continue; const e = Math.min(r,z-near); if (e>.05) { x.globalAlpha = (1-k)*.9; oval(0,z,e,.05,null,w.c,Math.max(1,f*.16*(1-k)/z)); x.globalAlpha = 1; } }
    if (v.speed>10 && !v.still) for (let i=0;i<34;i++) { const a = hash(i,3)*6.283, r0 = (hash(i,7)+v.t*1.9)%1, r = (30+r0*r0*330)*S, l = r*.35; x.strokeStyle = ink(NIGHT-30+80*hash(i,1),82,Math.min(.6,(v.speed-10)/40)*r0); x.lineWidth = S*(.6+r0); x.beginPath(); x.moveTo(cx+Math.cos(a)*r,hz+Math.sin(a)*r); x.lineTo(cx+Math.cos(a)*(r+l),hz+Math.sin(a)*(r+l)); x.stroke(); }
    x.globalCompositeOperation = 'source-over';
  }

  // ---- The live board. The fader pulls back, shoots forward, and the camera chases it.
  const score = document.getElementById('gauge'), el = document.getElementById('world'), ctx = el.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)');
  let W = 0, H = 0, top = 224, d = 1000, c = 1000, from = d, to = d, t0 = -1, span = 1, last = 0, drawn = 0, speed = 0, heat = 0, waves = [], fail = -9, bump = -9, light = null, sharp = 2, slow = 0, wide = 0, dive = null, sets = [];
  const lay = at => { const t = performance.now()/1000; sets = sets.filter(s => t-s.t<9).slice(-1).map(s => ({...s,gone:t})); sets.push({t,rings:RINGS.map(r => ({at:at+r.far,tier:r.tier}))}); };
  const draw = now => { const t = now/1000, sick = clamp(1-(t-fail)/.7,0,1), hit = clamp(1-(t-bump)/.35,0,1), phone = W<650, S0 = top/224, S = mix(S0,phone ? 1.5 : 1.9,wide), hz = mix(80*S0,H*.37,wide), cutoff = phone ? mix(Math.min(H,top+64),H,wide) : H;
    ctx.save(); if (cutoff<H) { ctx.fillStyle = '#07051a'; ctx.fillRect(0,cutoff-1,W,H-cutoff+1); ctx.beginPath(); ctx.rect(0,0,W,cutoff); ctx.clip(); }
    paint(ctx,W,cutoff,{d,c,t:still.matches ? 0 : t,S,hz,heat,speed,light,names:score.hidden ? 1 : wide,still:still.matches,shake:still.matches ? 0 : Math.sin(t*60)*hit*4,side:still.matches ? 0 : Math.sin(t*46)*sick*.22,dim:sick*(hash(Math.floor(t*18),2)>.4 ? 1 : .3),waves:waves.map(w => ({...w,k:(t-w.t)/w.l})),rings:sets.flatMap(s => { const a = still.matches ? s.gone ? 0 : 1 : s.gone ? clamp(1-(t-s.gone)/.35,0,1) : clamp((t-s.t)/.5,0,1); return a>0 ? s.rings.map(r => ({...r,a})) : []; }).sort((p,q) => q.at-p.at)});
    if (phone && wide<1) { const g = ctx.createLinearGradient(0,cutoff-64,0,cutoff); g.addColorStop(0,'#07051a00'); g.addColorStop(1,'#07051a'); ctx.globalAlpha = 1-wide; ctx.fillStyle = g; ctx.fillRect(0,cutoff-64,W,64); } ctx.restore(); };
  // The end of a dive: rings on the board, and the card comes back
  function land(t){ const v = dive; if (!v) return; dive = null; if (!still.matches) { bump = v.tier>=4 ? t : -9; for (let i=0;i<(v.tier>=5 ? 3 : v.tier>=3 ? 2 : 1);i++) waves.push({t:t+i*.14,l:.9,at:to,r:2+v.tier*.8,c:TIERS[v.tier].c}); } v.done(); }
  function frame(now){
    requestAnimationFrame(frame); const dt = Math.min(.05,(now-last)/1000); last = now; const t = now/1000;
    if (t0>=0) { const k = clamp((t-t0)/span,0,1), was = d, pull = dive ? 1 : 0, a = pull ? .22/span : 0;
      d = k<a ? from-pull*Math.sin(k/a*Math.PI/2) : from-pull+(to-from+pull)*(dive ? 1-(1-(k-a)/(1-a))**2.4 : k*k*(3-2*k)); speed = Math.max(0,(d-was)/Math.max(dt,.008));
      if (dive) { while (dive.next<dive.tier && d>=dive.start+RINGS[dive.next].far) dive.pass(++dive.next); if (k>.93) land(t); }
      if (k===1) { d = to; t0 = -1; speed = 0; } }
    const goal = dive ? 1 : 0; wide = Math.abs(goal-wide)<.004 ? goal : wide+(goal-wide)*(1-Math.exp(-dt*7));
    c += (d-c)*(1-Math.exp(-dt*4)); c = clamp(c,d-11,d+1.6); waves = waves.filter(w => t-w.t<w.l);
    const busy = t0>=0 || Math.abs(d-c)>.02 || wide!==goal || waves.length || t-fail<.8 || t-bump<.5 || sets.some(s => t-(s.gone||s.t)<.6); if (still.matches || !busy && now-drawn<(innerWidth<650 && document.querySelector('main.tall') ? 250 : 32)) return; drawn = now; draw(now);
    if (t0>=0 && sharp>.8 && !document.hidden && (slow = dt>.024 ? slow+1 : Math.max(0,slow-.5))>8) { sharp = sharp>1.25 ? 1.25 : .8; slow = 0; fit(); } // a phone that can't keep up gets a lighter picture
  }
  const once = () => { if (still.matches) { d = c = to; t0 = -1; speed = 0; waves = []; draw(0); } };
  function fit(){ top = innerWidth<600 || innerHeight<720 ? 224 : 386; document.documentElement.style.setProperty('--top',top+'px'); const r = Math.min(sharp,devicePixelRatio||1); W = innerWidth; H = innerHeight; el.width = W*r; el.height = H*r; ctx.setTransform(r,0,0,r,0,0); draw(last); }
  const move = (n,secs) => { from = d; to = n; t0 = performance.now()/1000; span = secs; once(); };
  lay(d); fit(); requestAnimationFrame(frame);
  return {paint, fit,
    // Glides on to the next identical stretch of board, ready for another dive
    next(){ if (dive) { const v = dive; dive = null; v.done(true); } const n = Math.ceil((to-.01)/LOOP)*LOOP; if (n===to) return; lay(n); move(n,.55+(n-to)/40); },
    // One answer, one dive. pass(tier) runs as each level's ring goes by, done() once it lands
    dive(depth, tier, pass, done){ const start = Math.ceil((to-.01)/LOOP)*LOOP; if (start!==to || d!==to) { if (start!==to) lay(start); d = c = to = start; } dive = {start,tier,pass,done,next:0}; const len = reach(depth); move(start+len,1.35+len/46); if (still.matches) { pass(tier); land(0); } },
    skip(){ if (dive && t0>=0) { d = c = to; t0 = -1; speed = 0; dive.pass(dive.tier); land(performance.now()/1000); } },
    miss(){ fail = performance.now()/1000; once(); }, heat(n){ heat = n; once(); }, light(id){ light = LIGHTS[id]||null; once(); }, get light_(){ return light; }};
})();
const fit = () => Board.fit();
