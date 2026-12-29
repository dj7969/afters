// One long DJ board, seen from above, that ends in a packed room.
// The rider is the cap of a fader that runs the whole length: 1 watt = 0.92 px.
const X0 = 600, PPW = 0.92, SW = 460; let Z = 1;
{
const dark = '#2a0f1c', cream = '#fff6ea', yel = '#f6c62d', red = '#e5402c', blue = '#2743c9', mag = '#c02c73', teal = '#1c8a86', org = '#f2892b', pink = '#f7a3b5', steel = '#cfd6e6';
const R = (x,y,w,h,f,r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" rx="${r}"/>`, C = (x,y,r,f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const T = (x,y,s,f=dark,z=17) => `<text x="${x}" y="${y}" fill="${f}" font-size="${z}" text-anchor="middle" font-family="Familjen Grotesk,sans-serif" font-weight="700">${s}</text>`;
const many = (n,f) => Array.from({length:n},(_,i) => f(i)).join('');
const skins = ['#8a4b32','#f0b48c','#5c2f22','#d18a5e','#fbd3b0'], tops = ['#fff6ea','#f6c62d','#2743c9','#e5402c','#2a0f1c','#f7a3b5','#1c8a86'];
const dancer = i => { const s = skins[i*7%5], t = tops[i*5%7], l = i%3;
  const arms = l===0 ? 'M-12-62 L-26-88 L-14-108 M12-62 L26-84 L20-106' : l===1 ? 'M-12-62 L-30-50 L-24-32 M12-62 L28-86 L38-104' : 'M-12-62 L-28-70 L-40-58 M12-62 L30-66 L38-84';
  return `<path d="M-7-34 L-12-16 L${l===1?-20:-10} 0 M7-34 L${l===2?20:11}-18 L10 0" stroke="${i%2?'#3a1426':'#1f2f6b'}" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${arms}" stroke="${s}" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-15-66 Q0-74 15-66 L11-30 H-11Z" fill="${t}"/>${C(0,-86,12,s)}${i%4===0?`<path d="M-13-88 A13 13 0 0 1 13-88 L20-86 H-13Z" fill="${dark}"/>`:i%4===1?`<path d="M-14-80 Q-18-104 0-102 Q18-104 14-80 L9-90 H-9Z" fill="${dark}"/>`:i%4===2?C(0,-100,9,dark)+C(0,-93,11.5,dark)+R(-9,-90,18,9,s,4):`<path d="M-12-88 Q0-106 12-88Z" fill="#c02c73"/>`}`; };
const crowd = (x,y,n,k=0,gap=60) => many(n,i => `<g transform="translate(${x+i*gap} ${y})"><g class="world-d" style="animation-delay:-${(i+k)%2*.492}s">${dancer(i+k)}</g></g>`);
const shade = 'rgba(42,15,28,.22)', knob = (x,y,r,f,a=0,l='') => C(x+4,y+7,r,shade)+C(x,y,r,dark)+C(x,y,r*.76,f)+`<path d="M${x} ${y-r*.2} V${y-r*.95}" stroke="${cream}" stroke-width="${r*.16}" stroke-linecap="round" transform="rotate(${a} ${x} ${y})"/>`+many(9,i => `<path d="M${x} ${y-r-6} v-7" stroke="${dark}" stroke-width="3" transform="rotate(${-140+i*35} ${x} ${y})"/>`)+(l?T(x,y+r+26,l):'');
const pad = (x,y,w,f) => R(x+3,y+6,w,w,shade,9)+R(x,y,w,w,dark,9)+R(x+5,y+5,w-10,w-10,f,6)+R(x+10,y+9,w-20,7,'rgba(255,255,255,.4)',3);
const fader = (x,y,h,p,f) => R(x-5,y,10,h,dark,5)+many(9,i => R(x-24,y+4+i*(h-8)/8-1,12,3,dark)+R(x+12,y+4+i*(h-8)/8-1,12,3,dark))+R(x-19,y+p*h-11,44,32,shade,5)+R(x-22,y+p*h-16,44,32,dark,5)+R(x-22,y+p*h-3,44,6,f);
const meter = (x,y,n,lit) => R(x-4,y-4,24,n*14+6,dark,4)+many(n,i => R(x,y+i*14,16,10,i<n-lit?'#5b3246':i<2?red:i<5?yel:teal,2));
const vinyl = (x,y,r,f) => C(x+6,y+10,r,shade)+C(x,y,r,'#17090f')+many(5,i => `<circle cx="${x}" cy="${y}" r="${r*(.5+i*.1)}" fill="none" stroke="#3d2430" stroke-width="2"/>`)+`<g class="spin">${C(x,y,r,'transparent')}<path d="M${x} ${y} L${x-r*.3} ${y-r*.92} A${r*.97} ${r*.97} 0 0 1 ${x+r*.12} ${y-r*.96}Z M${x} ${y} L${x+r*.3} ${y+r*.92} A${r*.97} ${r*.97} 0 0 1 ${x-r*.12} ${y+r*.96}Z" fill="#fff" opacity=".1"/>${C(x,y,r*.36,f)}${R(x-r*.2,y-r*.22,r*.4,r*.06,cream)}${R(x-r*.13,y+r*.14,r*.26,r*.05,cream)}</g>`+C(x,y,5,cream);
const needle = (x,l,a) => R(x+4,78,190,140,shade,10)+R(x,72,190,140,dark,10)+R(x+10,82,170,120,cream,5)+`<path d="M${x+30} 150 A86 86 0 0 1 ${x+128} 118" stroke="${dark}" stroke-width="5" fill="none"/><path d="M${x+128} 118 A86 86 0 0 1 ${x+160} 150" stroke="${red}" stroke-width="9" fill="none"/><path d="M${x+95} 196 V112" stroke="${red}" stroke-width="4" transform="rotate(${a} ${x+95} 196)"/>`+C(x+95,197,9,dark)+T(x+95,176,l);
const wave = (x,w,f,k) => many(Math.floor(w/9),i => { const h=10+Math.abs(Math.sin(i*k)*Math.cos(i*.31))*52; return R(x+i*9,140-h/2,6,h,f,2); });
const stack = (x,n=3) => many(n,i => { const y=i*124-60; return R(x,y,150,122,dark,6)+R(x+130,y,20,122,'#451c31',6)+C(x+66,y+66,44,'#5b3246')+C(x+66,y+66,34,'#17090f')+C(x+66,y+66,13,'#5b3246')+C(x+22,y+18,8,'#5b3246')+C(x+110,y+18,8,'#5b3246'); });
const cable = (a,b,c,f) => `<path d="M${a} 92 C${a} ${c} ${b} ${c} ${b} 92" stroke="${shade}" stroke-width="12" fill="none" transform="translate(4 8)"/><path d="M${a} 92 C${a} ${c} ${b} ${c} ${b} 92" stroke="${f}" stroke-width="11" fill="none"/>`+C(a,92,15,dark)+C(b,92,15,dark)+C(a,92,8,f)+C(b,92,8,f);
const S = [ // colour, width in sections, drawing
 ['#f2892b',2,vinyl(330,170,240,red)+R(686,60,46,46,dark,23)+`<path d="M709 83 V210 L560 262" stroke="${steel}" stroke-width="13" fill="none" stroke-linejoin="round"/><path d="M572 246 L528 262 L536 286 L582 270Z" fill="${dark}"/>`+pad(780,84,96,yel)+T(828,206,'Start')],
 ['#fff0d8',1,fader(120,76,170,.35,red)+T(120,268,'Pitch')+knob(300,150,58,yel,-40,'Tempo')],
 ['#e5402c',1,many(8,i => pad(46+i%4*94,72+Math.floor(i/4)*92,82,[yel,cream,pink,blue,org,teal,mag,cream][i]))],
 ['#f6c62d',1,R(34,78,400,152,shade,12)+R(28,70,400,152,dark,12)+wave(44,370,pink,.7)+R(226,82,4,128,red)+T(100,206,'122 BPM',yel)+T(350,206,'4A',yel)],
 ['#1c8a86',1,knob(90,140,44,yel,-60,'')+knob(230,140,44,red,20,'')+knob(370,140,44,pink,70,'')+T(90,218,'High',cream)+T(230,218,'Mid',cream)+T(370,218,'Low',cream)],
 ['#f7a3b5',1,knob(230,146,82,red,45,'')+T(76,200,'Low pass')+T(388,200,'High pass')],
 ['#2743c9',1,many(4,i => R(24+i*106,70,94,190,'#3f5be0',8)+fader(60+i*106,84,150,[.2,.7,.4,.1][i],[yel,red,pink,org][i])+meter(92+i*106,84,11,[9,3,7,10][i]))],
 ['#fff0d8',1,R(50,140,360,14,dark,7)+many(13,i => R(56+i*28,112,4,16,dark))+R(114,106,56,84,shade,8)+R(108,98,56,84,dark,8)+R(132,98,8,84,yel)+T(60,220,'Deck A')+T(396,220,'Deck B')],
 ['#c02c73',1,R(28,72,190,130,dark,10)+`<path d="M42 170 Q58 60 74 138 T106 138 T138 138 T170 138 T204 138" stroke="${yel}" stroke-width="5" fill="none"/>`+knob(290,130,38,yel,-30,'')+knob(396,130,38,cream,80,'')+T(290,204,'Delay',cream)+T(396,204,'Reverb',cream)],
 ['#f2892b',1,many(12,i => pad(40+i%6*65,72+Math.floor(i/6)*70,56,(i*5)%3?cream:[red,blue,mag,teal][i%4]))+T(230,234,'Kick, clap, hat, stab')],
 ['#e5402c',1,vinyl(230,160,160,yel)],
 ['#1c8a86',1,needle(28,'Left',-22)+needle(242,'Right',30)],
 ['#f6c62d',1,R(14,64,432,56,cream,10)+cable(50,250,260,red)+cable(130,400,230,blue)+cable(190,330,190,mag)+cable(90,300,300,teal)],
 ['#7a2136',1,stack(20)+stack(180)+stack(334)],
 ['#2743c9',4,many(5,i => `<path d="M${180+i*380} 0 h24 L${330+i*380} 420 h-280Z" fill="${[yel,pink,org][i%3]}" opacity=".3"/>`+R(172+i*380,0,40,18,dark,4))+[330,1000,1600].map((x,i) => R(x-2,0,4,46,dark)+C(x,80,36,steel)+`<path d="M${x-33} 68 H${x+33} M${x-33} 92 H${x+33} M${x-14} 47 V113 M${x+14} 47 V113" stroke="#6d7a9c" stroke-width="2"/>`+C(x-12,64,6,'#fff')).join('')+crowd(30,236,30,2)+crowd(0,306,31,9)]];
let x = 0; const body = S.map(([c,n,s],k) => { const w = n*SW, room = k===S.length-1, a = x; x += w;
  return `<svg x="${a}" y="0" width="${w}" height="1800" viewBox="0 0 ${w} 1800">${R(0,0,w,1800,c)}${s}${room ? many(15,r => crowd(r%2?10:-20,470+r*90,33,4+r*7)) : k===S.length-2 ? `<g transform="translate(0 372)">${stack(20,12)+stack(180,12)+stack(334,12)}</g>` : R(w-3,0,3,1800,shade)+[[14,14],[w-16,14]].map(([X,Y]) => C(X,Y,7,dark)+R(X-5,Y-1,10,2,cream)).join('')+many(n*4*12,i => { const cx=i%(n*4), cy=Math.floor(i/(n*4)); return pad(26+cx*(w-30)/(n*4),400+cy*112,88,(i*7+k*3+cy)%5===0?[red,blue,yel,mag,teal].filter(q=>q!==c)[(i+k)%4]:cream); })}</svg>`; }).join('');
const lane = R(X0-90,300,7000*PPW+180,34,dark,17)+R(X0-78,314,7000*PPW+156,6,'#5b3246',3)+many(15,i => { const X=X0+i*500*PPW; return R(X-2,338,4,12,dark)+R(X-40,350,80,24,dark,12)+T(X,368,(i*500).toLocaleString('en-US')+' W',cream,15); });
document.getElementById('world').innerHTML = `<svg width="${x}" height="1800" viewBox="0 0 ${x} 1800">${body}${lane}</svg>`;
document.getElementById('rider').innerHTML = `<svg viewBox="0 0 140 170" width="140" height="170"><ellipse cx="74" cy="142" rx="70" ry="24" fill="${shade}"/><ellipse cx="70" cy="136" rx="68" ry="22" fill="#3d2430"/><ellipse cx="70" cy="130" rx="68" ry="22" fill="#17090f"/><ellipse cx="70" cy="130" rx="48" ry="15" fill="none" stroke="#4b2d3b" stroke-width="2"/><ellipse cx="70" cy="130" rx="30" ry="9" fill="${yel}"/>
<g transform="translate(8 14)"><g class="bob"><path d="M34 116 Q30 58 62 52 Q94 58 90 116Z" fill="#5a4152"/><path d="M62 52 Q94 58 90 116 H76 Q82 74 62 52Z" fill="#452e3e"/><ellipse cx="62" cy="98" rx="17" ry="20" fill="#8d6f80"/>
<ellipse cx="62" cy="75" rx="13" ry="9" fill="#e7b3b0"/><ellipse cx="62" cy="70" rx="6.5" ry="5" fill="#ef6a7d"/>${C(60,68,1.6,'#fff')}${C(50,65,3,dark)}${C(74,65,3,dark)}
<path d="M34 68 Q34 36 62 36 Q90 36 90 68" fill="none" stroke="${'#e5402c'}" stroke-width="7"/>${R(27,57,13,24,'#e5402c',6)}${R(84,57,13,24,'#b52a1a',6)}
<path d="M36 88 L22 78 M88 88 L102 76" stroke="#5a4152" stroke-width="11" stroke-linecap="round"/><path d="M16 74 l6 5 M19 69 l5 7 M26 68 l-1 8 M108 71 l-6 6 M104 66 l-3 8 M97 67 l3 7" stroke="#e7b3b0" stroke-width="4" stroke-linecap="round"/><g id="gear"></g></g></g></svg>`;
}
const world = document.getElementById('world'), rider = document.getElementById('rider');
function fit(){ Z = innerWidth<600 || innerHeight<720 ? .58 : 1; document.documentElement.style.setProperty('--top', Math.round(386*Z)+'px'); rider.style.transform = `scale(${Z}) translate(-70px,184px)`; }
function sink(w){ world.style.transform = `translate3d(${Math.round(innerWidth/2-(X0+w*PPW)*Z)}px,0,0) scale(${Z})`; }
fit();
