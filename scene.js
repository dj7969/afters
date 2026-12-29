// A DJ board that runs from your hands to the dance floor, seen from just behind the fader.
// Everything is drawn in perspective on one canvas. 50 watts = 1 unit of board, and the board is 140 units long.
const Board = (() => {
  const PER = 1/50, END = 140, AT = 6.5, WIDE = 5.6, FAR = 40, BEAT = 60/122;
  const TYPES = ['pads','jog','wave','faders','knobs','meters','pads','jog','wave','faders','knobs','meters','pads','wave'];
  const hash = (a,b) => { const n = Math.sin(a*127.1+b*311.7)*43758.5453; return n-Math.floor(n); }, clamp = (v,a,b) => Math.max(a,Math.min(b,v));
  const hue = s => 220+clamp(s/END,0,1)*108; // blue at the start, violet halfway, pink on the dance floor
  const ink = (h,l,a=1,s=92) => `hsla(${h},${s}%,${l}%,${a})`;
  const LIGHTS = {ice:() => [188,100,74], gold:() => [43,100,64], uv:() => [268,100,68], acid:() => [142,100,68], white:() => [230,60,95], prism:(s,t) => [(s*14+t*70)%360,100,68]};
  const plain = s => [hue(s),100,68];

  // Paints one frame. v = {d: fader, c: camera, t: seconds, top: height of the part above the card, heat, speed, shake, waves, dim, light, cx}
  function paint(x, W, H, v){
    const S = v.top/224, hz = (v.horizon ?? 80)*S+(v.shake||0), f = 200*S, up = 2.5, cx = v.cx ?? W/2, lamp = v.light || plain, base = v.d/END, beat = 1-(v.t/BEAT%1), pulse = beat*beat;
    const crowdZ = 8+(1-clamp(v.c/END,0,1))*38, near = Math.max(.7,f*up/(H-hz+60)), h0 = hue(v.d);
    const X = (a,z) => cx+f*a/z, Y = (h,z) => hz+f*(up-h)/z;
    const quad = (x1,x2,z1,z2,h,fill) => { x.fillStyle = fill; x.beginPath(); x.moveTo(X(x1,z1),Y(h,z1)); x.lineTo(X(x2,z1),Y(h,z1)); x.lineTo(X(x2,z2),Y(h,z2)); x.lineTo(X(x1,z2),Y(h,z2)); x.fill(); };
    const block = (x1,x2,z1,z2,h,top,front) => { if (z1<14) { x.fillStyle = front; x.fillRect(X(x1,z1),Y(h,z1),X(x2,z1)-X(x1,z1),Y(0,z1)-Y(h,z1)); } quad(x1,x2,z1,z2,h,top); };
    const oval = (a,z,r,h,fill,line,w) => { if (z<.35) return; x.beginPath(); x.ellipse(X(a,z),Y(h,z),f*r/z,Math.max(.5,f*(up-h)*r/(z*z)),0,0,7); if (fill) { x.fillStyle = fill; x.fill(); } if (line) { x.strokeStyle = line; x.lineWidth = w; x.stroke(); } };
    const glow = (px,py,r,c,a,sq=1) => { x.save(); x.translate(px,py); x.scale(1,sq); const g = x.createRadialGradient(0,0,0,0,0,r); g.addColorStop(0,ink(c[0],c[2],a,c[1])); g.addColorStop(1,ink(c[0],c[2],0,c[1])); x.fillStyle = g; x.fillRect(-r,-r,2*r,2*r); x.restore(); };

    // The room
    const sky = x.createLinearGradient(0,0,0,hz); sky.addColorStop(0,'#07051a'); sky.addColorStop(1,ink(h0,17,1,70)); x.fillStyle = sky; x.fillRect(0,0,W,hz+2);
    const floor = x.createLinearGradient(0,hz,0,H); floor.addColorStop(0,ink(h0,13,1,65)); floor.addColorStop(.25,'#0a0720'); floor.addColorStop(1,'#07051a'); x.fillStyle = floor; x.fillRect(0,hz,W,H-hz);
    x.globalCompositeOperation = 'lighter';
    for (let i=0;i<7;i++) { const a = (i-3)*.34+Math.sin(v.t*.5+i*1.9)*.2, L = hz*1.7, b = .05+.05*v.heat/4+.05*base, px = cx+(i-3)*S*(18+base*26); const g = x.createLinearGradient(px,hz,px+Math.sin(a)*L,hz-Math.cos(a)*L); g.addColorStop(0,ink(h0+(i%3-1)*26,66,b*3)); g.addColorStop(1,ink(h0+(i%3-1)*26,60,0)); x.fillStyle = g; x.beginPath(); x.moveTo(px-1.5*S,hz); x.lineTo(px+Math.sin(a-.07)*L,hz-Math.cos(a-.07)*L); x.lineTo(px+Math.sin(a+.07)*L,hz-Math.cos(a+.07)*L); x.lineTo(px+1.5*S,hz); x.fill(); }
    glow(cx,hz,(150+110*base)*S*(1+pulse*.05),[h0+12,95,62],.5+.2*base,.42);
    x.globalCompositeOperation = 'source-over';

    // The board itself
    const zEnd = Math.min(FAR,crowdZ), shell = x.createLinearGradient(0,Y(0,zEnd),0,Y(0,near)); shell.addColorStop(0,ink(h0,20,1,60)); shell.addColorStop(.35,'#17112f'); shell.addColorStop(1,'#110c26'); quad(-WIDE,WIDE,near,zEnd,0,shell);
    for (const s of [-1,1]) { quad(s*WIDE,s*(WIDE+.1),near,zEnd,0,ink(h0+20,66,.9)); quad(s*WIDE,s*(WIDE+.9),near,zEnd,0,ink(h0+20,60,.12)); }

    // What sits on it, from the dance floor back towards you
    const lit = (s,k) => { const gap = s-v.d, wash = Math.exp(-Math.abs(gap)/3.2)*.55, wake = gap<0 ? Math.exp(gap/9)*Math.min(1,v.speed/18) : 0, spark = hash(Math.floor(s)*3+k,Math.floor(v.t/BEAT/2))>.86-.09*v.heat ? .5*(.4+.6*pulse) : 0; return clamp(.16+.05*v.heat+wash+wake+spark,0,1)*(1-(v.dim||0)*.8); };
    const people = () => { for (let r=2;r>=0;r--) { const z = crowdZ+r*1.1, u = f/z, y = Y(0,z); x.fillStyle = x.strokeStyle = ink(h0,r===0 ? 5 : r===1 ? 10 : 16,1,60); x.lineWidth = u*.13; x.lineCap = 'round';
      for (let i=-15;i<=15;i++) { const q = hash(i,r+4), px = cx+(i*.82+(r%2)*.41+(q-.5)*.3)*u; if (px<-u || px>W+u) continue; const j = Math.max(0,Math.sin((v.t/BEAT+(i+r)%2*.5)*Math.PI*2))*.1*u, h = (1.5+q*.3)*u, t = y-h-j; x.beginPath(); x.arc(px,t,u*.17,0,7); x.fill(); x.fillRect(px-u*.21,t+u*.2,u*.42,h+j); x.beginPath(); if (q>.35) { x.moveTo(px-u*.18,t+u*.3); x.lineTo(px-u*(.38+q*.1),t-u*(.05+q*.35)); } if (q<.75) { x.moveTo(px+u*.18,t+u*.3); x.lineTo(px+u*(.36+q*.12),t-u*(.4-q*.2)); } x.stroke(); } } };
    const fader = () => { const z = AT+v.d-v.c, c = lamp(v.d,v.t), on = 1-(v.dim||0), px = X(v.side||0,z), py = Y(.1,z), u = f/z; x.globalCompositeOperation = 'lighter'; glow(px,py,u*(3.1+pulse*.3),c,.6*on,.42); x.globalCompositeOperation = 'source-over';
      const a = (v.side||0)-.86, b = (v.side||0)+.86, z1 = z-.52, z2 = z+.52, body = x.createLinearGradient(0,Y(.8,z1),0,Y(0,z1)); body.addColorStop(0,'#3b3265'); body.addColorStop(1,'#120d28');
      block(a,b,z1,z2,.8,'#574b8e',body); quad(a+.07,b-.07,z1+.1,z2-.1,.8,'#2d2553'); quad(a+.07,b-.07,z-.13,z+.13,.81,ink(c[0],c[2]+12*on,.35+.65*on,c[1]));
      const by = Y(.46,z1); x.fillStyle = ink(c[0],c[2]+10,.3+.7*on,c[1]); x.fillRect(X(a,z1)+u*.1,by,X(b,z1)-X(a,z1)-u*.2,Math.max(1.5,u*.12)); x.globalCompositeOperation = 'lighter'; glow(px,by,u*1.35,c,.5*on,.35); x.globalCompositeOperation = 'source-over'; };
    const things = {
      pads(s,z,m){ for (let k=0;k<4;k++) { const a = m*(1.25+k*1.05), b = a+m*.9, l = lit(s,k*m), h = hue(s)+(hash(s,k*m)-.5)*50; block(Math.min(a,b),Math.max(a,b),z+.07,z+.93,.16,ink(h,20+l*48,1,45+l*50),ink(h,9+l*22,1,50)); } },
      meters(s,z,m){ for (let k=0;k<6;k++) { const a = m*(1.3+k*.7), b = a+m*.5, n = s%10/10, on = n<.25+.75*Math.abs(Math.sin(v.t*2.1+k*1.3+m))*(.55+.45*pulse), h = hue(s)-30+n*80; for (const o of [.05,.53]) quad(Math.min(a,b),Math.max(a,b),z+o,z+o+.38,.04,ink(h,on ? 62 : 18,1,on ? 95 : 40)); } },
      wave(s,z,m){ quad(m*1.2,m*5.3,z,z+1,.03,'#080518'); for (let k=0;k<3;k++) { const p = (s*3+k), a = .15+1.7*Math.abs(Math.sin(p*.71)*Math.cos(p*.23+m))*(.75+.25*pulse), l = lit(s,k); for (const [w,c,o] of [[a,hue(s),.55],[a*.55,hue(s)+40,.95]]) quad(m*3.25-w,m*3.25+w,z+k/3+.06,z+k/3+.26,.04,ink(c,48+l*22,o)); } },
      knobs(s,z,m){ if (s%2) return; for (let k=0;k<3;k++) { const a = m*(1.85+k*1.4), l = lit(s,k*m), h = hue(s)+k*14, zz = z+1; oval(a,zz,.62,.02,null,ink(h,30+l*40,.95),Math.max(1,f*.07/zz)); oval(a,zz,.46,0,'#06040f'); oval(a,zz,.44,.34,'#2b2350'); oval(a,zz,.33,.36,'#3f3570'); const g = hash(s,k*m)*4+v.t*.12*m; x.strokeStyle = ink(h,82); x.lineWidth = Math.max(1,f*.07/zz); x.beginPath(); x.moveTo(X(a,zz),Y(.36,zz)); x.lineTo(X(a+Math.cos(g)*.36,zz),Y(.36,zz+Math.sin(g)*.36)); x.stroke(); } },
      faders(s,z,m){ const n = s%5, L = Math.min(4.2,z+4.2-near-.05); if (n) return; for (let k=0;k<4;k++) { const a = m*(1.65+k*1.02), h = hue(s)+k*12, l = lit(s+2,k*m), z1 = Math.max(near,z+.3), z2 = z+4.4, at = z+.9+3*(.5+.5*Math.sin(hash(s,k*m)*9+v.t*.35)); if (z2<near) continue; quad(a-.07,a+.07,z1,z2,.02,'#05030e'); if (at>z1) quad(a-.05,a+.05,z1,at,.03,ink(h,42+l*26)); if (at-.3>near) { block(a-.34,a+.34,at-.26,at+.26,.3,'#40366f','#191333'); quad(a-.34,a+.34,at-.05,at+.05,.31,ink(h,78)); } } },
      jog(s,z,m){ if (s%5!==2) return; const a = m*3.25, zz = z+.5, l = lit(s,m), h = hue(s); if (zz-2.1<near) { if (zz-2.1<.35) return; } oval(a,zz,2.02,.05,'#0a0718',ink(h,40+l*35),Math.max(1,f*.09/zz)); oval(a,zz,1.8,.2,'#1d163b'); oval(a,zz,1.42,.22,'#120d28',ink(h+20,34,.9),Math.max(.6,f*.03/zz)); oval(a,zz,.62,.23,ink(h+24,44+l*26)); const g = v.t*3.4*m+s; x.strokeStyle = ink(h+24,86); x.lineWidth = Math.max(1,f*.08/zz); x.beginPath(); x.moveTo(X(a+Math.cos(g)*.75,zz),Y(.23,zz+Math.sin(g)*.75)); x.lineTo(X(a+Math.cos(g)*1.72,zz),Y(.23,zz+Math.sin(g)*1.72)); x.stroke(); }
    };
    let crowd = false, done = false; const from = Math.floor(v.c-AT+FAR), to = Math.floor(v.c-AT+near)-4;
    if (crowdZ>FAR) { people(); crowd = true; }
    for (let s=from;s>=to;s--) {
      const z = s-v.c+AT; if (!crowd && z<crowdZ) { people(); crowd = true; } if (z>=crowdZ-1) continue;
      x.globalAlpha = clamp((FAR-z)/16,0,1); const row = Math.max(z,near), type = s<0 ? 'pads' : TYPES[Math.min(13,Math.floor(s/10))], big = type==='jog' || type==='faders' || type==='knobs';
      if (z+1>near) { // the track the fader rides in, lit up to where it is
        quad(-.5,.5,row,z+1,.01,'#05030e'); const c = lamp(s,v.t), on = s+.5<v.d ? 1 : 0; quad(-.09,.09,Math.max(row,z+.12),z+.88,.02,on ? ink(c[0],c[2]+8,1-(v.dim||0)*.7,c[1]) : ink(hue(s),34,.9,50)); if (on) quad(-.42,.42,row,z+1,.02,ink(c[0],c[2],.24,c[1]));
        if (s%10===0) quad(-WIDE,WIDE,row,Math.max(row,z+.05),.01,ink(hue(s),46,.7)); }
      if (z>=near || big && z+4.4>near) for (const m of [-1,1]) if (big || z>=near) things[type](s,z,m);
      if (s>0 && s%20===0 && z>near+.4 && s<=END) { // an arch every 1,000 watts
        const h = hue(s), py = Y(3.5,z), a = X(-WIDE-.4,z), b = X(WIDE+.4,z), u = f/z, hot = Math.exp(-Math.abs(s-v.d)/2)*Math.min(1,v.speed/10); x.lineJoin = 'round'; x.globalAlpha *= clamp((z-3.6)/2.6,0,1); for (const [w,l,o] of [[.5,60,.16+.3*hot],[.14,70,.95],[.05,92,1]]) { x.strokeStyle = ink(h,l,o); x.lineWidth = Math.max(.6,u*w); x.beginPath(); x.moveTo(a,Y(0,z)); x.lineTo(a,py); x.lineTo(b,py); x.lineTo(b,Y(0,z)); x.stroke(); }
        if (u>9 && z>5 && !v.bare) { x.font = `700 ${u*.62}px Unbounded,sans-serif`; x.textAlign = 'center'; x.fillStyle = ink(h,90); x.fillText((s*50).toLocaleString('en-US')+' W',cx,py+u*.95); } }
      if (!done && s<=v.d) { x.globalAlpha = 1; done = true; fader(); }
    }
    x.globalAlpha = 1; if (!crowd) people();
    x.globalCompositeOperation = 'lighter';
    for (const w of v.waves||[]) { const k = w.k, z = AT+w.at-v.c, r = (1-(1-k)**3)*w.r; if (k<0 || k>1 || z<near) continue; const e = Math.min(r,z-near); if (e>.05) { oval(0,z,e,.05,null,ink(w.h,70,(1-k)*.9),Math.max(1,f*.16*(1-k)/z)); } }
    if (v.speed>12 && !v.still) for (let i=0;i<26;i++) { const a = hash(i,3)*6.283, r0 = ((hash(i,7)+v.t*1.9)%1), r = (30+r0*r0*330)*S, l = r*.3; x.strokeStyle = ink(h0+30*hash(i,1),80,Math.min(.5,(v.speed-12)/50)*r0); x.lineWidth = S*(.6+r0); x.beginPath(); x.moveTo(cx+Math.cos(a)*r,hz+Math.sin(a)*r*.7); x.lineTo(cx+Math.cos(a)*(r+l),hz+Math.sin(a)*(r+l)*.7); x.stroke(); }
    x.globalCompositeOperation = 'source-over';
  }

  // ---- The live board. The fader pulls back, shoots forward, and the camera chases it.
  const el = document.getElementById('world'), ctx = el.getContext('2d'), still = matchMedia('(prefers-reduced-motion:reduce)');
  let W = 0, H = 0, top = 224, d = 0, c = 0, from = 0, to = 0, t0 = -1, span = 1, last = 0, drawn = 0, speed = 0, heat = 0, waves = [], fail = -9, bump = -9, land = 0, light = null, first = true, sharp = 2, slow = 0;
  const draw = now => { const t = now/1000, sick = clamp(1-(t-fail)/.7,0,1), hit = clamp(1-(t-bump)/.35,0,1); paint(ctx,W,H,{d,c,t:still.matches ? 0 : t,top,heat,speed,light,still:still.matches,shake:still.matches ? 0 : Math.sin(t*60)*hit*4,side:still.matches ? 0 : Math.sin(t*46)*sick*.22,dim:sick*(hash(Math.floor(t*18),2)>.4 ? 1 : .3),waves:waves.map(w => ({...w,k:(t-w.t)/w.l}))}); if (W<650) { const g = ctx.createLinearGradient(0,H-64,0,H); g.addColorStop(0,'#07051a00'); g.addColorStop(1,'#07051a'); ctx.fillStyle = g; ctx.fillRect(0,H-64,W,64); } };
  function frame(now){
    requestAnimationFrame(frame); const dt = Math.min(.05,(now-last)/1000); last = now; const t = now/1000;
    if (t0>=0) { const k = clamp((t-t0)/span,0,1), was = d, pull = Math.min(1.1,(to-from)*.12), a = .2/span;
      d = to<from ? from+(to-from)*(1-(1-k)**4) : k<a ? from-pull*Math.sin(k/a*Math.PI/2) : from-pull+(to-from+pull)*(1-(1-(k-a)/(1-a))**4); speed = Math.max(0,(d-was)/Math.max(dt,.008));
      if (land && k>.62) { const n = land; land = 0; bump = n>=4 ? t : -9; for (let i=0;i<(n>=5 ? 3 : n>=3 ? 2 : 1);i++) waves.push({t:t+i*.14,l:.9,at:to,r:2+n*.8,h:hue(to)+i*22}); }
      if (k===1) { d = to; t0 = -1; speed = 0; } }
    c += (d-c)*(1-Math.exp(-dt*3.4)); c = clamp(c,d-15,d+1.6); waves = waves.filter(w => t-w.t<w.l);
    const busy = t0>=0 || Math.abs(d-c)>.02 || waves.length || t-fail<.8 || t-bump<.5; if (still.matches || !busy && now-drawn<(innerWidth<650 && document.querySelector('main.tall') ? 250 : 32)) return; drawn = now; draw(now);
    if (t0>=0 && sharp>1 && !document.hidden && (slow = dt>.024 ? slow+1 : Math.max(0,slow-.5))>14) { sharp = 1.25; slow = 0; if (sharp<(devicePixelRatio||1)) fit(); else sharp = 1; } // a phone that can't keep up gets a lighter picture
  }
  const once = () => { if (still.matches) { d = c = to; t0 = -1; speed = 0; waves = []; draw(0); } };
  function fit(){ top = Math.round((innerWidth<600 || innerHeight<720 ? 224 : 386)); document.documentElement.style.setProperty('--top',top+'px'); const r = Math.min(sharp,devicePixelRatio||1); W = innerWidth; H = W<650 ? Math.min(innerHeight,top+64) : innerHeight; el.style.height = H+'px'; /* on a phone the card hides the rest */ el.width = W*r; el.height = H*r; ctx.setTransform(r,0,0,r,0,0); draw(last); }
  fit(); requestAnimationFrame(frame);
  return {paint, fit, go(w){ const n = w*PER; if (first && n===0) { first = false; return once(); } first = false; if (n===to) return; from = d; to = n; land = 0; t0 = performance.now()/1000; span = to<from ? .9 : 1.15+Math.min(.6,(to-from)/40); once(); },
    hit(tier){ if (tier) land = tier; else fail = performance.now()/1000; once(); }, heat(n){ heat = n; once(); }, light(id){ light = LIGHTS[id]||null; once(); }, get light_(){ return light; }};
})();
const fit = () => Board.fit(), sink = w => Board.go(w);
