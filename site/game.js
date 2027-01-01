'use strict';
{
/* ================= basics ================= */
const $=i=>document.getElementById(i),cv=$('cv'),c=cv.getContext('2d'),app=$('app'),ov=$('ov'),hud=$('hud'),hornB=$('horn');
const VERSION='7.2'; // 2027-01-01: the swords on the cover stand in the ground; four chapters, David as a child and a young king, nine new levels
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const W=400;let H=700,sc=1; // everything is drawn in a space 400 wide and H high
const G={i:0,scene:'home',act:'',run:false,lv:1,score:0,bon:0,hits:0,quiz:0,pow:1,t:0,clock:0,shake:0,stop:0,flash:0,parts:[],fx:[],mud:[],toast:null,wait:null,help:0};
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),rand=(a,b)=>a+Math.random()*(b-a),pickOne=a=>a[Math.random()*a.length|0];
const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
let LQ=0,lag=16;
let best=0;try{best=+localStorage.getItem('didgori-best')||0;const l=localStorage.getItem('didgori-lv');if(l)G.lv=cl(+l||0,0,2)}catch(e){}
/* ================= two languages: the code is Georgian, en.js holds the English ================= */
const EN=window.EN||{},NOW=new Date().getFullYear();let lang='ka';try{const q=new URLSearchParams(location.search).get('lang')||localStorage.getItem('didgori-lang');if(q==='en')lang='en'}catch(e){}
// a whole line first, then the Georgian words inside it
const L=t=>{if(lang!=='en'||typeof t!=='string')return t;const k=t.trim();return k in EN?t.replace(k,()=>EN[k]):t.replace(/[ა-ჰ](?:[ა-ჰ \-]*[ა-ჰ])?/g,m=>EN[m]??m)};
function tr(el){if(lang!=='en')return;const w=document.createTreeWalker(el,4);while(w.nextNode()){const n=w.currentNode;if(/[ა-ჰ]/.test(n.data))n.data=L(n.data)}el.querySelectorAll('[aria-label],[title]').forEach(e=>{for(const a of['aria-label','title']){const v=e.getAttribute(a);if(v)e.setAttribute(a,L(v))}})}
const FIXED=[[$('horn').querySelector('span'),0],[$('horn'),'aria-label'],[$('pause'),'aria-label'],[$('mute'),'aria-label'],[cv,'aria-label']].map(([e,a])=>[e,a,a?e.getAttribute(a):e.textContent]);
function setLang(l){lang=l;try{localStorage.setItem('didgori-lang',l)}catch(e){}document.documentElement.lang=l;document.title=l==='en'?'Didgori 1121':'დიდგორი 1121';for(const [e,a,t] of FIXED)a?e.setAttribute(a,L(t)):e.textContent=L(t)}
const LV=['ადვილი','საშუალო','რთული'];

/* ================= sound: everything is synthesised ================= */
/* Recorded sounds (sources in SOUNDS.txt). Until they are loaded, or if they can't be, simple tones play. */
let ac=null,mute=false,noise=null,out=null;try{mute=localStorage.getItem('didgori-mute')==='1'}catch(e){}
const LOOPS={gallop:3.68,cavalry:6,battle:12,wind:11,night:10,moto:2,war:14.72,calm:24},MANY={bow:3,clang:3,swing:2,hit:3,mud:2},FILES='tak bow1 bow2 bow3 clang1 clang2 clang3 swing1 swing2 hit1 hit2 hit3 mud1 mud2 volley land hurt block boom horn drum charge whinny sheath fire gate page chest crow heart train fw skid crash can applause good win'.split(' ').concat(Object.keys(LOOPS)),RAW={},SND={};
const b64=t=>{const b=atob(t),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer};
// on the website every sound is its own file; where files can't be read, SNDLIB names one script that holds them all
function getSnd(){if(RAW.drum)return;const lib=window.SNDLIB&&new Promise(r=>{const e=document.createElement('script');e.src=window.SNDLIB;e.onload=()=>r(window.SNDB||{});e.onerror=()=>r({});document.head.append(e)});for(const n of FILES)RAW[n]=lib?lib.then(o=>o[n]&&b64(o[n])):fetch('snd/'+n+'.mp3?v=16').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)}
function decode(){getSnd();for(const n of FILES)RAW[n].then(b=>b&&new Promise((o,j)=>ac.decodeAudioData(b,o,j))).then(b=>{if(!b)return;const x=b.getChannelData(0);let i=0;while(i<x.length&&Math.abs(x[i])<.012)i++;SND[n]={b,on:LOOPS[n]?0:Math.max(0,i/b.sampleRate-.002)}}).catch(()=>{})}
// one sound: v loudness, x place on the screen (left/right), r speed, j random change, gap shortest pause between two
let voices=0;const lastS={};
function snd(n,v=1,o={}){if(mute)return true;const s=SND[MANY[n]?n+(1+Math.random()*MANY[n]|0):n];if(!ac||!s)return false;const t=ac.currentTime;if(t-(lastS[n]??-9)<(o.gap??.035)||voices>26)return true;lastS[n]=t;const a=ac.createBufferSource(),g=ac.createGain();a.buffer=s.b;a.playbackRate.value=(o.r||1)*(1+(Math.random()-.5)*(o.j??.09));g.gain.value=v;a.connect(g);if(o.x!=null&&ac.createStereoPanner){const p=ac.createStereoPanner();p.pan.value=cl((o.x-200)/250,-.75,.75);g.connect(p).connect(out)}else g.connect(out);a.start(t+(o.d||0),s.on);voices++;a.onended=()=>voices--;return true}
// sounds that go on: w = {name:[loudness, speed]}; everything else fades out
const LP={};function bed(w){if(!ac)return;const t=ac.currentTime;for(const n in LOOPS){const q=w[n],s=SND[n];let l=LP[n];if(!l){if(!q||!s||mute)continue;const a=ac.createBufferSource(),g=ac.createGain();a.buffer=s.b;a.loop=true;a.loopStart=.15;a.loopEnd=.15+LOOPS[n];g.gain.value=0;a.connect(g).connect(out);a.start(t,.15);l=LP[n]={a,g,v:0,r:1,z:0}}
  const v=mute||!q?0:q[0],r=q&&q[1]||l.r;if(Math.abs(v-l.v)>.004||!v&&l.v){l.g.gain.setTargetAtTime(v,t,n==='moto'?.05:v>l.v?.5:.3);l.v=v}if(Math.abs(r-l.r)>.01){l.a.playbackRate.setTargetAtTime(r,t,.06);l.r=r}if(v)l.z=0;else if(++l.z>200){try{l.a.stop()}catch(e){}delete LP[n]}}}
function wake(){try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=.78;const k=ac.createDynamicsCompressor();k.threshold.value=-15;k.ratio.value=5;k.attack.value=.003;k.release.value=.18;out.connect(k).connect(ac.destination);setTimeout(decode,0);noise=ac.createBuffer(1,ac.sampleRate*.4,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(e){}}
function tone(f,d,type,v,to){if(mute||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=type;o.frequency.setValueAtTime(f,n);if(to)o.frequency.exponentialRampToValueAtTime(to,n+d);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);o.connect(g).connect(out);o.start(n);o.stop(n+d)}
function hiss(d,v,f,q=1){if(mute||!ac)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;s.buffer=noise;b.type='bandpass';b.frequency.value=f;b.Q.value=q;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(b).connect(g).connect(out);s.start(n);s.stop(n+d)}
const drum=(v=.4)=>snd('drum',Math.min(1,v*1.7),{gap:.02})||tone(125,.26,'sine',v,42),bow=()=>{if(snd('bow',.3,{j:.16}))return;hiss(.07,.09,2600);tone(420,.05,'triangle',.03,180)},thud=(x,v=.5)=>{if(snd('hit',v,{x,j:.2}))return;hiss(.09,.16,700);tone(170,.09,'square',.035,70)},bad=()=>{if(!snd('hurt',.9))nope()},nope=()=>{tone(210,.35,'sawtooth',.09,60);hiss(.2,.2,300)},good=()=>{if(snd('good',.55,{j:0}))return;tone(523,.12,'triangle',.12);setTimeout(()=>tone(784,.2,'triangle',.12),90)},clang=()=>{if(snd('clang',.6,{j:.1}))return;tone(1250,.25,'square',.03,900);hiss(.08,.12,4200,3)};
const cheer=(v=.7)=>snd('charge',v,{gap:1});
const horn=()=>{if(snd('horn',.7,{gap:.6,j:.03}))return;for(const [f,v] of[[147,.09],[220,.07],[294,.05]])tone(f,1.1,'sawtooth',v,f*1.02)};
const buzz=v=>{try{navigator.vibrate?.(v)}catch(e){}};
const swoosh=()=>{if(snd('swing',.5,{j:.16}))return;hiss(.16,.16,2400,1.2);tone(900,.14,'triangle',.04,260)},blast=()=>{if(snd('boom',.62,{gap:.06,j:.2}))return;hiss(.45,.34,240,.6);tone(95,.5,'sine',.4,28);hiss(.12,.12,2600)},wah=()=>{[311,293,277,247].forEach((f,i)=>setTimeout(()=>tone(f,i===3?.9:.26,'sawtooth',.075,i===3?f*.82:f*.97),i*270))};
// a two-stroke engine: v loudness 0..1, f pitch
let eng=null;let MO=[0,1];function engine(v,f){if(!ac)return;if(SND.moto){MO=[v*.5,cl(.5+f/270,.7,2.3)];if(eng)eng.g.gain.setTargetAtTime(0,ac.currentTime,.05);return}if(mute)v=0;if(!eng){if(!v)return;const o=ac.createOscillator(),u=ac.createOscillator(),l=ac.createBiquadFilter(),g=ac.createGain();o.type='sawtooth';u.type='square';l.type='lowpass';l.Q.value=3;g.gain.value=0;o.connect(l);u.connect(l);l.connect(g).connect(out);o.start();u.start();eng={o,u,l,g}}const n=ac.currentTime;eng.o.frequency.setTargetAtTime(f,n,.04);eng.u.frequency.setTargetAtTime(f*.503,n,.04);eng.l.frequency.setTargetAtTime(380+f*5,n,.05);eng.g.gain.setTargetAtTime(v*.075,n,.05)}
const KICK='x..x..x.x..x..x.',SNR='....x.......x..x',MEL=[147,0,0,147,0,175,0,0,156,0,0,0,147,0,0,0,196,0,0,196,0,220,0,0,175,0,156,0,147,0,110,0];
let mt=0,ms=0;function music(d,len,hard){if(mute||!ac||SND.war)return;mt+=d;while(mt>=len){mt-=len;const i=ms++%32,k=i%16;if(KICK[k]==='x')drum(hard?.42:.26);if(hard&&SNR[k]==='x')hiss(.1,.14,1500,.7);if(MEL[i])tone(MEL[i],.3,'triangle',hard?.085:.06);if(hard&&k%2===0)hiss(.03,.03,7000);if(hard&&k===0){const b=i?98:73.5;tone(b,len*15,'sawtooth',.03);tone(b*1.5,len*15,'sawtooth',.02)}}}

/* ================= pictures ================= */
const IM={};const pic=n=>{if(!IM[n]){const i=IM[n]=new Image();i.onload=()=>{ground=null};i.src='art/'+n+'.webp?v=16'}return IM[n].naturalWidth?IM[n]:null};
// x, y, width, height in the sheet, sheet, size factor
const SP={};{const a={gs:[2,2,94,149],gc:[186,2,155,137],ga:[370,2,114,136],king:[554,2,139,173],fs:[738,2,94,144],fc:[922,2,137,139],fa:[1106,2,111,133],scout:[1290,2,141,146],kip:[2,179,152,153],alan:[186,179,156,137],frank:[370,179,159,144],white:[554,179,144,173],tent:[738,179,180,129],bush:[922,179,143,112],pine:[1106,179,102,155],flag:[1290,179,137,142]},
 b={h0:[2,2,227,212],h1:[233,2,227,212],h2:[464,2,227,212],h3:[695,2,227,212],ilg:[926,2,216,226],ilb:[1157,2,216,214],ban:[1388,2,202,232],heavy:[1619,2,196,192],horn:[2,238,186,93],quiver:[233,238,149,164],shield:[464,238,162,163],bread:[695,238,176,150],fire:[926,238,131,172],cart:[1157,238,208,136],rock:[1388,238,172,132],drum:[1619,238,128,165]};
 for(const k in a)SP[k]=[...a[k],'sprites',.37];for(const k in b)SP[k]=[...b[k],'sprites2',.285];Object.assign(SP,{mo0:[2,2,259,204,'sprites3',.25],mo1:[263,2,262,218,'sprites3',.25],mo2:[527,2,228,230,'sprites3',.25]})}
const STIFF=new Set(['mo0','mo1','mo2']);
const FOOT=new Set(['gs','ga','fs','fa','heavy']);
// leg movement: the lower part of the picture swings, front and rear halves out of step
const GA={},PAD=16;function gait(n){if(GA[n])return GA[n];const [sx,sy,w,h,sheet]=SP[n],m=pic(sheet);if(!m)return null;const foot=FOOT.has(n),hz=Math.round(h*(foot?.8:.64)),out=[];
  for(let f=0;f<6;f++){const k=document.createElement('canvas'),g=k.getContext('2d'),a=f/6*Math.PI*2;k.width=w+PAD*2;k.height=h;g.drawImage(m,sx,sy,w,hz,PAD,0,w,hz);const hx=Math.round(w*.5);
    for(let j=0;j<9;j++){const y0=hz+Math.round((h-hz)*j/9),y1=hz+Math.round((h-hz)*(j+1)/9),d=(j+1)/9;for(const s of[0,1]){const o=Math.sin(a+(s?0:2.5))*d*w*(foot?.05:.08);g.drawImage(m,sx+s*hx,sy+y0,s?w-hx:hx,y1-y0,PAD+s*hx+o,y0,s?w-hx:hx,y1-y0)}}
    out.push(k)}
  return GA[n]=out}
const cvs=(w,h)=>{const k=document.createElement('canvas');k.width=Math.max(1,Math.ceil(w));k.height=Math.max(1,Math.ceil(h));return[k,k.getContext('2d')]};
/* Light. SH = where shadows fall: x sideways and y towards us for every pixel of height, a = strength.
   relight() lays one small picture with all the light of the scene over it, so a fire really lights the grass around it. */
let SH=null,LM=null,VG=null,PL=0;const LS=[],EM=[];
const lamp=(x,y,r,col,a=1)=>{LS.push([x,y,r,col,a])},flick=(i=0)=>.86+.09*Math.sin(G.clock*11+i)+.07*Math.sin(G.clock*23.7+i*1.7);
function relight(stops,o={}){const lh=Math.ceil((H+20)/4);if(!LM||LM[0].height!==lh){LM=cvs(105,lh);VG=cvs(105,lh);const q=VG[1].createRadialGradient(52,lh/2,lh*.26,52,lh/2,lh*.64);q.addColorStop(0,'#0a061000');q.addColorStop(1,'#0a0610');VG[1].fillStyle=q;VG[1].fillRect(0,0,105,lh)}
  const g=LM[1],q=g.createLinearGradient(0,2.5,0,lh);g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';for(const [p,k] of stops)q.addColorStop(cl(p,0,1),rgb(k));g.fillStyle=q;g.fillRect(0,0,105,lh);g.setTransform(.25,0,0,.25,2.5,2.5);
  // shadows of clouds travel over the field
  if(o.cl)for(let i=0;i<4;i++){const w=W+420,x=((i*233-(o.sx||0)*.8-G.clock*9)%w+w)%w-210,y=(o.y0||0)+(H-(o.y0||0))*(.2+i*.23);g.globalAlpha=o.cl;g.drawImage(cloud('#1b1830',i),x-190,y-62,380,124)}
  g.globalAlpha=o.v??.34;g.drawImage(VG[0],-10,-10,420,H+20);g.globalAlpha=1;if(o.cut)o.cut(g);
  for(const [x,y,r,col,a] of LS){g.globalAlpha=cl(a,0,1);g.drawImage(soft(col),x-r,y-r,r*2,r*2)}LS.length=0;
  for(const f of G.fx)if(f.k==='flash'){const r=f.r*2.4;g.globalAlpha=1-f.t/f.l;g.drawImage(soft('#ffe0b0'),f.x-r,f.y-r,r*2,r*2)}
  c.globalCompositeOperation='multiply';c.drawImage(LM[0],-10,-10,420,H+20);c.globalCompositeOperation='source-over'}
// fire: hot in the middle, red at the tips; its smoke is drawn at once, the flames after the light
function flame(x,y,s=1,i=0){EM.push([x,y,s,i]);lamp(x,y-14*s,132*s,'#ffbe78',flick(i)*.9);if(LQ||calm)return;for(let j=0;j<4;j++){const u=(G.clock*.4+j/4+i*.13)%1,r=(7+u*21)*s;c.globalAlpha=.34*(1-u)*Math.min(1,u*5);c.drawImage(cloud('#2a201c',j),x+(Math.sin(G.clock*1.3+j*2+i)*5+u*18)*s-r,y-(28+u*66)*s-r,r*2,r*2)}c.globalAlpha=1}
function flames(){if(!EM.length)return;c.globalCompositeOperation='lighter';const n=LQ?5:9;for(const [x,y,s,i] of EM){for(let j=0;j<n;j++){const u=(G.clock*(1.5+(j%3)*.25)+j/n+i*.37)%1,r=(11*(1-u)+2.5)*s,X=x+(Math.sin(G.clock*6+j*2.3+i)*5*u+((j*5)%7-3)*1.8*(1-u))*s,Y=y-(4+u*31)*s;c.globalAlpha=(1-u)*.42;c.drawImage(soft(u<.16?'#ffdf90':u<.46?'#ff9a2c':u<.76?'#ff5a18':'#b02814'),X-r,Y-r*1.25,r*2,r*2.5)}
   if(!LQ)for(let j=0;j<3;j++){const u=(G.clock*.7+j/3+i*.21)%1;c.globalAlpha=1-u;c.fillStyle='#ffc86a';c.fillRect(x+Math.sin(G.clock*3+j*2.1+i)*(5+u*12)*s,y-(20+u*66)*s,1.8,1.8)}}
  EM.length=0;c.globalAlpha=1;c.globalCompositeOperation='source-over'}
// low sun: a wide warm glow with soft rays, one small picture that is enlarged (so it is blurred and quick)
const SUNS={};function sunGlow(x,y,a,col='#ffcf8a'){if(a<.02||LQ>1)return;let m=SUNS[col];if(!m){const [k,g]=cvs(88,88);m=SUNS[col]=k;g.globalCompositeOperation='lighter';g.globalAlpha=.5;g.drawImage(soft(col),0,0,88,88);g.globalAlpha=.42;g.translate(44,44);for(let i=0;i<11;i++){const w=.05+(i*37%11)*.014,j=i*.571+(i*53%7)*.05,q=g.createRadialGradient(0,0,3,0,0,44);q.addColorStop(0,'#ffe2ae8c');q.addColorStop(1,'#ffe2ae00');g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.arc(0,0,44,j-w,j+w);g.fill()}}const r=225*(1+.03*Math.sin(G.clock*.7));c.globalCompositeOperation='lighter';c.globalAlpha=a*(.94+.06*Math.sin(G.clock*1.1));c.drawImage(m,x-r,y-r,r*2,r*2);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
function stars(h,a){if(a<.05)return;for(let i=0;i<26;i++){c.globalAlpha=a*(.45+.45*Math.sin(G.clock*2+i*1.9));c.fillStyle='#eaf0ff';const z=i%5?1.3:2.1;c.fillRect((i*149.7+31)%W,(i*83.3+17)%h,z,z)}c.globalAlpha=1}
function moon(x,y,r,a){if(a<.05)return;c.globalCompositeOperation='lighter';c.globalAlpha=a*.5;c.drawImage(soft('#a9c0ff'),x-r*6,y-r*6,r*12,r*12);c.globalCompositeOperation='source-over';c.globalAlpha=a;c.fillStyle='#f2f1e2';c.beginPath();c.arc(x,y,r,0,7);c.fill();c.fillStyle='#d3d3cc';for(const [a,b,z] of[[-.3,-.2,.24],[.35,.3,.18],[.1,-.5,.13]]){c.beginPath();c.arc(x+a*r,y+b*r,z*r,0,7);c.fill()}c.globalAlpha=1}
// tall grass right in front of the camera
function fore(o,h,col){c.fillStyle=col;c.beginPath();for(let i=Math.floor(o/6)-1;i<(o+W)/6+1;i++){const q=((i*7919)%101+101)%101/101,b=.5+.5*Math.sin(i*.31)*Math.sin(i*.083+2);if(b<.3)continue;const x=i*6-o+q*5,k=h*(.25+q*.75)*(.35+b*.75),a=Math.sin(G.clock*2.2+i*.3)*k*.12+(q-.6)*k*.5;c.moveTo(x-2.2,H+2);c.quadraticCurveTo(x-1,H-k*.55,x+a,H-k);c.quadraticCurveTo(x+1.8,H-k*.5,x+2.2,H+2)}c.fill()}
// the dark outline of a picture, used as its shadow
const DK={};function dark(n,f){const id=n+f;if(DK[id])return DK[id];const q=SP[n],m=pic(q[4]),a=f<0?null:gait(n);if(!m||f>=0&&!a)return null;const w=q[2]+(a?PAD*2:0),h=q[3],z=.3,[k,g]=cvs(w*z,h*z);if(a)g.drawImage(a[f],0,0,k.width,k.height);else g.drawImage(m,q[0],q[1],q[2],q[3],0,0,k.width,k.height);g.globalCompositeOperation='source-in';g.fillStyle='#120b18';g.fillRect(0,0,k.width,k.height);return DK[id]=k}
// the motorbike in three pieces: two wheels that turn and a body that sinks on its springs
const WH={mo0:[[61,165],[221,165]],mo1:[[80,180],[222,122]],mo2:[[41,194],[188,161]]},BK={};
function bike(n){if(BK[n])return BK[n];const [sx,sy,w,h,sheet]=SP[n],m=pic(sheet);if(!m)return null;const [b,g]=cvs(w,h);g.drawImage(m,sx,sy,w,h,0,0,w,h);const ws=WH[n].map(([x,y])=>{const [k,u]=cvs(82,82);u.beginPath();u.arc(41,41,40,0,7);u.clip();u.drawImage(b,x-41,y-41,82,82,0,0,82,82);g.globalCompositeOperation='destination-out';g.beginPath();g.arc(x,y,40,0,7);g.fill();g.globalCompositeOperation='source-over';return k});return BK[n]={b,ws}}
function putBike(n,w,h,k,o){const q=bike(n);if(!q)return;c.save();c.translate(-w/2,-h);c.scale(k,k);WH[n].forEach(([x,y],i)=>{c.drawImage(q.ws[i],x-41,y-41);c.save();c.translate(x,y);c.rotate((o.roll??(o.t||0)*9)%(Math.PI*2));c.lineWidth=4;c.strokeStyle='#7c6a50';c.setLineDash([4,7.7]);c.beginPath();c.arc(0,0,33.5,0,7);c.stroke();c.setLineDash([]);c.lineWidth=1.6;c.strokeStyle='#d9d2c288';c.beginPath();for(let j=0;j<5;j++){const a=j*1.2566;c.moveTo(Math.cos(a)*9,Math.sin(a)*9);c.lineTo(Math.cos(a+.25)*25,Math.sin(a+.25)*25)}c.stroke();c.restore()});c.drawImage(q.b,0,(o.sus||0)/k);c.restore()}
function spr(n,x,y,s=1,dir=1,o={}){const hero=n==='hero';if(hero)n='h'+((o.t||0)*11%4|0);const q=SP[n],m=pic(q[4]);if(!m)return;const k=q[5]*s,w=q[2]*k,h=q[3]*k,foot=FOOT.has(n),t=(o.t||0)*(foot?9:12),b=o.move?Math.abs(Math.sin(t*.5))*(foot?1.5:3.5)*s:0;
  const gs=o.move&&!hero&&!STIFF.has(n)?gait(n):null,fr=gs?((t/Math.PI/2*6|0)%6+6)%6:-1,D=n==='scout'?-dir:dir,z=o.z||0;
  if(!o.flat){const m=SH&&!LQ?dark(n,fr):null;if(m){const p=fr<0?0:PAD*k;c.save();c.globalAlpha*=SH.a*Math.max(.3,1-z/170);c.translate(x+z*SH.x,y-1+z*SH.y);c.transform(D,0,-SH.x,-SH.y,0,0);c.drawImage(m,-w/2-p,-h,w+p*2,h);c.restore();c.fillStyle='#0a061038';c.beginPath();c.ellipse(x+z*SH.x,y+z*SH.y,w*.3,3.2*s,0,0,7);c.fill()}else{c.fillStyle='#0005';c.beginPath();c.ellipse(x,y,w*.38*(1-Math.min(.5,z/160)),4*s,0,0,7);c.fill()}}
  c.save();c.translate(x,y+1-b-z);if(o.rot)c.rotate(o.rot);if(o.sw)c.transform(1,0,Math.sin(G.clock*2.1+(o.ph||0))*.05*o.sw,1,0,0);c.scale(D,1);if(o.move&&!hero&&!STIFF.has(n))c.rotate(Math.sin(t*.5)*.035);if(o.a!=null)c.globalAlpha*=o.a;
  const put=()=>gs?c.drawImage(gs[fr],-w/2-PAD*k,-h,w+PAD*2*k,h):STIFF.has(n)?putBike(n,w,h,k,o):c.drawImage(m,q[0],q[1],q[2],q[3],-w/2,-h,w,h);put();
  if(o.fl){c.globalCompositeOperation='lighter';c.globalAlpha*=o.soft?.35:.8;put();if(!o.soft)put()}c.restore()}
function cover(m,x,y,w,h,fx=.5,fy=.5,z=1){const k=Math.max(w/m.naturalWidth,h/m.naturalHeight)*z,sw=w/k,sh=h/k;c.drawImage(m,(m.naturalWidth-sw)*fx,(m.naturalHeight-sh)*fy,sw,sh,x,y,w,h)}
const grad=(y0,y1,...s)=>{const q=c.createLinearGradient(0,y0,0,y1);s.forEach((k,i)=>q.addColorStop(i/(s.length-1),k));return q};

/* moving air over a picture: s snow, r rain, e embers, d dust */
function air(a,h,t){for(let i=0;i<40;i++){const q=i*97.3%1000/1000,z=i*53.7%1000/1000;
  if(a==='s'){const r=i%5===0?5.5:i%2?2.2:3.2;c.globalAlpha=i%5===0?.5:.85;c.drawImage(soft('#ffffff'),(q*W+Math.sin(t*(.6+q)+i)*(8+r*3)+t*r*3+W)%(W+12)-6-r,(z*h+t*(12+r*10))%h-r,r*2,r*2);c.globalAlpha=1}
  if(a==='r'){c.fillStyle='#cfdde270';const y=(z*h+t*(420+q*160))%h;c.fillRect((q*W-y*.12+W)%W,y,1.4,13)}
  if(a==='e'&&i<26){const u=(z+t*(.07+q*.08))%1,r=(i%4?3.4:6)*(1-u*.5),x=(q*W+Math.sin(t*1.5+i)*14+u*34+W)%W,y=h*(1-u*.88);c.globalCompositeOperation='lighter';c.globalAlpha=(1-u)*(.7+.3*Math.sin(t*9+i*2));c.drawImage(soft(i%3?'#ffb14a':'#ff6a24'),x-r,y-r,r*2,r*2);c.fillStyle='#ffe6b0';c.fillRect(x-.8,y-.8,1.6,1.6);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
  if(a==='f'&&i<9){const x=((i*131+t*(10+i%3*7))%(W+360))-180;fog(x,h*(.5+(i%4)*.13)+Math.sin(t*.2+i)*8,340,90,.3)}
  if(a==='d'&&i<8){const x=((q*W-t*26)%(W+160)+W+160)%(W+160)-80;c.fillStyle='#e8d3a01c';c.beginPath();c.ellipse(x,h*(.7+z*.25),70,18,0,0,7);c.fill()}}}
const FX={kut:[.35,.75],trib:[.4,.75],pass:[.4,.8,'s'],camp:[.35,.7,'e'],march:[.35,.8],chaos:[.6,.95,'d'],prince:[.25,.75],chase:[.4,.85,'e'],tbil:[.6,.8,'s'],gel:[.55,.6],crown:[.5,.5,'e'],council:[.5,.6,'e'],riders:[.5,.6],monk:[.4,.5,'e'],win:[.5,.4,'e'],lose:[.5,.75,'r'],swords:[.5,.6,'f'],dusk:[.62,.5],moto:[.5,.5],cover:[.5,.6,'e'],foe:[.5,.6,'e']};
const zoom=t=>(calm?1:1.03+.05*(1-Math.cos(t*.22))/2)+(G.punch||0)*.09;
// soft drifting fog
let fogB=null;function fog(x,y,w,h,a){if(!fogB){fogB=document.createElement('canvas');fogB.width=fogB.height=128;const g=fogB.getContext('2d'),q=g.createRadialGradient(64,64,4,64,64,64);q.addColorStop(0,'#fff1cf');q.addColorStop(.5,'#ffeac499');q.addColorStop(1,'#ffe6b800');g.fillStyle=q;g.fillRect(0,0,128,128)}c.globalAlpha=a;c.drawImage(fogB,x-w/2,y-h/2,w,h);c.globalAlpha=1}
function still(n,h,t){const m=pic(n),f=FX[n];c.fillStyle='#0d0807';c.fillRect(0,0,W,H);if(!m)return;cover(m,0,0,W,h,f[0],f[1],zoom(t));if(f[2]&&!calm)air(f[2],h,t)}
function spotAt(n,h,t,ix,iy){const m=pic(n),f=FX[n];if(!m)return[0,0];const k=Math.max(W/m.naturalWidth,h/m.naturalHeight)*zoom(t);return[(ix-(m.naturalWidth-W/k)*f[0])*k,(iy-(m.naturalHeight-h/k)*f[1])*k]}

/* ================= text helpers ================= */
const up=s=>s.toUpperCase();
function toast(t,big){G.toast={t:up(L(t)),l:1.5,big}}
function say(x,y,txt,col='#fff',s=19){G.parts.push({x:cl(x,60,W-60),y,vx:0,vy:-34,l:.9,txt:up(L(txt)),col,s})}
/* Everything thrown into the air falls back: gr = gravity, fy = the ground under it (gf = uneven ground), bo = bounce, wd = moves with the ground */
function fall(p,d){p.x+=(p.vx-(p.wd?G.scr*p.wd:0))*d;p.y+=p.vy*d;if(p.gr)p.vy+=p.gr*d;if(p.dr){const k=Math.max(0,1-p.dr*d);p.vx*=k;p.vy*=k}if(p.vr)p.rot+=p.vr*d;const f=p.gf?p.gf(p.x):p.fy;if(f!=null){if(p.rest)p.y=f;else if(p.y>=f&&p.vy>0){p.y=f;if(p.vy>95){p.vy*=-(p.bo||.35);p.vx*=.62;if(p.vr)p.vr*=-.6}else{p.vx=p.vy=p.gr=0;p.vr=0;p.rest=1}}}return(p.l-=d)>0}
const fits=()=>G.parts.length<(LQ?120:300);
function puff(x,y,n,col='#e9d9a6',v=70){for(let i=0;i<n&&fits();i++)G.parts.push({x,y,vx:rand(-v,v),vy:rand(-v*1.05,v*.2),l:rand(.35,.8),r:rand(2,5),col,gr:300,dr:1.4})}
// metal on metal: hot streaks that bounce
function sparks(x,y,n,v=220,fy){for(let i=0;i<(LQ?n>>1:n)&&fits();i++){const a=rand(0,6.28),k=v*rand(.35,1),l=rand(.28,.7);G.parts.push({sp:1,x,y,vx:Math.cos(a)*k,vy:Math.sin(a)*k-v*.35,l,L:l,gr:720,fy,bo:.5,wd:.8})}}
// clods of earth and grass
function clods(x,y,n,v,fy,cols=['#4a2f1a','#6b4527','#5d6b24','#2c1a0e']){for(let i=0;i<n&&fits();i++)G.parts.push({x,y,vx:rand(-v,v)*.7,vy:-rand(v*.4,v),l:rand(.6,1.3),r:rand(2,4.6),col:pickOne(cols),gr:980,fy:fy==null?null:fy+rand(-5,7),bo:.32,wd:1,rot:0,vr:rand(-9,9)})}
// lost helmets, shields and lances
const CH={},CHD={helm:[16,15,(r,g)=>{g.fillStyle='#17110f';g.beginPath();g.arc(8,9,7.4,3.14,0);g.lineTo(15.4,13);g.lineTo(.6,13);g.fill();r(7,0,2,4,'#17110f');g.fillStyle='#9aa3a8';g.beginPath();g.arc(8,9,5.8,3.14,0);g.fill();r(2,9,12,2.4,'#6f777c');r(4,5,3,3,'#d9e0e2')}],shield:[18,18,(r,g)=>{for(const [k,q] of[[8.6,'#17110f'],[7.2,'#7a4a22'],[4.6,'#93602f'],[2.4,'#17110f'],[1.7,'#e5b04a']]){g.fillStyle=q;g.beginPath();g.arc(9,9,k,0,7);g.fill()}}],lance:[42,6,r=>{r(0,1.6,34,3,'#17110f');r(1,2.2,32,1.6,'#9a6a36');r(33,.8,8,4.4,'#17110f');r(34,1.8,6,2.2,'#d5dbdd')}],sword:[26,8,r=>{r(6,2.6,20,3,'#17110f');r(7,3.300,18,1.6,'#dfe6e8');r(5,.4,2.4,7.4,'#e5b04a');r(0,2.8,5,2.6,'#4a2a16')}],plank:[20,6,r=>{r(0,0,20,6,'#17110f');r(1,1,18,4,'#8a5c30');r(3,2,9,1,'#a97842')}],fend:[18,7,r=>{r(0,0,18,7,'#17110f');r(1,1,16,5,'#e8641f');r(3,2,8,1.4,'#ffb07a')}]};
function chunk(n){if(!CH[n]){const [w,h,f]=CHD[n],[k,g]=cvs(w*2,h*2);g.scale(2,2);f((a,b,w,h,q)=>{g.fillStyle=q;g.fillRect(a,b,w,h)},g);CH[n]=k}return CH[n]}
function spill(x,y,fy,L,v=200,push=60){for(const n of L)if(fits())G.parts.push({im:n,x,y,vx:rand(-v,v)*.6+push,vy:-rand(v*.7,v*1.6),l:rand(1.1,1.7),gr:980,fy:fy==null?null:fy+rand(-8,9),bo:.42,wd:1,rot:rand(0,6),vr:rand(-13,13)})}
// the camera: a push that springs back
function kick(x,y,z=0){if(calm)return;G.cvx=(G.cvx||0)+x;G.cvy=(G.cvy||0)+y;G.zv=(G.zv||0)+z}
const spring=(a,v,d,k=270,f=19)=>{G[v]=(G[v]||0)+(-(G[a]||0)*k-(G[v]||0)*f)*d;G[a]=(G[a]||0)+G[v]*d};
/* soft pictures, rings, blasts, sword cuts, mud on the glass */
const SOFT={};function soft(col){if(!SOFT[col]){const k=SOFT[col]=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,col);q.addColorStop(.45,col+'99');q.addColorStop(1,col+'00');g.fillStyle=q;g.fillRect(0,0,64,64)}return SOFT[col]}
const CLD={};function cloud(col,i=0){const id=col+(i&3);if(!CLD[id]){const [k,g]=cvs(64,64),q=rnd(11+(i&3)*29);for(let j=0;j<12;j++){const a=q()*7,l=q()*16,r=8+q()*8,x=32+Math.cos(a)*l,y=32+Math.sin(a)*l*.85,p=g.createRadialGradient(x,y,1,x,y,r);p.addColorStop(0,col+'78');p.addColorStop(1,col+'00');g.fillStyle=p;g.fillRect(0,0,64,64)}g.globalCompositeOperation='source-atop';const p=g.createLinearGradient(0,10,0,56);p.addColorStop(0,'#ffffff2e');p.addColorStop(.5,'#ffffff00');p.addColorStop(1,'#00000038');g.fillStyle=p;g.fillRect(0,0,64,64);CLD[id]=k}return CLD[id]}
function fx(k,x,y,o={}){if(G.fx.length<(LQ?55:190))G.fx.push({k,x,y,t:0,l:.5,vx:0,vy:0,r:30,col:'#ffd76a',i:Math.random()*4|0,...o})}
const dust=(x,y,r=13,col='#cdb98a')=>fx('soft',x+rand(-5,5),y-rand(0,5),{col,r:r*rand(.7,1.25),l:rand(.5,1),vx:rand(-22,16),vy:rand(-24,-6),a:.46,g:1.5,wd:.75});
const ring=(x,y,r,col='#ffd76a',l=.45,w=7)=>fx('ring',x,y,{r,col,l,w});
function boom(x,y,r=64){const fy=y+r*.34;fx('flash',x,y,{r:r*1.7,l:.32,col:'#ffa23c'});fx('flash',x,y,{r:r*.8,l:.13,col:'#fff4d0'});fx('ring',x,fy,{r:r*1.25,col:'#ffe0a0',l:.36,w:8,flat:.42,wd:.9});
  for(let i=0;i<(LQ?4:9);i++){const a=i*.7;fx('fire',x+Math.cos(a)*r*.2,y+Math.sin(a)*r*.15,{r:r*rand(.3,.52),l:rand(.28,.55),vx:Math.cos(a)*rand(20,95),vy:Math.sin(a)*rand(20,60)-34,wd:.9})}
  for(let i=0;i<(LQ?3:7);i++)fx('soft',x+rand(-16,16),y+rand(-12,8),{col:i%2?'#3a2f2a':'#6b5a4a',r:rand(15,25)*r/64,l:rand(.9,1.8),vx:rand(-22,26),vy:rand(-70,-26),a:.66,g:1.8,hot:1,wd:.9});
  sparks(x,y,18,330,fy);clods(x,y,LQ?4:9,320,fy);if(Z&&SHOOT.has(G.act))scar(x,fy,r/60);kick((200-x)*.35,95,.25);blast();G.shake=Math.max(G.shake,.22)}
const GLOW=new Set(['flash','ring','arc','cut','fire']);
// e: 0 only dust and smoke (they get the light of the scene), 1 only what shines itself, nothing = both
function drawFx(e){for(const f of G.fx){if(e!=null&&GLOW.has(f.k)!==!!e)continue;const u=f.t/f.l,v=1-u;
  if(f.k==='soft'){const r=f.r*(1+u*f.g);c.globalAlpha=f.a*v*Math.min(1,u*7+.25);c.drawImage(LQ?soft(f.col):cloud(f.col,f.i),f.x-r,f.y-r,r*2,r*2);if(f.hot&&u<.34){c.globalCompositeOperation='lighter';c.globalAlpha=(.34-u)*1.7;c.drawImage(soft('#ff6a1e'),f.x-r,f.y-r*.7,r*2,r*2);c.globalCompositeOperation='source-over'}}
  else if(f.k==='fire'){const r=f.r*(.55+.7*u);c.globalCompositeOperation='lighter';c.globalAlpha=v*.85;c.drawImage(soft(u<.18?'#ffeeb0':u<.45?'#ffb13b':u<.75?'#ff6a1e':'#a02814'),f.x-r,f.y-r,r*2,r*2);c.globalCompositeOperation='source-over'}
  else if(f.k==='flash'){c.globalCompositeOperation='lighter';c.globalAlpha=v;c.drawImage(soft(f.col),f.x-f.r,f.y-f.r,f.r*2,f.r*2);c.globalCompositeOperation='source-over'}
  else if(f.k==='ring'){const e=1-v*v*v;c.globalAlpha=v;c.strokeStyle=f.col;c.lineWidth=f.w*v+.5;c.beginPath();c.ellipse(f.x,f.y,f.r*e+4,(f.r*e+4)*(f.flat||1),0,0,7);c.stroke()}
  else if(f.k==='arc'){c.save();c.translate(f.x,f.y);c.scale(f.d,1);c.rotate(-1.5+u*1.5);c.globalAlpha=v;c.fillStyle='#fff6d8';c.beginPath();c.arc(0,0,f.r,-.9,1.3);c.arc(-9,0,f.r*.82,1.1,-.75,true);c.fill();c.strokeStyle='#ffcf5c';c.lineWidth=2;c.stroke();c.restore()}
  else if(f.k==='cut'){const e=Math.min(1,u*3.2),L=f.r;c.save();c.translate(f.x,f.y);c.rotate(f.an);c.globalAlpha=Math.min(1,v*1.6);for(const [w,q] of[[26,f.col],[9,'#ffffff']]){c.fillStyle=q;c.globalAlpha*=w>20?.6:1.6;c.beginPath();c.moveTo(-L,0);c.quadraticCurveTo(0,-w*v,-L+2*L*e,0);c.quadraticCurveTo(0,w*v,-L,0);c.fill()}c.restore()}}
  c.globalAlpha=1}
const MUDS=[];function splat(x,y,r){if(!MUDS.length)for(let i=0;i<3;i++){const k=document.createElement('canvas'),g=k.getContext('2d');k.width=k.height=160;for(const [col,o,z] of[['#24140a',2.5,1.12],['#4e3019',0,1],['#74502e',-3,.42]]){const q=rnd(71+i*37);g.fillStyle=col;for(let j=0;j<26;j++){const a=q()*7,L=(18+q()*52)*(z<1?.55:1),w=(9+q()*9)*z;for(let v=0;v<1;v+=.12){g.beginPath();g.arc(80+o+Math.cos(a)*L*v,80+o+Math.sin(a)*L*v,w*(1-v*.86),0,7);g.fill()}if(q()<.6){g.beginPath();g.arc(80+o+Math.cos(a)*(L+9+q()*9),80+o+Math.sin(a)*(L+9+q()*9),(1.5+q()*4.5)*z,0,7);g.fill()}}};MUDS.push(k)}G.mud.push({x,y,r,i:Math.random()*3|0,an:rand(0,6),l:rand(1.7,2.6),t:0});if(G.mud.length>14)G.mud.shift();if(!snd('mud',.42,{x,gap:.05}))hiss(.13,.22,420,.8)}
function drawMud(){for(const m of G.mud){const s=m.r*Math.min(1,m.t*14+.3);c.save();c.globalAlpha=cl(m.l*1.7,0,.96);c.translate(m.x,m.y+m.t*m.t*9);c.rotate(m.an);c.drawImage(MUDS[m.i],-s,-s,s*2,s*2);c.restore()}c.globalAlpha=1}
// a coloured edge around the screen
function edge(rgb,a){const q=c.createRadialGradient(200,H/2,H*.26,200,H/2,H*.64);q.addColorStop(0,`rgba(${rgb},0)`);q.addColorStop(1,`rgba(${rgb},${a})`);c.fillStyle=q;c.fillRect(0,0,W,H)}
// the lost enduro rider: k 0 rides, 1 wheelie, 2 jumps
function rider(x,y,k,s,d,z=0,rot=0){spr('mo'+k,x,y,s,d,{t:G.clock*2,move:1,z,rot,flat:rot!==0})}
function mudTrail(x,y,d,s=1,gf){if(Math.random()<.75&&fits())G.parts.push({x:x-d*22*s,y:y-3*s,vx:-d*rand(20,150),vy:rand(-210,-50)*s,l:rand(.45,.9),r:rand(2.4,5.4)*s,col:pickOne(['#4a2f1a','#6b4527','#2c1a0e']),gr:900,fy:gf?null:y+rand(-3,6),gf,bo:.25,wd:gf?1:.8,rot:0,vr:rand(-9,9)});if(Math.random()<.4)dust(x-d*20*s,y,11*s,'#8a6a44')}
function drawParts(e){for(const p of G.parts){const hot=!!(p.txt||p.sp);if(e!=null&&hot!==!!e)continue;c.globalAlpha=cl(p.l*2.4,0,1);if(p.txt){c.font=`900 ${p.s}px Krt,serif`;c.textAlign='center';c.lineWidth=5;c.lineJoin='round';c.strokeStyle='#0d0807';c.strokeText(p.txt,p.x,p.y);c.fillStyle=p.col;c.fillText(p.txt,p.x,p.y)}
  else if(p.sp){const u=p.l/p.L;c.lineCap='round';c.strokeStyle=u>.62?'#fff6d0':u>.3?'#ffc04a':'#ff6a24';c.lineWidth=1+u*1.7;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.036,p.y-p.vy*.036);c.stroke()}
  else if(p.im){const m=chunk(p.im),w=m.width*.5,h=m.height*.5;if(p.fy!=null){c.fillStyle='#0a061044';c.beginPath();c.ellipse(p.x,p.fy+2,w*.36,2.6,0,0,7);c.fill()}c.save();c.translate(p.x,p.y-h*.3);c.rotate(p.rot);c.drawImage(m,-w/2,-h/2,w,h);c.restore()}
  else{c.fillStyle=p.col;if(p.rot){c.save();c.translate(p.x,p.y);c.rotate(p.rot);c.fillRect(-p.r/2,-p.r/2,p.r,p.r);c.restore()}else c.fillRect(p.x-p.r/2,p.y-p.r/2,p.r,p.r)}}c.globalAlpha=1}
function drawToast(){const q=G.toast;if(!q)return;const s=q.big?44:29,a=cl((1.5-q.l)*8,0,1),o=cl(q.l*4,0,1),y=q.big?(HORN.has(G.act)?H*.235:G.act==='enduro'?H*.46:H*.4):G.talk?166:112;c.save();c.globalAlpha=o;c.translate((a-1)*W,y);c.font=`900 ${s}px Krt,serif`;let w=c.measureText(q.t).width,k=Math.min(1,(W-50)/w);w*=k;c.fillStyle='#0d0807e6';c.beginPath();c.moveTo(0,-s*.8);c.lineTo(w+46,-s*.8);c.lineTo(w+30,s*.42);c.lineTo(0,s*.42);c.fill();c.fillStyle='#b01f13';c.fillRect(0,-s*.8,7,s*1.22);c.fillStyle='#efe1bb';c.textAlign='left';c.scale(k,1);c.fillText(q.t,20/k,s*.1);c.restore()}

/* somebody speaks: small portrait, name, one short line */
const WHO={dav:['დავითი','cover',480,690,112],dem:['დემეტრე','prince',228,322,46],ilg:['ილღაზი','foe',452,572,118],kip:['ათრაქა','sprites',76,200,21],mon:['მონასპა','sprites',262,22,21],alan:['ალანი','sprites',264,199,21],frank:['ფრანკი','sprites',441,199,21],moto:['მრბოლელი','sprites3',618,32,34],rid:['მხედარი','sprites',622,238,22]};
function talk(who,t){G.talk={who:WHO[who],t:L(t),l:2.9};tone(who==='ilg'?150:who==='dem'?330:220,.09,'triangle',.07)}
function drawTalk(){const q=G.talk;if(!q)return;const [n,img,x,y,rr]=q.who,a=cl((2.9-q.l)*7,0,1),o=cl(q.l*4,0,1),m=pic(img),Y=G.act==='enduro'?134:84;c.save();c.globalAlpha=o;c.translate((a-1)*W,Y);c.font='800 16.5px Ubr,sans-serif';const w=Math.min(300,Math.max(150,c.measureText(q.t).width+72));c.fillStyle='#0d0807e8';c.beginPath();c.moveTo(0,0);c.lineTo(w+12,0);c.lineTo(w,50);c.lineTo(0,50);c.fill();c.fillStyle='#c39a56';c.fillRect(0,49,w,1.5);
  c.save();c.beginPath();c.arc(31,25,21,0,7);c.fillStyle='#3a2417';c.fill();c.clip();if(m)c.drawImage(m,x-rr,y-rr,rr*2,rr*2,10,4,42,42);c.restore();c.strokeStyle='#c39a56';c.lineWidth=2;c.beginPath();c.arc(31,25,21,0,7);c.stroke();
  c.textAlign='left';c.fillStyle='#e0b264';c.font='800 13px Ubr,sans-serif';c.fillText(up(L(n)),62,18);c.fillStyle='#efe1bb';c.font='800 16.5px Ubr,sans-serif';c.fillText(q.t,62,38,w-68);c.restore()}

/* ================= HUD ================= */
const HEART='<svg viewBox="0 0 9 8" aria-hidden="true"><path fill="F" d="M1 1h2v1h1v1h1V2h1V1h2v1h1v2H8v1H7v1H6v1H5v1H4V7H3V6H2V5H1V4H0V2h1z"/></svg>';
let hudK='';function setHud(hp,max,bar){const k=[hp,max,G.score].join();if(k!==hudK){hudK=k;$('hp').innerHTML=max?Array.from({length:max},(_,i)=>HEART.replace('F',i<hp?'#e8341f':'#ffffff38')).join(''):'';$('hp').setAttribute('aria-label',max?L(`სიცოცხლე ${hp} / ${max}`):'');$('pts').textContent=G.score||''}$('bar').firstChild.style.width=cl(bar,0,1)*100+'%'}
function drawMute(){$('mute').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l6 5V4L7 9z"/>'+(mute?'<path d="M16 8l6 7-1.500 1.300-6-7z"/>':'<path d="M16 8q4 4 0 8l1.500 1.500q6-5.500 0-11z"/>')+'</svg>';$('mute').setAttribute('aria-pressed',mute)}
$('mute').onclick=()=>{mute=!mute;try{localStorage.setItem('didgori-mute',mute?1:0)}catch(e){}wake();drawMute()};drawMute();
$('pause').onclick=()=>pause();
function pause(){if(G.scene!=='play'||!G.run)return;G.run=false;show(`<div class="sheet"><h2>პაუზა</h2>${where[G.act]?.()||G.i>1&&where.s()?'<p class="hey">შენი ადგილი შენახულია.</p>':''}<button class="go" id="a">გაგრძელება</button><button class="txt" id="b">მთავარი გვერდი</button></div>`);$('a').onclick=()=>{clear();G.run=true};$('b').onclick=home}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac?.suspend?.().catch(()=>{})}else if(ac)ac.resume().catch(()=>{})});
const show=h=>{ov.hidden=false;ov.innerHTML=h;tr(ov)},clear=()=>{ov.hidden=true;ov.innerHTML=''};

/* ================= story ================= */
// b: the big word. d: beats. t: text, p: another picture, c + a: two answers (the first is what history says) and the replies,
// do: something the player does with a finger (hold, tap, swipe, rub, spots), l: what to do, fx: what the picture does, ok: text after it
const TALE={
 c1:[{p:'swords',b:'დიდგორი',s:'დღეს',d:[
    {t:'დილის ნისლში რაღაც ჩანს...',do:'rub',fx:'mist',l:'ნისლი გაფანტე',ok:'უზარმაზარი ხმლები! ვინ დატოვა ისინი აქ?'},
    {t:'პასუხი წარსულშია. დრო უკან ბრუნდება...',rew:1080,show:'vortex'}]},
  {p:'burn',b:'1080',s:'ქუთაისი',d:[
    {m:1,t:'სელჯუკებმა ქუთაისი დაწვეს. ხალხი მთაში გარბის.'},
    {m:2,t:'შენ დავითი ხარ. შვიდი წლის ბიჭი.'},
    {m:2,t:'„უფლისწულო, წაგვიყვანე!“',do:'hold',s:1.2,fx:'warm',l:'აიღე ჩირაღდანი',ok:'გზა ბნელია, მაგრამ ხალხი შენს სინათლეს მოჰყვება.'}]}],
 c1b:[{p:'cave',b:'ზამთარი',s:'მთები',d:[
    {m:1,t:'მთაში ცივა და საჭმელი არ არის. ბევრი ვერ გადარჩა.'},
    {m:2,t:'ცეცხლი ქრება.',do:'hold',s:1.8,fx:'warm',l:'შეუბერე ცეცხლს',ok:'ხალხი გათბა. ეს ღამე არასოდეს დაგავიწყდება.'}]},
  {p:'yard',b:'გიორგი',s:'აღმზრდელი',d:[
    {m:1,t:'გიორგი ჭყონდიდელი შენი აღმზრდელია. მთელი ცხოვრება შენს გვერდით იქნება.'},
    {m:2,t:'„ხალხს სუსტი მეფე ვერ დაიცავს. დავიწყოთ!“'}]}],
 c1c:[{p:'monk',b:'წიგნი',d:[
    {m:2,t:'„ხმალი ხელს უნდა. თავს კი წიგნი.“'},
    {m:1,t:'დავითი ერთ წიგნს წელიწადში 24-ჯერ წაიკითხავს. ყოველ ჯერზე ბოლოში ნიშანს დასვამს.'},
    {m:1,t:'ომშიც წიგნები მიჰქონდა. ჯორებით და აქლემებით!'}]}],
 c1d:[{p:'eq',b:'1088',s:'16 აპრილი, აღდგომა',d:[
    {m:1,t:'მიწა იძრა! თმოგვის ციხე ინგრევა.',do:'hold',s:2,fx:'quake',l:'მაგრად დადექი',ok:'ჯერ ომი, ახლა მიწისძვრა. ქვეყანა დაიღალა.'}]},
  {p:'crown',b:'16',s:'საქართველო, 1089',d:[
    {m:1,t:'წლის ხარ. მამა, გიორგი მეორე, ტახტს გითმობს.'},
    {t:'ტაძარში სიჩუმეა. გვირგვინი მძიმეა.',do:'hold',s:1.3,fx:'crown',l:'დაიდგი გვირგვინი',ok:'ახლა შენ მეფე ხარ.'}]}],
 c2:[{p:'kut',b:'მეფე',s:'1089',d:[
    {m:1,t:'მეფე ხარ, მაგრამ სოფლები ცარიელია. ხალხი ისევ მთაშია.'},
    {m:1,t:'დიდი ჯარი არ გაქვს. პატარა რაზმი გყავს, სამაგიეროდ ერთგული.'},
    {t:'როგორ დაარტყამ ძლიერ მტერს?',c:['მოულოდნელად და სწრაფად','დიდ ომს გამოვუცხადებ'],a:['სწორია! დავითი მოულოდნელად ესხმოდა თავს და ქრებოდა.','ჯერ ადრეა. დავითი პატარა რაზმით მოულოდნელად ესხმოდა თავს.']}]}],
 c2b:[{p:'vil',b:'სახლში',d:[
    {m:1,t:'მტერმა უკან დაიხია. ხალხი მთიდან ბარში ჩამოვიდა.'},
    {t:'ბუხრებიდან ისევ კვამლი ამოდის.'}]},
  {p:'cas',b:'ღალატი',s:'კლდეკარი',d:[
    {m:1,t:'მაგრამ მტერი მარტო გარეთ არ არის. დიდებულებიც ღალატობენ.'}]}],
 c2c:[{p:'trib',b:'ხარკი',s:'1099',d:[
    {t:'ათი წელი ძალას აგროვებდი. დღეს ისინი ისევ ოქროს ითხოვენ.'},
    {t:'ეზოში ყველა გაჩუმდა. შენს პასუხს ელოდებიან.',c:['არ მივცემ','მივცემ'],a:['სწორედ ასე ქნა დავითმა!','სინამდვილეში დავითმა უარი თქვა.']},
    {t:'ზანდუკი ცარიელი დარჩება.',do:'swipe',dir:'down',fx:'lid',l:'დახურე ზანდუკი',ok:'ხარკი აღარ იქნება. ამას ომი მოჰყვება.'}]},
  {p:'ert',b:'1104',s:'ერწუხი',d:[
    {m:1,t:'განძის ათაბაგი დიდი ჯარით მოვიდა. მტერი ყველა მხარესაა.'},
    {m:1,t:'სხვა მეფეები ჯარის უკან დგანან. შენ პირველი შედიხარ.'}]}],
 c2d:[{p:'win',b:'ოთხი',s:'ცხენი',d:[
    {m:1,t:'სამი ცხენი მოგიკლეს. ბრძოლა მეოთხეზე დაასრულე.'},
    {m:1,t:'სარტყელი შეიხსენი და სისხლი დაიღვარა. ყველა შეშინდა: მეფე დაჭრილია!',c:['სისხლი მტრისაა','დავიჭერი'],a:['სწორია! სისხლი მტრის იყო. მეფე მთელია.','არა, მეფე მთელი იყო. სისხლი მტრის აღმოჩნდა.']}]},
  {p:'pass',b:'40 000',s:'დარიალი, 1118',d:[
    {t:'ჯარი გჭირდება. მთებს იქით ყივჩაღები არიან, შენი ცოლის ხალხი.',do:'rub',fx:'snow',l:'თოვლი თითით გაწმინდე',ok:'40 000 ოჯახი გადმოდის! თითო ოჯახი თითო მეომარს გაძლევს.'}]},
  {p:'march',b:'5 000',s:'მონასპა',d:[
    {m:1,t:'რჩეული მხედრები მარტო მეფეს ემორჩილებიან. ამ რაზმს მონასპა ჰქვია.'},
    {t:'ხალხი დაბრუნდა. ჯარი მზად არის. ახლა დიდი ბრძოლა მოდის.'}]}],
 c3:[{p:'camp',b:'1121',s:'ზაფხული',d:[
    {t:'სულთანმა ლაშქარი გამოგზავნა. სათავეში ილღაზია, ვინც ჯვაროსნები დაამარცხა.'},
    {t:'საღამოს მათ ბანაკს უთვალთვალებ.',do:'spots',l:'იპოვე 5 ცეცხლი',at:[[122,290],[312,328],[302,252],[400,268],[496,314]],ok:'ხუთი კი არა, ცეცხლებს ბოლო არ უჩანს...'}]}],
 c3d:[{p:'swords',b:'დიდგორი',s:'დღეს',d:[
    {t:'დილის ნისლში რაღაც ჩანს...',do:'rub',fx:'mist',l:'ნისლი გაფანტე',ok:'უზარმაზარი ხმლები! ვინ დატოვა ისინი აქ?'},
    {t:'პასუხი წარსულშია. დრო უკან ბრუნდება...',rew:1121,show:'vortex'}]},
  {p:'camp',b:'1121',s:'ზაფხული',d:[
    {t:'შენ მეფე დავითი ხარ. სულთანმა ლაშქარი გამოგზავნა. სათავეში ილღაზია, ვინც ჯვაროსნები დაამარცხა.'},
    {t:'საღამოს მათ ბანაკს უთვალთვალებ.',do:'spots',l:'იპოვე 5 ცეცხლი',at:[[122,290],[312,328],[302,252],[400,268],[496,314]],ok:'ხუთი კი არა, ცეცხლებს ბოლო არ უჩანს...'}]}],
 eve:[{p:'council',b:'საბჭო',s:'1121 წლის აგვისტო',d:[
    {t:'ცეცხლთან ყველა შეიკრიბა: შენი ვაჟი, ყივჩაღები, ფრანკები.'},
    {t:'„მეფეო, სად დავხვდეთ?“',c:['ტყიან მთებში','ღია ველზე'],a:['სწორია! ვიწროში დიდი ჯარი ვერ იშლება.','დავითმა ტყიანი მთები აირჩია: ვიწროში დიდი ჯარი ვერ იშლება.']}]},
  {p:'march',b:'ჩუმად',s:'ნიჩბისის ხეობა, 11 აგვისტო',d:[
    {t:'უკან გზა ტოტებით ჩაკეტე. ახლა ან გაიმარჯვებ, ან აქ დარჩები.'},
    {m:1,t:'მეფის მზვერავებს მსტოვრები ერქვათ. ამაღამ შენც მსტოვარი ხარ.'},
    {t:'ჩუ! მტრის მზვერავი ახლოსაა.',do:'hold',s:2.6,fx:'breath',l:'სუნთქვა შეიკავე',ok:'გაიარა. ვერავინ დაგინახა.'}]}],
 r200:[{p:'riders',b:'200',s:'12 აგვისტო, დილა',d:[
    {m:1,t:'მხედარი შენი ბანაკიდან გარბის. მტერს ასე ეგონება.',do:'swipe',dir:'up',fx:'flag',l:'ასწიე თეთრი დროშა',ok:'მტერი მათ უშვებს. ხრიკი დაიწყო!'}]}],
 mid:[{p:'chaos',b:'ქაოსი',d:[
    {t:'მათი მეთაურები დაჭრილები არიან. ბრძანებას აღარავინ იძლევა.'},
    {t:'შენი ლაშქარი ნიშანს ელოდება. დადექი დოლთან!'}]}],
 prince:[{p:'prince',b:'დემეტრე',d:[
    {t:'შენი ვაჟი მთის უკან იმალება. ხმაური ესმის, მაგრამ ჯერ ვერ მოდის.'},
    {t:'როდის მისცემ ნიშანს?',c:['როცა ღრმად შემოვლენ','ახლავე'],a:['სწორია! მაშინ გვერდიდან დარტყმა უფრო ძლიერია.','მოიცადე. როცა ღრმად შემოვლენ, დარტყმა უფრო ძლიერია.']}]}],
 vic:[{p:'chase',b:'3 საათი',d:[
    {t:'მეტი არ დასჭირდა. ილღაზი თავში დაჭრილი გარბის.'},
    {t:'მზე ჩადის. ხელი დაგეღალა.',do:'swipe',dir:'down',fx:'sword',l:'ხმალი ჩააგე',ok:'დიდგორის ველი შენია.'}]}],
 c4:[{p:'tbil',b:'1122',s:'თებერვალი',d:[
    {t:'თოვს. თბილისი თითქმის 400 წელია სხვის ხელშია.'},
    {t:'კედლებზე მათი დროშები დგას. ქვის სატყორცნი მოიტანე!'}]}],
 gate:[{p:'tbil',b:'თბილისი',s:'1122',d:[
    {t:'კედელი დაეცა. კარიბჭესთან დგახარ.',do:'tap',n:7,fx:'gate',l:'შეაღე კარიბჭე',ok:'ქალაქი აღებულია! ახლა დედაქალაქი აქ იქნება.'},
    {t:'მოგვიანებით მუსლიმებსა და ებრაელებს გადასახადი შეუმცირე.'}]},
  {p:'monk',b:'გელათი',s:'ქუთაისთან',d:[
    {t:'ომი დამთავრდა. ახლა აშენების დროა.'},
    {t:'ამ ტაძრის შენება 1106 წელს დაიწყე. ოსტატები გელოდებიან!'}]}],
 epi:[{p:'gel',b:'გელათი',d:[
    {t:'აქ აკადემიაც გახსენი. ასწავლიდნენ გეომეტრიას, მუსიკასა და ასტრონომიას.'},
    {t:'დავითი 1125 წელს გარდაიცვალა. აქ განისვენებს.'},
    {t:'დიდი ტაძარი მისმა ვაჟმა, დემეტრემ, 1130 წელს დაასრულა.'}]},
  {p:'monk',b:'მატიანე',d:[
    {t:'მემატიანე ფიქრობს: „რკინის ცხენზეც დავწერო?“ არა, მაინც არავინ დაიჯერებს.'},
    {t:'სანთელი ინთება. მემატიანე შენს დღეს იწერს.',do:'rub',fx:'ink',l:'გადაუსვი თითი და წაიკითხე',ok:'„ძლევაჲ საკვირველი“. ანუ საოცარი გამარჯვება.'}]},
  {p:'dusk',b:'დღეს',s:'დიდგორის ველი',d:[
    {t:'ახლა იცი, რატომ დგას აქ ეს ხმლები.'},
    {t:'ქარი ჩადგა. ველზე სიჩუმეა.',do:'hold',s:2.2,fx:'hoof',l:'მოუსმინე ველს',ok:'თითქოს ისევ ისმის ცხენების ხმა...'},
    {t:'მოიცა... ეს რა ხმაა?',show:'moto'},
    {t:'ენდუროს მრბოლელიც სახლში დაბრუნდა!'}]}]};
function fit(e,max){e.style.fontSize=max+'px';const w=e.scrollWidth,b=e.parentElement.clientWidth-parseFloat(getComputedStyle(e.parentElement).paddingLeft)*2;if(w>b)e.style.fontSize=max*b/w+'px'}
const ICON={hold:'<path d="M12 3a5 5 0 0 1 5 5v5M7 13V8a5 5 0 0 1 5-5M12 8v13M7 17l2 4M17 17l-2 4"/>',tap:'<path d="M12 2v6M4 5l4 5M20 5l-4 5M6 14h12v6H6z"/>',up:'<path d="M12 21V4M5 11l7-7 7 7"/>',down:'<path d="M12 3v17M5 13l7 7 7-7"/>',rub:'<path d="M3 8c4-6 6 6 9 0s6 6 9 0M3 17c4-6 6 6 9 0s6 6 9 0"/>'};
const SRC=['','მატიანე წერს','ასე წარმოვიდგენთ'];
let A=null; // the action the player is doing right now
function story(k){const P=TALE[k];let i=0,b=0,ready=false,armed=false,tm=0;hud.hidden=hornB.hidden=true;G.run=false;G.parts=[];G.talk=G.toast=null;
  const line=t=>{const e=$('ln');e.innerHTML=L(t).split(' ').map((w,n)=>`<span style="animation-delay:${n*45}ms">${w}</span>`).join(' ');place()},
   place=()=>{const e=ov.querySelector('.big');if(e)G.ty=(e.getBoundingClientRect().top-app.getBoundingClientRect().top)/sc},
   open=()=>{const p=P[i];b=0;G.ty=G.tv=H*.55;show(`<div id="story"><div id="seg">${P.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div><button id="skip">გამოტოვება</button><span class="big">${p.b}</span><em id="sr" class="src"></em><p id="ln" aria-live="polite"></p><div id="act"></div><small id="nx">${p.s||''}<b>შეეხე ეკრანს</b></small></div>`);G.scene='story';G.pic=p.p;G.pt=0;fit(ov.querySelector('.big'),innerHeight<620?64:92);
     const s=$('story');s.onclick=()=>{if(ready&&armed)go()};$('skip').onclick=e=>{e.stopPropagation();quit();next()};s.onpointerdown=e=>{armed=ready;wake();press(e)};s.onpointermove=move;s.onpointerup=s.onpointercancel=()=>{if(A)A.on=false};s.onkeydown=e=>{if(A&&!A.done&&(e.key==='Enter'||e.key===' ')&&e.target.id!=='skip'){e.preventDefault();if(A.type==='hold')A.on=true;else if(!e.repeat)A.type==='tap'?hit():finish()}else if(e.key==='Enter'||e.key===' ')armed=ready};s.onkeyup=()=>{if(A)A.on=false};beat()},
   set=()=>{ready=false;clearTimeout(tm);tm=setTimeout(()=>{ready=true;const n=$('nx');if(n)n.classList.add('on')},380)},
   quit=()=>{clearTimeout(tm);A=null;G.show=null},
   beat=()=>{const p=P[i],q=p.d[b],z=$('act');A=null;ready=false;clearTimeout(tm);$('nx').classList.remove('on');z.innerHTML='';ov.querySelector('.big').classList.toggle('sm',!!(q.do||q.c||b));if(q.p&&q.p!==G.pic){G.pic=q.p;G.pt=0;G.flash=0;G.punch=.6}
     if(q.c){const o=[0,1].sort(()=>Math.random()-.5);z.className='two';z.innerHTML=o.map(j=>`<button class="opt" data-j="${j}">${q.c[j]}</button>`).join('');tr(z);z.querySelectorAll('.opt').forEach(x=>x.onclick=e=>{e.stopPropagation();const ok=x.dataset.j==='0';if(ok){G.bon++;good()}else drum();G.punch=1;z.innerHTML='';line(q.a[ok?0:1]);set()})}
     else if(q.do){z.className='orb';z.innerHTML=`<button aria-label="${q.l}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[q.do==='swipe'?q.dir:q.do]||''}</svg><b></b></button><strong>${q.l}</strong>`;tr(z);A={type:q.do,q,n:q.n||1,k:0,p:0,v:0,on:false,t:0,got:new Set(),w:[],end:()=>{z.innerHTML='';z.className='';if(q.ok)line(q.ok);good();set()}};z.firstChild.className=q.do+' '+(q.dir||'');tm=setTimeout(()=>{if(A&&!A.done&&$('nx')){$('nx').classList.add('on','help');$('nx').querySelector('b').onclick=e=>{e.stopPropagation();finish()}}},11000)}
     else{z.className='';set()}
     {const e=$('sr');e.textContent=q.m?L(SRC[q.m]):'';e.hidden=!q.m}line(q.t);G.show=q.show?{k:q.show,t:0}:null;if(q.rew)back(q.rew)},
   back=y=>{ready=false;clearTimeout(tm);const e=ov.querySelector('.big'),a=new Date().getFullYear(),t0=performance.now(),T=calm?1:2100;let o=a;e.classList.remove('sm');if($('nx').firstChild.nodeType===3)$('nx').firstChild.data=' ';const f=()=>{if(!e.isConnected)return;const u=cl((performance.now()-t0)/T,0,1),v=Math.round(a-(a-y)*(u<.5?2*u*u:1-2*(1-u)*(1-u)));e.textContent=v;fit(e,innerHeight<620?64:92);G.punch=u<1?.5+u*.8:1;if(Math.floor(o/45)!==Math.floor(v/45))tone(300+u*500,.05,'square',.025);o=v;place();if(u<1)requestAnimationFrame(f);else{G.flash=.1;G.shake=.3;drum(.6);set()}};requestAnimationFrame(f)},
   go=()=>{ready=false;drum(.2);$('nx').classList.remove('help');if(++b<P[i].d.length)return beat();if(++i<P.length)return open();quit();next()};
  open()}
const finish=()=>{if(!A||A.done)return;A.done=1;A.p=1;A.k=A.n;G.punch=1;const f=A.q.fx;
  if(f==='lid'){G.shake=.4;if(!snd('chest',.9)){thud();drum(.5)}puff(200,H*.5,30,'#c9b78e',150)}if(f==='sword'&&!snd('sheath',.8)){hiss(.35,.14,3200,2);tone(700,.3,'triangle',.05,250)}if(f==='flag')swoosh();if(f==='warm'){snd('fire',.8);for(let i=0;i<24;i++)puff(200+rand(-60,60),H*.5,1,'#ffb14a',150)}if(f==='quake'){thud(200,.9);blast();G.shake=.5}if(f==='crown'){horn();G.flash=0;for(let i=0;i<40;i++)puff(200+rand(-60,60),H*.26,1,'#ffd76a',150)}if(f==='drum'){horn();cheer(.9);G.shake=.5}if(f==='gate'){G.shake=.4;horn();if(!snd('gate',1))thud()}A.end()};
const hit=()=>{if(!A||A.done)return;A.k++;A.p=A.k/A.n;G.punch=.35;G.shake=.14;if(A.q.fx==='gate'){thud();tone(90,.3,'sawtooth',.05,60);puff(200+rand(-30,30),H*rand(.15,.45),8,'#d9e2ea',90)}else{drum(.55);A.w.push(0)}if(A.k>=A.n)finish()};
function press(e){if(!A||A.done||e.target.id==='skip')return;const p=pos(e);A.x0=p.x;A.y0=p.y;A.x=p.x;A.y=p.y;A.on=true;if(A.type==='tap')hit();if(A.type==='rub')rub(p);
  if(A.type==='spots'){let f=-1;A.q.at.forEach((a,i)=>{const [x,y]=spotAt(G.pic,H*.68,G.pt,...a);if(!A.got.has(i)&&Math.hypot(x-p.x,y-p.y)<34)f=f<0?i:f});if(f>=0){A.got.add(f);A.p=A.got.size/A.q.at.length;tone(440+A.got.size*90,.16,'triangle',.12);puff(p.x,p.y,14,'#ffb14a',90);if(A.p>=1)finish()}}}
function move(e){if(!A||A.done||!A.on)return;const p=pos(e);if(A.type==='rub')rub(p);if(A.type==='swipe'){const d=(p.y-A.y0)*(A.q.dir==='up'?-1:1);A.p=cl(d/(H*.13),0,1);if(A.p>=1)finish()}A.x=p.x;A.y=p.y}
// a layer over the picture (snow or darkness) that a finger wipes away
function layer(){const k=document.createElement('canvas'),h=H*.68;k.width=W;k.height=h;const g=k.getContext('2d');if(A.q.fx==='snow'){const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#dfe9f1');q.addColorStop(1,'#a9bfd0');g.fillStyle=q;g.fillRect(0,0,W,h);for(let i=0;i<900;i++){g.fillStyle=i%3?'#ffffffb0':'#8fa9bd60';g.fillRect(Math.random()*W,Math.random()*h,2+Math.random()*4,2+Math.random()*3)}}else if(A.q.fx==='mist'){const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#f3dcaa');q.addColorStop(.5,'#f7e8c8');q.addColorStop(1,'#d8c096');g.fillStyle=q;g.fillRect(0,0,W,h);for(let i=0;i<40;i++){const x=Math.random()*W,y=Math.random()*h,w=60+Math.random()*90,z=g.createRadialGradient(x,y,2,x,y,w);z.addColorStop(0,i%2?'#ffffff30':'#c9a96a24');z.addColorStop(1,'#ffffff00');g.fillStyle=z;g.fillRect(x-w,y-w,w*2,w*2)}}else{g.fillStyle='#0b0605f2';g.fillRect(0,0,W,h)}return k}
function rub(p){if(!A.lay)return;const g=A.lay.getContext('2d'),x0=A.x??p.x,y0=A.y??p.y,n=Math.ceil(Math.hypot(p.x-x0,p.y-y0)/9)+1;g.globalCompositeOperation='destination-out';for(let i=0;i<=n;i++){const x=x0+(p.x-x0)*i/n,y=y0+(p.y-y0)*i/n,q=g.createRadialGradient(x,y,12,x,y,44);q.addColorStop(0,'#000');q.addColorStop(1,'#0000');g.fillStyle=q;g.fillRect(x-44,y-44,88,88);for(const [a,b] of[[0,0],[24,0],[-24,0],[0,24],[0,-24]]){const X=(x+a)/40|0,Y=(y+b)/40|0;if(X>=0&&X<10&&Y>=0&&Y<A.rows)A.got.add(X+Y*10)}}
  if(Math.random()<.5){puff(p.x,p.y,2,A.q.fx==='snow'?'#ffffff':A.q.fx==='mist'?'#fff3d6':'#ffcf6b',80);if(Math.random()<.3)hiss(.08,.05,A.q.fx==='snow'?2400:900)}A.p=Math.min(1,A.got.size/(A.rows*10*.5));if(A.p>=1)finish()}
function actUp(d){A.t+=d;const y=cl((G.ty||H*.5)-10,120,H*.66);if(A.type==='rub'&&!A.lay){A.lay=layer();A.rows=Math.max(3,Math.floor(y/40))}if(A.type==='hold'&&!A.done){const o=A.p;A.p=cl(A.p+(A.on?d/A.q.s:-d*1.4),0,1);if(A.on&&Math.floor(o*7)!==Math.floor(A.p*7))A.q.fx==='hoof'?0:A.q.fx==='breath'?drum(.3):tone(262+A.p*262,.2,'triangle',.07);if(A.p>=1)finish()}
  A.v+=(A.p-A.v)*Math.min(1,d*7);A.w=A.w.map(w=>w+d).filter(w=>w<.7);if(A.done){const o=A.f||0;A.f=o+d;}if(A.q.fx==='hoof'){const v=A.done?cl(1-A.f/6,.15,1):A.p,o=Math.floor((A.t-d)*8);if(v>.03&&!SND.gallop&&o!==Math.floor(A.t*8)&&o%3<2)drum(.03+.17*v)}const e=ov.querySelector('#act button');if(e){e.style.setProperty('--p',A.p*100);if(A.type==='spots')e.lastChild.textContent=A.got.size+'/'+A.q.at.length}}
function drawAct(h){const f=A.q.fx,t=G.clock;
  if(f==='crown'){const r=70+A.v*170;glow(200,h*.34,r,'#ffcf5c'+(A.done?'cc':'88'));if(A.on&&!A.done&&Math.random()<.5)puff(200+rand(-70,70),h*.6,1,'#ffd76a',60)}
  if(f==='warm'){glow(200,h*.9,90+A.v*260,'#ff9a3c'+(A.done?'cc':'88'));if(!calm&&Math.random()<.2+A.v*.7)puff(200+rand(-60,60),h*.86,1,'#ffb14a',90)}
  if(f==='quake'&&!A.done){G.shake=Math.max(G.shake,.12+.3*A.v);if(Math.random()<.5)puff(rand(20,380),rand(0,h*.5),2,'#b9a88a',60);if(Math.random()<.05)thud(200,.5)}
  if(f==='hoof'&&A.v>.01)for(let i=0;i<8;i++){const x=((i*70+t*95)%(W+170))-80,y=h*(.72+(i%3)*.075);spr(i===3?'hero':'gc',x,y,1.05+(i%3)*.18,1,{t:t+i*.7,move:1,flat:1,a:A.v*.55});if(Math.random()<.05)puff(x-20,y,1,'#f3d9a0',20)}
  if(f==='breath'){const a=A.done?cl(1-A.f*2,0,1):1,q=c.createRadialGradient(200,h*.55,h*(.62-.42*A.v),200,h*.55,h*(.95-.4*A.v));q.addColorStop(0,'#0000');q.addColorStop(1,'#05030af5');c.globalAlpha=a;c.fillStyle=q;c.fillRect(0,0,W,h);c.globalAlpha=1}
  for(const w of A.w){c.strokeStyle=`rgba(255,215,120,${(.7-w)})`;c.lineWidth=6*(1-w);c.beginPath();c.arc(200,h*.55,30+w*340,0,7);c.stroke()}
  if(f==='gate'){const o=A.v,w=W/2*(1-o*.92);if(w>4&&!(A.done&&A.f>1.2)){c.globalAlpha=A.done?cl(1.4-A.f*1.2,0,1):1;for(const s of[0,1]){c.save();if(s){c.translate(W,0);c.scale(-1,1)}c.scale(w/(W/2),1);c.fillStyle='#4a2d1a';c.fillRect(0,0,W/2,h);for(let i=0;i<5;i++){c.fillStyle=i%2?'#5b3920':'#523219';c.fillRect(i*40+1,0,38,h);c.fillStyle='#00000040';c.fillRect(i*40+36,0,4,h)}for(const y of[.14,.45,.76]){c.fillStyle='#1d1612';c.fillRect(0,h*y,W/2,20);c.fillStyle='#8a7a62';for(let i=0;i<6;i++){c.beginPath();c.arc(16+i*34,h*y+10,4.5,0,7);c.fill()}}c.strokeStyle='#b4935a';c.lineWidth=6;c.beginPath();c.arc(W/2-24,h*.36,15,0,7);c.stroke();c.fillStyle=`rgba(0,0,0,${o*.45})`;c.fillRect(0,0,W/2,h);c.restore()}const q=c.createLinearGradient(200-30-o*150,0,200+30+o*150,0);q.addColorStop(0,'#dfeaf200');q.addColorStop(.5,'#eef6fb'+(A.done?'00':'66'));q.addColorStop(1,'#dfeaf200');c.fillStyle=q;c.fillRect(0,0,W,h);c.globalAlpha=1}}
  if(f==='flag'&&!(A.done&&A.f>1.6)){c.globalAlpha=A.done?cl(2.6-A.f*1.6,0,1):1;const y=h*(1.02-.86*A.v),x=296;c.strokeStyle='#3a2314';c.lineWidth=7;c.lineCap='round';c.beginPath();c.moveTo(x,h+20);c.lineTo(x,y);c.stroke();c.strokeStyle='#7a5231';c.lineWidth=3;c.beginPath();c.moveTo(x-1,h+20);c.lineTo(x-1,y);c.stroke();c.beginPath();c.moveTo(x,y+4);const L=190,F=92;for(let i=0;i<=12;i++){const u=i/12;c.lineTo(x-u*L,y+4+Math.sin(t*4-u*6)*11*u+u*10)}for(let i=12;i>=0;i--){const u=i/12;c.lineTo(x-u*L+(i===12?0:0),y+4+F-u*14+Math.sin(t*4-u*6)*11*u+u*10)}c.closePath();const q=c.createLinearGradient(x-L,0,x,0);for(let i=0;i<=16;i++){const v=226+Math.sin(t*4-(1-i/16)*6+.8)*16|0;q.addColorStop(i/16,`rgb(${v+4},${v-2},${v-20})`)};c.fillStyle=q;c.fill();c.strokeStyle='#0d080790';c.lineWidth=2;c.stroke();c.globalAlpha=1}
  if(f==='ink'){const a=A.done?1:.95;c.save();c.globalAlpha=a;c.textAlign='center';c.lineJoin='round';['ძლევაჲ','საკვირველი'].forEach((w,i)=>{let z=54;c.font=`900 ${z}px Krt,serif`;const m=c.measureText(up(w)).width;if(m>340){z*=340/m;c.font=`900 ${z}px Krt,serif`}c.lineWidth=10;c.strokeStyle='#0d0807d0';c.strokeText(up(w),200,h*(.19+i*.115));c.fillStyle='#ffd76a';c.fillText(up(w),200,h*(.19+i*.115))});c.restore()}
  if(A.lay){c.globalAlpha=A.done?cl(1-A.f*1.6,0,1):1;if(c.globalAlpha>0)c.drawImage(A.lay,0,0,W,h);c.globalAlpha=1}
  if(A.type==='spots')A.q.at.forEach((a,i)=>{const [x,y]=spotAt(G.pic,h,G.pt,...a),g=A.got.has(i);if(g){glow(x,y,46,'#ff9a3ccc');c.strokeStyle='#ffd76a';c.lineWidth=3;c.beginPath();c.arc(x,y,19,0,7);c.stroke()}else if(A.t>3.5){const u=(t*.8+i*.2)%1;c.strokeStyle=`rgba(255,235,180,${.8*(1-u)})`;c.lineWidth=2;c.beginPath();c.arc(x,y,8+u*20,0,7);c.stroke()}})}

function drawShow(h){const q=G.show,t=q.t;if(q.k==='vortex'){const u=cl((t-.25)/2,0,1);if(t<.25||u>=1||calm)return;const a=t*5.5,r=(1-u)*185,x=200+Math.cos(a)*r,y=h*.42+Math.sin(a)*r*.75;glow(200,h*.42,60+u*90,'#ffcf5c99');rider(x,y+30*(1-u),2,.25+2.1*(1-u),1,0,t*8);G.eng=.8*(1-u*.6);G.engf=120+u*260;if(!q.said){q.said=1;say(130,h*.3,'აააა!','#ffe08a',30)}return}
  const T=3.1,u=t/T;if(u>1)return;const x=-90+u*(W+180),y=Math.min(h*.93,(G.tv||h)-62),air=cl((x-120)/170,0,1),z=Math.sin(air*Math.PI)*74;rider(x,y,z>3?2:1,2.15,1,z,0);if(z<2)mudTrail(x,y,1,2);G.eng=1-Math.abs(x-200)/340;G.engf=150+70*Math.sin(t*9)+(z>3?110:0);if(!q.sp&&x>250){q.sp=1;for(let i=0;i<4;i++)splat(rand(40,360),rand(90,h*.8),rand(34,66));G.shake=.2;say(250,y-150,'კარგად!','#ffe08a',26)}}

/* ================= input ================= */
const keys={},ptr={on:false,x:0,y:0};const pos=e=>{const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/sc,y:(e.clientY-r.top)/sc}};
cv.onpointerdown=e=>{wake();if(!G.run)return;const p=pos(e);Object.assign(ptr,p,{on:true});try{cv.setPointerCapture(e.pointerId)}catch(x){}ACT[G.act].tap?.(p)};
cv.onpointermove=e=>{const p=pos(e);if(G.run)ACT[G.act].drag?.(p,p.x-ptr.x,p.y-ptr.y,e.pointerType==='mouse');ptr.x=p.x;ptr.y=p.y};
cv.onpointerup=cv.onpointercancel=()=>{ptr.on=false};
addEventListener('keydown',e=>{keys[e.key]=1;if(e.key==='Escape')return pause();if(ov.querySelector('#hist'))return;if(!G.run){if((e.key==='Enter'||e.key===' ')&&document.activeElement===document.body){const b=$('story')||$('splash');if(b){e.preventDefault();b.click()}}return}if(e.key.startsWith('Arrow'))e.preventDefault();if(!e.repeat)ACT[G.act].key?.(e.key);if(e.key===' '&&!e.repeat){e.preventDefault();ACT[G.act].space?.()}});
addEventListener('keyup',e=>{keys[e.key]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;ptr.on=false});
const axis=()=>[(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0)];

/* ================= acts ================= */
const ACT={};
function field(tint){const m=pic('fieldA');c.fillStyle='#7d7431';c.fillRect(0,0,W,H);if(m)cover(m,0,0,W,H);if(tint){c.globalCompositeOperation='multiply';c.fillStyle=tint;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over'}}
function glow(x,y,r,col){const q=c.createRadialGradient(x,y,2,x,y,r);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');c.globalCompositeOperation='lighter';c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2);c.globalCompositeOperation='source-over'}

/* --- I: gather the army --- */
const TR=[{n:'ქართველი',v:5000,s:'gc'},{n:'ყივჩაღი',v:5000,s:'kip'},{n:'ალანი',v:500,s:'alan'},{n:'ფრანკი',v:200,s:'frank'}];
const LINES={camp:[[2.6,'rid','ახლა გარღვევა! ყველა ჩემთან!'],[13,'rid','ბანაკი აირია! არ გაჩერდე!']],ride:[[3.4,'mon','მეფეო, შენს უკან ვართ!'],[16.4,'kip','ისრები არ დაზოგოთ!'],[29.6,'dem','მამა, ჯერ ვიცდი...'],[36.2,'moto','უკაცრავად, თბილისი საით არის?'],[39.6,'dav','პირდაპირ! მერე მარჯვნივ!'],[45,'dav','წინ! უკან გზა არ არის!'],[60,'mon','ხაზი იშლება!']],boss:[[2.4,'ilg','აქამდე როგორ მოხვედი?']]};
const FIRST=[['mon','მეფეო, მოვედით!'],['kip','სტეპის ისრები შენია!'],['alan','მთები გადმოვიარეთ!'],['frank','ხმალი მზად არის!']];
// what people say when the lost rider appears
const MOTO=[['mon','ეს ვინ არის?! არ შეეხო!'],['kip','რკინის ცხენი! მეც მინდა!'],['moto','უკაცრავად, რომელი წელია?'],['frank','ეს ცხენი რატომ ღრიალებს?'],['moto','ბენზინი ხომ არ გაქვთ?'],['alan','ცხენები გადამირია!']];
const slot=i=>[42+(i%7)*52+(i>6?26:0),H*(i>6?.975:.89)];
ACT.gather={cap:'1',n:'ლაშქარი',hint:'შეეხე მხედრებს, სანამ გაივლიან',
 init(){G.men=0;G.got=[];G.fly=[];G.run4=[];G.nx=.2;G.row=0;G.q4=[0,1,0,0,2,1,0,0,3,0,1,0,0];G.moto=null;G.mn=0;G.mt=3.4},
 up(d){music(d,.15,false);G.nx-=d;if(G.nx<=0&&G.q4.length&&G.run4.length<5){const k=G.q4.shift(),dir=G.row%2?-1:1;G.run4.push({k,d:dir,x:dir>0?-40:W+40,f:Math.max(200/H,.2+(G.row*.19)%.5)});G.row++;G.nx=[.95,.7,.5][G.lv]}
  G.run4=G.run4.filter(a=>{a.x+=a.d*[82,115,150][G.lv]*d;if(Math.random()<d*12)dust(a.x-a.d*24,a.f*H,11);if(a.x<-60||a.x>W+60){G.q4.push(a.k);return false}return true});
  G.fly=G.fly.filter(f=>(f.t+=d*2.1)<1);
  if(!G.moto&&G.got.length<13&&(G.mt-=d)<0){const v=[185,230,285][G.lv],q=G.mn%2?-1:1;talk(...MOTO[G.mn%MOTO.length]);G.moto={d:q,v,x:q>0?-60-v*1.1:W+60+v*1.1,f:cl(G.run4.length?pickOne(G.run4).f:.4,216/H,.66),k:G.mn%3,z:0,t:0,hi:new Set()};G.mn++}
  const m=G.moto;if(m){m.t+=d;m.x+=m.d*m.v*d;const u=m.d>0?m.x/W:1-m.x/W,j=m.k===2?cl((u-.25)/.45,0,1):0;m.z=Math.sin(j*Math.PI)*58;G.eng=cl(1.15-Math.abs(m.x-200)/430,0,1);G.engf=140+60*Math.sin(m.t*9)+(m.z>3?120:0);if(m.x>-60&&m.x<W+60&&m.z<2)mudTrail(m.x,m.f*H,m.d,1.2);
   if(!m.sp&&u>.55){m.sp=1;for(let i=0;i<3;i++)splat(rand(30,370),rand(110,H*.7),rand(24,54))}
   for(const a of G.run4)if(!m.hi.has(a)&&Math.hypot(a.x-m.x,(a.f*H-m.f*H)*1.2)<74){m.hi.add(a);say(a.x,a.f*H-52,'?!','#fff',28)}
   if(u>1.25)G.moto=null,G.mt=[4.6,3.6,2.8][G.lv]}
  setHud(0,0,G.got.length/13);if(G.got.length===13){if(G.t<[30,22,18][G.lv])G.bon++;toast('ლაშქარი მზადაა!',1);horn();cheer();ring(200,H*.8,330,'#ffd76a',.9,12);done(1.5)}},
 tap(p){if(G.wait||!G.run)return;let b=null,m=1e9;for(const a of G.run4){const r=p?Math.hypot(a.x-p.x,a.f*H-18-p.y):Math.abs(a.x-200);if(r<m){m=r;b=a}}
  const q=G.moto;if(q){const r=p?Math.hypot(q.x-p.x,(q.f*H-26-q.z-p.y)):Math.abs(q.x-200);if(r<44&&r<m)return caught()}
  if(!b||m>(p?54:190))return;const t=TR[b.k],y=b.f*H;G.run4.splice(G.run4.indexOf(b),1);if(!G.got.includes(b.k))talk(...FIRST[b.k]);G.fly.push({i:G.got.length,x:b.x,y,t:0});G.got.push(b.k);G.men+=t.v;G.score+=50;puff(b.x,y-10,16,'#ffd76a',130);ring(b.x,y-16,62);fx('flash',b.x,y-16,{r:74,l:.22});say(b.x,y-40,'+'+t.v.toLocaleString('ru-RU')+' '+t.n,'#ffe08a',21);drum();if(Math.random()<.35)snd('whinny',.35,{x:b.x,gap:2});tone(392+G.got.length*22,.12,'triangle',.1);G.shake=.12;buzz(12)},
 space(){this.tap()},
 draw(){field();SH={x:.95,y:.3,a:.55};
  const slots=()=>G.got.forEach((k,i)=>{if(!G.fly.some(f=>f.i===i))spr(TR[k].s,...slot(i),.86,1,{flat:1,t:G.clock+i,move:1})});
  const L=G.run4.map(a=>[a.f*H,()=>{glow(a.x,a.f*H-18,46,'#ffd76a55');for(const [x,y] of[[-22,-9],[20,-7],[0,7]])spr(TR[a.k].s,a.x+x*1.15,a.f*H+y,1.18,a.d,{t:G.t+x,move:1})}]),m=G.moto;if(m)L.push([m.f*H+1,()=>rider(m.x,m.f*H,m.k===2?(m.z>3?2:0):m.k,1.62,m.d,m.z)]);L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());drawFx(0);drawParts(0);PL=1;for(const a of G.run4)lamp(a.x,a.f*H-16,70,'#fff6df',.6);
  relight([[0,[255,224,202]],[.45,[255,238,212]],[1,[240,224,214]]],{cl:.4,v:.22});if(!calm)for(let i=0;i<(LQ?2:5);i++)fog(((i*171+G.clock*(8+i*3))%(W+380))-190,H*(.12+i*.17),360,92,.16);sunGlow(-10,-10,.95);drawFx(1);
  c.fillStyle=grad(H*.74,H,'#0d080700','#0d0807e6','#0d0807f5');c.fillRect(-9,H*.74,W+18,H*.26+9);slots();
  for(const f of G.fly){const u=f.t*f.t*(3-2*f.t),[x,y]=slot(f.i);spr(TR[G.got[f.i]].s,f.x+(x-f.x)*u,f.y+(y-f.y)*u-Math.sin(u*Math.PI)*46,1.18-.32*u,1,{flat:1,t:G.t,move:1})}
  c.font='900 58px Krt,serif';c.textAlign='center';c.lineWidth=8;c.lineJoin='round';c.strokeStyle='#0d0807';const t=G.men.toLocaleString('ru-RU');if(G.men){c.strokeText(t,200,H*.79);c.fillStyle='#efe1bb';c.fillText(t,200,H*.79)}}};
// touched the rider: history breaks and everything starts from the beginning
const OOPS=['ლაშქარში ენდუროს მრბოლელი აიყვანე. ისტორია აირია და ბრძოლა წააგე!','ისევ ის! მეფეს ჰკითხა, ბენზინგასამართი სად არისო.','ახლა მთელ მონასპას მოტოციკლი უნდა. ომზე აღარავინ ფიქრობს!','ილღაზიმ მოტოციკლი დაინახა და სელფი მოითხოვა. ბრძოლა გადაიდო!'];
let oops=0;function caught(){const q=G.moto;G.run=false;G.shake=.5;G.flash=.2;G.talk=null;if(!snd('skid',.75))hiss(.5,.25,1700,4);wah();buzz([60,40,160]);toast('უი!',1);say(q.x,q.f*H-80,'ვააა!','#ffe08a',30);puff(q.x,q.f*H-20,26,'#5b3a20',200);for(let i=0;i<9;i++)splat(40+(i%3)*160+rand(-40,40),H*(.16+(i/3|0)*.3)+rand(-50,50),rand(46,96));
 setTimeout(()=>{if(G.scene!=='play'||G.act!=='gather')return;G.moto=null;award('moto');G.scene='moto';G.toast=null;hud.hidden=true;show(`<div class="sheet"><h2>უი!</h2><p>${OOPS[oops++%OOPS.length]}</p><p class="hey">მაგრამ მოტოციკლი შენთან დარჩა!</p><button class="opt" id="en">ენდუროთი სახლში</button><button class="go" id="a">თავიდან დაწყება</button><button class="txt" id="b">მთავარი გვერდი</button></div>`);$('en').onclick=()=>{wake();fresh();play('enduro')};$('a').onclick=()=>goCh(2);$('b').onclick=home},950)}
const fresh=()=>Object.assign(G,{i:0,score:0,bon:0,hits:0,quiz:0,pow:1,help:0,parts:[],fx:[],toast:null,talk:null,show:null,solo:0});

/* --- II: sneak past the guards --- */
const RAY=96,ANG=.42,GY=172;
ACT.sneak={cap:'2',m:2,n:'მსტოვარი',hint:'გადაასრიალე თითი. სინათლეში არ მოხვდე',
 init(){const n=3+G.lv,sp=[36,50,64][G.lv];G.susp=0;G.seen=0;G.band={x:200,y:H-40,d:1};G.goal={x:200,y:GY};G.to=null;
  G.pat=Array.from({length:n},(_,i)=>({x:70+((i*137)%260),y:H*(.38+.42*i/(n-1)),d:i%2?1:-1,s:sp*(1+.12*(i%3))}));G.bush=G.pat.map((p,i)=>({x:i%2?104:296,y:p.y+H*.21/(n-1)}))},
 tap(p){G.to=p},drag(p,dx,dy,mouse){if(ptr.on)G.to=p},
 up(d){music(d,.3,false);const b=G.band;let [dx,dy]=axis();if(ptr.on&&G.to){dx=G.to.x-b.x;dy=G.to.y-b.y}else{dx*=9;dy*=9}const m=Math.hypot(dx,dy);b.mv=m>4;if(b.mv){const v=Math.min(72*d,m);b.x=cl(b.x+dx/m*v,34,366);b.y=cl(b.y+dy/m*v,150,H-22);if(Math.abs(dx)>3)b.d=dx>0?1:-1}
  const hid=b.hid=G.bush.some(q=>Math.hypot(q.x-b.x,q.y-b.y)<28);let seen=false;for(const p of G.pat){p.x+=p.d*p.s*d;if(p.x>345)p.d=-1;if(p.x<55)p.d=1;const ex=b.x-p.x,ey=b.y-p.y,r=Math.hypot(ex,ey);p.see=!hid&&(r<20||(r<RAY&&Math.abs(Math.atan2(ey,ex*p.d))<ANG));if(p.see)seen=true}
  if(seen)G.seen=1;G.susp=cl(G.susp+(seen?[55,85,115][G.lv]:-14)*d,0,100);if(seen&&Math.floor(G.t*7)!==Math.floor((G.t-d)*7))tone(880,.06,'square',.03);setHud(0,0,G.susp/100);
  if(G.susp>=100)return lose();{const q=1-(b.y-GY)/(H-40-GY),w=[[.03,'ჩუმად. ბუჩქიდან ბუჩქამდე.'],[.4,'კარვებს ვითვლი... ბევრია!'],[.74,'აი, მეთაურების კარავი!']][G.tl];if(w&&q>w[0]){G.tl++;talk('rid',w[1])}}
  if(Math.hypot(b.x-200,b.y-GY)<38){G.score+=500;toast('ყველაფერი ვნახე!',1);good();if(!G.seen)award('shadow');puff(200,GY-8,40,'#ffd76a',160);done(1.3)}},
 draw(){field();SH={x:-.5,y:.26,a:.5};spr('tent',84,GY,.85);spr('tent',316,GY,.85);spr('tent',200,GY+2,1.3);for(const x of[132,268]){spr('fire',x,GY+22,.6,1,{flat:1});flame(x,GY+18,.8,x)}
  c.strokeStyle='#ffd24a';c.lineWidth=3;c.setLineDash([7,7]);c.lineDashOffset=-G.t*16;c.beginPath();c.ellipse(200,GY+2,56,19,0,0,7);c.stroke();c.setLineDash([]);
  // each guard's torch lights the ground in front of him: the light is what you must not step into
  const cone=(g,m)=>{for(const p of G.pat){const q=g.createRadialGradient(p.x,p.y-10,4,p.x,p.y-10,RAY),k=p.see?(m?'#ff7a5a':'#ff3b22'):m?'#ffdc9c':'#ffcf6a';q.addColorStop(0,k+(m?'ff':'99'));q.addColorStop(.72,k+(m?'e0':'4c'));q.addColorStop(1,k+(m?'70':'2a'));g.fillStyle=q;g.beginPath();g.moveTo(p.x,p.y-10);g.arc(p.x,p.y-10,RAY,p.d>0?-ANG:Math.PI-ANG,p.d>0?ANG:Math.PI+ANG);g.fill()}};cone(c,0);
  const L=G.bush.map(q=>[q.y+9,()=>spr('bush',q.x,q.y+14,1.15,1,{a:G.band.hid?.78:1,sw:1,ph:q.x})]);G.pat.forEach((p,i)=>L.push([p.y,()=>{spr(i%2?'scout':'fc',p.x,p.y+4,1.05,p.d,{t:G.t+i,move:1});EM.push([p.x+p.d*17,p.y-32,.36,i]);lamp(p.x+p.d*8,p.y-18,62,'#ffc88c',.85*flick(i));if(p.see){c.font='900 34px Krt,serif';c.textAlign='center';c.lineWidth=6;c.strokeStyle='#0d0807';c.strokeText('!',p.x,p.y-54);c.fillStyle='#ff4a38';c.fillText('!',p.x,p.y-54)}}]));
  const b=G.band;L.push([b.y,()=>{for(const [x,y,n] of[[-20,-8,'gc'],[18,-7,'gc'],[-10,6,'gc'],[11,5,'alan']])spr(n,b.x+x,b.y+y,.92,b.d,{t:G.t+x,move:b.mv})}]);L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());if(!calm)for(let i=0;i<4;i++){const x=((i*170+G.t*(9+i*4))%(W+300))-150;c.globalAlpha=.2;c.drawImage(cloud('#cfd8ea',i),x-150,H*(.3+i*.17)-50,300,100)}c.globalAlpha=1;drawFx(0);drawParts(0);PL=1;lamp(b.x,b.y-16,84,'#d3dcff',.7);
  relight([[0,[112,120,182]],[.25,[104,118,190]],[1,[92,106,178]]],{cl:.3,v:.4,cut:g=>cone(g,1)});flames();drawFx(1);
  if(!calm)for(let i=0;i<9;i++){const x=(i*97+Math.sin(G.clock*.5+i*2)*40+W)%W,y=H*(.3+(i*37%60)/100)+Math.cos(G.clock*.7+i)*22,a=Math.max(0,Math.sin(G.clock*1.7+i*1.3));if(a<.1)continue;c.globalCompositeOperation='lighter';c.globalAlpha=a*.8;c.drawImage(soft('#d8ff7a'),x-6,y-6,12,12);c.globalCompositeOperation='source-over';c.globalAlpha=1}
  if(G.susp>45)edge('255,50,20',(G.susp-45)/110)}};

/* ================= horseback shooter: camp, ride and boss share it ================= */
let Z=null,ground=null;const SHOOT=new Set(['camp','ride','boss','endless','cold']),HORN=new Set(['ride','boss','endless']);
const hy=()=>Z.mode==='camp'?70:H*.29,top=()=>Z.mode==='camp'?120:hy()+58,sz=y=>Z.mode==='camp'?1.2:.98+.52*(y-hy())/(H-hy());
const FOE={lancer:{s:'fc',hp:2,v:150,p:20},spear:{s:'fs',hp:2,v:0,p:15},archer:{s:'fa',hp:2,v:0,p:20,shoot:2.3},heavy:{s:'heavy',hp:7,v:0,p:50},scout:{s:'scout',hp:3,v:120,p:30,shoot:1.7},ban:{s:'ban',hp:5,v:105,p:60},boss:{s:'ilb',hp:1,v:0,p:1000}};
const DROP={camp:['quiver','fire','shield','bread'],ride:['quiver','kip','fire','shield','quiver','bread','gc','fire','quiver','frank','bread','shield'],boss:['bread','fire','quiver','kip','shield','bread'],endless:['quiver','fire','kip','bread','shield','quiver','gc','fire','bread','quiver','frank','shield']};
const GOT={fire:'ცეცხლოვანი ისრები!',quiver:'მეტი ისარი!',shield:'ფარი!',bread:'+1 სიცოცხლე',kip:'ყივჩაღი შენთანაა!',gc:'მონასპა შენთანაა!',frank:'ფრანკი შენთანაა!'};
function arena(mode){const ride=mode!=='camp',max=[7,5,4][G.lv]+Math.min(2,G.help)+(PK.h?1:0);Z={mode,max,P:{x:ride?96:200,y:ride?H*.66:200,hp:max,inv:1.6,sh:0,cd:.4,dir:1,t:0},S:[],E:[],B:[],K:[],D:[],A:[],R:[],LN:[],Q:[],C:[],F:[],horn:Math.min(60,G.bon*20),combo:0,ct:0,sx:0,next:.8,ev:0,dt:5,di:0,kills:0,dn:0};Z.P.tx=Z.P.x;Z.P.ty=Z.P.y;hornB.hidden=!ride;hornB.classList.remove('on');
  if(ride)for(let i=0;i<7;i++)decor(rand(0,W));else Z.D=[[62,190,'tent',1],[338,210,'tent',1],[58,H*.62,'tent',1.05],[345,H*.68,'cart',.9],[120,H*.8,'fire',.75],[290,H*.42,'fire',.75],[90,H*.4,'drum',.7],[318,H*.86,'tent',1]].map(([x,y,n,s])=>({x,y,n,s}));dropCard({camp:8,ride:21,boss:9}[mode])}
const after=(t,f)=>Z.Q.push({t,f});
// things left on the field: burnt grass, arrows standing in the ground
const LEFT=new Set(['arrow','scorch']);function leave(q){const L=Z.D.filter(k=>LEFT.has(k.n));if(L.length>(LQ?14:34))Z.D.splice(Z.D.indexOf(L[0]),1);Z.D.push({s:1,t:G.t,...q})}
const scar=(x,y,s)=>leave({n:'scorch',x,y,s}),stick=(x,y,an)=>leave({n:'arrow',x,y,an});
// flight of an arrow: [height above its straight path, change of height]
const arc=q=>{const u=q.t/q.T;return[4*q.A*u*(1-u),4*q.A*(1-2*u)/q.T]};
function decor(x){const n=pickOne(Z.mode==='boss'?['rock','bush','fire','cart','fire','flag','drum']:['rock','bush','bush','rock','bush','pine','cart','flag','rock']);Z.D.push({x,y:rand(hy()+14,H-6),n,s:rand(.6,.95),d:Math.random()<.5?1:-1})}
function foe(type,x,y,o={}){const f=FOE[type];Z.E.push({type,s:f.s,x,y,hp:(o.hp||f.hp*[.8,1,1.25][G.lv])*(Z.mul||1),v:o.v||f.v,vx:0,vy:0,cd:rand(.5,1.4),t:rand(0,9),fl:0,d:-1,y0:y,...o})}
const mid=e=>e.y-22*sz(e.y);
function shot(x,y,a,dmg,o={}){const T=cl(o.T||.8,.12,.8);Z.S.push({t:0,A:48*T*T,h:34*sz(y+30),x,y,vx:Math.cos(a)*560,vy:Math.sin(a)*560,dmg,l:1.3,hit:new Set(),...o,T})}
const far=(t,x,y)=>t?Math.hypot(t.x-x,mid(t)-y)/560:.8;
function aim(x,y,all){let b=null,m=1e9;for(const e of Z.E){const dx=e.x-x,dy=mid(e)-y,r=Math.hypot(dx,dy);if(!all&&(dx<14||Math.abs(dy)>dx*1.1||e.x>W+20))continue;if(all&&r>270)continue;const w=all?r:dx+Math.abs(dy)*1.5;if(w<m){m=w;b=e}}return b}
function lead(e,x,y){const t=Math.hypot(e.x-x,mid(e)-y)/560;return Math.atan2(mid(e)+(e.vy||0)*t-y,e.x+(e.vx||0)*t-x)}
function hurt(e,d){if(e.dead||e.safe)return;e.hp-=d;e.fl=.09;e.kb=1;puff(e.x-6,mid(e),3,'#fff3c4',90);if(e.type==='heavy'||e.type==='boss'||d>3)sparks(e.x-8,mid(e),5,170,e.y);if(e.hp<=0)kill(e);else thud(e.x,.26)}
const LOOT={lancer:['lance','helm'],spear:['lance','shield'],archer:['helm'],heavy:['shield','helm','lance','sword'],scout:['sword','helm'],ban:['shield','lance','helm','sword']};
function kill(e){e.dead=1;Z.combo++;Z.ct=2.6;{const w={10:'კარგია!',20:'ძლიერია!',35:'გმირი ხარ!',60:'ძლევაჲ!'}[Z.combo];if(w){toast(w);ring(Z.P.x,Z.P.y-20,190,'#ffd76a',.6,10);[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.18,'triangle',.1),i*80))}if(Z.combo===25)award('combo')}Z.kills++;const m=Math.min(5,1+(Z.combo/8|0)),p=FOE[e.type].p*m;G.score+=p;thud(e.x,.55);if(Math.random()<.05)snd('whinny',.3,{x:e.x,gap:3});if(e.type==='boss')return bossDown(e);say(e.x,mid(e)-20,'+'+p,m>2?'#ffb13b':'#fff',m>2?22:17);puff(e.x,mid(e),5,'#e9d9a6',130);clods(e.x,e.y-6,LQ?2:4,190,e.y);for(let i=0;i<3;i++)dust(e.x,e.y-6,17);{const L=LOOT[e.type]||[];spill(e.x,mid(e),e.y,LQ?L.slice(0,1):L.filter(()=>Math.random()<.75),190,Z.mode==='camp'?0:80)}fx('flash',e.x,mid(e),{r:44,l:.14,col:'#fff0c0'});if(e.type==='heavy'||e.type==='ban')boom(e.x,mid(e),70);Z.F.push({n:e.s,x:e.x,y:e.y,z:0,vx:Z.mode==='camp'?cl((e.x-Z.P.x)*1.3,-150,150):rand(110,210),vz:rand(270,350),r:0,vr:rand(4,7.5)*(Math.random()<.8?1:-1),d:e.d,l:1.55,b:0});Z.horn=Math.min(100,Z.horn+(e.type==='heavy'?9:5));
  if(e.type==='heavy')G.stop=.05;if(G.t>Z.dt||e.type==='ban'){const L=DROP[Z.mode];let k=L[Z.di++%L.length];if((k==='bread'&&Z.P.hp>=Z.max)||(k==='quiver'&&G.pow>4))k='shield';Z.K.push({k,x:e.x,y:e.y,t:0});Z.dt=G.t+[5.5,6.5,8][G.lv]}}
function wound(){const P=Z.P;if(P.inv>0||Z.over)return;buzz(P.sh?20:70);if(P.sh){ring(P.x,P.y-26,90,'#ffcf6b',.4,9);P.sh=0;P.inv=.9;if(!snd('block',.8))clang();sparks(P.x+18,P.y-26,16,260,P.y);kick(-110,0);toast('ფარმა გიშველა');return}kick(-190,60);sparks(P.x+8,P.y-24,8,210,P.y);P.hp--;G.hits++;Z.w=(Z.w||0)+1;P.inv=1.3;G.shake=.4;G.flash=.3;Z.combo=0;bad();if(P.hp<=0)lose()}
function take(k){good();ring(k.x,k.y-14,70);if(k.k==='scroll'){G.score+=150;puff(k.x,k.y-14,16,'#efe1bb',120);newCard();return}if(k.k==='fire'){Z.P.fire=8;toast(GOT.fire);G.score+=100;blast();return}puff(k.x,k.y-14,16,'#ffd76a',120);G.score+=100;toast(GOT[k.k]);if(k.k==='quiver')G.pow=Math.min(5,G.pow+1);if(k.k==='shield')Z.P.sh=1;if(k.k==='bread')Z.P.hp=Math.min(Z.max,Z.P.hp+1);if(SP[k.k][4]==='sprites'){if(Z.A.length>2)Z.A.shift();Z.A.push({k:k.k,x:-30,y:Z.P.y,cd:1,dash:0})}}
function rain(n){toast('ისრების წვიმა!');snd('volley',.7,{gap:.5});for(let i=0;i<n;i++)after(i*.16,()=>Z.R.push({x:i%3?rand(30,W-40):cl(Z.P.x+rand(-14,14),20,W-20),y:i%3?rand(top(),H-30):cl(Z.P.y+rand(-10,10),top(),H-20),t:1}))}
function stampede(k){toast('ფრთხილად!');snd('whinny',.55,{x:380});const used=[];for(let i=0;i<k;i++){let y,g=0;do y=rand(top()+10,H-36);while(used.some(u=>Math.abs(u-y)<70)&&++g<30);used.push(y);Z.LN.push({y,t:1.1})}}
function wall(){const a=top()+6,n=Math.floor((H-34-a)/46),gap=1+(Math.random()*(n-2)|0);for(let i=0;i<=n;i++)if(i!==gap&&i!==gap+1)foe(i%2?'heavy':'spear',W+40+(i%2)*14,a+i*46,{hp:i%2?5:3})}
// blast of a fire arrow
function burst(x,y){boom(x,y,58);for(const e of Z.E)if(!e.dead&&Math.hypot(e.x-x,mid(e)-y)<62)hurt(e,e.type==='boss'?.8:2.2)}
// the lost rider crosses the battle
function motoRun(){Z.C.push({n:'mo1',moto:1,x:-150,y:cl(Z.P.y,top()+50,H-90),vx:270,vy:0,d:1,hit:new Set(),t:0})}
function blow(){if(!Z||Z.horn<100||!G.run)return;Z.horn=0;buzz([30,30,90]);for(let i=0;i<3;i++)after(i*.13,()=>fx('ring',Z.P.x,Z.P.y-4,{r:430,col:i%2?'#fff0c0':'#ffb13b',l:.8,w:12,flat:.5}));hornB.classList.remove('on');horn();cheer(.95);G.shake=.6;kick(-60,-40,1.1);Z.B=[];const boss=Z.mode==='boss';toast(boss?'დემეტრე მოდის!':'შეტევა!',1);if(boss)talk('dem','მოვდივარ, მამა!');const n=13;for(let i=0;i<n;i++){const y=top()+(H-30-top())*((i*7)%n)/(n-1);Z.C.push(boss?{n:i?'gc':'king',x:W+30+i*17,y:hy()+18+(i%4)*10,vx:-330,vy:rand(110,300),d:-1,hit:new Set()}:{n:i===5?'king':'gc',x:-40-(i%5)*34,y,vx:430,vy:0,d:1,hit:new Set()})}}
hornB.onclick=blow;

function shooter(d){const P=Z.P,ride=Z.mode!=='camp',V=ride?165:0;G.scr=V;if(!ride){const n=G.t>4.5?1+((G.t-4.5)/7|0):0;let i=0;for(const q of Z.D)if(q.n==='tent'&&i++<n&&!q.burn){q.burn=G.t;if(i>0&&G.t>4.5){snd('fire',.4,{x:q.x,gap:1});sparks(q.x,q.y-30,14,200,q.y)}}}Z.sx+=V*d;P.t+=d;P.inv-=d;
  {const l=LINES[G.act]?.[G.tl];if(l&&G.t>l[0]&&!Z.over){G.tl++;talk(l[1],l[2])}}
  // hero
  const [ax,ay]=axis();if(ax||ay){P.tx=cl(P.x+ax*40,24,W-24);P.ty=cl(P.y+ay*40,top(),H-24)}
  const mx=P.tx-P.x,my=P.ty-P.y,m=Math.hypot(mx,my),v=Math.min(m,(ax||ay?250:640)*d);if(m>.5){P.x+=mx/m*v;P.y+=my/m*v}P.mv=ride||m>3;{const u=m>.5?v/m/d:0;P.ln=(P.ln||0)+(cl(my*u*.0004,-.15,.15)-cl(mx*u*.00025,-.1,.1)*(ride?1:0)-(P.ln||0))*Math.min(1,d*11)}
  if(ride){if(Math.random()<d*24)dust(P.x-24,P.y,13);if(!LQ&&Math.random()<d*13)clods(P.x-18,P.y-2,1,150,P.y)}else if(P.mv&&Math.random()<d*12)dust(P.x,P.y,10);
  if(P.fire>0){P.fire-=d;if(Math.random()<d*26)fx('fire',P.x+rand(-6,20),P.y-34,{r:10,l:.38,vy:-46,wd:.25})}if(P.hp===1&&!Z.over&&Math.floor(G.t*1.6)!==Math.floor((G.t-d)*1.6))snd('heart',.9,{gap:1,j:0})||tone(58,.18,'sine',.3,40);
  // the sword works by itself when somebody is close
  P.sw=(P.sw||0)-d;if(P.sw<=0&&!Z.over){const N=Z.E.filter(e=>!e.dead&&!e.safe&&e.type!=='boss'&&e.x<W&&Math.hypot(e.x-P.x-(ride?14:0),(e.y-P.y)*1.25)<62);if(N.length){P.sw=[1.3,1.7,2.2][G.lv]*(PK.s?.75:1);const D=ride?1:N[0].x<P.x?-1:1;fx('arc',P.x+D*6,P.y-24,{r:58,l:.2,d:D});swoosh();if(!ride)P.dir=D;for(const e of N)hurt(e,4)}}
  P.cd-=d;if(P.cd<=0&&!Z.over){const x=P.x+(ride?18:0),y=P.y-34*sz(P.y),t=aim(x,y,!ride);if(ride||t){const a=t?lead(t,x,y):0,n=[1,1,2,3,5][G.pow-1],D=G.pow>=4?1.4:1;if(!ride)P.dir=Math.cos(a)<0?-1:1;for(let i=0;i<n;i++)shot(x,y+(n===2?(i-.5)*9:0),a+(n>2?(i-(n-1)/2)*.13:0),D,{T:far(t,x,y),hot:G.pow>=4,pierce:G.pow>=4?1:0,fire:P.fire>0&&i===(n>>1)});bow();P.cd=[.32,.23,.25,.25,.23][G.pow-1]}else P.cd=.08}
  // allies
  Z.A.forEach((a,i)=>{const [ox,oy]=[[-52,-42],[-54,42],[-90,2]][i];a.cd-=d;if(a.dash>0){a.dash-=d;a.x+=430*d;for(const e of Z.E)if(!a.hit.has(e)&&Math.hypot(e.x-a.x,e.y-a.y)<34){a.hit.add(e);hurt(e,3)}if(a.dash<=0)a.x=-40}else{a.x+=(P.x+ox-a.x)*Math.min(1,d*4);a.y+=(cl(P.y+oy,top(),H-20)-a.y)*Math.min(1,d*4);if(a.cd<=0){const t=aim(a.x,a.y-26,!ride);if(a.k==='kip'){if(t)shot(a.x+10,a.y-28,lead(t,a.x+10,a.y-28),1,{T:far(t,a.x,a.y-28)});a.cd=.7}else if(t&&Math.abs(t.y-a.y)<46&&a.x>0){a.dash=.8;a.hit=new Set();a.cd=2.6}}}});
  // spawning
  if(!Z.over)ACT[G.act].spawn(d);
  // foes
  if(Z.C.length>5)G.shake=Math.max(G.shake,.1);for(const e of Z.E){e.t+=d;e.fl-=d;if(e.kb>0)e.kb-=d*6;const px=e.x,py=e.y;if(e.type==='boss')boss(e,d);else if(ride){const g=V*.52*sz(e.y);if(e.type==='scout'){if(e.x>300||e.t>14)e.x-=e.v*d;e.y=cl(e.y0+Math.sin(e.t*1.8)*70,top(),H-24)}else e.x-=(e.v||g)*d;if(e.x<-60)e.dead=1}
    else{const dx=P.x-e.x,dy=P.y-e.y,r=Math.hypot(dx,dy)||1,sp=(e.type==='lancer'||e.type==='ban'?82:e.type==='archer'&&r<150?0:44)*[.8,1,1.15][G.lv];e.x+=dx/r*sp*d;e.y+=dy/r*sp*d;e.d=dx<0?-1:1;e.mv=sp>0}
    e.vx=(e.x-px)/d;e.vy=(e.y-py)/d;
    const F=FOE[e.type];if(F.shoot&&(e.cd-=d)<0&&e.x<W-10&&e.x>P.x*(ride?1:0)+(ride?60:0)){e.cd=F.shoot*[1.5,1,.75][G.lv]*rand(.8,1.2);arrow(e,Math.atan2(P.y-24-mid(e),P.x-e.x))}
    if(!e.dead&&Math.hypot(e.x-P.x,(e.y-P.y)*1.25)<(e.type==='boss'?40:29)){if(P.inv<=0){wound();if(e.type!=='boss')hurt(e,99)}}}
  // arrows
  Z.S=Z.S.filter(s=>{s.x+=s.vx*d;s.y+=s.vy*d;s.t+=d;s.l-=d;const q=arc(s);if(q[0]<-s.h){if(s.x<W+10&&s.x>-10){stick(s.x,s.y+s.h,Math.atan2(s.vy-q[1],s.vx));dust(s.x,s.y+s.h,7);if(s.fire)burst(s.x,s.y+s.h-10)}return false}if(s.fire){fx('fire',s.x,s.y-q[0],{r:11,l:.26,vy:-14,wd:.6});if(Math.random()<.35)fx('soft',s.x,s.y-q[0],{col:'#4a3c34',r:7,l:.5,vy:-20,a:.4,g:1.3,wd:.8})}for(const e of Z.E)if(!e.dead&&!s.hit.has(e)&&Math.abs(e.x-s.x)<(e.type==='boss'?32:23)&&Math.abs(mid(e)-s.y)<(e.type==='boss'?42:29)){s.hit.add(e);hurt(e,s.dmg);if(!e.dead&&!s.fire){e.sk=e.sk||[];if(e.sk.length>4)e.sk.shift();e.sk.push([cl(s.x-e.x,-13,13),cl(s.y-mid(e),-15,13),Math.atan2(s.vy-q[1],s.vx)])}if(s.fire){burst(s.x,s.y);return false}if(!s.pierce--)return false}return s.l>0&&s.x<W+20&&s.x>-20&&s.y>0&&s.y<H+10});
  Z.B=Z.B.filter(s=>{s.x+=s.vx*d;s.y+=s.vy*d;s.t+=d;const q=arc(s);if(q[0]<-26){stick(s.x,s.y+26,Math.atan2(s.vy-q[1],s.vx));dust(s.x,s.y+26,7);return false}if(P.inv<=0&&q[0]<25&&Math.hypot(s.x-P.x,s.y-(P.y-24))<15){wound();return false}return s.x>-20&&s.x<W+30&&s.y>0&&s.y<H+20});
  // items
  Z.K=Z.K.filter(k=>{k.t+=d;const dx=P.x-k.x,dy=P.y-k.y,r=Math.hypot(dx,dy);if(r<92){k.x+=dx/r*300*d;k.y+=dy/r*300*d}else if(ride)k.x-=46*d;if(r<30){take(k);return false}return k.x>-20&&k.t<14});
  // falling arrows, charging lanes, cavalry, thrown riders, timers
  Z.R=Z.R.filter(r=>{r.t-=d;if(r.t>0)return true;clods(r.x,r.y-2,4,130,r.y);dust(r.x,r.y,18);fx('ring',r.x,r.y,{r:30,col:'#ffdf80',l:.25,w:4,flat:.45});if(!snd('land',.38,{x:r.x,j:.25}))thud();stick(r.x,r.y,1.79);if(Math.hypot(r.x-P.x,(r.y-P.y)*1.4)<24)wound();return false});
  Z.LN=Z.LN.filter(l=>{l.t-=d;if(l.t>0)return true;if(!l.only)for(let i=0;i<4;i++)foe('lancer',W+40+i*54,l.y,{v:330,hp:2});return false});
  Z.C=Z.C.filter(k=>{k.x+=k.vx*d;k.y+=k.vy*d;if(k.moto){k.t+=d;k.vy=Math.sin(k.t*4.4)*190;k.y=cl(k.y,top()+14,H-30);k.n=k.t%1.1<.55?'mo1':'mo0';G.eng=cl(1.2-Math.abs(k.x-200)/420,0,1);G.engf=170+60*Math.sin(k.t*10);mudTrail(k.x,k.y,1,1.4);if(!k.sp&&k.x>260){k.sp=1;for(let i=0;i<3;i++)splat(rand(40,360),rand(120,H*.8),rand(24,48))}}else if(Math.random()<d*(LQ?12:26)){dust(k.x-k.d*20,k.y,15);if(!LQ&&Math.random()<.35)clods(k.x-k.d*14,k.y-2,1,150,k.y)}for(const e of Z.E)if(!e.dead&&!k.hit.has(e)&&Math.hypot(e.x-k.x,e.y-k.y)<40){k.hit.add(e);if(k.moto&&k.hit.size<4)say(e.x,e.y-60,'ბოდიში!','#ffe08a',22);hurt(e,e.type==='boss'?e.max*.016:9)}return(k.d>0||k.x>-80)&&k.x<W+320&&k.y<H+60});
  Z.F=Z.F.filter(f=>{f.x+=(f.vx-V*sz(f.y)*Math.min(1,.3+f.b*.4))*d;f.vz-=980*d;f.z+=f.vz*d;f.r+=f.vr*d;
   if(f.z<=0){f.z=0;if(f.vz<-80){f.b++;if(f.b<3){for(let i=0;i<3;i++)dust(f.x+rand(-14,14),f.y,15+f.b*2);if(f.b===1){clods(f.x,f.y-4,LQ?2:4,150,f.y);snd('land',.16,{x:f.x,gap:.08,j:.3});kick(0,16)}}f.vz*=-.4;f.vx*=.5;f.vr*=.5}else{f.vz=0;f.vx*=1-Math.min(1,d*9);f.vr=0;const g=Math.round((f.r-1.5708)/3.1416)*3.1416+1.5708;f.r+=(g-f.r)*Math.min(1,d*12);f.b=3}}
   return(f.l-=d)>0});
  for(const q of Z.Q)q.t-=d;const due=Z.Q.filter(q=>q.t<=0);Z.Q=Z.Q.filter(q=>q.t>0);due.forEach(q=>q.f());
  Z.E=Z.E.filter(e=>!e.dead);if((Z.ct-=d)<0)Z.combo=0;
  if(ride){Z.D=Z.D.filter(q=>{q.x-=V*sz(q.y)*d;return q.x>-70});if((Z.dn-=d)<0){Z.dn=rand(.25,.7);decor(W+60)}Z.horn=Math.min(100,Z.horn+d*1.5);if(Z.horn>=100&&!hornB.classList.contains('on')){hornB.classList.add('on');good()}hornB.style.setProperty('--p',Z.horn)}
}
function arrow(e,a,v){const s=(v||[125,165,200][G.lv])*(Z.ends?1+.075*Z.wave:1);{const x=e.x+e.d*14,y=mid(e)-6,r=Math.hypot(Z.P.x-x,Z.P.y-24-y);Z.B.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,t:0,T:Math.max(.25,r/s),A:Math.min(58,r*.19)})}hiss(.06,.05,1900)}

/* --- drawing the shooter --- */
function makeGround(){const m=pic('grass');if(!m)return null;const h=Math.ceil(H-H*.29),iw=Math.round(m.naturalWidth*h/m.naturalHeight*1.15),ov=110,w=iw-ov,q=Math.min(2,sc*Math.min(devicePixelRatio||1,[2,1.25,1][LQ])),mk=(a,b)=>{const k=document.createElement('canvas');k.width=a*q;k.height=b*q;const g=k.getContext('2d');g.scale(q,q);return[k,g]},[k,g]=mk(w*2,h);
  const tile=(flip,fade)=>{const [t,u]=mk(iw,h);u.save();if(flip){u.translate(0,h);u.scale(1,-1)}u.drawImage(m,0,0,iw,h);u.restore();if(fade){u.globalCompositeOperation='destination-in';const l=u.createLinearGradient(0,0,ov,0);l.addColorStop(0,'#0000');l.addColorStop(1,'#000');u.fillStyle=l;u.fillRect(0,0,iw,h)}return t};
  g.drawImage(tile(1,0),-w,0,iw,h);g.drawImage(tile(0,1),0,0,iw,h);g.drawImage(tile(1,1),w,0,iw,h);return{k,w,h,q}}
// s sky, m horizon, g ground colours; h haze; sun, its place lx/ly; x,y,a shadows; n night
const PAL={day:{s:[255,253,250],m:[255,250,238],g:[255,252,240],h:[232,228,214],ha:.5,sun:.45,lx:64,ly:.16,x:.45,y:.22,a:.5,n:0},gold:{s:[255,222,194],m:[255,210,158],g:[255,230,184],h:[255,250,240],ha:.55,sun:.95,lx:60,ly:.4,x:1,y:.3,a:.54,n:0},set:{s:[206,128,146],m:[255,152,102],g:[238,168,138],h:[255,240,224],ha:.55,sun:1,lx:60,ly:.66,x:1.4,y:.34,a:.5,n:.3},night:{s:[78,92,162],m:[108,122,186],g:[112,128,196],h:[236,240,255],ha:.26,sun:0,lx:200,ly:.5,x:-.5,y:.24,a:.45,n:1},dawn:{s:[222,192,214],m:[255,214,196],g:[242,218,212],h:[255,250,246],ha:.62,sun:.7,lx:340,ly:.55,x:-1,y:.28,a:.45,n:.12},boss:{s:[186,104,112],m:[255,140,90],g:[240,152,118],h:[255,236,214],ha:.5,sun:.85,lx:60,ly:.62,x:1.3,y:.32,a:.55,n:.35},camp:{s:[222,178,168],m:[222,178,160],g:[232,192,166],h:[0,0,0],ha:0,sun:0,lx:0,ly:0,x:.75,y:.28,a:.5,n:.4}},DAYS=['day','gold','set','night','night','dawn'];
const mixP=(a,b,u)=>{const o={};for(const k in a)o[k]=Array.isArray(a[k])?a[k].map((v,i)=>v+(b[k][i]-v)*u):a[k]+(b[k]-a[k])*u;return o};
function daylight(){if(Z.mode!=='ride')return PAL[Z.mode];if(!Z.ends)return mixP(PAL.day,PAL.gold,cl(G.t/50,0,1));const p=G.t/15,i=p|0,u=cl((p-i-.55)/.45,0,1);return mixP(PAL[DAYS[i%6]],PAL[DAYS[(i+1)%6]],u*u*(3-2*u))}
function land(p){const y0=hy(),m=pic('pano');c.fillStyle='#8a7c3a';c.fillRect(-9,-9,W+18,H+18);if(m){const k=y0/470,w=m.naturalWidth*k,x=(Z.sx*.05)%(w*2);for(let i=0;i<3;i++){const X=i*w-x;if(X>W||X+w<0)continue;c.save();if(i%2){c.translate(X+w,0);c.scale(-1,1)}else c.translate(X,0);c.drawImage(m,0,212,m.naturalWidth,470,0,0,w+.6,y0);c.restore()}}
  if(!calm&&!LQ&&!Z.quiet){for(let i=0;i<3;i++){const x=((i*190+90-Z.sx*.05)%(W+160)+W+160)%(W+160)-80;for(let j=0;j<6;j++){const u=(j/6+G.clock*.045)%1,r=11+u*38;c.globalAlpha=.6*(1-u)*Math.min(1,u*8);c.drawImage(cloud('#2a2220',i+j),x+u*u*52-r,y0-8-u*100-r,r*2,r*2)}flame(x,y0+2,.42,i*3)}c.globalAlpha=1;
   const v=(G.clock%4.2)/1.7;if(v<1.25){c.strokeStyle='#150c08';c.lineWidth=1.6;c.beginPath();for(let i=0;i<14;i++){const u=v-(i%5)*.045;if(u<0||u>1)continue;const x=-20+u*(W+60)-i*9,q=(u-.5)*2,y=y0*.18+q*q*y0*.72+(i%4)*7;c.moveTo(x-9,y-q*9);c.lineTo(x,y)}c.stroke()}}
  ground=ground||makeGround();if(ground){const {k,w,h,q}=ground;for(let y=0;y<h;y+=9){const s=sz(y0+y),W2=W/s,o=((Z.sx-200/s)%(w*2)+w*2)%(w*2);const a=Math.min(W2,w*2-o);c.drawImage(k,o*q,y*q,a*q,9*q,0,y0+y,a*s,9.5);if(a<W2)c.drawImage(k,0,y*q,(W2-a)*q,9*q,a*s-.5,y0+y,(W2-a)*s+1,9.5)}}
  // far things fade into the haze
  const hz=p.h.map(v=>v|0).join();c.fillStyle=grad(y0-46,y0+92,`rgba(${hz},0)`,`rgba(${hz},${p.ha})`,`rgba(${hz},${p.ha*.38})`,`rgba(${hz},0)`);c.fillRect(-9,y0-46,W+18,138);
  if(!Z.quiet)for(let i=0;i<(LQ?4:9);i++){const w=W+80,x=((i*53+G.clock*(20+i%3*7))%w+w)%w-40;spr(['gc','kip','gc','frank'][i%4],x,y0+9+(i%3)*5,.4+(i%3)*.05,1,{flat:1,t:G.clock+i*.6,move:1})}}
function dropCard(t){after(t,()=>{if(cards.length<CARDS.length)Z.K.push({k:'scroll',x:Z.mode==='camp'?rand(70,330):W-26,y:rand(top()+70,H-200),t:0})})}
function scroll(x,y,s=1){c.save();c.translate(x,y);c.rotate(-.18);c.scale(s,s);c.fillStyle='#2a180e';c.fillRect(-14,-13,28,26);c.fillStyle='#f0dfb0';c.fillRect(-11,-11,22,22);c.fillStyle='#b01f13';for(let i=0;i<3;i++)c.fillRect(-7,-6+i*5,i===2?8:14,2);for(const e of[-13,9]){c.fillStyle='#2a180e';c.fillRect(-17,e-1,34,7);c.fillStyle='#d9b877';c.fillRect(-15,e,30,4)}c.restore()}
function item(k,x,y,t){if(k==='scroll'){const b=Math.sin(t*5)*4;glow(x,y-18,54,'#fff0c0aa');scroll(x,y-18+b,1.15);return}const b=Math.sin(t*5)*4;glow(x,y-16,40,'#ffcf5c88');c.strokeStyle='#ffd76a';c.lineWidth=2.5;c.fillStyle='#0d0807b0';c.beginPath();c.arc(x,y-18+b,21,0,7);c.fill();c.stroke();const q=SP[k],s=32/Math.max(q[2],q[3])/q[5];spr(k,x,y-18+b+q[3]*q[5]*s/2,s,1,{flat:1})}
function tumble(f){const q=SP[f.n],m=pic(q[4]);if(!m)return;const k=q[5]*sz(f.y),w=q[2]*k,h=q[3]*k,z=f.z,D=f.n==='scout'?-f.d:f.d;c.save();c.globalAlpha=cl(f.l*2.6,0,1);c.fillStyle='#0a06104a';c.beginPath();c.ellipse(f.x+z*(SH?SH.x:0),f.y+z*(SH?SH.y:0),w*.4*(1-Math.min(.5,z/150)),5*sz(f.y),0,0,7);c.fill();c.translate(f.x,f.y-z-h*(f.b>2?.3:.42));c.rotate(f.r);c.scale(D,1);c.drawImage(m,q[0],q[1],q[2],q[3],-w/2,-h/2,w,h);c.restore()}
// an arrow: tip at x,y, flying in direction an
function dart(x,y,an,l,o={}){c.save();c.translate(x,y);c.rotate(an);c.lineCap='round';if(o.tail){c.strokeStyle=o.tail;c.lineWidth=o.tw||4;c.beginPath();c.moveTo(-l*1.75,0);c.lineTo(-2,0);c.stroke()}c.strokeStyle=o.col||'#2a180e';c.lineWidth=2.4;c.beginPath();c.moveTo(-l,0);c.lineTo(0,0);c.stroke();c.fillStyle=o.feather||'#e9dfc8';c.beginPath();c.moveTo(-l-3,-3.4);c.lineTo(-l+5,0);c.lineTo(-l-3,3.4);c.fill();if(!o.noTip){c.fillStyle=o.tip||'#f4f6f8';c.beginPath();c.moveTo(7,0);c.lineTo(-1,-3.6);c.lineTo(-1,3.6);c.fill()}c.restore()}
const SWAY={bush:1,pine:.6,flag:2.6};
function drawShooter(){const P=Z.P,ride=Z.mode!=='camp',p=daylight(),nt=p.n;SH={x:p.x,y:p.y,a:p.a};if(ride)land(p);else field();
  for(const q of Z.D)if(q.n==='scorch'){const w=58*q.s,h=21*q.s;c.globalAlpha=.62;c.drawImage(cloud('#0d0705',q.x|0),q.x-w,q.y-h,w*2,h*2);c.globalAlpha=1;const u=G.t-q.t;if(u<1.6)lamp(q.x,q.y-8,56*q.s,'#ffa060',(1.6-u)*.45)}
  for(const l of Z.LN){c.fillStyle=`rgba(224,40,20,${.24+.2*Math.sin(l.t*22)})`;c.fillRect(0,l.y-26,W,34);c.fillStyle='#ffdf80';for(let i=0;i<3;i++){const x=W-14-i*20-(l.t*60%20);c.beginPath();c.moveTo(x,l.y-22);c.lineTo(x-13,l.y-9);c.lineTo(x,l.y+4);c.lineTo(x-5,l.y-9);c.fill()}}
  for(const r of Z.R){const k=1-r.t;c.strokeStyle='#ff4a2a';c.lineWidth=2.5;c.beginPath();c.ellipse(r.x,r.y,24,11,0,0,7);c.stroke();c.fillStyle='#ff3a1c55';c.beginPath();c.ellipse(r.x,r.y,24*k,11*k,0,0,7);c.fill()}
  const L=[];Z.D.forEach((q,i)=>{if(q.n!=='scorch')L.push([q.y,()=>{if(q.n==='arrow'){const u=G.t-q.t,l=17*(ride?sz(q.y):1);c.strokeStyle='#0a061044';c.lineWidth=2;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x+(SH.x-.4)*14,q.y+SH.y*16);c.stroke();return dart(q.x,q.y,q.an+(u<.8?Math.sin(u*70)*.2*Math.exp(-u*6):0),l,{noTip:1})}
    const s=q.s*(ride?sz(q.y):1);spr(q.n,q.x,q.y,s,q.d||1,{flat:q.n==='fire',sw:SWAY[q.n],ph:q.s*40});if(q.n==='fire')flame(q.x,q.y-4*s,1.1*s,i);if(q.burn){const u=cl((G.t-q.burn)/2,0,1);for(let j=0;j<3;j++)flame(q.x+(j-1)*19,q.y-(j===1?34:14),(j===1?1.25:.9)*u,j*2+i)}}])});
  for(const e of Z.E)L.push([e.y,()=>{const s=sz(e.y)*(e.type==='boss'?1.42:1),kb=Math.max(0,e.kb||0)*(e.type==='boss'?.4:1),x=e.x+kb*7;spr(e.s,x,e.y,s,e.d,{t:e.t,move:ride||e.mv,fl:e.fl>0,soft:e.type==='boss',a:e.a,rot:kb*.13});if(e.sk)for(const [a,b,k] of e.sk)dart(x+a,mid(e)+b,k,15,{noTip:1});if(nt>.5){lamp(e.x,mid(e),78,'#ffc48c',.8*nt);if(((e.y0||0)|0)%2)EM.push([e.x-e.d*4,e.y-50*s,.34,e.y0])}if(e.type==='heavy'&&e.hp<7&&e.hp>0){c.fillStyle='#0009';c.fillRect(e.x-15,e.y-62*s,30,4);c.fillStyle='#ffcf5c';c.fillRect(e.x-15,e.y-62*s,30*cl(e.hp/9,0,1),4)}}]);
  for(const a of Z.A)L.push([a.y,()=>{spr(a.k,a.x,a.y,sz(a.y)*.92,1,{t:G.t+a.y,move:1});if(nt>.5)lamp(a.x,a.y-24,84,'#ffcd98',.75*nt)}]);for(const k of Z.C)L.push([k.y,()=>{spr(k.n,k.x,k.y,sz(k.y)*(k.moto?1.25:1),k.d,{t:G.t+k.x*.01,move:1,sus:k.moto?Math.sin(G.t*19)*2:0});if(nt>.5)lamp(k.x,k.y-24,84,'#ffcd98',.75*nt)}]);for(const f of Z.F)L.push([f.y,()=>tumble(f)]);for(const k of Z.K)L.push([k.y,()=>{item(k.k,k.x,k.y,k.t);lamp(k.x,k.y-18,58,'#fff2d6',.7)}]);
  L.push([P.y,()=>{lamp(P.x+8,P.y-24,nt>.5?170:92,nt>.5?'#ffd6a2':'#fff3e0',(.35+.5*nt)*flick());if(P.inv>0&&(G.t*14|0)%2&&!Z.over)return;const s=sz(P.y)*1.02;spr('hero',P.x,P.y,s,P.dir,{t:P.mv?P.t:0,move:P.mv,rot:(P.ln||0)*P.dir+(ride?Math.sin(P.t*11)*.016:0)});if(nt>.5)EM.push([P.x-17*P.dir,P.y-52*s,.42,1]);if(P.sh){c.strokeStyle='#ffd76a';c.lineWidth=3;c.globalAlpha=.75+.25*Math.sin(G.t*8);c.beginPath();c.ellipse(P.x,P.y-28*s,40*s,36*s,0,0,7);c.stroke();c.globalAlpha=1}}]);
  L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());drawFx(0);drawParts(0);PL=1;if(ride&&!LQ)fore(Z.sx*1.5,34,'#2c3412');
  for(const s of Z.S)if(s.fire)lamp(s.x,s.y,76,'#ffc07a',.8);const y0=ride?hy():0;
  relight(ride?[[0,p.s],[y0/H,p.m],[y0/H+.14,p.g],[1,p.g.map(v=>v*.93)]]:[[0,p.s],[1,p.g]],{cl:ride?.4*(1-nt*.7):.25,sx:Z.sx,y0,v:.24+.14*nt});flames();
  if(ride){sunGlow(p.lx,y0*p.ly,p.sun,Z.mode==='boss'?'#ff9a5a':'#ffcf8a');if(nt>.5&&Z.mode==='ride'){stars(54,(nt-.5)*2);moon(188,27,10,(nt-.5)*2)}}
  for(const r of Z.R)if(r.t<.42){const z=r.t*1050;dart(r.x+z*.22,r.y-z,1.79,24,{tail:'#ffdf8040',tw:6,col:'#22140c'})}
  for(const s of Z.S){const [z,v]=arc(s);dart(s.x,s.y-z,Math.atan2(s.vy-v,s.vx),s.hot?28:22,s.hot?{tail:'#ff8a2b80',tw:6,tip:'#fff0a0'}:{tail:'#fff3c448'})}
  for(const s of Z.B){const [z,v]=arc(s);c.fillStyle='#0a061055';c.beginPath();c.ellipse(s.x,s.y+26,7,2.6,0,0,7);c.fill();dart(s.x,s.y-z,Math.atan2(s.vy-v,s.vx),19,{tail:'#ff4a2a8c',tw:7,col:'#1d0d08',tip:'#ffd0c0',feather:'#ff7a5a'})}
  drawFx(1);
  if(ride&&!calm){c.fillStyle='#fff3c41c';for(let i=0;i<9;i++){const y=hy()+30+i*(H-hy())/9+Math.sin(i*7)*12,x=W-((Z.sx*(2.2+i*.15)+i*173)%(W+160));c.fillRect(x,y,60+i*6,1.6)}}
  if(!calm&&(Z.mode==='boss'||!ride))air('e',H,G.clock);
  if(P.fire>0){c.fillStyle='#0d0807b0';c.fillRect(P.x-22,P.y+7,44,6);c.fillStyle='#ff9a3c';c.fillRect(P.x-21,P.y+8,42*P.fire/8,4)}
  if(P.hp===1&&!Z.over)edge('255,30,10',.32+.2*Math.sin(G.clock*7));else if(Z.combo>=15)edge('255,176,50',.22+.08*Math.sin(G.clock*9));
  if(Z.combo>2){const k=1+cl(Z.ct-2.4,0,.2)*2;c.save();c.translate(W-16,124);c.scale(k,k);c.font='900 44px Krt,serif';c.textAlign='right';c.lineWidth=7;c.lineJoin='round';c.strokeStyle='#0d0807';c.strokeText('×'+Z.combo,0,0);c.fillStyle=Z.combo>15?'#ffb13b':'#efe1bb';c.fillText('×'+Z.combo,0,0);c.restore()}}
const dragHero=(p,dx,dy,mouse)=>{const P=Z.P;if(mouse&&!ptr.on){P.tx=cl(p.x,24,W-24);P.ty=cl(p.y+16,top(),H-24)}else if(ptr.on){P.tx=cl(P.tx+dx*1.35,24,W-24);P.ty=cl(P.ty+dy*1.35,top(),H-24)}};

/* --- II b: the strike inside the camp --- */
ACT.camp={n:'ბანაკი',init(){arena('camp');if(PK.b||PK.s||PK.h)after(6.5,()=>talk('dav','გიორგი, შენი გაკვეთილი მახსოვს!'));if(G.heroAt){Z.P.x=Z.P.tx=G.heroAt.x;Z.P.y=Z.P.ty=G.heroAt.y}toast('დარტყმა!',1)},T:[22,26,30],
 spawn(d){Z.next-=d;const T=this.T[G.lv];if(G.t<T-1&&Z.next<=0&&Z.E.length<[7,10,13][G.lv]){const a=rand(0,4)|0,x=a===0?-30:a===1?W+30:rand(40,W-40),y=a===2?96:a===3?H+30:rand(130,H-40);foe(pickOne(G.t<7?['spear','spear','lancer']:['spear','lancer','archer','lancer','heavy']),x,y,{});Z.next=[1.15,.8,.62][G.lv]*(1-.35*G.t/T)}},
 up(d){music(d,.135,true);shooter(d);if(!G.run)return;const T=this.T[G.lv];setHud(Z.P.hp,Z.max,G.t/T);if(G.t>=T&&!Z.over){Z.over=1;Z.E.forEach(e=>{puff(e.x,mid(e),10)});Z.E=[];Z.B=[];toast('გაარღვიე!',1);horn();cheer();done(1.4)}},draw:drawShooter,drag:dragHero};

/* --- III: the charge --- */
const EV=[[0,()=>toast('შეტევა!',1)],[13,()=>stampede(1)],[19,()=>foe('ban',W+50,H*.6,{})],[25,()=>rain([8,12,16][G.lv])],[33,wall],[36.5,motoRun],[41,()=>stampede(2)],[48,()=>foe('ban',W+50,H*.5,{})],[52,()=>rain([10,14,20][G.lv])],[57,()=>stampede(2)]];
ACT.ride={cap:'5',n:'შეტევა',hint:'გადაასრიალე თითი. ისრები თავისით მიფრინავს',T:64,
 init(){arena('ride')},
 spawn(d){while(Z.ev<EV.length&&G.t>=EV[Z.ev][0])EV[Z.ev++][1]();Z.next-=d;if(G.t<this.T-3&&Z.next<=0&&Z.E.length<16){const t=G.t,y=rand(top(),H-30),k=t<9?['lancer','lancer','spear']:t<24?['lancer','spear','archer','lancer']:t<40?['lancer','archer','scout','spear','heavy']:['lancer','scout','archer','heavy','lancer'];const n=pickOne(k);if(n==='lancer'&&Math.random()<.45){const y2=cl(y,top()+30,H-60);for(let i=0;i<3;i++)foe('lancer',W+40+Math.abs(i-1)*30,y2+(i-1)*34)}else if(n==='scout'&&Z.E.filter(e=>e.type==='scout').length>1)foe('lancer',W+40,y);else foe(n,W+40,y);Z.next=[1.2,.82,.62][G.lv]*(1-.38*t/this.T)}},
 up(d){music(d,.125,true);shooter(d);if(!G.run)return;setHud(Z.P.hp,Z.max,G.t/this.T);if(G.t>=this.T&&!Z.over){Z.over=1;Z.E.forEach(e=>puff(e.x,mid(e),12));Z.E=[];Z.B=[];Z.R=[];Z.LN=[];Z.Q=[];G.score+=500;if(!Z.w)award('clean');G.stop=.35;for(let i=0;i<5;i++)boom(rand(230,380),rand(top(),H-60),70);toast('ხაზი გაარღვიე!',1);horn();cheer(1);done(1.9)}},
 draw:drawShooter,drag:dragHero,space:blow};

/* --- IV: Ilghazi --- */
ACT.boss={cap:'7',n:'ილღაზი',hint:'საყვირი დემეტრეს უხმობს. დროულად ჩაბერე!',
 init(){arena('boss');G.pow=Math.max(2,G.pow);const hp=Math.round([130,205,310][G.lv]*(1-.13*Math.min(3,G.help)));foe('boss',W+70,H*.6,{hp,max:hp,st:'in',cd:1.2,n:0});Z.horn=Math.max(Z.horn,30)},
 spawn(){},
 up(d){music(d,.112,true);const b=Z.E.find(e=>e.type==='boss')||Z.bossE;shooter(d);if(!G.run)return;setHud(Z.P.hp,Z.max,Z.over?0:(b?b.hp/b.max:0))},draw:drawShooter,drag:dragHero,space:blow};
function boss(e,d){Z.bossE=e;const P=Z.P,rage=e.hp<e.max*.45,f=(rage?.72:1)*[1.25,1,.82][G.lv];if(rage&&!e.said&&e.hp>0){e.said=1;talk('ilg','ეს ხაფანგი იყო!')}e.cd-=d;
  if(e.st==='in'){e.s='ilg';e.x+=(312-e.x)*Math.min(1,d*3);if(e.cd<0){e.st='hold';e.cd=.4}return}
  if(e.st==='stand'){e.s='ilb';e.d=-1;e.x+=(300-e.x)*Math.min(1,d*2);return}
  if(e.st==='mark'){e.s='ilg';e.x+=(336-e.x)*d*4;if(e.cd<0){e.st='dash';if(!snd('whinny',.5,{x:e.x}))hiss(.4,.2,500);swoosh();G.shake=.25}return}
  if(e.st==='dash'){e.x-=520*d;if(Math.random()<.6)puff(e.x+30,e.y,2);if(e.x<-70){e.x=W+70;e.st='in';e.cd=.9}return}
  e.s='ilb';e.d=-1;const ty=cl(H*.62+Math.sin(e.t*.9)*(H-top())*.36,top()+8,H-34);e.y+=(ty-e.y)*Math.min(1,d*2.4);e.x+=(312+Math.sin(e.t*1.7)*16-e.x)*Math.min(1,d*3);
  if(e.cd<0){const k=['fan','fan','mark','call','fan','rain','mark','fan'][e.n++%8];
    if(k==='fan'){const a=Math.atan2(P.y-24-mid(e),P.x-e.x),n=(rage?6:4)+(G.lv>1?1:0);for(let i=0;i<n;i++)arrow(e,a+(i-(n-1)/2)*.17,[130,165,195][G.lv]);e.cd=1.5*f}
    if(k==='mark'){e.st='mark';e.cd=.85;Z.LN.push({y:e.y,t:.85,only:1})}
    if(k==='call'){toast('დამცველები!');for(let i=0;i<3+G.lv;i++)foe(i%2?'archer':'lancer',W+40+i*26,rand(top(),H-34));e.cd=2*f}
    if(k==='rain'){rain(rage?14:9);e.cd=2.2*f}}}
function bossDown(e){e.dead=0;e.safe=1;e.hp=0;e.st='stand';Z.over=1;Z.B=[];Z.R=[];Z.LN=[];Z.Q=[];G.stop=.5;G.shake=.8;G.flash=.12;puff(e.x,mid(e),40,'#ffd76a',220);for(let i=0;i<4;i++)boom(e.x+rand(-30,30),mid(e)+rand(-30,30),80);toast('ხმლები იშიშვლეთ!',1);talk('ilg','მოდი, მეფეო! ერთი ერთზე!');horn();for(const q of Z.E)if(q!==e){q.d=1;q.v=-240;q.type='lancer'}done(2.6)}

const DIR=[[1,0],[0,1],[-1,0],[0,-1]];
ACT.duel={cap:'8',n:'ორთაბრძოლა',hint:'საითაც ისარია, თითი სწრაფად იქით გაუსვი',
 init(){const hp=[6,5,4][G.lv]+Math.min(2,G.help);G.du={k:0,n:[8,10,12][G.lv],hp,max:hp,st:'wait',t:1.1,T:1,dir:0,bad:0,ox:0,oy:0,z:0,lock:true,sx:0,sy:0,ax:0}},
 up(d){music(d,.118,true);const D=G.du;setHud(D.hp,D.max,D.k/D.n);D.ox*=1-Math.min(1,d*7);D.oy*=1-Math.min(1,d*7);D.z=Math.max(0,D.z-d*1.6);
  {const w=[[.6,'dav','აქ მთავრდება, ილღაზი.'],[8.5,'ilg','კარგად იბრძვი, მეფეო...']][G.tl];if(w&&G.t>w[0]){G.tl++;talk(w[1],w[2])}}
  const [ax,ay]=axis(),kd=ax||ay?DIR.findIndex(q=>q[0]===(ax&&ay?0:ax)&&q[1]===ay):-1;if(kd>=0&&D.ax!==kd&&D.st==='cue')this.go(kd);D.ax=kd;
  D.t-=d;if(D.t>0)return;
  if(D.st==='cue')return this.miss();
  let q;do q=Math.random()*4|0;while(q===D.dir);D.dir=q;D.st='cue';D.hit=D.k%3===2;D.T=D.t=[2,1.45,1.1][G.lv]*(1-.38*D.k/D.n);D.lock=false;D.sx=ptr.x;D.sy=ptr.y;tone(D.hit?660:330,.08,'triangle',.09)},
 tap(p){const D=G.du;D.sx=p.x;D.sy=p.y;D.lock=false},
 drag(p){const D=G.du;if(!ptr.on||D.lock||D.st!=='cue')return;const x=p.x-D.sx,y=p.y-D.sy;if(Math.hypot(x,y)<44)return;D.lock=true;this.go(Math.abs(x)>Math.abs(y)?(x>0?0:2):(y>0?1:3))},
 go(k){const D=G.du;if(k!==D.dir)return this.miss();const [x,y]=DIR[k],an=Math.atan2(y,x)+rand(-.22,.22);D.k++;G.parts=G.parts.filter(p=>!p.txt);D.ox=x*26;D.oy=y*20;D.z=.5;G.score+=60+Math.round(140*D.t/D.T);fx('cut',200,H*.42,{an,r:290,l:.34,col:D.hit?'#ffb13b':'#bfe4ff'});swoosh();clang();buzz(18);sparks(200+x*30,H*.42+y*30,D.hit?46:28,430);kick(x*150,y*150,D.hit?.8:.4);fx('flash',200+x*20,H*.42+y*20,{r:120,l:.2,col:'#fff0c0'});if(D.hit){blast();G.shake=.35;say(200,H*.3,'დაჭრილია!','#ffcf5c',28)}else{G.shake=.16;say(200,H*.3,D.t>D.T*.55?'სწრაფია!':'დაიცავი!','#fff',24)}
  if(D.k>=D.n){D.st='end';G.stop=.7;G.shake=.8;for(const a of[.7,2.4])fx('cut',200,H*.42,{an:a,r:330,l:.8,col:'#ffd76a'});for(let i=0;i<5;i++)boom(200+rand(-90,90),H*.4+rand(-90,90),90);if(!D.bad)award('duel');G.score+=1000;toast('ილღაზი გარბის!',1);talk('ilg','უკან! დავიხიოთ!');horn();cheer(1);return done(2.8)}
  D.st='wait';D.t=[.42,.32,.22][G.lv]},
 miss(){const D=G.du;D.hp--;D.bad++;G.hits++;G.shake=.45;G.flash=.32;D.z=.9;bad();clang();buzz(90);fx('cut',200,H*.5,{an:rand(.5,1.1)*(Math.random()<.5?1:-1),r:310,l:.4,col:'#ff3b22'});sparks(200,H*.5,18,320);kick(rand(-1,1)*200,170,.7);D.st='wait';D.t=.75;D.lock=true;if(D.hp<=0)lose();else say(200,H*.3,'დაგარტყა!','#ff8a70',26)},
 draw(){const D=G.du,m=pic('foe'),k=.66*(1+.03*Math.sin(G.clock*1.4)+D.z*.09+.12*D.k/D.n);c.fillStyle='#174f54';c.fillRect(0,0,W,H);if(m){const w=m.naturalWidth*k,h=m.naturalHeight*k;c.drawImage(m,200-462*k+D.ox+Math.sin(G.clock*2.1)*5,H*.4-640*k+D.oy+Math.abs(Math.sin(G.clock*4))*4,w,h)}
  {const f=flick();lamp(20,H*.72,330*f,'#ffb070',.8*f);lamp(392,H*.62,250*flick(3),'#ff9a5c',.6);lamp(200,H*.3,240,'#fff0dc',.8);relight([[0,[178,150,158]],[.4,[206,168,152]],[1,[150,96,84]]],{v:.36});c.globalCompositeOperation='lighter';c.globalAlpha=.2*f;c.drawImage(soft('#ff8a3c'),-190,H*.72-210,420,420);c.globalAlpha=1;c.globalCompositeOperation='source-over'}
  if(!calm)air('e',H,G.clock);c.fillStyle=grad(H*.5,H,'#0d080700','#0d0807d9','#0d0807');c.fillRect(0,H*.5,W,H*.5);
  if(D.st==='cue'){const u=1-D.t/D.T,y=H*.76,[x,q]=DIR[D.dir],col=D.hit?'#ffb13b':'#efe1bb',b=(G.clock*2.4%1)*16;c.fillStyle='#0d0807c0';c.beginPath();c.arc(200,y,70,0,7);c.fill();c.strokeStyle='#ffffff30';c.lineWidth=10;c.beginPath();c.arc(200,y,70,0,7);c.stroke();c.strokeStyle=u>.65?'#ff4a2a':col;c.beginPath();c.arc(200,y,70,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-u));c.stroke();
   c.save();c.translate(200+x*(b-8),y+q*(b-8));c.rotate(Math.atan2(q,x));c.fillStyle=D.hit?'#ffb13b':'#dc2f1d';c.beginPath();c.moveTo(44,0);c.lineTo(4,-36);c.lineTo(4,-15);c.lineTo(-40,-15);c.lineTo(-40,15);c.lineTo(4,15);c.lineTo(4,36);c.closePath();c.fill();c.lineWidth=3;c.strokeStyle='#efe1bb';c.stroke();c.restore();
   c.font='900 25px Krt,serif';c.textAlign='center';c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#0d0807';const t=up(D.hit?'დაარტყი!':'მოიგერიე!');c.strokeText(t,200,y+112);c.fillStyle=col;c.fillText(t,200,y+112)}
  drawFx();if(D.hp===1)edge('255,30,10',.35+.2*Math.sin(G.clock*7))}};

/* --- endless battle --- */
let endB=0;try{endB=+localStorage.getItem('didgori-end')||0}catch(e){}
ACT.endless={cap:'<i class="inf">8</i>',n:'უსასრულო',hint:'რამდენ ტალღას გაუძლებ?',
 init(){arena('ride');Z.wave=0;Z.mul=1;Z.ends=1;const k=G.ck;G.ck=null;if(k){G.t=15*(k.w-1);Z.wave=k.w-1;Z.dt=G.t+5;G.pow=k.pow;G.score=k.score}},
 spawn(d){const w=1+Math.floor(G.t/15);if(w!==Z.wave){Z.wave=w;Z.mul=1+.25*(w-1);toast('ტალღა '+w,1);horn();if(w>1&&w>=(SV.e[G.lv]?.w||0)){SV.e[G.lv]={w,pow:G.pow,score:G.score};keep()}if(w===6)award('wave');if(w===4||w===8)dropCard(5);if(w>1){const E=[()=>stampede(1+Math.min(2,w>>2)),()=>rain(8+w*2),wall,motoRun,()=>foe('ban',W+50,H*.6)];after(2.6,E[(w-2)%5]);after(8.5,E[[2,0,4,1,0,2][w%6]]);if(w>5)after(12,()=>stampede(2));Z.K.push({k:['fire','bread','quiver','shield','kip'][w%5],x:W-26,y:H*.66,t:0});talk(...pickOne([['mon','კიდევ მოდიან!'],['kip','სტეპი არ ნებდება!'],['dem','მამა, შენთან ვარ!'],['frank','ეს უკვე მომწონს!']]))}}
  Z.next-=d;if(Z.next<=0&&Z.E.length<15+Math.min(12,w*1.5)){const y=rand(top(),H-30),n=pickOne(w<2?['lancer','lancer','spear']:w<4?['lancer','spear','archer','lancer']:['lancer','scout','archer','heavy','lancer']);if(n==='lancer'&&Math.random()<.5){const q=cl(y,top()+30,H-60);for(let i=0;i<3;i++)foe('lancer',W+40+Math.abs(i-1)*30,q+(i-1)*34)}else if(n==='scout'&&Z.E.filter(e=>e.type==='scout').length>1)foe('lancer',W+40,y);else foe(n,W+40,y);Z.next=[1.15,.82,.64][G.lv]*Math.max(.26,1.06-.1*w)}},
 up(d){music(d,Math.max(.1,.128-.003*Z.wave),true);shooter(d);if(G.run)setHud(Z.P.hp,Z.max,G.t%15/15)},draw:drawShooter,drag:dragHero,space:blow};
function endOver(){const s=G.score,w=Z.wave,rec=s>endB,k=SV.e[G.lv];if(k){k.score=0;keep()}const t=where.endless();if(rec){endB=s;try{localStorage.setItem('didgori-end',s)}catch(e){}}G.scene='lose';const pts=army(Math.min(100,8*w)),chl=chL('endless',s);count('mini');const view=()=>{show(`<div class="sheet"><span class="big">${s.toLocaleString('ru-RU')}</span><p>${rec?'ახალი რეკორდი! ':`რეკორდი: ${endB.toLocaleString('ru-RU')}. `}ტალღა: ${w}</p>${chl}${t?more('k',t)+'<button class="opt" id="a">თავიდან დაწყება</button>':'<button class="go" id="a">კიდევ ერთხელ</button>'}${shB()}${armyB(pts)}<button class="txt" id="b">მთავარი გვერდი</button></div>`);armyGo(view);if(t)$('k').onclick=()=>cont('endless');$('a').onclick=()=>{fresh();horn();play('endless',true)};$('b').onclick=home;poster(s.toLocaleString('ru-RU'),`უსასრულო ბრძოლა. ტალღა: ${w}`);shGo(lang==='en'?`Didgori 1121, endless battle: wave ${w}, ${s} points. How long can you last?`:`დიდგორი 1121, უსასრულო ბრძოლა: ტალღა ${w}, ${s} ქულა. შენ რამდენს გაუძლებ?`,link('c/',`endless.${s}.${G.lv}`))};view()}

/* ================= three more rounds ================= */
/* --- the drum: the rhythm of khorumi, five beats (3 + 2) --- */
// one bar: [beat, side]; side 0 = middle of the drum (left), 1 = edge (right), 2 = both
const BARS=[[[0,0],[3,1]],[[0,0],[2,1],[3,0]],[[0,0],[3,1],[4,1]],[[0,0],[1,0],[3,1]],[[0,0],[2,1],[3,0],[4,1]],[[0,2],[3,2]]];
const TUNE=[294,0,0,349,0,330,0,294,262,0,294,0,349,392,0,349,330,0,294,0],DX=[104,296],DN=['ბუმ','ტაკ'],DC=['#e2391f','#f0b02e'];
const doliY=()=>H*.815;
function doli(x,y,b,s){const r=80,e=.36,h=92;c.save();c.translate(x,y+b*5);c.fillStyle='#120907';c.beginPath();c.ellipse(0,0,r+5,(r+5)*e,0,3.1416,0);c.lineTo(r*.86+5,h);c.lineTo(-r*.86-5,h);c.fill();
  const g=c.createLinearGradient(-r,0,r,0);g.addColorStop(0,'#34170c');g.addColorStop(.32,'#b0592d');g.addColorStop(.62,'#8a3f20');g.addColorStop(1,'#260f08');c.fillStyle=g;c.beginPath();c.ellipse(0,0,r,r*e,0,3.1416,0);c.lineTo(r*.86,h);c.lineTo(-r*.86,h);c.fill();
  c.strokeStyle='#ecdcb4';c.lineWidth=3;c.lineJoin='round';c.beginPath();for(let i=0;i<=12;i++){const u=i/12*2-1,q=i%2;c.lineTo(u*r*(q?.9:1),q?h*.86:Math.sqrt(1-u*u)*r*e+3)}c.stroke();
  c.fillStyle='#4a2111';c.beginPath();c.ellipse(0,0,r+3,(r+3)*e,0,0,7);c.fill();const k=c.createRadialGradient(-14,-6,4,0,0,r);k.addColorStop(0,'#fff6df');k.addColorStop(.6,'#ecd3a4');k.addColorStop(1,'#bd9158');c.save();c.scale(1,e);c.fillStyle=k;c.beginPath();c.arc(0,b*12,r-5,0,7);c.fill();c.lineWidth=9;c.strokeStyle=DC[s]+(b>.12?'ff':'a0');c.beginPath();c.arc(0,b*12,s?r-14:30,0,7);c.stroke();c.restore();c.restore()}
ACT.drum={cap:'4',n:'დოლი',hint:'ნიშანი დოლზე რომ დაეცემა, დაჰკარი: მარცხნივ ბუმ, მარჯვნივ ტაკ',lose:'მოუსმინე რიტმს და ნუ აჩქარდები.',
 init(){arena('ride');const e=[.28,.235,.2][G.lv],N=[24,31,38][G.lv],q=G.dr={e,N,t0:2.8,L:[],n:-99,m:100,c:0,mc:0,ok:0,b:[0,0],v:[0,0],end:0,sp:-1};
  for(let b=0;b<N;b++){const u=b/N,big=b%8===7&&G.lv>0,P=b<4?0:big?5:Math.random()*Math.min([3,5,5][G.lv],2+u*5)|0;for(const [k,s] of BARS[P])for(const z of s===2?[0,1]:[s])q.L.push({t:q.t0+(b*5+k)*e,s:z,st:0})}q.T=q.t0+N*5*e},
 up(d){const q=G.dr,e=q.e,gw=[.2,.16,.135][G.lv];for(let i=0;i<2;i++){q.v[i]+=(-q.b[i]*620-q.v[i]*21)*d;q.b[i]+=q.v[i]*d}
  const n=Math.floor((G.t-q.t0)/e);if(n!==q.n){q.n=n;const k=((n%5)+5)%5,b=Math.floor(n/5);if(n>=-5&&n<q.N*5){hiss(.03,k?.02:.05,6200);if(k===0){tone(73.5,e*5.1,'sawtooth',.022);tone(110,e*5.1,'sawtooth',.015)}const f=n>=0&&TUNE[(b%4)*5+k];if(f)tone(f,.34,'triangle',.075);if(n<0&&(k===0||k===3)){snd('tak',.5);say(200,H*.46,k?'2':'3','#ffe08a',64)}}}
  for(const [t,w,l] of [[.7,'mon','ხორუმის რიტმი: სამი და ორი!'],[q.T*.4,'kip','ასე გააგრძელე! მიწა ზანზარებს!'],[q.T*.75,'alan','ცხენებიც კი ცეკვავენ!']])if(G.t>t&&q.sp<t){q.sp=t;talk(w,l)}
  for(const a of q.L)if(!a.st&&G.t>a.t+gw){a.st=2;q.c=0;q.m-=[5,7,9][G.lv];say(DX[a.s],doliY()-64,'გამოგრჩა','#ff8a70',20);thud(DX[a.s],.3);G.shake=.1}
  if(q.m<=0){G.hits++;return lose()}
  setHud(Math.ceil(q.m/20),5,G.t/q.T);
  if(!q.end&&G.t>q.T+.35){q.end=1;const ac=q.ok/q.L.length;G.score+=Math.round(ac*1000/50)*50;if(ac>.9)G.bon++;for(const x of DX)boom(x,doliY()-10,60);toast('წინ!',1);talk('dav','მეფის ნიშანია! ყველა ერთად!');horn();cheer(1);kick(0,-80,.8);q.b=[0,0];done(2.4)}},
 tap(p){this.hit(p.x<200?0:1)},key(k){if(k==='ArrowLeft'||k==='a')this.hit(0);if(k==='ArrowRight'||k==='d')this.hit(1)},
 space(){const a=G.dr.L.find(a=>!a.st);this.hit(a?a.s:0)},
 hit(s){const q=G.dr,x=DX[s],y=doliY();if(q.end)return;q.v[s]=24;if(s){if(!snd('tak',.8,{x,gap:.02}))tone(640,.08,'square',.05,300)}else drum(.62);buzz(10);let b=null,m=9;for(const a of q.L){if(a.t>G.t+1)break;if(!a.st&&a.s===s){const z=Math.abs(a.t-G.t);if(z<m){m=z;b=a}}}
  if(!b||m>[.2,.16,.135][G.lv]){q.m=Math.max(1,q.m-1);return}b.st=1;q.ok++;q.c++;q.mc=Math.max(q.mc,q.c);if(q.c===40)award('drum');const P=m<[.095,.075,.06][G.lv],k=1+Math.min(3,q.c/10|0);G.score+=(P?20:10)*k;q.m=Math.min(100,q.m+(P?4:2));
  say(x,y-66,P?'ზუსტად!':b.t>G.t?'ადრეა':'კარგია!',P?'#ffe08a':'#fff',P?24:19);fx('ring',x,y,{r:P?150:104,col:DC[s],l:.4,w:P?10:6,flat:.4});fx('flash',x,y-8,{r:P?120:80,l:.18,col:DC[s]});sparks(x,y-6,P?16:7,P?330:210,H);kick(0,P?46:24,P?.12:0);if(q.c%10===0){toast(q.c+' ზედიზედ!');cheer(.5)}},
 draw(){const q=G.dr,y1=doliY(),p=mixP(PAL.gold,PAL.set,cl(G.t/q.T,0,1)*.6),ph=(G.t-q.t0)/q.e,ba=((ph%5)+5)%5,hop=Math.max(0,Math.sin((ba<3?ba/3:(ba-3)/2)*3.1416)),pw=q.m/100;SH={x:p.x*.6,y:p.y,a:p.a};land(p);
  // the army answers the drum: the better the rhythm, the more people come and the higher they jump
  const N=8+Math.round(16*pw),Y0=hy(),A2=[];for(let i=0;i<N;i++){const r=i%3,k=i/3|0,x=26+k*50+(r%2)*22,y=Y0+48+r*46;A2.push([y,()=>{const z=G.t<q.t0?0:hop*(5+9*pw)*(.8+(i*37%10)/22);spr(['gs','gc','kip','ga','gc','alan','frank','gs'][(i*5+r)%8],x,y,sz(y)*.86,1,{t:0,z});if(i%7===2)spr('flag',x+18,y-1,sz(y)*.8,1,{sw:3,ph:i,z:z*.6,flat:1})}])}A2.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());
  for(const s of[0,1])lamp(DX[s],y1,170,'#ffe3b0',.35+Math.abs(q.b[s])*.65);if(hop>.9&&G.run&&Math.random()<.5&&G.t>q.t0)dust(rand(20,380),Y0+rand(50,150),12);
  drawFx(0);drawParts(0);PL=1;c.fillStyle=grad(H*.5,H,'#0d080700','#0d0807b0','#0d0807e0');c.fillRect(-9,H*.5,W+18,H*.5+9);
  const y0=Y0+18;for(const s of[0,1]){const x=DX[s],g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#0d080700');g.addColorStop(1,'#0d0807c8');c.fillStyle=g;c.beginPath();c.moveTo(x-24,y0);c.lineTo(x+24,y0);c.lineTo(x+46,y1);c.lineTo(x-46,y1);c.fill();if(q.b[s]>.1){c.globalAlpha=Math.min(.5,q.b[s]*.6);c.fillStyle=grad(y0,y1,DC[s]+'00',DC[s]);c.fill();c.globalAlpha=1}doli(x,y1,q.b[s],s)}
  relight([[0,p.s],[Y0/H,p.m],[Y0/H+.14,p.g],[1,[255,240,220]]],{cl:.25,y0:Y0,v:.3});flames();sunGlow(p.lx,Y0*p.ly,p.sun);
  const T=[1.75,1.5,1.3][G.lv];for(let i=q.L.length;i--;){const a=q.L[i],u=1-(a.t-G.t)/T;if(a.st===1||u<0||u>1.12)continue;const x=DX[a.s],y=y0+(y1-y0)*u,k=.55+.45*Math.min(1,u),r=33*k;c.globalAlpha=a.st?.25:Math.min(1,u*6);c.fillStyle='#0d0807';c.beginPath();c.ellipse(x,y+3,r+4,(r+4)*.62,0,0,7);c.fill();c.fillStyle=DC[a.s];c.beginPath();c.ellipse(x,y,r,r*.62,0,0,7);c.fill();c.fillStyle='#ffffff50';c.beginPath();c.ellipse(x,y-r*.16,r*.72,r*.3,0,0,7);c.fill();c.fillStyle='#1b0c07';c.font=`900 ${18*k}px Krt,serif`;c.textAlign='center';c.fillText(up(L(DN[a.s])),x,y+6.500*k)}c.globalAlpha=1;
  drawFx(1);if(q.c>4){c.font='900 40px Krt,serif';c.textAlign='center';c.lineWidth=7;c.lineJoin='round';c.strokeStyle='#0d0807';c.strokeText('×'+q.c,200,y1+4);c.fillStyle='#ffb13b';c.fillText('×'+q.c,200,y1+4)}
  if(q.m<30)edge('255,30,10',.3+.18*Math.sin(G.clock*7))}};
/* --- Tbilisi 1122: a stone thrower against the walls. Heights are counted from the ground up, so y is negative in the air --- */
const BW=20,BH=17,FX0=192,HILL=34,SG=520,FORT=[{h:[0,0,3,3,7,7,7,3,3,0],f:[5]},{h:[6,6,6,3,3,4,3,3,7,7],f:[1,8]},{h:[5,5,4,4,8,9,8,4,6,6],f:[0,5,9]}];
const gY=()=>H*.8,PV=[62,-64],AL=64,R0=[PV[0]+AL*Math.cos(-1.2),PV[1]+AL*Math.sin(-1.2)];
{const b=(base,dk,lt,win)=>(r,g)=>{r(0,0,20,17,'#2a2019');r(1,1,18,15,base);r(1,1,18,3,lt);r(1,13,18,3,dk);r(3,6,5,2,dk);r(12,9,4,2,dk);r(9,5,2,1.5,lt);if(win){r(7,3,6,10,'#17100c');r(8,4,4,8,'#ffb648')}};Object.assign(CHD,{k0:[20,17,b('#b9a57f','#957f5c','#d6c6a2')],k1:[20,17,b('#ad9871','#8b7451','#cbb98f')],k2:[20,17,b('#c3b08a','#9e8963','#e0d1ae')],kw:[20,17,b('#b9a57f','#957f5c','#d6c6a2',1)],kt:[20,17,r=>{r(0,0,20,17,'#20130b');r(1,1,18,4,'#8d5f35');r(1,6,18,4,'#7a4f2a');r(1,11,18,5,'#6a4323');r(3,2,8,1,'#b07d49');r(9,7,7,1,'#a06f3e')}]})}
let sgAt=0;
ACT.siege={cap:'1',n:'თბილისი',hint:'გასწიე თითი უკან და გაუშვი. ჩამოაგდე დროშები!',lose:'ამ კედელს თავიდან შეუტიე. ახლა ერთი ქვა მეტი გექნება.',
 init(){const q=G.sg={st:!G.solo&&G.help?sgAt:0,n:0,C:[],F:[],s:null,a:.95,p:.55,aim:null,show:0,fire:0,arm:0,wind:0,wt:0,sl:1,sh:0,left:0,fires:[],down:0,over:0};q.fl=Array.from({length:LQ?26:60},()=>[rand(0,W),rand(0,1),rand(.5,1)]);this.wall()},
 wall(){const q=G.sg,s=q.st;let f=FORT[s];if(!f||G.solo&&s>2){const h=Array.from({length:10},()=>3+Math.random()*2|0),T=pickOne([[1,5,8],[0,4,8],[2,6,9]]);for(const t of T){const k=6+Math.random()*4|0;for(let i=-1;i<2;i++)if(h[t+i]!=null&&(i||1))h[t+i]=k-(i?Math.random()*2|0:0)}f={h,f:T}}
  q.C=f.h.map((n,x)=>Array.from({length:n},(_,i)=>{const wood=n>5&&i>=n-2,win=!wood&&n>5&&i===n-4&&x%2;return{k:wood?'kt':win?'kw':'k'+(x*7+i*5)%3,y:-HILL-(i+1)*BH,vy:0,hp:wood?1:[1,2,2][G.lv]}}));q.F=f.f.map(x=>({x,n:f.h[x],y:-HILL-f.h[x]*BH,d:0,r:0,vy:0}));
  q.n=G.solo?(s?Math.min(10,q.n+5):6):[[5,7,9],[4,7,9],[4,6,8]][G.lv][s]+Math.min(3,G.help);q.wind=s&&G.lv+s>1?rand(28,40+18*G.lv)*(Math.random()<.5?-1:1):0;q.sl=1;q.s=null;q.sh=0;q.over=0;
  if(s)toast(G.solo?'ციხე '+(s+1):s===2?'ბოლო კედელი!':'მეორე კედელი!',1);if(s<3||q.wind)s&&talk(...(s===1?['kip',q.wind?'ქარი ამოვარდა! თოვლს უყურე!':'ახლა ორი დროშაა!']:['dem',s===2?'მამა, ბოლო კედელია!':'თოვლს უყურე, ქარია!']))},
 vel(){const q=G.sg,v=235+q.p*430;return[Math.cos(q.a)*v,-Math.sin(q.a)*v]},
 ready(){const q=G.sg;return!q.s&&q.fire<=0&&q.wt<=0&&q.sl<.03&&q.n>0&&!q.over},
 tap(p){if(this.ready())G.sg.aim={x:p.x,y:p.y,l:0}},
 drag(p){const q=G.sg,m=q.aim;if(!m||!ptr.on)return;const x=m.x-p.x,y=p.y-m.y,l=Math.hypot(x,y);m.l=l;if(l<16)return;q.a=cl(Math.atan2(y,Math.max(x,1)),.2,1.46);q.p=cl((l-16)/140,0,1);q.show=1},
 key(){},space(){if(this.ready())this.go()},
 go(){const q=G.sg;q.fire=.2;q.aim=null;swoosh();snd('block',.5)},
 // a hit: d = damage to this block
 hurt(x,i,d,vx,vy){const q=G.sg,b=q.C[x][i];if(!b)return;b.hp-=d;const X=FX0+x*BW+BW/2,Y=gY()+b.y+BH/2;if(b.hp>0){G.score+=5;return}q.C[x].splice(i,1);G.score+=b.k==='kt'?15:20;spill(X,Y,gY()-HILL+rand(4,26),[b.k],90,vx*.28);const p=G.parts[G.parts.length-1];if(p&&p.im===b.k){p.vy+=vy*.2;p.l=1.5}for(let j=0;j<2;j++)dust(X,Y,15,'#cfc3ad');clods(X,Y,LQ?1:3,190,gY()-10,['#b9a57f','#8b7451','#d6c6a2'])},
 bang(X,Y){const q=G.sg;boom(X,gY()+Y,74);q.fires.push([X,Y,2.6]);for(let x=0;x<10;x++)for(let i=q.C[x].length;i--;){const b=q.C[x][i],dx=FX0+x*BW+BW/2-X,dy=b.y+BH/2-Y,r=Math.hypot(dx,dy);if(r<58)this.hurt(x,i,r<36?3:2,dx*9,dy*9-120)}},
 flag(f){if(f.d)return;f.d=1;f.vy=-130;G.score+=300;const x=FX0+f.x*BW+10;say(x,gY()+f.y-34,'+300','#ffe08a',25);good();cheer(.7);fx('flash',x,gY()+f.y-16,{r:90,l:.25});kick(0,-40,.3)},
 end(){const q=G.sg;q.s=null;q.wt=.75},
 up(d){const q=G.sg,g0=gY();music(d,.17,false);if(!q.hi){q.hi=1;if(!q.st)talk('mon','ჩამოაგდე დროშა! ქვა მზად არის!')}q.sl*=Math.max(0,1-d*5);if(q.sl<.02)q.sl=0;q.wt-=d;q.fires=q.fires.filter(f=>(f[2]-=d)>0);
  for(const f of q.fl){f[0]+=(q.wind*1.5-14)*f[2]*d;f[1]+=(.1+.09*f[2])*d;if(f[1]>1){f[1]=0;f[0]=rand(0,W)}f[0]=(f[0]+W)%W}
  const [ax,ay]=axis();if((ax||ay)&&this.ready()){q.p=cl(q.p+ax*d*.6,0,1);q.a=cl(q.a-ay*d*.9,.2,1.46);q.show=1}
  if(q.aim&&!ptr.on){if(q.aim.l>=16&&this.ready())this.go();else q.aim=null}
  if(q.fire>0){q.fire-=d;q.arm=Math.min(1,q.arm+d*7);if(q.fire<=0){const [vx,vy]=this.vel();q.arm=1;q.s={x:R0[0],y:R0[1],vx,vy,k:q.n===1||G.solo&&q.n%4===0?1:0,t:0,b:0,r:0};q.n--;q.sh++;q.show=0;drum(.6);kick(-60,40,.2);G.shake=.12;puff(R0[0],g0+R0[1],6,'#e9e4d8',90)}}else if(!q.s&&q.wt<=0)q.arm=Math.max(0,q.arm-d*1.6);
  // the stone in the air
  let s=q.s;if(s){s.t+=d;s.r+=d*7;for(let k=0;k<2&&q.s;k++){const e=d/2;s.vy+=SG*e;s.vx+=q.wind*e;s.x+=s.vx*e;s.y+=s.vy*e;const R=8;
    if(s.x>W+30||s.x<-30){this.end();break}
    for(const f of q.F)if(!f.d&&!f.w&&Math.abs(s.x-(FX0+f.x*BW+10))<12&&s.y>f.y-40&&s.y<f.y){f.w=1;s.vx*=.8;say(s.x,g0+f.y-48,'დაბლა, კოშკს!','#fff',19);clang()}
    let hit=0;const x0=Math.floor((s.x-R-FX0)/BW),x1=Math.floor((s.x+R-FX0)/BW);for(let x=Math.max(0,x0);x<=Math.min(9,x1)&&!hit;x++)for(let i=0;i<q.C[x].length;i++){const b=q.C[x][i],L0=FX0+x*BW,nx=cl(s.x,L0,L0+BW),ny=cl(s.y,b.y,b.y+BH),dx=s.x-nx,dy=s.y-ny;if(dx*dx+dy*dy>R*R)continue;hit=1;if(s.k){this.bang(s.x,s.y);this.end();break}
      const v=Math.hypot(s.vx,s.vy),dm=v>430?3:v>210?2:v>90?1:0,ox=s.vx,oy=s.vy,X=s.x,Y=s.y,hp=b.hp;if(dm){if(!snd('crash',.5,{x:X,gap:.05}))thud(X,.8);sparks(X,g0+Y,4,150,g0);fx('flash',X,g0+Y,{r:54,l:.12,col:'#fff0c8'});G.shake=Math.max(G.shake,.2);kick(ox*.12,40);const side=[[x-1,i],[x+1,i],[x,i+1],[x,i-1]];this.hurt(x,i,dm,ox,oy);if(v>330)for(const [a,j] of side)if(q.C[a]?.[j]&&Math.random()<.6)this.hurt(a,Math.min(j,q.C[a].length-1),1,ox*.6,oy*.6)}
      if(dm>=hp){s.vx*=.6;s.vy*=.6}else if(Math.abs(dx)>Math.abs(dy)||!dx&&!dy&&Math.abs(ox)>Math.abs(oy)){s.vx=-ox*.3;s.vy*=.7;s.x+=dx<=0?-2:2}else{s.vy=-oy*.32;s.vx*=.62;s.y+=dy<=0?-2:2}s.b+=.25;break}
    if(!q.s)break;const gh=s.x>182?-HILL:s.x>168?-HILL*(s.x-168)/14:0;if(s.y>gh-R){s.y=gh-R;if(s.k){this.bang(s.x,s.y);this.end();break}s.b++;const v=Math.abs(s.vy);clods(s.x,g0+gh-3,LQ?3:7,Math.min(260,v*.7),g0+gh,['#eef3f8','#cfd9e6','#8c7a60']);dust(s.x,g0+gh,16,'#e4ebf3');thud(s.x,.5);if(s.b<2)scarS(s.x,gh);s.vy*=-.34;s.vx*=.55}
    if(s.b>=3||s.t>5||Math.hypot(s.vx,s.vy)<34&&s.b>=1)this.end()}}
  // blocks without support fall and break
  let mv=0;for(let x=0;x<10;x++){let fl=-HILL;const C=q.C[x];for(let i=0;i<C.length;i++){const b=C[i],y=fl-BH;if(b.y<y-.5){mv=1;b.vy+=900*d;b.y+=b.vy*d;if(b.y>=y){const v=b.vy;b.y=y;b.vy=0;if(v>120){dust(FX0+x*BW+10,g0+fl,14,'#d9d2c4');thud(FX0+x*BW,.35);if(v>170){b.hp--;if(b.hp<=0){this.hurt(x,i,0,rand(-120,120),-90);i--;continue}}}}}else{b.y=y;b.vy=0}fl=b.y}}
  for(const f of q.F){const C=q.C[f.x],t=C.length?C[C.length-1].y:-HILL;if(!f.d){if(f.y<t-.5){f.vy+=900*d;f.y=Math.min(t,f.y+f.vy*d);mv=1}else f.vy=0;if(C.length<=f.n-(G.solo||G.lv?3:2))this.flag(f)}else if(f.d<2){f.vy+=900*d;f.y+=f.vy*d;f.r=Math.min(1.9,f.r+d*3.4);if(f.y>-HILL+6){f.y=-HILL+6;f.d=2;dust(FX0+f.x*BW+20,g0-HILL,14,'#e4ebf3')}}}
  const dn=q.F.filter(f=>f.d).length;q.down=dn;setHud(0,0,G.solo?dn/q.F.length:(q.st+dn/q.F.length)/3);
  if(!q.over&&dn===q.F.length){q.over=1;q.wt=1.7;q.left+=q.n;if(q.n)G.score+=q.n*100;toast(q.n?'დარჩა ქვა: '+q.n:'ეს კედელი აღებულია!');horn();return}
  if(q.over&&q.wt<=0){if(!G.solo&&q.st===2){q.over=2;q.wt=99;sgAt=0;if(q.left>=6)award('siege');for(const x of[210,290,370])boom(x,g0-60,70);toast('თბილისი ჩვენია!',1);talk('dav','თითქმის 400 წლის შემდეგ!');cheer(1);return done(2.8)}q.st++;return this.wall()}
  if(!q.over&&!q.s&&q.fire<=0&&q.wt<=0&&!mv&&q.n<=0){sgAt=q.st;return lose()}},
 draw(){const q=G.sg,g0=gY(),m=pic('pano'),t=G.clock,off=q.sl*260;c.fillStyle='#b9c4d6';c.fillRect(-9,-9,W+18,H+18);if(m){const k=(g0+6)/560;c.drawImage(m,560,70,(W+18)/k,560,-9,-9,W+18,g0+15)}c.fillStyle='#dde6f270';c.fillRect(-9,-9,W+18,g0+18);c.fillStyle=grad(g0-150,g0,'#e8eef600','#e8eef6d0');c.fillRect(-9,g0-150,W+18,152);
  c.fillStyle='#d3ddea';c.beginPath();c.moveTo(-9,g0+2);for(let x=-9;x<=W+9;x+=12)c.lineTo(x,g0-16-14*Math.sin(x*.021+1)-6*Math.sin(x*.06));c.lineTo(W+9,g0+2);c.fill();
  c.fillStyle=grad(g0-4,H,'#f1f5fa','#c3cfdf','#a9b7cc');c.fillRect(-9,g0-3,W+18,H-g0+12);for(let i=0;i<7;i++){c.globalAlpha=.3;c.drawImage(soft('#8fa2bf'),(i*83)%W-70,g0+18+(i*31)%Math.max(20,H-g0-20),170,26)}c.globalAlpha=1;
  // hill and walls
  c.save();c.translate(off,g0);c.fillStyle='#2a211a';c.beginPath();c.moveTo(160,4);c.lineTo(184,-HILL-3);c.lineTo(420,-HILL-5);c.lineTo(420,12);c.fill();c.fillStyle=grad(-HILL,6,'#8d7f6c','#54493c');c.beginPath();c.moveTo(165,2);c.lineTo(186,-HILL);c.lineTo(420,-HILL-2);c.lineTo(420,8);c.fill();c.strokeStyle='#3b3128';c.lineWidth=2;c.beginPath();for(let i=0;i<9;i++){const x=190+i*26;c.moveTo(x,-HILL+4);c.lineTo(x+7,-18);c.lineTo(x+1,-3)}c.stroke();c.fillStyle='#f4f8fc';c.beginPath();c.moveTo(180,-HILL+7);for(let i=0;i<=20;i++)c.lineTo(182+i*12,-HILL+3+(i%2)*4);c.lineTo(420,-HILL-7);c.lineTo(188,-HILL-5);c.fill();
  for(let x=0;x<10;x++){const C=q.C[x],X=FX0+x*BW;C.forEach((b,i)=>{c.drawImage(chunk(b.k),X-.3,b.y-.3,BW+.6,BH+.6);if(b.hp<(b.k==='kt'?1:[1,2,2][G.lv])){c.strokeStyle='#1c140ecc';c.lineWidth=1.8;c.beginPath();c.moveTo(X+4,b.y+1);c.lineTo(X+9,b.y+7);c.lineTo(X+7,b.y+11);c.lineTo(X+13,b.y+16);c.moveTo(X+9,b.y+7);c.lineTo(X+16,b.y+5);c.stroke()}if(b.k==='kw')lamp(X+10+off,g0+b.y+8,34,'#ffd79a',.7);if(i===C.length-1){if(x%2===0){c.fillStyle='#2a2019';c.fillRect(X+4,b.y-8,12,9);c.fillStyle='#c3b08a';c.fillRect(X+5,b.y-7,10,8)}c.fillStyle='#f6fafd';c.fillRect(X,b.y-2.5,BW,4);if(x%2===0)c.fillRect(X+4,b.y-10,12,3.5)}})}
  for(const f of q.F){f.w=f.w?Math.max(0,f.w-.02):0;const X=FX0+f.x*BW+10,w=Math.sin(t*5+f.x)*3,dir=q.wind<0?-1:1;c.save();c.globalAlpha=f.d===2?.5:1;c.translate(X,f.y);c.rotate(f.r+Math.sin(t*22)*f.w*.3);c.strokeStyle='#1c120c';c.lineWidth=4;c.beginPath();c.moveTo(0,0);c.lineTo(0,-40);c.stroke();c.fillStyle='#0f2f33';c.beginPath();c.moveTo(0,-42);c.lineTo(dir*31,-34+w);c.lineTo(0,-20);c.fill();c.fillStyle='#2f9aa3';c.beginPath();c.moveTo(dir,-39);c.lineTo(dir*26,-33+w);c.lineTo(dir,-23);c.fill();c.restore()}
  c.restore();for(const [x,y] of q.fires)flame(x,g0+y+8,1,x);
  // our side: crew, fire, the thrower
  SH={x:.7,y:.24,a:.36};spr('gs',22,g0+22,.95,1,{t:q.arm*4});spr('fire',128,g0+38,.55,1,{flat:1});flame(128,g0+34,.7,2);
  const an=2.55+(Math.PI*2-1.2-2.55)*(q.arm<1&&q.fire>0?q.arm*q.arm:q.arm)-(q.aim||q.show&&q.arm<.05?q.p*.16:0),px=PV[0],py=g0+PV[1],tx=px+Math.cos(an)*AL,ty=py+Math.sin(an)*AL,sx=px-Math.cos(an)*26,sy=py-Math.sin(an)*26;
  c.lineCap='round';c.lineJoin='round';const beam=(w,...P)=>{for(const [k,z] of[['#1d110a',w+4],['#8a5a30',w],['#b98149',w*.3]]){c.strokeStyle=k;c.lineWidth=z;c.beginPath();P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}};c.fillStyle='#0a061040';c.beginPath();c.ellipse(74,g0+13,74,8,0,0,7);c.fill();beam(7,[14,g0+8],[118,g0+8]);beam(6,[28,g0+6],[px,py],[98,g0+6]);beam(5,[40,g0-24],[86,g0-24]);
  c.fillStyle='#1d110a';c.fillRect(sx-14,sy-2,28,26);c.fillStyle='#6b4a2e';c.fillRect(sx-11,sy+1,22,20);c.fillStyle='#8f8a82';for(let i=0;i<4;i++){c.beginPath();c.arc(sx-7+i*5,sy+1+(i%2)*2,5,0,7);c.fill()}beam(6,[sx,sy],[tx,ty]);c.fillStyle='#1d110a';c.beginPath();c.arc(px,py,7,0,7);c.fill();c.fillStyle='#c39a56';c.beginPath();c.arc(px,py,3.5,0,7);c.fill();
  const ball=(x,y,r,k,rot=0)=>{c.save();c.translate(x,y);c.rotate(rot);c.fillStyle='#17110e';c.beginPath();c.arc(0,0,r+2,0,7);c.fill();c.fillStyle=k?'#7a3a1c':'#8d8880';c.beginPath();c.arc(0,0,r,0,7);c.fill();c.fillStyle=k?'#ffb648':'#c4c0b8';c.beginPath();c.arc(-r*.3,-r*.35,r*.42,0,7);c.fill();c.restore()},nk=q.n===1||G.solo&&q.n%4===0;
  if(!q.s&&q.n>0&&(q.arm<.2||q.fire>0)&&!q.over){ball(tx,ty-4,8,nk);if(nk)flame(tx,ty-6,.45,1)}spr('ga',150,g0+52,.95,1,{t:0});spr('flag',14,g0+62,.9,1,{sw:q.wind?4:1.5});
  drawFx(0);drawParts(0);PL=1;relight([[0,[206,214,240]],[g0/H-.25,[242,232,236]],[g0/H,[250,244,246]],[1,[206,216,240]]],{v:.3,cl:.2,y0:g0});flames();sunGlow(330,H*.2,.4,'#ffe0b8');
  const s=q.s;if(s){for(let i=1;i<6;i++){c.globalAlpha=.2*(1-i/6);ball(s.x-s.vx*i*.012,g0+s.y-s.vy*i*.012,8-i*.7,s.k)}c.globalAlpha=1;ball(s.x,g0+s.y,8,s.k,s.r);if(s.k){fx('fire',s.x,g0+s.y,{r:12,l:.3,vy:-20});c.globalCompositeOperation='lighter';c.drawImage(soft('#ff8a2c'),s.x-26,g0+s.y-26,52,52);c.globalCompositeOperation='source-over'}}
  drawFx(1);c.fillStyle='#fff';for(const [x,y,z] of q.fl){c.globalAlpha=.35+.5*z;const r=1+z*1.7;c.fillRect(x,y*H,r,r)}c.globalAlpha=1;
  // aim: where the stone will go at first
  if((q.aim&&q.aim.l>=16||q.show)&&this.ready()){let [vx,vy]=this.vel(),x=R0[0],y=R0[1];const n=[34,22,13][G.lv];for(let i=0;i<n;i++){for(let k=0;k<3;k++){const e=1/60*.9;vy+=SG*e;vx+=q.wind*e;x+=vx*e;y+=vy*e}if(y>0||x>W)break;const r=4.2*(1-i/n*.55);c.globalAlpha=1-i/n*.75;c.fillStyle='#0d0807';c.beginPath();c.arc(x,g0+y,r+1.6,0,7);c.fill();c.fillStyle='#ffe08a';c.beginPath();c.arc(x,g0+y,r,0,7);c.fill()}c.globalAlpha=1;
    c.fillStyle='#0d0807b0';c.fillRect(20,g0+80,104,11);c.fillStyle=q.p>.8?'#ff5a2a':'#ffb13b';c.fillRect(22,g0+82,100*q.p,7)}
  else if(this.ready()&&!q.sh&&G.run){const u=(t*.7)%1,e=u<.75?u/.75:1;c.globalAlpha=u<.75?1:(1-u)*4;c.strokeStyle='#efe1bb';c.lineWidth=4;c.setLineDash([3,9]);c.beginPath();c.moveTo(240,g0+40);c.lineTo(240-90*e,g0+40+70*e);c.stroke();c.setLineDash([]);c.fillStyle='#efe1bb';c.beginPath();c.arc(240-90*e,g0+40+70*e,15,0,7);c.fill();c.globalAlpha=1}
  for(let i=0;i<q.n;i++)ball(W-20-i*25,H-24,8.5,i===0&&!G.solo||G.solo&&(i+1)%4===0||i===0);
  if(q.wind){const n=Math.min(3,1+Math.abs(q.wind)/24|0),k=Math.sign(q.wind);c.fillStyle='#0d0807b8';c.fillRect(146,70,108,30);c.fillStyle='#efe1bb';c.font='800 14px Ubr,sans-serif';c.textAlign='center';c.fillText(up(L('ქარი')),k>0?176:224,90);c.fillStyle='#ffcf5c';for(let i=0;i<n;i++){const x=(k>0?206:194)+k*i*13+k*Math.sin(t*4)*2;c.beginPath();c.moveTo(x+k*8,85);c.lineTo(x-k*3,78);c.lineTo(x-k*3,92);c.fill()}}}};
const scarS=(x,y)=>{fx('soft',x,gY()+y+3,{col:'#5a4a3a',r:16,l:5,a:.5,g:.1})};
/* --- Gelati: the parts of the church hang on a crane; let each one go at the right moment --- */
// name, width at the bottom, width at the top, height
const PB=[['საძირკველი',252,250,24],['კედელი',228,228,58],['სარკმლები',220,220,44],['სახურავი',240,150,46],['ყელის ძირი',132,126,22],['გუმბათის ყელი',106,106,44],['გუმბათის ყელი',104,104,36],['ლავგარდანი',118,114,14],['გუმბათი',112,68,42],['გუმბათის წვერი',70,12,42],['ჯვარი',26,8,38]],PW={};
function part(i){if(PW[i])return PW[i];const [,a,b,h]=PB[i],[k,g]=cvs(a*2+12,h*2+8);g.scale(2,2);g.translate(3,2);const q=rnd(31+i*17),O='#2b1e14',S='#cdb68c',D='#a78d62',T='#e4d3ae',r=(x,y,w,z,col)=>{g.fillStyle=col;g.fillRect(x,y,w,z)},
  stone=(x,y,w,z)=>{r(x-1.5,y-1.5,w+3,z+3,O);r(x,y,w,z,S);const n=Math.max(1,Math.round(z/11)),e=z/n;for(let j=0;j<n;j++){for(let u=x-(j%2)*9;u<x+w;u+=19){const l=Math.max(x,u),m=Math.min(x+w,u+19);if(m-l<2)continue;const v=q();r(l,y+j*e,m-l-.8,e-.8,v<.2?'#bfa77c':v>.82?'#dac59c':S);r(l,y+j*e,m-l-.8,1.3,T);r(l,y+(j+1)*e-1.6,m-l,1.2,D)}}},
  win=(x,y,w,z)=>{g.fillStyle=O;g.beginPath();g.moveTo(x-w/2-2.5,y+z+2);g.lineTo(x-w/2-2.5,y);g.arc(x,y,w/2+2.5,3.1416,0);g.lineTo(x+w/2+2.5,y+z+2);g.fill();g.fillStyle='#e9d9b4';g.beginPath();g.moveTo(x-w/2-1,y+z);g.lineTo(x-w/2-1,y);g.arc(x,y,w/2+1,3.1416,0);g.lineTo(x+w/2+1,y+z);g.fill();g.fillStyle='#33241a';g.beginPath();g.moveTo(x-w/2+1,y+z);g.lineTo(x-w/2+1,y);g.arc(x,y,w/2-1,3.1416,0);g.lineTo(x+w/2-1,y+z);g.fill();r(x-w/2+2,y+1,w-4,z*.5,'#ffbf5e');r(x-.6,y-w/2,1.200,z+w/2,'#33241a')},
  arch=(x,y,w,z)=>{g.strokeStyle='#8c744c';g.lineWidth=2.4;g.beginPath();g.moveTo(x-w/2,y+z);g.lineTo(x-w/2,y);g.arc(x,y,w/2,3.1416,0);g.lineTo(x+w/2,y+z);g.stroke();g.strokeStyle='#efe0bd';g.lineWidth=1;g.beginPath();g.moveTo(x-w/2+1.6,y+z);g.lineTo(x-w/2+1.6,y);g.arc(x,y,w/2-1.6,3.1416,0);g.stroke()},
  roof=(A,B,z)=>{const m=a/2;g.fillStyle=O;g.beginPath();g.moveTo(m-A/2-1.5,z+1.5);g.lineTo(m-B/2-1,-1);g.lineTo(m+B/2+1,-1);g.lineTo(m+A/2+1.5,z+1.5);g.fill();const f=g.createLinearGradient(m-A/2,0,m+A/2,0);f.addColorStop(0,'#7aa67d');f.addColorStop(.45,'#5b8a62');f.addColorStop(1,'#355a41');g.fillStyle=f;g.beginPath();g.moveTo(m-A/2,z);g.lineTo(m-B/2,0);g.lineTo(m+B/2,0);g.lineTo(m+A/2,z);g.fill();g.strokeStyle='#28452f';g.lineWidth=1.300;const n=Math.round(A/12);g.beginPath();for(let j=1;j<n;j++){const u=j/n-.5;g.moveTo(m+u*A,z);g.lineTo(m+u*B,0)}g.stroke();r(m-A/2,z-3,A,3,'#2f5039')};
  if(i===0){stone(0,0,a,h);r(-1,0,a+2,3,T)}
  if(i===1){stone(0,0,a,h);for(const x of[34,72,156,194])arch(x,20,26,38);win(34,26,9,18);win(194,26,9,18);g.fillStyle=O;g.beginPath();g.moveTo(98,h);g.lineTo(98,24);g.arc(114,24,16,3.1416,0);g.lineTo(130,h);g.fill();r(101,26,26,32,'#6b4022');g.fillStyle='#6b4022';g.beginPath();g.arc(114,25,13,3.1416,0);g.fill();r(113.4,14,1.2,44,O);for(const y of[32,44])r(101,y,26,1.6,'#3c2413')}
  if(i===2){stone(0,0,a,h);for(const x of[30,70,110,150,190])arch(x,18,24,26);for(const x of[30,110,190])win(x,20,9,17);r(-2,0,a+4,4,T)}
  if(i===3)roof(a,b,h);
  if(i===4){stone(3,0,a-6,h);r(0,h-4,a,4,T);r(2,0,a-4,3,T)}
  if(i===5){stone(1,0,a-2,h);for(const x of[17,41,65,89]){arch(x,16,18,28);win(x,17,7,20)}}
  if(i===6){stone(1,0,a-2,h);for(const x of[16,40,64,88])arch(x,14,18,22);for(let x=8;x<a;x+=12)r(x,3,5,4,D)}
  if(i===7){stone(2,0,a-4,h);for(let x=2;x<a-2;x+=8)r(x,5,4,5,D);r(0,0,a,4,T);r(0,h-3,a,3,T)}
  if(i===8||i===9)roof(a,b,h);
  if(i===10){r(11,0,4.500,34,O);r(4,8,18,5,O);r(12,1,2.5,32,'#f0b84a');r(5,9,16,3,'#f0b84a');g.fillStyle=O;g.beginPath();g.arc(13,35,5,0,7);g.fill();g.fillStyle='#d99c34';g.beginPath();g.arc(13,35,3.6,0,7);g.fill()}
  return PW[i]=k}
const bY=()=>H*.85;
ACT.build={cap:'2',n:'გელათი',hint:'შეეხე და ქვა ჩამოვარდება. დაელოდე, სანამ შუაში მოვა',lose:'ოსტატებო, თავიდან! ახლა ერთი ცდა მეტი გაქვთ.',
 init(){const m=[5,4,3][G.lv]+Math.min(3,G.help);G.bd={i:0,P:[],h:0,hp:m,max:m,ph:0,x:200,cam:0,f:null,lost:null,wt:.5,pf:0,c:0,win:0,sq:0,last:null,sp:0}},
 amp(){const q=G.bd,w=PB[q.i][1];return Math.min(128,(W-w)/2+26+q.i*5)},w(){const q=G.bd;return[1.45,1.85,2.3][G.lv]+q.i*.05},
 // screen height of the part's lower edge while it hangs
 low(){return H*.17+74+PB[G.bd.i][3]},
 tol(i){const q=G.bd,t=i?PB[i-1][2]:300;return cl(Math.min(t,PB[i][1])*.33,13,58)*[1.25,1,.8][G.lv]},
 // where it will land if it is let go now
 goal(){const q=G.bd,v=this.amp()*this.w()*Math.cos(q.ph)*[.12,.3,.45][G.lv],y=bY()+q.cam-q.h-this.low();return[q.x+v*Math.sqrt(Math.max(0,2*y/1500)),v]},
 tap(){const q=G.bd;if(q.f||q.wt>0||q.win)return;const [,v]=this.goal();q.f={x:q.x,y:this.low()-bY()-q.cam,vx:v,vy:0};snd('swing',.35);tone(300,.08,'triangle',.05,160)},space(){this.tap()},key(k){if(k==='ArrowDown')this.tap()},
 up(d){const q=G.bd;q.wt-=d;q.ph+=this.w()*d*(q.f||q.win?.25:1);q.x=200+this.amp()*Math.sin(q.ph);const c0=Math.max(0,q.h-(bY()-H*.56));q.cam+=(c0-q.cam)*Math.min(1,d*3.5);q.sq=Math.max(0,q.sq-d*4);
  for(const [t,w,l] of [[.8,'dav','ტაძარი ზუსტად უნდა იდგეს!'],[17,'mon','მეფეო, ახლა სახურავი?']])if(G.t>t&&q.sp<t){q.sp=t;talk(w,l)}
  const f=q.f;if(f){f.vy+=1500*d;f.y+=f.vy*d;f.x+=f.vx*d;if(f.y>=-q.h){const i=q.i,B=q.P[i-1],bx=B?B.x:200,dx=f.x-bx,t=this.tol(i),X=f.x,Y=bY()+q.cam-q.h;f.y=-q.h;q.f=null;
    if(Math.abs(dx)>t){const s=Math.sign(dx);q.lost={i,x:f.x,y:f.y-PB[i][3]/2,vx:s*150,vy:-170,r:0,vr:s*4.4,b:0,l:2.4};q.hp--;q.c=0;q.wt=1.1;G.hits++;bad();thud(X,.8);say(X,Y-50,'ჩამოვარდა!','#ff8a70',26);G.shake=.35;kick(s*90,60);buzz(60);if(q.hp<=0){setHud(0,q.max,i/PB.length);G.wait={t:1.1,f:()=>lose()}}}
    else{const P=Math.abs(dx)<=t*.13+1.5;if(P)f.x=bx;q.P.push({i,x:f.x});q.h+=PB[i][3];q.i++;q.sq=1;q.wt=.42;q.last=null;const w=PB[i][1];if(P){q.pf++;q.c++;if(q.pf===7)award('build');G.score+=200+100*Math.min(4,q.c);say(bx,Y-PB[i][3]-18,q.c>1?'ზუსტად! ×'+q.c:'ზუსტად!','#ffe08a',27);fx('ring',bx,Y,{r:w*.8,col:'#ffd76a',l:.5,w:9,flat:.3});sparks(bx-w/2,Y,8,200,bY()+q.cam);sparks(bx+w/2,Y,8,200,bY()+q.cam);good();tone(392*Math.pow(1.122,q.c),.3,'triangle',.1)}else{q.c=0;G.score+=Math.round(150*(1-Math.abs(dx)/t)/10)*10+50;say(f.x,Y-PB[i][3]-16,Math.abs(dx)<t*.55?'კარგია!':'ცოტა მრუდეა...','#fff',21)}
      for(let j=0;j<7;j++)dust(f.x+(j/6-.5)*w,Y,13,'#d9c9a4');clods(f.x-w/2,Y,LQ?1:3,150,bY()+q.cam,['#cdb68c','#a78d62']);clods(f.x+w/2,Y,LQ?1:3,150,bY()+q.cam,['#cdb68c','#a78d62']);if(!snd('land',.8,{x:X}))drum(.6);snd('block',.4);kick(0,70+w*.25);
      if(q.i===PB.length)this.fin();else say(200,H*.3,PB[q.i][0],'#efe1bb',19)}}}
  const l=q.lost;if(l){l.vy+=1200*d;l.x+=l.vx*d;l.y+=l.vy*d;l.r+=l.vr*d;l.l-=d;if(l.y>-12&&l.vy>0){l.y=-12;l.b++;const Y=bY()+q.cam;for(let j=0;j<5;j++)dust(l.x+rand(-40,40),Y,17,'#d9c9a4');clods(l.x,Y-6,LQ?4:10,260,Y,['#cdb68c','#a78d62','#8d7a5a']);thud(l.x,.9);G.shake=.3;l.vy*=-.3;l.vx*=.5;l.vr*=.4;if(l.b>1)l.l=Math.min(l.l,.35)}if(l.l<=0)q.lost=null}
  setHud(q.hp,q.max,q.i/PB.length)},
 fin(){const q=G.bd;q.win=1;q.wt=99;toast('გელათი აშენდა!',1);horn();cheer(.8);for(const [i,k] of [[0,392],[.5,494],[1,587],[1.6,784]])setTimeout(()=>{if(G.act==='build')for(const [m,v] of[[1,.1],[2,.05],[2.4,.035],[3,.025],[4.500,.012]])tone(k*m,1.7,'sine',v)},i*1000);talk('dav','აქ ისწავლიან: გეომეტრია, მუსიკა, ვარსკვლავები!');const x=q.P[q.P.length-1].x,y=bY()+q.cam-q.h;fx('flash',x,y,{r:260,l:1.1,col:'#ffe6a8'});ring(x,y,300,'#ffe6a8',1.2,10);G.score+=q.hp*200;q.birds=Array.from({length:9},(_,i)=>({x:x+rand(-60,60),y:y+rand(30,130),a:rand(-2.7,-.5),t:rand(0,6),v:rand(70,130)}));done(4)},
 draw(){const q=G.bd;if(q.win){const d=cl(G.clock-(q.ck??G.clock),0,.05);q.ck=G.clock;q.cam+=(Math.max(0,q.h-(bY()-H*.3))-q.cam)*Math.min(1,d*2);for(const a of q.birds){a.x+=Math.cos(a.a)*a.v*d;a.y+=Math.sin(a.a)*a.v*d}}
  const b0=bY()+q.cam,m=pic('pano'),u=q.win?.8:q.i/PB.length*.85,p=mixP(PAL.day,PAL.gold,Math.min(1,u*1.3)),t=G.clock;c.fillStyle=grad(0,H,'#8f9bb4','#d9c3a4');c.fillRect(-9,-9,W+18,H+18);
  if(m){const h=H*1.02,k=h/640,y=b0-h+6-q.cam*.45;c.drawImage(m,330,0,(W+18)/k,640,-9,y,W+18,h);if(y>-9){c.fillStyle='#7f8aa3';c.fillRect(-9,-9,W+18,y+10)}}
  // meadow and forest edge
  for(let i=0;i<11;i++)spr('pine',i*42-8,b0-2-(i%3)*3,.62+(i%4)*.09,1,{flat:1,sw:.5,ph:i});const g=pic('grass');c.save();c.beginPath();c.rect(-9,b0-6,W+18,H-b0+20);c.clip();if(g){grassP=grassP||c.createPattern(g,'repeat');c.translate(0,b0-6);c.scale(.6,.6);c.fillStyle=grassP;c.fillRect(-20,0,W*2,(H-b0+30)/.6)}else{c.fillStyle='#7d7431';c.fillRect(-9,b0-6,W+18,H)}c.restore();
  // scaffold
  const beam=(x,y,X,Y,w)=>{c.strokeStyle='#241509';c.lineWidth=w+3;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();c.strokeStyle='#8a5f36';c.lineWidth=w;c.stroke()};c.lineCap='butt';const top=b0-q.h-30;if(!q.win)for(const x of[38,362]){beam(x,b0,x,Math.max(-20,top),5);for(let y=b0-52;y>Math.max(-20,top);y-=52){beam(x-16,y,x+16,y,4);beam(x-14,y+50,x+14,y+4,2)}}
  SH={x:p.x*.7,y:p.y,a:p.a};spr('cart',68,b0+44,.8,-1,{});spr('gs',116,b0+52,.95,1,{t:q.wt>0?t*6:0,move:q.wt>0&&!q.win});spr('gc',330,b0+50,.95,-1,{t:0});spr('ga',290,b0+66,.95,-1,{t:q.win?t*7:0,z:q.win?Math.abs(Math.sin(t*6))*8:0});if(q.win)spr('king',200,b0+64,1,1,{t:0});
  const put=(i,x,y,o={})=>{const k=part(i),[,a,,h]=PB[i];c.save();c.translate(x,y);if(o.r)c.rotate(o.r);if(o.a!=null)c.globalAlpha=o.a;const s=o.s||0;c.scale(1+s*.03,1-s*.07);c.drawImage(k,-a/2-3,-h-2,a+6,h+4);c.restore()};
  // the church leans and sways a little when parts are not in line
  const n=q.P.length,ln=n?q.P[n-1].x-200:0;c.save();c.translate(200,b0);c.rotate(q.win?0:Math.sin(t*1.7)*Math.min(.012,Math.abs(ln)*.0003+n*.0004));c.fillStyle='#0a061055';if(n){c.beginPath();c.ellipse(26,6,150,12,0,0,7);c.fill()}let h=0;q.P.forEach((a,j)=>{put(a.i,a.x-200,-h,{s:j===n-1?Math.sin(q.sq*3.14)*q.sq:0});if((a.i===2||a.i===5||a.i===1)&&u>.35)lamp(a.x,b0-h-PB[a.i][3]/2,90,'#ffdca0',.35);h+=PB[a.i][3]});c.restore();
  if(q.f)put(q.i,q.f.x,b0+q.f.y);if(q.lost)put(q.lost.i,q.lost.x,b0+q.lost.y+PB[q.lost.i][3]/2,{r:q.lost.r,a:cl(q.lost.l*3,0,1)});
  // crane
  if(!q.win&&q.i<PB.length){const y=H*.17,tx=200+(q.x-200)*.45;beam(-10,y,W+10,y,9);beam(-10,y+26,60,y,4);beam(W+10,y+26,W-60,y,4);c.fillStyle='#241509';c.fillRect(tx-14,y-10,28,20);c.fillStyle='#c39a56';c.beginPath();c.arc(tx-7,y,4,0,7);c.arc(tx+7,y,4,0,7);c.fill();const free=!q.f&&(q.wt<=0||n===0||q.wt<.3),lo=this.low(),hh=PB[q.i][3],w=PB[q.i][1];c.strokeStyle='#2a1c10';c.lineWidth=3;c.beginPath();if(free){const a=(tx-q.x)*.0012;c.moveTo(tx,y+8);c.lineTo(q.x,lo-hh-26);c.lineTo(q.x-Math.min(60,w*.36),lo-hh+4);c.moveTo(q.x,lo-hh-26);c.lineTo(q.x+Math.min(60,w*.36),lo-hh+4);c.stroke();put(q.i,q.x,lo,{r:a});
     if(q.wt<=0&&!q.lost){const [gx]=this.goal(),yy=b0-q.h,tl=this.tol(q.i),bx=n?q.P[n-1].x:200,ok=Math.abs(gx-bx)<tl*.13+1.5;if(G.lv<2){c.setLineDash([4,8]);c.strokeStyle=ok?'#ffe08a':'#ffffff80';c.lineWidth=2.5;c.beginPath();c.moveTo(q.x,lo+4);c.quadraticCurveTo(q.x+(gx-q.x)*.35,lo+(yy-lo)*.6,gx,yy-3);c.stroke();c.setLineDash([])}c.fillStyle=ok?'#ffd76ac0':'#0a061060';c.beginPath();c.ellipse(gx,yy,PB[q.i][1]*.4,5,0,0,7);c.fill()}}
    else{c.moveTo(tx,y+8);c.lineTo(tx+Math.sin(t*4)*6,y+60);c.stroke()}}
  if(q.birds)for(const a of q.birds){const f=Math.sin(t*13+a.t)*6;c.strokeStyle='#ffffff';c.lineWidth=2.6;c.lineCap='round';c.beginPath();c.moveTo(a.x-8,a.y-f);c.quadraticCurveTo(a.x-3,a.y-2,a.x,a.y);c.quadraticCurveTo(a.x+3,a.y-2,a.x+8,a.y-f);c.stroke()}
  drawFx(0);drawParts(0);PL=1;relight([[0,p.s],[cl(b0/H-.3,.1,.8),p.m],[1,p.g]],{cl:.22,y0:H*.3,v:.26});flames();if(q.win){const x=q.P[n-1].x,y=b0-q.h+16;sunGlow(x,y,1,'#ffdf9a')}else sunGlow(p.lx,H*(.1+u*.3),p.sun);drawFx(1);if(!LQ)fore(300+q.cam*.2,30,'#2c3412');
  if(q.hp===1&&!q.win)edge('255,30,10',.22+.12*Math.sin(G.clock*7))}};

/* --- medals --- */
const MD=[['win','პირველი გამარჯვება','მოიგე დიდგორის ბრძოლა','king'],['shadow','ჩრდილი','ბანაკში ისე შედი, რომ ვერავინ დაგინახოს','bush'],['clean','ხელუხლებელი','შეტევა დარტყმის გარეშე დაასრულე','shield'],['combo','ქარიშხალი','25 მტერი ზედიზედ დაამარცხე','quiver'],['duel','ხმლის ოსტატი','ორთაბრძოლა შეცდომის გარეშე მოიგე','ilg'],['quiz','ისტორიკოსი','სამივე კითხვას სწორად უპასუხე','flag'],['hard','აღმაშენებელი','მოიგე რთულ დონეზე','h0'],['wave','უკან არ იხევს','უსასრულოში მე-6 ტალღამდე მიაღწიე','heavy'],['moto','???','საიდუმლო მედალი. ლაშქრის აკრეფისას ეძებე','mo2'],['time','დროში მოგზაური','ენდუროთი სახლამდე მიდი','mo1'],['flip','სალტოს ოსტატი','ერთ გასვლაზე 3 სალტო გააკეთე','mo0'],['drum','მედოლე','დოლს 40-ჯერ ზედიზედ დაჰკარი დროულად','drum'],['siege','ციხის ამღები','თბილისი ისე აიღე, რომ 6 ქვა დაგრჩეს','rock'],['build','ოსტატი','გელათში 7 ნაწილი ზუსტად დადე','cart'],['cards','მემატიანე','თორმეტივე ბარათი შეაგროვე','horn'],['day7','ერთი კვირა','დღის გამოცანა 7 დღე ზედიზედ ითამაშე','fire'],['line','დროის ოსტატი','უსასრულო ხაზში 15 ამბავი სწორად დადე','tent'],['chal','მოწინააღმდეგე','მეგობრის ქულას აჯობე','frank'],['ch1','უფლისწული','პირველი თავი დაასრულე','boy'],['ch2','ახალი მეფე','მეორე თავი დაასრულე','white'],['flee','არავინ დარჩა','მთაში ყველა აიყვანე, ვინც გზაში შეგხვდა','kid'],['train','საუკეთესო მოსწავლე','სამივე გაკვეთილში 3 ვარსკვლავი მიიღე','boy2'],['read','24 ნიშანი','წიგნი შეცდომის გარეშე წაიკითხე','tea'],['raid','ღამის აჩრდილი','რაზმი ისე დააბრუნე, რომ ვერავინ დაგინახოს','gc'],['horse','რკინის უნაგირი','ერწუხში მხოლოდ ერთი ცხენი დაკარგე','boyh'],['lip','დავითის ჭკუა','ოთხივეჯერ დავითივით გადაწყვიტე','scout'],['wit','გამომძიებელი','ხუთივე მოწმე იცანი','old'],['count','მათემატიკოსი','დემეტრესთან სულ სწორი კარი აირჩიე','alan']];
let mine=[];try{mine=JSON.parse(localStorage.getItem('didgori-md')||'[]').filter(x=>MD.some(m=>m[0]===x))}catch(e){}
const mq=[];let mb=0;function award(id){if(mine.includes(id)||G.act==='cold')return;mine.push(id);try{localStorage.setItem('didgori-md',JSON.stringify(mine))}catch(e){}mq.push(id);if(!mb)banner()}
const open3=()=>mine.includes('moto')||mine.includes('win')||mine.includes('time');
const mName=m=>m[0]==='moto'&&mine.includes('moto')?['ეს ვინ იყო?!','ენდუროს მრბოლელი დაიჭირე']:(m[0]==='time'||m[0]==='flip')&&!open3()?['???','საიდუმლო მედალი']:[m[1],m[2]];
function icon(k,n){const q=SP[n],m=pic(q[4]),z=k.width/Math.max(q[2],q[3])*.92,g=k.getContext('2d');if(m)g.drawImage(m,q[0],q[1],q[2],q[3],(k.width-q[2]*z)/2,(k.height-q[3]*z)/2,q[2]*z,q[3]*z)}
// picture, where the face is, title, one fact
const CARDS=[['cover',.5,.46,'დავით აღმაშენებელი','მეფე დაახლოებით 16 წლისა გახდა. დიდგორისას უკვე 48-ის იქნებოდა.'],['trib',.4,.5,'ხარკი','1099 წელს დავითმა სელჯუკებს ხარკი აღარ გადაუხადა.'],['council',.5,.5,'ათრაქა','ყივჩაღების მთავარი. მისი ქალიშვილი, გურანდუხტი, დავითის ცოლი იყო.'],['pass',.4,.6,'ყივჩაღები','1118 წელს დაახლოებით 40 000 ოჯახმა კავკასიონი გადმოიარა.'],['march',.35,.6,'მონასპა','მეფის რჩეული მხედრები. დაახლოებით 5 000 კაცი იყო.'],['riders',.5,.5,'200 მხედარი','ზოგი წყარო წერს, რომ ისინი ყივჩაღები იყვნენ. ზოგი კი ფრანკებს ახსენებს.'],['foe',.5,.42,'ილღაზი','მარდინის მმართველი. 1119 წელს ჯვაროსნები დაამარცხა.'],['prince',.25,.55,'დემეტრე','მთის უკან იმალებოდა. მოგვიანებით თვითონაც მეფე გახდა.'],['chase',.4,.6,'დევნა','ბრძოლა სამ საათში გადაწყდა, დევნა კი დღეობით გაგრძელდა.'],['tbil',.6,.5,'თბილისი','1122 წელს დავითმა აიღო. დედაქალაქი ქუთაისიდან აქ გადმოიტანა.'],['monk',.4,.5,'ძლევაჲ საკვირველი','ასე უწოდა მემატიანემ გამარჯვებას. ნიშნავს: საოცარი გამარჯვება.'],['gel',.55,.5,'გელათი','დავითი აქ არის დაკრძალული. 1125 წელს გარდაიცვალა.']];
let cards=[];try{cards=JSON.parse(localStorage.getItem('didgori-cd')||'[]').filter(x=>CARDS.some(m=>m[0]===x))}catch(e){}
function face(k,n){const q=CARDS.find(x=>x[0]===n),m=pic(n),g=k.getContext('2d');if(!m)return;const r=k.width/k.height,h=m.naturalHeight*(n==='cover'?.42:.62),w=h*r;g.drawImage(m,cl(q[1]*m.naturalWidth-w/2,0,Math.max(0,m.naturalWidth-w)),cl(q[2]*m.naturalHeight-h/2,0,m.naturalHeight-h),w,h,0,0,k.width,k.height)}
function newCard(){const l=CARDS.filter(x=>!cards.includes(x[0]));if(!l.length)return;const q=pickOne(l);cards.push(q[0]);try{localStorage.setItem('didgori-cd',JSON.stringify(cards))}catch(e){}mq.push('c:'+q[0]);if(!mb)banner();if(cards.length===CARDS.length)award('cards')}
function banner(){const id=mq.shift();if(!id){mb=0;return}mb=1;const cd=id.startsWith('c:')&&id.slice(2),m=cd?CARDS.find(x=>x[0]===cd):MD.find(x=>x[0]===id),e=document.createElement('div');e.className=G.scene==='play'?'medal low':'medal';e.setAttribute('role','status');e.innerHTML=`<canvas width="96" height="96"></canvas><span><small>${cd?'ახალი ბარათი':'ახალი მედალი'}</small>${cd?m[3]:mName(m)[0]}</span>`;tr(e);app.append(e);cd?face(e.firstChild,cd):icon(e.firstChild,m[3]);setTimeout(()=>{good();tone(1046,.4,'triangle',.08)},250);setTimeout(()=>{e.remove();banner()},3000)}
function medals(tab){const cd=tab!==1;show(`<div id="md"><h2>კოლექცია</h2><b>${cd?cards.length:mine.length} / ${cd?CARDS.length:MD.length}</b><div class="tab" role="group"><button data-t="0" aria-pressed="${cd}">ბარათები</button><button data-t="1" aria-pressed="${!cd}">მედლები</button></div>${cd?`<div class="ls cd">${CARDS.map(q=>cards.includes(q[0])?`<button data-c="${q[0]}"><canvas width="200" height="250"></canvas><span>${q[3]}</span></button>`:'<div class="no"><i>?</i></div>').join('')}<p>ბრძოლაში გრაგნილი იპოვე და ახალი ბარათი გაიხსნება.</p></div>`:`<div class="ls">${MD.map(m=>{const q=mName(m);return`<div class="${mine.includes(m[0])?'on':''}"><canvas width="112" height="112"></canvas><span>${q[0]}<small>${q[1]}</small></span></div>`}).join('')}</div>`}<button class="go" id="x">დახურვა</button></div>`);
  if(cd)ov.querySelectorAll('[data-c]').forEach(b=>{face(b.firstChild,b.dataset.c);b.onclick=()=>oneCard(b.dataset.c)});else ov.querySelectorAll('.ls canvas').forEach((k,i)=>icon(k,MD[i][3]));ov.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{drum(.15);medals(+b.dataset.t)});$('x').onclick=home}
function oneCard(n){const q=CARDS.find(x=>x[0]===n);snd('page',1)||drum(.2);show(`<div id="one"><canvas width="720" height="760"></canvas><h2>${q[3]}</h2><p>${q[4]}</p><button class="go" id="im">გააზიარე ბარათი</button><button class="txt" id="x">დახურვა</button></div>`);face(ov.querySelector('canvas'),n);$('x').onclick=()=>medals(0);cardPic(q);$('im').onclick=()=>pict(shotF)}
function cardPic(q){shotF=null;const [k,g]=cvs(1080,1350),t=document.createElement('canvas');t.width=1080;t.height=900;if(!pic(q[0]))return;face(t,q[0]);g.fillStyle='#0d0807';g.fillRect(0,0,1080,1350);g.drawImage(t,0,0);const s=g.createLinearGradient(0,520,0,900);s.addColorStop(0,'#0d080700');s.addColorStop(1,'#0d0807');g.fillStyle=s;g.fillRect(0,520,1080,381);const h=up(L(q[3]));g.font='900 110px Krt,serif';g.font=`900 ${Math.min(110,110*970/g.measureText(h).width)}px Krt,serif`;g.fillStyle='#dc2f1d';g.fillText(h,54,900);g.font='600 50px Ubr,sans-serif';g.fillStyle='#efe1bb';let l='',y=990;for(const w of L(q[4]).split(' ')){if(g.measureText(l+' '+w).width>970&&l){g.fillText(l,54,y);y+=66;l=w}else l=l?l+' '+w:w}g.fillText(l,54,y);g.font='900 42px Ubr,sans-serif';g.fillStyle='#c39a56';g.fillText('didgori.ramstart.com',54,1300);k.toBlob(b=>{if(b)shotF=new File([b],'didgori-1121-card.jpg',{type:'image/jpeg'})},'image/jpeg',.9)}
// a picture with the score, made on the phone, for the share window
let shotF=null;function poster(big,line){shotF=null;const m=pic('cover');if(!m)return;const k=document.createElement('canvas'),g=k.getContext('2d');k.width=1080;k.height=1350;const z=Math.max(1080/m.naturalWidth,1350/m.naturalHeight),h=m.naturalHeight*z;g.drawImage(m,(1080-m.naturalWidth*z)/2,Math.min(0,(1350-h)*.35),m.naturalWidth*z,h);const q=g.createLinearGradient(0,640,0,1200);q.addColorStop(0,'#0d080700');q.addColorStop(1,'#0d0807f5');g.fillStyle=q;g.fillRect(0,640,1080,710);g.textAlign='left';const put=(t,x,y,s,col,f)=>{g.font=`900 ${s}px ${f}`;const w=g.measureText(t).width;if(w>980)g.font=`900 ${s*980/w}px ${f}`;g.fillStyle=col;g.fillText(t,x,y)};put(up(L('დიდგორი')),50,190,200,'#0d0807','Krt,serif');put(big,50,1130,230,'#f0b84a','Krt,serif');put(L(line),54,1210,50,'#efe1bb','Ubr,sans-serif');put('didgori.ramstart.com',54,1290,44,'#c39a56','Ubr,sans-serif');k.toBlob(b=>{if(b)shotF=new File([b],'didgori-1121.jpg',{type:'image/jpeg'})},'image/jpeg',.88)}
const SITE=()=>/ramstart\.com$/.test(location.hostname);


/* ================= enduro: from 1121 back to today ================= */
const ERA=[[1122,'თბილისი დედაქალაქი ხდება'],[1184,'თამარი მეფდება'],[1195,'შამქორის ბრძოლა'],[1386,'თემურლენგი თბილისს იღებს'],[1629,'რომში პირველი ქართული წიგნი იბეჭდება'],[1709,'თბილისში პირველი სტამბა მუშაობს'],[1795,'კრწანისის ბრძოლა'],[1872,'პირველი მატარებელი: ფოთი - თბილისი'],[1918,'საქართველო დამოუკიდებელია'],[1966,'თბილისში მეტრო იხსნება'],[1981,'დინამო თბილისი თასების მფლობელთა თასს იგებს'],[1991,'საქართველო ისევ დამოუკიდებელია']];
const HUES=[[1121,[255,250,235]],[1195,[255,236,205]],[1386,[255,122,84]],[1500,[176,156,212]],[1629,[255,252,238]],[1709,[232,244,236]],[1795,[255,112,80]],[1872,[238,220,196]],[1918,[255,240,214]],[1950,[128,130,205]],[1991,[96,104,186]],[2008,[150,120,176]],[NOW,[255,206,140]]];
const hue=y=>{let i=0;while(i<HUES.length-2&&y>HUES[i+1][0])i++;const [a,p]=HUES[i],[b,q]=HUES[i+1],u=cl((y-a)/(b-a),0,1);return p.map((v,k)=>v+(q[k]-v)*u)},rgb=(q,k=1)=>`rgb(${q.map(v=>v*k|0).join()})`;
const SHOUT=['რკინის ცხენი!','დრაკონი!','დედა!','სად მიდიხარ?','მეც წამიყვანე!','ეს რა არის?!'];
const SAYS=[[1122,'mon','სახლი? პირდაპირ, 900 წელი!'],[1230,'moto','თამარ მეფევ, ბოდიში ხმაურისთვის!'],[1470,'moto','ბენზინგასამართი ისევ არ ჩანს...'],[1730,'moto','რა კარგი წიგნია! ჯერ არ მცალია.'],[1880,'moto','ო, მატარებელი! ახლოს ვარ.'],[1970,'moto','ასფალტის სუნი მცემს!']];
const norm=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a};
const BX=112; // where the bike stands on the screen
let yrB=1121,tmB=0;try{yrB=+localStorage.getItem('didgori-yr')||1121;tmB=+localStorage.getItem('didgori-tm')||0}catch(e){}
let grassP=null;
ACT.enduro={cap:'<i class="yr">1121</i>',n:'ენდურო',hint:'შეეხე და ახტება. ჰაერში თითი არ აუშვა და სალტოს გააკეთებს!',
 init(){const hp=[5,4,3][G.lv],q=G.en={x:BX,y:0,vy:0,air:false,at:0,ang:0,acc:0,jb:0,hp,max:hp,inv:0,tum:0,v:200,year:1121,e:0,sy:0,cans:0,nit:0,flips:0,O:[],K:[],N:[],R:[],S:[],nx:560,sx:-40,t:0,n:0,msg:null,train:null,end:0,cards:[30,75],su:0,sv:0,pi:0,pv:0,roll:0};const k=G.ck;G.ck=null;if(k){const m=Math.min(9000,k.t*250);q.x+=m;q.nx+=m;q.sx+=m*.3;q.t=k.t;q.flips=k.f;q.year=k.y;q.e=ERA.findIndex(e=>e[0]===k.y);q.sy=SAYS.filter(w=>w[0]<=k.y).length;q.cards=q.cards.filter(t=>t>k.t);q.cont=1;q.inv=2}q.y=this.g(q.x)},
 // the ground under each wheel gives the lean of the bike; at the end of a ramp the front wheel is already in the air
 wheels(x){const q=G.en,r=q.R.find(r=>x>r.x&&x<=r.x+r.w),f=x+36,b=this.g(x-31),e=r&&f>r.x+r.w?this.g(r.x+r.w)-r.h*(f-r.x-r.w)/r.w:this.g(f);return[b+(e-b)*31/67,Math.atan2(e-b,67)]},
 // an obstacle that was hit flies off and tumbles
 fling(o,v){o.hit=.01;o.z=2;o.vx=v*rand(.5,.95);o.vz=rand(320,480);o.r=0;o.vr=rand(5,11);spill(BX+o.x-G.en.x,this.g(o.x)-20,null,SP[o.k]&&o.k!=='rock'?['plank','plank']:[],200,G.en.v);for(const p of G.parts)if(p.im&&!p.gf&&p.fy==null)p.gf=this.gs},
 gs:x=>ACT.enduro.g(x-BX+G.en.x),
 // the ground: hills that slowly grow, plus wooden ramps
 g(x){const q=G.en,a=Math.min(30,9+x/420);let y=H*.72-a*Math.sin(x/205)-a*.45*Math.sin(x/93+1.3);for(const r of q.R)if(x>r.x&&x<=r.x+r.w)y-=r.h*(x-r.x)/r.w;return y},
 kind(y){return pickOne(y<1500?['cart','rock','fire','cart','drum']:y<1850?['cart','rock','fire','barrel']:['cone','barrel','tyres','cone','rock'])},
 fill(){const q=G.en;while(q.nx<q.x+W+160){const x=q.nx,p=q.n++<2?0:Math.random(),gap=rand(300,430)*Math.pow(q.v/230,.7)*[1.2,1,.88][G.lv],y=q.year+8,can=(a,z)=>q.K.push({x:a,z,t:rand(0,6)});
   if(p<.36){q.O.push({x,k:this.kind(y)});for(let i=-1;i<2;i++)can(x+i*44,i?96:122);q.nx+=gap}
   else if(p<.62){q.R.push({x,w:100,h:46});const n=G.lv+1+(Math.random()*2|0);for(let i=0;i<Math.min(3,n);i++)q.O.push({x:x+185+i*62,k:this.kind(y)});for(let i=0;i<4;i++)can(x+150+i*52,172+Math.sin(i/3*Math.PI)*44);q.nx+=430+gap*.7}
   else if(p<.82){q.O.push({x,k:this.kind(y)},{x:x+gap*.86,k:this.kind(y)});can(x+gap*.43,34);can(x+gap*.43+40,34);q.nx+=gap*1.86}
   else{for(let i=0;i<4;i++)can(x+i*42,34);q.nx+=gap*.8}
   if(y<1800&&Math.random()<.6)q.N.push({x:x+rand(90,220),s:pickOne(['gs','ga','fs']),d:-1,z:0})}
  const cam=q.x*.3;while(q.sx<cam+W+140){const y=q.year+20;q.S.push({x:q.sx,k:pickOne(y<1500?['tower','church','fort','tower','pines']:y<1860?['church','fort','house','pines']:y<1925?['church','house','stack','pole']:['block','block','pole','tv','church']),s:rand(.8,1.25),r:Math.random()});q.sx+=rand(80,150)}
  const f=l=>l.filter(o=>o.x>q.x-220);q.O=f(q.O);q.K=f(q.K);q.N=f(q.N);q.R=q.R.filter(o=>o.x>q.x-420);q.S=q.S.filter(o=>o.x>cam-140)},
 tap(){G.en.jb=.14},space(){G.en.jb=.14},
 crash(o){const q=G.en;kick(-240,90,.5);sparks(BX+30,q.y-20,16,300);spill(BX+10,q.y-40,null,['fend','fend'],260,60);for(const p of G.parts)if(p.im&&p.fy==null)p.gf=this.gs;q.hp--;q.inv=1.7;q.tum=.75;q.v*=.45;q.ang=0;q.acc=0;G.hits++;G.shake=.5;G.flash=.3;if(!snd('crash',.85)){bad();hiss(.4,.25,1500,4)}buzz([50,30,90]);puff(BX,q.y-30,24,'#5b3a20',200);for(let i=0;i<4;i++)splat(rand(20,380),rand(110,H*.75),rand(34,72));say(BX+50,q.y-110,pickOne(['უი!','ვააა!','აუჩ!']),'#ffe08a',28);if(o)this.fling(o,q.v*3.2);if(q.hp<=0){q.end=1.1;q.win=false}},
 up(d){const q=G.en;q.t+=d;music(d,.112,true);const lvl=[.88,1,1.1][G.lv];
  if(q.end){q.end-=d;q.v*=1-d*(q.win?.4:2.5);if(q.end<=0){G.run=false;return rideEnd(q.win)}}
  const goal=Math.min(385,232+q.t*1.35)*lvl*(q.nit>0?1.55:1);if(!q.end)q.v+=(goal*(1+(q.air?0:cl(q.sl||0,-.3,.3)*.55))-q.v)*Math.min(1,d*1.6);q.nit-=d;q.inv-=d;q.tum-=d;q.jb-=d;
  const px=q.x;q.x+=q.v*d;q.roll+=q.v*d/15*(q.air?.8:1);G.scr=q.v;this.fill();const [wy,sl]=this.wheels(q.x),gy=q.air?this.g(q.x):wy;q.sl=sl;
  // springs: the body sinks when the wheels hit the ground and rises in the air; it also nods
  q.sv+=(-(q.su+(q.air?5:0))*430-q.sv*15)*d;q.su=cl(q.su+q.sv*d,-7,11);q.pv+=(-q.pi*300-q.pv*13)*d;q.pi+=q.pv*d;
  const hold=ptr.on||keys[' ']||keys.ArrowUp;
  if(!q.air){const r=q.R.find(r=>px<=r.x+r.w&&q.x>r.x+r.w);if(r){q.air=true;q.at=0;q.acc=0;q.vy=-(455+q.v*.42);swoosh();q.sv=-120;q.pv=-1.6;ring(BX,q.y,46,'#ffcf7a',.3,5)}else if(q.jb>0&&!q.end){q.jb=0;q.air=true;q.at=0;q.acc=0;q.vy=-625;SND.moto||tone(180,.18,'sawtooth',.06,420);q.sv=-150;q.pv=-2.4;clods(BX-30,q.y-2,LQ?2:5,230,null);for(const p of G.parts)if(p.col&&p.gr===980&&p.fy==null)p.gf=this.gs;for(let i=0;i<4;i++)dust(BX-20,q.y,16,'#8a6a44')}else{q.y=gy;q.ang+=norm((q.nit>0?-.42:sl)-q.ang)*Math.min(1,d*14);mudTrail(BX-10,q.y+4,1,1.3,this.gs);if(!LQ&&Math.random()<d*7)fx('soft',BX-46,q.y-30,{col:'#b8b0a4',r:6,l:.6,vy:-16,a:.3,g:1.6,wd:.75})}}
  if(q.air){q.at+=d;q.vy+=1520*d;q.y+=q.vy*d;if(hold&&q.at>.12&&q.tum<=0){q.ang-=8.7*d;q.acc+=8.7*d}else{const n=norm(sl*.4-q.ang);q.ang+=cl(n,-6.5*d,6.5*d)}
   if(q.vy>0&&q.y>=gy){const hard=Math.max(0,q.vy-q.v*Math.tan(sl));q.air=false;q.y=wy;q.sv+=Math.min(330,hard*.42);q.pv+=cl(norm(q.ang-sl)*7,-4,4);kick(0,hard*.09);const off=Math.abs(norm(q.ang-sl)),n=Math.floor(q.acc/(Math.PI*2)+.24);if(off>1&&q.inv<=0&&!q.end)this.crash();else{thud(BX,cl(hard/1100,.2,.7));clods(BX-10,q.y-2,LQ?2:3+(hard/120|0),160+hard*.18,null);for(const p of G.parts)if(p.col&&p.gr===980&&p.fy==null)p.gf=this.gs;for(let i=0;i<4+(hard/260|0);i++)dust(BX+rand(-34,30),q.y,14+hard*.012,'#8a6a44');if(n>0&&!q.end){q.flips+=n;q.year+=7*n;G.score+=250*n;good();buzz(25);ring(BX,q.y-40,120,'#ffd76a',.5,9);say(BX+60,q.y-120,(n>1?'ორმაგი სალტო!':'სალტო!')+' +'+7*n,'#ffcf5c',27);if(q.flips===3)award('flip')}}q.acc=0;q.ang=norm(q.ang)}}
  const yy=q.y-34;
  for(const o of q.O){if(o.hit){o.hit+=d;o.vz-=1250*d;o.z+=o.vz*d;o.x+=o.vx*d;o.r+=o.vr*d;if(o.z<0){o.z=0;if(o.vz<-90)dust(BX+o.x-q.x,this.g(o.x),13,'#8a6a44');o.vz*=-.42;o.vx*=.55;o.vr*=.5}continue}const dx=o.x-q.x;if(Math.abs(dx)<44&&q.y>this.g(o.x)-34){if(q.nit>0){this.fling(o,q.v*1.15);boom(BX+dx,this.g(o.x)-22,60);G.score+=60;say(BX+dx,this.g(o.x)-70,'+60','#ffcf5c',22)}else if(q.inv<=0&&!q.end){this.crash(o);if(q.hp<=0)return}}}
  q.K=q.K.filter(k=>{k.t+=d;const dx=k.x-q.x,y=this.g(k.x)-k.z;if(q.end||Math.hypot(dx,(y-yy)*.9)>47)return true;if(k.card){newCard();G.score+=150;ring(BX+dx,y,70);return false}G.score+=25;tone(620+q.cans*70,.09,'triangle',.07);snd('can',.4,{gap:.02});puff(BX+dx,y,7,'#ffcf5c',120);if(++q.cans>=8&&q.nit<=0){q.cans=0;q.nit=3.6;toast('ბენზინი!',1);blast();G.shake=.25;buzz(60)}return false});
  for(const n of q.N){const dx=n.x-q.x;if(dx<150&&!n.said){n.said=1;n.j=.01;if(Math.random()<.75)say(BX+dx,this.g(n.x)-92,pickOne(SHOUT),'#fff',19)}if(n.j){n.j+=d;n.z=Math.abs(Math.sin(n.j*9))*16}}
  if(q.cards.length&&q.t>q.cards[0]){q.cards.shift();if(cards.length<CARDS.length)q.K.push({x:q.x+W+40,z:58,card:1,t:0})}
  if(!q.end)q.year+=6.3*q.v/255*d;while(ERA[q.e]&&q.year>=ERA[q.e][0]){const [y,t]=ERA[q.e++];q.msg={y,t:L(t),l:3.4};if(y>1183&&y>(SV.r[G.lv]?.y||0)){SV.r[G.lv]={y,t:q.t,f:q.flips};keep()}good();ring(200,H*.4,300,'#ffd76a',.7,10);if(y===1872){q.train={x:-420};snd('train',.55)}if(y===1981||y===1991||y===1918)for(let i=0;i<5;i++)setTimeout(()=>{if(G.act==='enduro'&&G.run){const X=rand(60,340),Y=rand(170,H*.42),k=pickOne(['#ffcf5c','#ff6a4a','#fff0c0']);ring(X,Y,60,k,.7,5);puff(X,Y,16,k,150);if(!snd('fw',.6,{x:X,j:.3}))hiss(.2,.08,900)}},i*320)}
  if(q.msg&&(q.msg.l-=d)<0)q.msg=null;if(q.train&&(q.train.x+=95*d)>W+80)q.train=null;const w=SAYS[q.sy];if(w&&q.year>w[0]){q.sy++;talk(w[1],w[2])}
  G.score+=0;G.eng=q.tum>0?.25:.75;G.engf=(q.air?230:120)+q.v*.28+34*Math.sin(q.t*11)+(q.nit>0?90:0);
  if(q.nit>0){if(Math.random()<d*75)fx('fire',BX-40,q.y-24,{r:rand(13,23),l:rand(.3,.5),vx:rand(-60,20),vy:rand(-34,6),wd:.75});if(Math.random()<d*14)fx('soft',BX-60,q.y-26,{col:'#4a4038',r:12,l:.8,vy:-22,a:.42,g:1.7,hot:1,wd:.85});if(Math.random()<d*24)sparks(BX-38,q.y-20,1,220)}
  if(q.year>=NOW&&!q.end){q.year=NOW;q.end=2.2;q.win=true;q.nit=0;toast('სახლში ხარ!',1);snd('win',.8);cheer(.6);for(let i=0;i<7;i++)setTimeout(()=>{const X=rand(40,360),Y=rand(140,H*.5);ring(X,Y,80,pickOne(['#ffcf5c','#ff6a4a','#fff0c0']),.8,7);puff(X,Y,18,'#ffd76a',170);if(!snd('fw',.55,{x:X,j:.3}))drum(.25)},i*230)}
  setHud(q.hp,q.max,(q.year-1121)/(NOW-1121))},
 sil(o,x,y,h){c.save();c.translate(x,y);c.scale(o.s,o.s);c.fillStyle=h;const r=(a,b,w,k)=>c.fillRect(a,b,w,k),lit=()=>{c.fillStyle='#ffcf7a'};
  if(o.k==='tower'){r(-11,-74,22,80);r(-15,-88,30,16);for(let i=0;i<4;i++)r(-15+i*8.7,-94,5,7);c.fillStyle='#0004';r(-3,-60,6,9)}
  if(o.k==='church'){r(-24,-30,48,36);c.beginPath();c.moveTo(-28,-29);c.lineTo(0,-46);c.lineTo(28,-29);c.fill();r(-9,-66,18,28);c.beginPath();c.moveTo(-13,-65);c.lineTo(0,-94);c.lineTo(13,-65);c.fill();r(-1,-106,2,13);r(-4,-102,8,2);c.fillStyle='#0004';r(-2,-60,4,14)}
  if(o.k==='fort'){r(-52,-32,104,38);for(let i=0;i<9;i++)r(-52+i*12,-39,7,8);r(-52,-58,20,64);r(30,-66,22,72);for(let i=0;i<3;i++){r(-52+i*7.5,-64,5,7);r(30+i*8.5,-72,5,7)}}
  if(o.k==='pines')for(let i=0;i<4;i++){const X=-36+i*24,k=34+((i*37+o.r*50)%24);c.beginPath();c.moveTo(X-11,4);c.lineTo(X,-k);c.lineTo(X+11,4);c.fill()}
  if(o.k==='house'){r(-26,-30,52,36);c.beginPath();c.moveTo(-32,-29);c.lineTo(0,-50);c.lineTo(32,-29);c.fill();r(-32,-16,64,3);for(let i=0;i<6;i++)r(-30+i*11.5,-16,2,12)}
  if(o.k==='stack'){r(-30,-24,60,30);r(8,-86,13,90);if(Math.random()<.12&&!LQ)fx('soft',x+14*o.s,y-88*o.s,{col:'#3a3230',r:12,l:1.6,vx:-22,vy:-20,a:.4,g:1.7})}
  if(o.k==='pole'){r(-2,-84,4,90);r(-15,-76,30,3);r(-11,-66,22,3)}
  if(o.k==='tv'){r(-2,-150,4,60);c.beginPath();c.moveTo(-4,-92);c.lineTo(4,-92);c.lineTo(20,6);c.lineTo(11,6);c.lineTo(0,-60);c.lineTo(-11,6);c.lineTo(-20,6);c.fill();r(-9,-98,18,9);if((G.clock*1.4|0)%2){c.fillStyle='#ff4a2a';r(-2.500,-153,5,5)}}
  if(o.k==='block'){const n=4+(o.r*5|0),w=o.r>.5?52:38;r(-w/2,-n*15,w,n*15+6);lit();for(let i=0;i<n;i++)for(let j=0;j<w/13-1;j++)if((i*7+j*13+(o.r*100|0))%5<2)r(-w/2+6+j*12,-n*15+5+i*15,6,7)}
  c.restore()},
 thing(o,x,y){const u=o.hit||0;c.save();if(u){c.globalAlpha=cl((1.5-u)*3,0,1);c.fillStyle='#0a061044';c.beginPath();c.ellipse(x,y+1,26,4,0,0,7);c.fill();c.translate(x,y-20-o.z);c.rotate(o.r);x=0;y=0;c.translate(0,20)}
  const r=(a,b,w,k,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,k)};if(!u){c.fillStyle='#0005';c.beginPath();c.ellipse(x,y+1,30,5,0,0,7);c.fill()}
  if(SP[o.k])spr(o.k,x,y+2,{cart:1.32,rock:1.32,fire:1.15,drum:1.2}[o.k]||1.2,1,{flat:1});if(o.k==='fire'&&!o.hit)flame(x,y-6,1.15,o.x);
  else if(o.k==='cone'){for(const a of[-16,14]){r(a-15,-7,30,8,'#160c07');r(a-13,-6,26,5,'#d9541e');c.fillStyle='#160c07';c.beginPath();c.moveTo(x+a-12,y-6);c.lineTo(x+a-3,y-46);c.lineTo(x+a+3,y-46);c.lineTo(x+a+12,y-6);c.fill();c.fillStyle='#f0702a';c.beginPath();c.moveTo(x+a-9,y-8);c.lineTo(x+a-2,y-43);c.lineTo(x+a+2,y-43);c.lineTo(x+a+9,y-8);c.fill();r(a-6,-26,12,8,'#fff4dc')}}
  else if(o.k==='barrel'){r(-20,-50,40,52,'#160c07');r(-17,-47,34,46,o.x%2<1?'#2f6f86':'#a8361f');r(-17,-47,9,46,'#ffffff30');for(const b of[-36,-16])r(-19,b,38,4,'#160c07')}
  else{for(let i=0;i<3;i++){r(-25+(i%2)*3,-18-i*16,50,18,'#0f0b0a');r(-21+(i%2)*3,-15-i*16,42,4,'#3b3532');for(let j=0;j<6;j++)r(-22+(i%2)*3+j*8,-8-i*16,4,5,'#2a2523')}}
  c.restore()},
 draw(){const q=G.en,cam=q.x-BX,y0=H*.64,m=pic('pano'),t=hue(q.year);c.fillStyle='#c9b58a';c.fillRect(0,0,W,H);
  if(m){const nw=m.naturalWidth,k=y0/(nw*.315),w=nw*k,X0=(cam*.045)%(w*2);for(let i=0;i<4;i++){const X=i*w-X0;if(X>W||X+w<0)continue;c.save();if(i%2){c.translate(X+w,0);c.scale(-1,1)}else c.translate(X,0);c.drawImage(m,0,0,nw,nw*.315,0,0,w+.7,y0+1);c.restore()}}
  const nt=q.year>1925&&q.year<2015?Math.sin((q.year-1925)/90*Math.PI):0,lit=k=>`rgb(${k},${k*.94|0},${k*.8|0})`;
  const hill=x=>y0-20-15*Math.sin((cam*.3+x)/86)-8*Math.sin((cam*.3+x)/37),dark=lit(44);
  for(const o of q.S){const x=o.x-cam*.3;if(x>-120&&x<W+120){this.sil(o,x,hill(x)+6,dark);if((nt>.2||t[1]<130)&&(o.k==='block'||o.k==='house'||o.k==='church'))lamp(x,hill(x)-30,74,'#ffcf8c',.7*Math.max(nt,.4))}}
  if(q.train){const x=q.train.x,dark=lit(18);c.fillStyle=dark;for(let i=0;i<4;i++){const X=x+i*74,y=hill(clamp0(X+30))-2;c.fillRect(X,y-24,68,22);c.fillStyle='#ffcf7a';for(let j=0;j<4;j++)if(i<3)c.fillRect(X+8+j*15,y-18,8,8);c.fillStyle=dark;if(i===3){c.fillRect(X+48,y-40,10,18);c.fillRect(X,y-36,24,14);if(!LQ&&Math.random()<.4)fx('soft',X+53,y-44,{col:'#e8dcc8',r:11,l:1.2,vx:-70,vy:-26,a:.5,g:1.8})}for(let j=0;j<3;j++){c.beginPath();c.arc(X+13+j*21,y-1,5,0,7);c.fill()}}}
  c.fillStyle=lit(54);c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=10)c.lineTo(x,hill(x));c.lineTo(W,H);c.fill();
  // the ground
  const path=o=>{c.beginPath();for(let x=-6;x<=W+6;x+=7)c.lineTo(x,this.g(cam+x)+o)};path(0);c.lineTo(W+6,H);c.lineTo(-6,H);c.closePath();const gm=pic('grass');if(gm){grassP=grassP||c.createPattern(gm,'repeat');c.save();const pw=gm.naturalWidth*.6;c.translate(-(cam%pw),0);c.scale(.6,.6);c.fillStyle=grassP;c.fill();c.restore()}else{c.fillStyle='#7d7431';c.fill()}
    c.lineJoin='round';path(9);c.strokeStyle='#3a2414';c.lineWidth=18;c.stroke();path(6);c.strokeStyle='#6b4527';c.lineWidth=7;c.stroke();path(0);c.strokeStyle='#150c07';c.lineWidth=2.5;c.stroke();
  c.fillStyle='#24140a';for(let i=Math.floor(cam/31);i<(cam+W)/31;i++){const x=i*31-cam,k=(i*7919)%11;c.fillRect(x,this.g(cam+x)+5+k*.8,5+k,2.5)}
  if(!LQ){c.strokeStyle='#4b561d';c.lineWidth=1.5;c.lineCap='round';c.beginPath();for(let i=Math.floor(cam/13);i<(cam+W)/13;i++){const k=((i*7919)%97)/97;if(k<.42)continue;const x=i*13-cam,y=this.g(cam+x),l=4+k*8,b=Math.sin(G.clock*3+i)*2-2;c.moveTo(x,y+1);c.lineTo(x+b,y-l);c.moveTo(x+4,y+1);c.lineTo(x+4+b*1.4,y-l*.7)}c.stroke()}
  c.fillStyle=grad(H*.8,H,'#0d080700','#0d0807d0');c.fillRect(0,H*.8,W,H*.2);
  for(const r of q.R){const x=r.x-cam;if(x>W||x<-r.w-10)continue;const a=this.g(r.x-1),b=this.g(r.x+r.w);c.fillStyle='#1a0f08';c.beginPath();c.moveTo(x-6,a+3);c.lineTo(x+r.w,b-4);c.lineTo(x+r.w+3,this.g(r.x+r.w+2)+4);c.fill();c.strokeStyle='#a9743c';c.lineWidth=6;c.beginPath();c.moveTo(x,a-1);c.lineTo(x+r.w-1,b-1);c.stroke();c.strokeStyle='#7a5128';c.lineWidth=4;for(let i=1;i<5;i++){const X=x+r.w*i/5,Y=a+(b-a)*i/5;c.beginPath();c.moveTo(X,Y+3);c.lineTo(X,this.g(r.x-1)+1);c.stroke()}}
  for(const n of q.N){const x=n.x-cam;if(x>-40&&x<W+40)spr(n.s,x,this.g(n.x)+1,1.3,-1,{z:n.z,t:G.clock})}
  for(const o of q.O){const x=o.x-cam;if(x>-80&&x<W+90&&(o.hit||0)<1.5)this.thing(o,x,this.g(o.x)+1)}
  for(const k of q.K){const x=k.x-cam,y=this.g(k.x)-k.z+Math.sin(k.t*5)*3;if(x<-30||x>W+30)continue;if(k.card){glow(x,y,56,'#fff0c0aa');scroll(x,y,1.2);continue}if(!LQ)glow(x,y,24,'#ff9a3c55');c.fillStyle='#160c07';c.fillRect(x-11,y-11,22,25);c.fillRect(x-6,y-16,14,7);c.fillStyle='#d5301e';c.fillRect(x-8.5,y-8.5,17,20);c.fillStyle='#ffd9a0';c.fillRect(x-3.500,y-13,8,2.5);c.fillStyle='#ffcf5c';c.fillRect(x-5,y-1,10,3)}
  // the rider turns around his middle
  const gy=this.g(q.x);c.fillStyle='#0006';c.beginPath();c.ellipse(BX,gy+3,cl(46-(gy-q.y)*.16,16,46),6,q.sl||0,0,7);c.fill();
  if(!(q.inv>0&&q.tum<=0&&(G.t*13|0)%2)){const cy=44,spin=hold2()&&q.air&&q.at>.12,tu=q.tum>0?1-q.tum/.75:0;c.save();c.translate(BX,q.y-cy-Math.sin(tu*Math.PI)*52);c.rotate(q.ang+q.pi*.12-tu*6.283);c.translate(0,cy);spr(q.nit>0&&!q.air?'mo1':q.air&&!spin&&q.tum<=0&&q.at>.1?'mo2':'mo0',0,3,1.78,1,{flat:1,roll:q.roll,sus:q.su});c.restore()}
  if(q.nit>0&&!calm){c.fillStyle='#fff3c42e';for(let i=0;i<10;i++){const y=(i*83.7+20)%(H*.7)+70,x=W-((G.clock*1500+i*197)%(W+240));c.fillRect(x,y,130,2.4)}}
  drawFx(0);drawParts(0);PL=1;if(!LQ)fore(cam*1.45,46,'#20260e');
  if(q.nit>0)lamp(BX-44,q.y-24,160,'#ffc07a',.9*flick());for(const k of q.K)if(k.x-cam<W+30)lamp(k.x-cam,this.g(k.x)-k.z,46,'#fff0d8',.6);
  const wl=q.nit>0&&!q.air,ha=wl?q.ang*.35:q.ang,hx=BX+(wl?30:Math.cos(q.ang)*27+Math.sin(q.ang)*10),hh=q.y-44+(wl?-34:Math.sin(q.ang)*27-Math.cos(q.ang)*10),beam=(g,a)=>{g.save();g.translate(hx,hh);g.rotate(ha);const z=g.createRadialGradient(0,0,4,0,0,250);z.addColorStop(0,`rgba(255,240,200,${a})`);z.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=z;g.beginPath();g.moveTo(0,-5);g.lineTo(250,-38);g.lineTo(250,120);g.lineTo(0,6);g.fill();g.restore()};lamp(BX,q.y-34,100,'#fff2e0',.4+.3*nt);
  const sky=t.map((v,i)=>v*(1-nt*[.4,.38,.16][i])),gr=t.map(v=>Math.min(255,v+34));relight([[0,sky.map(v=>v*.94)],[y0/H-.05,sky.map((v,i)=>Math.min(255,v*[1.12,1.02,.94][i]))],[y0/H+.04,gr],[1,gr]],{cl:.3,sx:cam*.6,y0,v:.3,cut:nt>.1?g=>beam(g,nt):null});flames();
  {const b=(t[0]+t[1]+t[2])/765;sunGlow(306,H*(.12+.2*(1-b)),nt?0:.35+.65*(1-Math.abs(b-.6)*1.6),t[2]<100?'#ff9a5a':'#ffd296');stars(H*.3,nt);moon(300,H*.21,17,nt);if(nt>.1){c.globalCompositeOperation='lighter';beam(c,.3*nt);c.globalCompositeOperation='source-over'}}
  drawFx(1);
  // year, petrol, what happened
  c.textAlign='right';c.lineJoin='round';c.font='900 50px Krt,serif';c.lineWidth=8;c.strokeStyle='#0d0807';const ys=String(Math.min(NOW,q.year|0));c.strokeText(ys,W-14,126);c.fillStyle='#ffcf7a';c.fillText(ys,W-14,126);
  c.fillStyle='#160c07';c.fillRect(14,93,17,19);c.fillRect(18,89,10,6);c.fillStyle='#d5301e';c.fillRect(16,95,13,15);c.fillStyle='#ffcf5c';c.fillRect(18.5,101,8,2.5);for(let i=0;i<8;i++){c.fillStyle='#0d0807c0';c.fillRect(36+i*15,95,13,15);c.fillStyle=q.nit>0?(i<q.nit/3.6*8?'#ffcf5c':'#ffffff26'):i<q.cans?'#ff7a2c':'#ffffff26';c.fillRect(38+i*15,97,9,11)}
  if(q.msg){const a=cl((3.4-q.msg.l)*6,0,1),o=cl(q.msg.l*3,0,1),Y=H*.34;c.save();c.globalAlpha=o;c.translate((1-a)*-W,0);c.fillStyle='#0d0807e8';c.beginPath();c.moveTo(0,Y-40);c.lineTo(W,Y-40);c.lineTo(W,Y+34);c.lineTo(0,Y+34);c.fill();c.fillStyle='#b01f13';c.fillRect(0,Y-40,8,74);c.textAlign='left';c.font='900 42px Krt,serif';c.fillStyle='#dc2f1d';c.fillText(q.msg.y,22,Y+9);const x=22+c.measureText(q.msg.y).width+16;c.font='800 17px Ubr,sans-serif';c.fillStyle='#efe1bb';const wd=q.msg.t.split(' ');let ln='',ls=[];for(const w of wd){if(c.measureText(ln+' '+w).width>W-x-14&&ln){ls.push(ln);ln=w}else ln=ln?ln+' '+w:w}ls.push(ln);ls.forEach((z,i)=>c.fillText(z,x,Y+3+(i-(ls.length-1)/2)*22,W-x-10));c.restore()}
  if(q.hp===1&&!q.end)edge('255,30,10',.28+.16*Math.sin(G.clock*7))}};
const clamp0=x=>cl(x,0,W),hold2=()=>ptr.on||keys[' ']||keys.ArrowUp;
function rideEnd(win){const q=G.en,y=Math.min(NOW,q.year|0),t=Math.round(q.t),mm=t=>`${t/60|0}:${String(t%60).padStart(2,'0')}`,rec=win?!q.cont&&(!tmB||t<tmB):y>yrB;if(win&&rec)tmB=t;if(win){SV.r[G.lv]=null;keep()}const at=!win&&where.enduro();if(y>yrB)yrB=y;try{localStorage.setItem('didgori-yr',yrB);if(tmB)localStorage.setItem('didgori-tm',tmB)}catch(e){}
  hud.hidden=true;G.toast=null;G.talk=null;G.mud=[];G.parts=[];G.fx=[];G.scene=win?'dusk':'moto';if(win){award('time');G.show=null;snd('applause',.7)}else nope();
  const pts=army(Math.min(60,Math.max(6,(y-1121)/15|0))),chl=chL('enduro',y);count('mini');const view=()=>{show(`<div class="sheet"><span class="big">${y}</span><p>${win?`სახლში ხარ! ${q.cont?'':`დრო: ${mm(t)}. `}სალტო: ${q.flips}.`:`დროში გაიჭედე! სახლამდე დარჩა: ${NOW-y} წელი. სალტო: ${q.flips}.`}</p><p class="hey">${rec?'ახალი რეკორდი!':win?tmB?`რეკორდი: ${mm(tmB)}`:'დრო მხოლოდ თავიდან დაწყებულ გზაზე ითვლება.':`რეკორდი: ${tmB?mm(tmB):yrB}`}</p>${chl}${at?more('k',at)+'<button class="opt" id="a">თავიდან დაწყება</button>':'<button class="go" id="a">კიდევ ერთხელ</button>'}${shB()}${armyB(pts)}<button class="txt" id="b">მთავარი გვერდი</button>${instB()}</div>`);armyGo(view);if(at)$('k').onclick=()=>cont('enduro');instGo();poster(String(y),win?q.cont?'ენდუროთი სახლში':`ენდუროთი სახლში. დრო: ${mm(t)}`:'ენდუროთი დროში');
  $('a').onclick=()=>{horn();fresh();play('enduro',true)};$('b').onclick=home;shGo(win&&q.cont?lang==='en'?`I rode an enduro bike from 1121 to ${NOW}! Can you do it too?`:`ენდუროთი 1121 წლიდან ${NOW}-მდე მივედი! შენც შეძლებ?`:lang==='en'?(win?`I rode an enduro bike from 1121 to ${NOW} in ${mm(t)}! Can you do it faster?`:`I left the year 1121 on an enduro bike and got stuck in ${y}. How far can you get?`):win?`ენდუროთი 1121 წლიდან ${NOW}-მდე ${mm(t)}-ში მივედი! შენ უფრო სწრაფად შეძლებ?`:`1121 წლიდან ენდუროთი გამოვიქეცი და ${y}-ში გავიჭედე. შენ სადამდე მიხვალ?`,link('c/',`enduro.${y}.${G.lv}`))};view()}

/* ================= version 7: the prince and the king, seven more rounds ================= */
Object.assign(SP,Object.fromEntries(Object.entries({boy:[2,2,84,120],boy2:[90,2,114,146],wom:[208,2,88,144],man:[300,2,100,150],old:[404,2,108,146],kid:[516,2,74,104],tea:[594,2,108,156],boyh:[706,2,155,137]}).map(([k,v])=>[k,[...v,'sprites4',.37]])));
for(const k of['boy','boy2','wom','man','old','kid','tea'])FOOT.add(k);
Object.assign(FX,{burn:[.45,.6,'e'],cave:[.5,.7,'s'],yard:[.45,.7],cas:[.4,.6,'e'],vil:[.35,.7],eq:[.3,.7,'d'],ert:[.5,.55,'d']});
Object.assign(WHO,{boy:['დავითი','sprites4',46,31,24],tea:['გიორგი','sprites4',646,36,25],wom:['ქალი','sprites4',252,31,23],man:['გლეხი','sprites4',351,32,25],old:['მოხუცი','sprites4',456,36,25]});
// what the prince learned helps the king later: b bow, s sword, h horse
let PK=(()=>{try{return JSON.parse(localStorage.getItem('didgori-pk')||'{}')||{}}catch(e){return{}}})();
const LL=L; // L is also the name of a list in some pictures
const big=(t,x,y,s,col='#efe1bb',w=7)=>{c.font=`900 ${s}px Krt,serif`;c.textAlign='center';c.lineJoin='round';c.lineWidth=w;c.strokeStyle='#0d0807';c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y)};
// ground seen from above that moves under us; o = how far we have come (negative: the other way)
function turf(o){const m=pic('grass'),h=Math.ceil((W+18)*1.286),n=Math.floor(o/h);c.fillStyle='#7d7431';c.fillRect(-9,-9,W+18,H+18);if(!m)return;for(let i=-1;i*h<H+18;i++){const y=Math.round(i*h+o-n*h);if(y>H+9||y+h<-9)continue;c.save();if((i-n)&1){c.translate(0,y+h);c.scale(1,-1)}else c.translate(0,y);c.drawImage(m,-9,0,W+18,h+1);c.restore()}}
const steer=(q,d,v=300)=>{const [ax,ay]=axis();if(ax||ay){q.tx=cl(q.x+ax*40,24,W-24);q.ty=cl(q.y+ay*40,q.y0,q.y1)}const mx=q.tx-q.x,my=q.ty-q.y,m=Math.hypot(mx,my),k=Math.min(m,v*d);if(m>.5){q.x+=mx/m*k;q.y+=my/m*k;if(Math.abs(mx)>2)q.d=mx>0?1:-1}};
const pull=q=>(p,dx,dy,mouse)=>{const a=G[q];if(mouse&&!ptr.on){a.tx=cl(p.x,24,W-24);a.ty=cl(p.y,a.y0,a.y1)}else if(ptr.on){a.tx=cl(a.tx+dx*1.3,24,W-24);a.ty=cl(a.ty+dy*1.3,a.y0,a.y1)}};
const bySort=L=>L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());
const mist=(n,col,a,o=0)=>{if(!calm)for(let i=0;i<(LQ?2:n);i++){const x=((i*170+G.clock*(9+i*4))%(W+300))-150;c.globalAlpha=a;c.drawImage(cloud(col,i),x-150,((H*(.2+i*.21)+o)%(H+200))-90,300,110)}c.globalAlpha=1};

/* --- 1080: out of the burning town, up into the mountains. People join the line behind the prince --- */
ACT.flee={cap:'1',m:2,n:'მთაში!',hint:'გადაასრიალე თითი. ხალხი შეაგროვე და ჩირაღდნებს მოერიდე',lose:'ჩირაღდნებს შორიდან აუარე და მეტი ხალხი წაიყვანე.',T:[38,42,46],need:[5,8,11],
 init(){const hp=[6,5,4][G.lv]+Math.min(2,G.help),q=G.fe={x:200,y:H*.62,tx:200,ty:H*.62,y0:H*.34,y1:H*.8,o:0,tr:[],F:[],N:[],E:[],D:[],hp,max:hp,inv:1,nn:.5,ne:4,nd:0,k:0,d:1,end:0,cave:-260};for(let i=0;i<10;i++)this.deco(rand(0,H))},
 deco(y){G.fe.D.push({n:pickOne(['pine','pine','pine','bush','rock']),x:Math.random()<.5?rand(-8,38):rand(W-38,W+8),y,s:rand(1.1,1.5)})},
 drag:pull('fe'),
 up(d){const q=G.fe,T=this.T[G.lv],V=q.end>1?0:[72,86,98][G.lv];music(d,.15,G.t>4);q.inv-=d;if(!q.end)steer(q,d);q.o+=V*d;
  for(const [t,w,l] of[[.5,'man','უფლისწულო, ქალაქი იწვის!'],[8,'wom','დაგველოდეთ!'],[T*.55,'old','ცოტაც! გამოქვაბული ვიცი!']])if(G.t>t&&G.t-d<=t)talk(w,l);
  for(const L of[q.D,q.N,q.E])for(const e of L)e.y+=V*d;q.D=q.D.filter(e=>e.y<H+90);if((q.nd-=V*d)<0){q.nd=rand(26,60);this.deco(-10)}
  // people who wait at the road
  if(!q.end&&(q.nn-=d)<0&&G.t<T-5){q.nn=[1.35,1.2,1.1][G.lv];const n=Math.random()<.3?2:1,x=rand(50,W-50);for(let i=0;i<n;i++)q.N.push({n:pickOne(['wom','man','kid','old','kid','wom']),x:cl(x+i*28,40,W-40),y:-30-i*9,t:rand(0,5)})}
  q.N=q.N.filter(e=>{if(Math.hypot(e.x-q.x,e.y-q.y)<44){q.F.push({n:e.n,p:rand(0,6)});q.k++;G.score+=60;good();ring(e.x,e.y-14,46);say(e.x,e.y-44,'+1','#ffe08a',22);buzz(10);return false}return e.y<H+30});
  // riders with torches
  if(!q.end&&(q.ne-=d)<0&&G.t<T-4&&q.E.length<3+G.lv){q.ne=[4,3.3,2.6][G.lv]*rand(.85,1.2);const s=Math.random()<.5?1:-1;q.E.push({x:s>0?-40:W+40,y:rand(20,H*.36),d:s,v:rand(58,84)*[.8,1,1.18][G.lv],r:[44,48,54][G.lv],t:0,c:0});if(q.E.length<3)snd('whinny',.3,{x:s>0?20:380,gap:3})}
  q.E=q.E.filter(e=>{e.t+=d;e.c-=d;e.x+=e.d*e.v*d;if(e.x<34&&e.d<0||e.x>W-34&&e.d>0)e.d*=-1;const lx=e.x+e.d*14,ly=e.y-6;
   if(q.inv<=0&&!q.end&&Math.hypot(q.x-lx,(q.y-10-ly)*1.15)<e.r-6){q.hp--;G.hits++;q.inv=1.6;G.shake=.35;G.flash=.25;buzz(70);bad();say(q.x,q.y-60,'!','#ff8a70',40)}
   if(e.c<=0&&!q.end)for(let i=q.F.length;i--;){const f=q.F[i];if(f.x!=null&&f.y<H-6&&Math.hypot(f.x-lx,(f.y-10-ly)*1.15)<e.r-8){q.F.splice(i,1);e.c=.5;say(f.x,f.y-40,'ვაი!','#ff8a70',22);puff(f.x,f.y-12,12,'#cdb98a',120);thud(f.x,.4);break}}return e.y<H+60});
  // the line follows the same path
  q.tr.unshift([q.x,q.y,q.o]);let a=0,j=0,px=q.x,py=q.y;for(let i=0;i<q.tr.length&&j<q.F.length;i++){const x=q.tr[i][0],y=q.tr[i][1]+q.o-q.tr[i][2];a+=Math.hypot(x-px,y-py);px=x;py=y;while(j<q.F.length&&a>=26+(j>>1)*25){const f=q.F[j];f.tx=x+(j%2?12:-12);f.ty=y+(j%2?5:0);if(f.x==null){f.x=f.tx;f.y=f.ty}f.x+=(f.tx-f.x)*Math.min(1,d*9);f.y+=(f.ty-f.y)*Math.min(1,d*14);j++}if(y>H+90){q.tr.length=i+1;break}}
  if(q.tr.length>1500)q.tr.length=1500;
  setHud(q.hp,q.max,G.t/T);if(q.hp<=0)return lose();
  if(G.t>T-3&&q.end<1&&q.cave<H*.2)q.cave=Math.max(q.cave,-120)+V*d;
  if(q.cave>=H*.2&&!q.end){if(q.F.length<this.need[G.lv]-Math.min(4,G.help*2)){toast('ხალხი დაგრჩა!',1);return lose()}q.end=2;q.et=0;talk('old','აქ ვერ გვიპოვიან. შემოდით!');q.sv=q.F.length;q.E=[]}
  if(q.end===2){q.et+=d;q.x+=(200-q.x)*Math.min(1,d*4);q.y+=(q.cave+46-q.y)*Math.min(1,d*3);if(q.et>.8&&q.F.length&&(q.ec=(q.ec||0)-d)<0){q.ec=.09;q.F.shift();G.score+=40;tone(392+q.sv*8-q.F.length*8,.1,'triangle',.08)}if(q.et>1.6&&!q.F.length&&!q.dn){q.dn=1;if(q.sv>=q.k*.75)G.bon++;toast('გადარჩა: '+q.sv,1);good();if(q.sv>=q.k)award('flee');done(1.7)}}},
 draw(){const q=G.fe,T=this.T[G.lv],wm=cl(1-G.t/16,0,1);turf(q.o);SH={x:-.4,y:.3,a:.45};
  // the first metres are still lit by the burning houses
  if(q.o<520)for(let i=0;i<4;i++){const x=[36,364,84,318][i],y=H-26+(i>>1)*34+q.o;if(y<H+70){spr('cart',x,y,.9,i%2?-1:1,{flat:1});for(let j=0;j<3;j++)flame(x+(j-1)*16,y-10-(j===1?12:0),1.1,i*3+j)}}
  const L=[];q.D.forEach(e=>L.push([e.y,()=>spr(e.n,e.x,e.y,e.s,1,{sw:SWAY[e.n]||0,ph:e.x})]));
  if(q.cave>-200)L.push([q.cave,()=>{const y=q.cave;c.fillStyle='#2b2a35';c.beginPath();c.moveTo(-10,y+26);for(const [x,k] of[[0,-40],[40,-70],[86,-58],[128,-96],[200,-120],[266,-92],[318,-66],[366,-74],[410,-36],[410,26]])c.lineTo(x,y+k);c.fill();for(let i=0;i<9;i++)spr('rock',14+i*46,y+22-Math.sin(i*1.3)*16-((i>2&&i<6)?78:0),i%2?1.5:1.2,i%2?1:-1,{flat:1});c.fillStyle='#07050a';c.beginPath();c.ellipse(200,y+22,48,66,0,3.1416,0);c.fill();lamp(200,y-4,90,'#ffb46a',.9*flick())}]);
  for(const e of q.N)L.push([e.y,()=>{const b=Math.abs(Math.sin(G.clock*5+e.t))*4;spr(e.n,e.x,e.y,.98,e.x<q.x?1:-1,{t:e.t});big('!',e.x,e.y-48-b,24,'#ffe08a',5);lamp(e.x,e.y-14,48,'#cfd8ff',.6)}]);
  for(const f of q.F)if(f.x!=null&&f.y<H+40)L.push([f.y,()=>spr(f.n,f.x,f.y,.95,q.d,{t:G.t+f.p,move:1})]);
  for(const e of q.E)L.push([e.y,()=>{const x=e.x+e.d*14,y=e.y-6;c.globalAlpha=.34;c.drawImage(soft('#ffb347'),x-e.r,y-e.r*.87,e.r*2,e.r*1.74);c.globalAlpha=1;c.strokeStyle='#ffd06a90';c.lineWidth=2;c.beginPath();c.ellipse(x,y,e.r,e.r*.87,0,0,7);c.stroke();spr('fc',e.x,e.y,1.05,e.d,{t:e.t,move:1});EM.push([e.x+e.d*18,e.y-34,.42,e.v]);lamp(x,y,e.r*1.35,'#ffc887',flick(e.v))}]);
  L.push([q.y,()=>{lamp(q.x,q.y-16,92,'#ffd9a6',.9);if(q.inv>0&&(G.t*14|0)%2&&!q.end)return;if(q.end&&q.et>1.1)return;spr('boy',q.x,q.y,1.12,q.d,{t:G.t,move:1})}]);bySort(L);
  mist(4,'#8f9ac0',.16,q.o*.4);drawFx(0);drawParts(0);PL=1;const u=G.t/T,mx=(a,b)=>a.map((v,i)=>v+(b[i]-v)*wm);
  relight([[0,[86,98,168]],[.5,mx([88,100,166],[150,104,120])],[1,mx([84,92,152],[255,150,86])]],{v:.36,sx:-q.o});flames();if(wm>0){c.globalCompositeOperation='lighter';c.globalAlpha=.3*wm*flick();c.drawImage(soft('#ff6a24'),-150,H-190,700,380);c.globalAlpha=1;c.globalCompositeOperation='source-over'}drawFx(1);if(!calm)air(u>.5?'s':'e',H,G.clock);
  if(!q.end)big(String(q.F.length),q.x,q.y-58,30,q.F.length>=this.need[G.lv]?'#ffd76a':'#efe1bb',6)}};

/* --- the lessons: bow, sword, horse. Nobody can lose here; good work helps later in the battle --- */
const LES=['მშვილდი','ხმალი','ცხენი'],bull=(x,y,r,k=1)=>{c.strokeStyle='#3a2114';c.lineWidth=r*.2;c.lineCap='round';c.beginPath();c.moveTo(x-r*.7,y+r*2);c.lineTo(x,y);c.lineTo(x+r*.7,y+r*2);c.stroke();for(const [q,l] of[[1.1,'#22100a'],[1,'#ecdcb4'],[.72,'#a81d1d'],[.46,'#ecdcb4'],[.22,'#a81d1d']]){c.fillStyle=l;c.beginPath();c.ellipse(x,y,r*q*k,r*q,0,0,7);c.fill()}};
ACT.train={cap:'2',m:2,n:'ვარჯიში',hint:'მშვილდი, ხმალი, ცხენი. რასაც ისწავლი, ბრძოლაში გამოგადგება!',
 init(){arena('ride');G.tn={k:-1,st:[0,0,0],w:.1};Z.D=[];Z.quiet=1},
 part(){const q=G.tn;q.k++;q.w=0;if(q.k>2)return this.end();q.t=0;toast(LES[q.k],1);drum(.6);talk('tea',['შეეხე მიზანს. მოძრავს წინ დაუმიზნე!','დაიმახსოვრე და გაიმეორე!','შეეხე და გადაახტე!'][q.k]);
  if(q.k===0)Object.assign(q,{n:0,p:0,A:[],a:null,tw:0});if(q.k===1)Object.assign(q,{r:0,err:0,s:'show',i:0,sq:this.seq(0),T:1.3,ax:-1,lk:1,ox:0});if(q.k===2)Object.assign(q,{z:0,vz:0,O:[],n:0,hit:0,sp:.9,V:[180,205,230][G.lv],h:0,run:0})},
 seq(r){const L=[];let p=-1;for(let i=0;i<[[2,3,4],[3,4,5],[3,5,6]][G.lv][r];i++){let d;do d=Math.random()*4|0;while(d===p);p=d;L.push(d)}return L},
 tgt(){const q=G.tn,i=q.n,e=[1.25,1,.85][G.lv],y=hy()+[86,70,60,96,44,70][i%6];return{x:200+(i?Math.sin(q.t*[0,1.1,1.5,1.9,1.3,2.2][i%6])*[0,90,110,120,130,120][i%6]:0),y,r:[44,40,34,32,25,28][i%6]*e}},
 tap(p){const q=G.tn;if(q.w>0||q.k<0)return;if(q.k===0){if(q.a||q.tw>0||q.n>5)return;q.a={x:p.x,y:p.y,t:0};bow();buzz(10)}if(q.k===1){q.sx=p.x;q.sy=p.y;q.lk=0}if(q.k===2)this.jump()},
 jump(){const q=G.tn;if(q.z<4){q.vz=430;q.z=4;swoosh();for(let i=0;i<4;i++)dust(96,q.gy||H*.74,14)}},
 drag(p){const q=G.tn;if(q.k!==1||!ptr.on||q.lk||q.s!=='you')return;const x=p.x-q.sx,y=p.y-q.sy;if(Math.hypot(x,y)<40)return;q.lk=1;this.go(Math.abs(x)>Math.abs(y)?(x>0?0:2):(y>0?1:3))},
 space(){const q=G.tn;if(q.k===0){const t=this.tgt();this.tap({x:t.x,y:t.y})}if(q.k===2&&q.w<=0)this.jump()},
 go(k){const q=G.tn;if(k===q.sq[q.i]){q.i++;q.T=3;G.score+=40;clang();const [x,y]=DIR[k];fx('cut',200,H*.42,{an:Math.atan2(y,x)+rand(-.2,.2),r:230,l:.3,col:'#ffd76a'});sparks(200,H*.42,14,260);q.ox=14;kick(x*60,y*60,.15);if(q.i>=q.sq.length){q.r++;good();say(200,H*.26,'სწორია!','#ffe08a',28);q.s='wait';q.T=.8}}else{q.err++;nope();buzz(60);G.shake=.2;say(200,H*.26,'კიდევ ერთხელ','#ff8a70',26);q.s='wait';q.T=.8}},
 up(d){const q=G.tn;music(d,.16,q.k===2);if(q.w>0&&(q.w-=d)<=0)return this.part();if(q.k<0||q.w>0)return;q.t+=d;q.tw=Math.max(0,(q.tw||0)-d);
  if(q.k===0){const a=q.a;if(a&&(a.t+=d/.3)>=1){const t=this.tgt(),r=Math.hypot(a.x-t.x,a.y-t.y)/t.r;q.a=null;q.n++;q.tw=.55;if(r<1.05){const v=r<.3?3:r<.68?2:1;q.p+=v;G.score+=v*50;thud(a.x,.7);q.A=[(a.x-t.x),(a.y-t.y)];say(t.x,t.y-t.r-14,v===3?'შუაგულში!':v===2?'კარგია!':'+50',v===3?'#ffe08a':'#fff',v===3?28:22);if(v===3){good();ring(t.x,t.y,80)}}else{q.A=[];dust(a.x,a.y+10,14);nope()}q.fz=t}
   if(q.n>5&&q.tw<=0){q.st[0]=q.p>=12?3:q.p>=8?2:q.p>=4?1:0;q.w=.9}setHud(0,0,q.n/18)}
  if(q.k===1){q.ox=(q.ox||0)*(1-Math.min(1,d*8));q.T-=d;const [ax,ay]=axis(),kd=ax||ay?DIR.findIndex(v=>v[0]===(ax&&ay?0:ax)&&v[1]===ay):-1;if(kd>=0&&q.ax!==kd&&q.s==='you')this.go(kd);q.ax=kd;
   if(q.T<=0){if(q.s==='show'){if(q.i<q.sq.length){tone([392,330,294,440][q.sq[q.i]],.22,'triangle',.12);q.i++;q.T=[.72,.6,.5][G.lv]}else{q.s='you';q.i=0;q.T=4;q.lk=1;toast('ახლა შენ!')}}else if(q.s==='you')this.go(-1);else if(q.r>2){q.st[1]=Math.max(1,3-q.err);if(q.err>4)q.st[1]=0;q.w=.9}else{if(q.err>5)q.r++;q.s='show';q.i=0;if(q.r!==q.rr){q.rr=q.r;q.sq=this.seq(Math.min(2,q.r))}q.T=.5}}setHud(0,0,(6+q.r*2)/18)}
  if(q.k===2){const V=q.V+q.t*7;Z.sx+=V*d;G.scr=V;q.vz-=1050*d;q.z=Math.max(0,q.z+q.vz*d);if(q.z>0)q.la=1;else if(q.la){q.la=0;for(let i=0;i<5;i++)dust(96,H*.74,14);thud(96,.4)}if(q.z<=0&&Math.random()<d*18)dust(74,H*.74,12);q.h-=d;
   if((q.sp-=d)<0&&q.n<11){q.n++;q.sp=rand(1.15,1.75)*180/V*1.15;q.O.push({x:W+50,n:pickOne(['rock','cart','bush'])})}
   q.O=q.O.filter(o=>{o.x-=V*d*1.15;if(!o.h&&o.x<128&&o.x>66&&q.z<30&&q.h<=0){o.h=1;q.hit++;q.h=.8;bad();buzz(50);G.shake=.25;spill(o.x,H*.72,H*.75,['plank'],160,60);say(110,H*.5,'უი!','#ff8a70',26)}if(!o.h&&!o.ok&&o.x<60){o.ok=1;G.score+=60;tone(523,.08,'triangle',.08)}return o.x>-60});
   if(q.n>10&&!q.O.length){q.st[2]=q.hit<2?3:q.hit<4?2:q.hit<7?1:0;q.w=.9}setHud(0,0,(12+q.n*.55)/18)}},
 end(){const q=G.tn;G.run=false;G.toast=G.talk=null;const kk=['b','s','h'];q.st.forEach((s,i)=>{if(s>1)PK[kk[i]]=1;G.score+=s*100});try{localStorage.setItem('didgori-pk',JSON.stringify(PK))}catch(e){}if(q.st.every(s=>s===3))award('train');snd('win',.7);if(!G.solo)army(10);hud.hidden=true;
  show(`<div class="sheet les"><h2>გაიზარდე!</h2>${q.st.map((s,i)=>`<div class="rw"><b>${LES[i]}</b><i>${'★'.repeat(s)+'☆'.repeat(3-s)}</i><small>${s>1?['დიდგორთან ორი ისრით დაიწყებ','ხმალი უფრო სწრაფად იმუშავებს','ერთი სიცოცხლე მეტი გექნება'][i]:'ორი ვარსკვლავი ძალას მოგცემს'}</small></div>`).join('')}<button class="go" id="a">გაგრძელება</button>${q.st.some(s=>s<2)?'<button class="txt" id="b">კიდევ ვივარჯიშო</button>':''}</div>`);
  $('a').onclick=()=>{drum(.3);G.solo?soloEnd(true):next()};if($('b'))$('b').onclick=()=>{horn();play('train',true)}},
 draw(){const q=G.tn,p=PAL.gold,k=Math.max(0,q.k),Y0=hy();SH={x:p.x*.7,y:p.y,a:p.a};land(p);const gy=H*.74;
  if(k===0){const t=q.tw>0&&q.fz||this.tgt();if(q.n<6||q.tw>0){lamp(t.x,t.y,90,'#fff4d8',.7);bull(t.x,t.y,t.r);if(q.tw>0&&q.A.length)dart(t.x+q.A[0],t.y+q.A[1],-1.2,22,{noTip:1})}}
  if(k===2){const L=q.O.map(o=>[gy+2,()=>spr(o.n,o.x,gy+4,1.35,1,{flat:0,a:o.h?.45:1})]);L.push([gy+3,()=>{if(q.h>0&&(G.t*14|0)%2)return;spr('boyh',96,gy,1.75,1,{t:q.z>3?0:G.t*1.3,move:q.z<=3,z:q.z,rot:q.z>3?cl(-q.vz*.0006,-.22,.22):0})}]);bySort(L)}
  drawFx(0);drawParts(0);PL=1;relight([[0,p.s],[Y0/H,p.m],[Y0/H+.14,p.g],[1,p.g]],{cl:.3,sx:Z.sx,y0:Y0,v:.24});flames();sunGlow(p.lx,Y0*p.ly,p.sun);
  if(k===0){c.fillStyle=grad(H*.72,H,'#0d080700','#0d0807b0');c.fillRect(-9,H*.72,W+18,H*.28+9);spr('tea',332,H*.95,2.1,-1);spr('boy2',86,H*.97,2.2,1);for(let i=0;i<6;i++)dart(160+i*18,H*.93,-1.57,26,{col:i<6-q.n?'#8a5c30':'#ffffff22',tip:i<6-q.n?'#f4f6f8':'#ffffff22',feather:i<6-q.n?'#e9dfc8':'#ffffff22'});
   if(q.a){const u=q.a.t,x=200+(q.a.x-200)*u,y=H*.86+(q.a.y-H*.86)*u-Math.sin(u*3.14)*40;dart(x,y,Math.atan2(q.a.y-H*.86,q.a.x-200),34*(1-u*.55),{tail:'#fff3c466',tw:5})}}
  if(k===1){const o=q.ox||0;spr('tea',286-o,H*.55,3.1,-1);spr('boy2',112+o,H*.55,3.2,1);const y=H*.74,n=q.sq.length,sh=q.s==='show'?q.i-1:-1;c.fillStyle='#0d0807c0';c.beginPath();c.arc(200,y,66,0,7);c.fill();c.lineWidth=8;c.strokeStyle=q.s==='you'?'#ffb13b':'#efe1bb40';c.beginPath();c.arc(200,y,66,-1.5708,-1.5708+6.283*(q.s==='you'?cl(q.T/4,0,1):1));c.stroke();
   if(sh>=0&&q.T>.12){const [ax,ay]=DIR[q.sq[sh]];c.save();c.translate(200,y);c.rotate(Math.atan2(ay,ax));c.fillStyle='#dc2f1d';c.beginPath();c.moveTo(42,0);c.lineTo(4,-34);c.lineTo(4,-14);c.lineTo(-38,-14);c.lineTo(-38,14);c.lineTo(4,14);c.lineTo(4,34);c.closePath();c.fill();c.lineWidth=3;c.strokeStyle='#efe1bb';c.stroke();c.restore()}else if(q.s==='you')big('?',200,y+18,56,'#ffcf7a');
   for(let i=0;i<n;i++){c.fillStyle='#0d0807';c.beginPath();c.arc(200+(i-(n-1)/2)*24,y+92,9,0,7);c.fill();c.fillStyle=q.s==='you'&&i<q.i?'#ffb13b':q.s==='show'&&i<q.i?'#dc2f1d':'#efe1bb55';c.beginPath();c.arc(200+(i-(n-1)/2)*24,y+92,6,0,7);c.fill()}}
  drawFx(1)}};

/* --- books: old Georgian letters. 24 letters, 24 marks at the end of the book --- */
const RW=[['დავით','შენი სახელი'],['წიგნი','ის, რაც გიყვარს'],['დედა','პირველი სიტყვა'],['მეფე','ის, ვინც გახდები'],['გელათი','რასაც ააშენებ']],AS=ch=>String.fromCharCode(ch.charCodeAt(0)-0x10D0+0x10A0),LAT={ა:'a',ბ:'b',გ:'g',დ:'d',ე:'e',ვ:'v',ზ:'z',თ:'t',ი:'i',კ:"k'",ლ:'l',მ:'m',ნ:'n',ო:'o',პ:"p'",ჟ:'zh',რ:'r',ს:'s',ტ:"t'",უ:'u',ფ:'p',ქ:'k',ღ:'gh',ყ:"q'",შ:'sh',ჩ:'ch',ც:'ts',ძ:'dz',წ:"ts'",ჭ:"ch'",ხ:'kh',ჯ:'j',ჰ:'h'},ABC=Object.keys(LAT);
ACT.read={cap:'3',m:1,n:'წიგნი',hint:'ძველი ქართული ასოები. იპოვე იგივე ასო დღევანდელი დამწერლობით, სანამ სანთელი დაიწვება',lose:'სანთელი დაიწვა. ახლა უფრო გრძელი სანთელი გაქვს!',
 init(){const T=[75,56,42][G.lv]+Math.min(3,G.help)*12;G.rd={w:0,i:0,k:0,T,c:T,o:[],bad:0,wt:.3,sh:0,ok:-1,no:-1,last:0,seen:{}};this.ask()},
 ask(){const q=G.rd;q.ok=q.no=-1;if(q.w>=RW.length){q.last=1;q.o=['დიდგორი','დედოფალი','დარიალი'].sort(()=>Math.random()-.5);return}const a=RW[q.w][0][q.i],n=G.lv?4:3,L=[a];while(L.length<n){const b=pickOne(ABC);if(!L.includes(b))L.push(b)}q.o=L.sort(()=>Math.random()-.5)},
 box(j){const q=G.rd,n=q.o.length;if(q.last)return[40,H*.62+j*H*.112,320,H*.095];const w=n===3?106:158,h=n===3?H*.17:H*.125;return n===3?[29+j*118,H*.68,w,h]:[34+(j%2)*174,H*.645+(j>>1)*H*.145,w,h]},
 tap(p){const q=G.rd;if(q.wt>0)return;q.o.forEach((_,j)=>{const [x,y,w,h]=this.box(j);if(p.x>x&&p.x<x+w&&p.y>y&&p.y<y+h)this.pick(j)})},
 key(k){const j=+k-1;if(j>=0&&j<G.rd.o.length&&G.rd.wt<=0)this.pick(j)},
 pick(j){const q=G.rd,right=q.last?'დიდგორი':RW[q.w][0][q.i],[x,y,w,h]=this.box(j);if(q.o[j]!==right){q.no=j;q.bad++;q.c-=q.last?2:3;q.sh=.3;nope();buzz(50);say(x+w/2,y,q.last?'არა':'-3','#ff8a70',24);return}
  q.ok=j;buzz(10);snd('page',.35,{gap:.1});tone(392+q.k*14,.14,'triangle',.12);puff(x+w/2,y+h/2,12,'#ffd76a',120);
  if(q.last){q.wt=9;G.score+=300+Math.round(q.c)*10;if(!q.bad)award('read');if(q.bad<3)G.bon++;toast('შენ უკვე კითხულობ!',1);horn();return done(2.2)}
  q.k++;G.score+=50;q.i++;q.wt=.28;if(q.i>=RW[q.w][0].length){q.i=0;q.wt=1.35;q.sw=q.w;q.w++;good();G.score+=100}},
 up(d){const q=G.rd;q.sh-=d;if(q.wt>0){if((q.wt-=d)<=0){q.sw=null;this.ask()}}else q.c-=d;setHud(0,0,q.k/24);if(q.c<8&&Math.floor(q.c*2)!==Math.floor((q.c+d)*2))tone(700,.04,'square',.03);if(q.c<=0)return lose()},
 draw(){const q=G.rd;still('monk',H,G.clock*.4);c.fillStyle='#0d0807a8';c.fillRect(-9,-9,W+18,H+18);if(!G.run&&!G.t)return;const w=q.sw!=null?RW[q.sw]:RW[Math.min(q.w,4)],X=Math.sin(G.clock*60)*(q.sh>0?6:0),y0=H*.125,h=H*.42,u=q.c/q.T,f=flick();
  c.globalCompositeOperation='lighter';c.globalAlpha=.55*f*(.35+.65*u);c.drawImage(soft('#ff9a3c'),40,y0-90,520,h+230);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  // the open page
  c.save();c.translate(X,0);c.fillStyle='#2a140b';c.fillRect(18,y0-8,310,h+16);c.fillStyle=grad(y0,y0+h,'#f3e3b8','#d9bd85');c.fillRect(26,y0,294,h);c.fillStyle='#a8764422';c.fillRect(26,y0,8,h);c.strokeStyle='#8a5c3044';c.lineWidth=1;for(let i=1;i<9;i++){c.beginPath();c.moveTo(44,y0+h*i/9);c.lineTo(302,y0+h*i/9);c.stroke()}
  const word=q.last?'დიდგორი':w[0],n=word.length,s=Math.min(58,250/n*1.12),at=q.sw!=null?99:q.last?-1:q.i;c.textAlign='center';for(let i=0;i<n;i++){const x=173+(i-(n-1)/2)*Math.min(56,262/n),on=i===at;if(on){c.fillStyle='#b01f1322';c.fillRect(x-24,y0+h*.12,48,h*.33);c.fillStyle='#b01f13';c.fillRect(x-20,y0+h*.46,40,4)}c.font=`900 ${s}px Krt,serif`;c.fillStyle=on?'#a01810':'#3a2010';c.fillText(AS(word[i]),x,y0+h*.36);if(!q.last&&i<at){c.font=`900 ${s*.6}px Krt,serif`;c.fillStyle='#7d4a22';c.fillText(word[i],x,y0+h*.58);if(lang==='en'){c.font='700 14px Ubr,sans-serif';c.fillText(LAT[word[i]],x,y0+h*.645)}}}
  c.font='700 17px Ubr,sans-serif';c.fillStyle='#5a3216';c.fillText(L(q.last?'რომელი სიტყვაა?':q.sw!=null?w[1]:'რომელი ასოა?'),173,y0+h*.75,270);
  // a mark for every letter
  for(let i=0;i<24;i++){const x=52+i%12*22,y=y0+h*.85+(i>11?18:0),on=i<q.k;c.strokeStyle=on?'#a01810':'#8a5c3055';c.lineWidth=on?3:1.5;c.beginPath();c.moveTo(x-5,y);c.lineTo(x+5,y);c.moveTo(x,y-6);c.lineTo(x,y+6);c.stroke()}c.restore();
  // the candle is the clock
  const ch=(h-30)*u+8,cy=y0+h;c.fillStyle='#3a2114';c.fillRect(342,cy-4,44,10);c.fillStyle='#20120b';c.fillRect(350,cy-ch-1,28,ch);c.fillStyle='#f0dfb0';c.fillRect(352,cy-ch,24,ch-4);c.fillStyle='#ffffff50';c.fillRect(354,cy-ch,6,ch-4);c.fillStyle='#20120b';c.fillRect(363,cy-ch-8,2.5,9);EM.push([364,cy-ch-6,.62,2]);flames();
  q.o.forEach((o,j)=>{const [x,y,w,h]=this.box(j),g=q.ok===j,b=q.no===j;c.fillStyle='#0d0807';c.fillRect(x-3,y-3,w+6,h+6);c.fillStyle=g?'#2f7a4a':b?'#7d1a10':'#efe1bb';c.fillRect(x,y,w,h);c.fillStyle='#ffffff30';c.fillRect(x,y,w,5);c.fillStyle=g||b?'#fff':'#2a140b';c.textAlign='center';if(q.last){c.font='900 34px Krt,serif';c.fillText(o,x+w/2,y+h/2+11,w-20);if(lang==='en'){c.font='700 14px Ubr,sans-serif';c.fillText({დიდგორი:'Didgori',დედოფალი:'dedopali',დარიალი:'Dariali'}[o],x+w/2,y+h-7)}}else{c.font=`900 ${Math.min(56,h*.6)}px Krt,serif`;c.fillText(o,x+w/2,y+h*(lang==='en'?.56:.66));if(lang==='en'){c.font='700 18px Ubr,sans-serif';c.fillText(LAT[o],x+w/2,y+h*.86)}}});
  drawFx();if(u<.2)edge('255,60,10',.25+.15*Math.sin(G.clock*8))}};

/* --- night raids: draw the way with a finger, strike the tents, come back to the forest --- */
const hut=(x,y,s,on)=>{c.save();c.translate(x,y);c.scale(s,s);c.fillStyle='#150c0a';c.fillRect(-17,-19,34,21);c.beginPath();c.moveTo(-22,-18);c.lineTo(0,-36);c.lineTo(22,-18);c.fill();c.fillStyle=on?'#6b4a34':'#33283a';c.fillRect(-15,-17,30,17);c.fillStyle=on?'#8a3f20':'#2a2030';c.beginPath();c.moveTo(-18,-18);c.lineTo(0,-32);c.lineTo(18,-18);c.fill();c.fillStyle=on?'#ffcf6a':'#0d0807';c.fillRect(-9,-12,7,8);c.fillRect(4,-12,6,12);c.restore();if(on){lamp(x,y-10*s,56*s,'#ffc988',.9);if(!LQ&&Math.random()<.06)fx('soft',x+8*s,y-34*s,{col:'#8a8494',r:7,l:1.6,vx:7,vy:-16,a:.4,g:1.5})}};
ACT.raid={cap:'1',m:2,n:'ღამის რაზმი',hint:'დახაზე გზა: ტყიდან კარვებზე გადაიარე და ტყეში დაბრუნდი. ჩირაღდნებს მოერიდე!',lose:'დააკვირდი, სად დადიან გუშაგები, და მერე გაიქეცი.',N:[4,5,5],
 init(){const hp=[6,5,4][G.lv]+Math.min(2,G.help);G.ra={k:0,hp,max:hp,inv:0,tr:0};this.lay()},
 lay(){const q=G.ra,n=[2,3,3,4,4][q.k],g=[1,1,2,2,3][q.k]+(G.lv>1?1:0)-(G.help>1&&q.k>2?1:0),a=H*.3,b=H*.72;q.T=[];let s=0;while(q.T.length<n&&s++<300){const x=rand(56,W-56),y=rand(a,b);if(q.T.every(t=>Math.hypot(t.x-x,t.y-y)>92))q.T.push({x,y,b:0})}
  q.E=Array.from({length:g},(_,i)=>{const v=i%2,y=a+(b-a)*(i+.5)/g+rand(-20,20),x=rand(80,W-80);return{ax:v?x:44,ay:v?a-6:y,bx:v?x:W-44,by:v?b+6:y+rand(-40,40),u:rand(0,1),d:1,v:[34,46,58][G.lv]*(1+.05*q.k),t:rand(0,5),r:[38,43,48][G.lv]}});
  q.st='plan';q.P=[];q.ink=q.max2=H*1.35+n*150;q.b={x:200,y:H-40,d:1};q.go=0;q.tr=0;for(const e of q.E)this.walk(e,0)},
 walk(e,d){const L=Math.hypot(e.bx-e.ax,e.by-e.ay)||1;e.t+=d;e.u+=e.d*e.v*d/L;if(e.u>1){e.u=1;e.d=-1}if(e.u<0){e.u=0;e.d=1}e.x=e.ax+(e.bx-e.ax)*e.u;e.y=e.ay+(e.by-e.ay)*e.u;const k=(e.bx-e.ax)*e.d;if(Math.abs(k)>10)e.f=k>0?1:-1},
 tap(p){const q=G.ra;if(q.st!=='plan')return;q.P=[[q.b.x,q.b.y]];q.ink=q.max2;q.dr=1;this.drag(p)},
 drag(p){const q=G.ra;if(q.st!=='plan'||!q.dr||!ptr.on)return;const l=q.P[q.P.length-1],x=cl(p.x,16,W-16),y=cl(p.y,H*.2,H-20),m=Math.hypot(x-l[0],y-l[1]);if(m<7)return;if(q.ink<=0)return;const k=Math.min(1,q.ink/m);q.P.push([l[0]+(x-l[0])*k,l[1]+(y-l[1])*k]);q.ink-=m*k},
 space(){},key(){},
 start(){const q=G.ra;q.dr=0;let L=0;for(let i=1;i<q.P.length;i++)L+=Math.hypot(q.P[i][0]-q.P[i-1][0],q.P[i][1]-q.P[i-1][1]);if(L<70){q.P=[];return}q.P.push([200,H-40]);q.S=[0];for(let i=1;i<q.P.length;i++)q.S.push(q.S[i-1]+Math.hypot(q.P[i][0]-q.P[i-1][0],q.P[i][1]-q.P[i-1][1]));q.st='run';q.go=0;q.tr++;swoosh();cheer(.45);snd('whinny',.4,{x:200,gap:2})},
 at(s){const q=G.ra,S=q.S;s=cl(s,0,S[S.length-1]);let i=q.ci||1;if(S[i-1]>s)i=1;while(i<S.length-1&&S[i]<s)i++;const u=(s-S[i-1])/((S[i]-S[i-1])||1);return[q.P[i-1][0]+(q.P[i][0]-q.P[i-1][0])*u,q.P[i-1][1]+(q.P[i][1]-q.P[i-1][1])*u,q.P[i][0]-q.P[i-1][0]]},
 up(d){const q=G.ra;music(d,q.st==='run'?.13:.3,q.st==='run');q.inv-=d;for(const e of q.E)this.walk(e,d);if(!q.hi&&G.t>.4){q.hi=1;talk('dav','ჩუმად. დავარტყათ და გავქრეთ!')}
  if(q.st==='plan'&&q.dr&&!ptr.on)this.start();
  if(q.st==='run'){q.go+=[270,285,300][G.lv]*d;const e=q.S[q.S.length-1],[x,y,dx]=this.at(q.go);q.b.x=x;q.b.y=y;if(Math.abs(dx)>.5)q.b.d=dx>0?1:-1;if(Math.random()<d*30)dust(x,y,12);
   for(const t of q.T)if(!t.b&&Math.hypot(t.x-x,t.y-12-y)<36){t.b=G.t;G.score+=120;boom(t.x,t.y-18,46);say(t.x,t.y-60,'+120','#ffe08a',22);buzz(20)}
   if(q.inv<=0)for(const g of q.E)if(Math.hypot(g.x-x,(g.y-8-y)*1.1)<g.r){q.hp--;G.hits++;q.inv=1.1;G.shake=.35;G.flash=.25;bad();buzz(70);say(x,y-50,'დაგინახეს!','#ff8a70',24);break}
   if(q.hp<=0)return lose();
   if(q.go>=e){if(q.T.every(t=>t.b)){q.st='won';q.w=1.5;q.k++;G.score+=q.tr===1?300:100;if(q.tr===1)G.one=(G.one||0)+1;toast(q.tr===1?'ერთი დარტყმით!':'სოფელი დაბრუნდა!',1);good();q.peo=[];for(let i=0;i<5;i++)q.peo.push({n:pickOne(['wom','man','kid','old']),u:-i*.12})}else{q.st='plan';q.P=[];q.ink=q.max2;q.b.x=200;q.b.y=H-40;toast('კარავი დარჩა!')}}}
  if(q.st==='won'){for(const p of q.peo)p.u+=d*.75;if((q.w-=d)<0){if(q.k>=this.N[G.lv]){q.st='end';if(q.hp===q.max)award('raid');toast('ხალხი სახლში ბრუნდება!',1);horn();cheer(.7);return done(2)}this.lay()}}
  setHud(q.hp,q.max,q.k/this.N[G.lv])},
 draw(){const q=G.ra,N=this.N[G.lv];turf(0);SH={x:-.45,y:.28,a:.45};c.fillStyle=grad(0,H*.27,'#0f1020e8','#0f102099','#0f102000');c.fillRect(-9,-9,W+18,H*.27+9);
  const hx=i=>200+(i-(N-1)/2)*Math.min(78,350/N),hyy=H*.205;for(let i=0;i<N;i++)hut(hx(i),hyy,1.15,i<q.k);
  if(q.st==='won'||q.st==='end')for(const p of q.peo||[]){const u=cl(p.u,0,1);if(p.u>0&&p.u<1.05)spr(p.n,W+20+(hx(q.k-1)-W-20)*u,hyy+10-Math.sin(u*3.14)*26,.62,-1,{t:G.t+p.u,move:1})}
  const L=[];for(let i=0;i<9;i++)L.push([H+6-(i%2)*20,()=>spr(i%3===1?'bush':'pine',i*50,H+8-(i%2)*20,1.25,1,{sw:.6,ph:i})]);
  q.T.forEach((t,i)=>L.push([t.y,()=>{spr('tent',t.x,t.y,.92);if(t.b){const u=cl((G.t-t.b)*1.6,.2,1);for(let j=0;j<3;j++)flame(t.x+(j-1)*18,t.y-(j===1?30:12),(j===1?1.15:.85)*u,i*3+j)}else if(q.st==='plan'){c.strokeStyle=`rgba(255,210,90,${.5+.4*Math.sin(G.clock*5)})`;c.lineWidth=2.5;c.setLineDash([6,6]);c.beginPath();c.ellipse(t.x,t.y-4,40,15,0,0,7);c.stroke();c.setLineDash([])}lamp(t.x,t.y-16,58,'#cfd6ff',.45)}]));
  for(const e of q.E)L.push([e.y,()=>{c.globalAlpha=.36;c.drawImage(soft('#ffb347'),e.x-e.r,e.y-8-e.r*.9,e.r*2,e.r*1.8);c.globalAlpha=1;c.strokeStyle='#ffd06a90';c.lineWidth=2;c.beginPath();c.ellipse(e.x,e.y-8,e.r,e.r*.9,0,0,7);c.stroke();spr('fs',e.x,e.y+4,1,e.f||1,{t:e.t,move:1});EM.push([e.x+(e.f||1)*13,e.y-34,.42,e.v]);lamp(e.x,e.y-8,e.r*1.4,'#ffc887',flick(e.v))}]);
  if(q.st==='run'){for(let i=1;i<4;i++){const [x,y,dx]=this.at(q.go-i*24);L.push([y,()=>spr(['gc','alan','gc'][i-1],x,y,.95,dx<0?-1:1,{t:G.t+i,move:1})])}}
  L.push([q.b.y+.5,()=>{lamp(q.b.x,q.b.y-14,80,'#dfe4ff',.75);if(q.inv>0&&(G.t*14|0)%2)return;if(q.st!=='run')for(const [x,y,n] of[[-34,6,'gc'],[34,7,'alan']])spr(n,q.b.x+x,q.b.y+y,.95,1,{t:G.t});spr('king',q.b.x,q.b.y,.98,q.b.d,{t:G.t,move:q.st==='run'})}]);
  if(q.st==='plan'&&q.P.length>1){c.lineCap=c.lineJoin='round';for(const [w,k] of[[9,'#0d080788'],[4,'#ffd76a']]){c.strokeStyle=k;c.lineWidth=w;if(w<5)c.setLineDash([10,8]);c.beginPath();q.P.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();c.setLineDash([])}}
  bySort(L);mist(3,'#aab4d6',.13);drawFx(0);drawParts(0);PL=1;relight([[0,[92,102,172]],[.4,[98,112,184]],[1,[78,90,150]]],{cl:.3,v:.38});flames();drawFx(1);
  if(q.st==='plan'){const u=q.ink/q.max2;c.fillStyle='#0d0807c0';c.fillRect(110,H-17,180,9);c.fillStyle=u>.25?'#ffd76a':'#ff5a30';c.fillRect(112,H-15,176*u,5);if(!q.dr&&!calm){const u=(G.clock*.55)%1,x=200+Math.sin(u*3.14)*90,y=H-60-Math.sin(u*3.14*.9)*150;c.globalAlpha=.75*Math.sin(u*3.14);c.fillStyle='#efe1bb';c.beginPath();c.arc(x,y,12,0,7);c.fill();c.globalAlpha=1}}}};

/* --- Ertsukhi 1104: enemies on every side, four horses. Touch the place where the king should charge --- */
let CROWD=null;
ACT.ertsu={cap:'2',m:1,n:'ერწუხი',hint:'მტერი ყველა მხარესაა. შეეხე, საით გააჭენო! ოთხი ცხენი გაქვს',lose:'მეოთხე ცხენიც დაეცა. ნუ გაჩერდები, სულ იმოძრავე!',N:[38,52,68],
 init(){G.er={x:200,y:H*.55,dx:1,dy:0,dl:0,cd:.4,hp:4,inv:1.6,E:[],B:[],LN:[],F:[],k:0,nx:.3,d:1,c:0,off:0,t:0}},
 tap(p){const q=G.er;if(q.dl>0||q.cd>0||q.off>0||q.end)return;const x=p.x-q.x,y=p.y+14-q.y,m=Math.hypot(x,y)||1;q.dx=x/m;q.dy=y/m;q.dl=cl(m+46,90,230)/900;q.cut=0;if(Math.abs(x)>4)q.d=x>0?1:-1;swoosh();if(Math.random()<.25)cheer(.35);for(let i=0;i<4;i++)dust(q.x,q.y,15)},
 key(k){const v={ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]}[k],q=G.er;if(v)this.tap({x:q.x+v[0]*170,y:q.y-14+v[1]*170})},
 space(){const q=G.er;let b=null,m=1e9;for(const e of q.E){const r=Math.hypot(e.x-q.x,e.y-q.y);if(r<m){m=r;b=e}}if(b)this.tap({x:b.x,y:b.y-14})},
 kill(e){const q=G.er;e.dead=1;q.k++;q.c++;q.cut++;const p=20*Math.min(5,q.cut);G.score+=p;thud(e.x,.6);say(e.x,e.y-46,'+'+p,q.cut>2?'#ffb13b':'#fff',17+q.cut*2);puff(e.x,e.y-16,5,'#e9d9a6',130);clods(e.x,e.y-4,LQ?1:3,180,e.y);spill(e.x,e.y-18,e.y,LQ?['helm']:pickOne([['helm','lance'],['shield','helm'],['lance']]),170,0);fx('flash',e.x,e.y-16,{r:40,l:.14,col:'#fff0c0'});q.F.push({n:e.s,x:e.x,y:e.y,z:0,vx:q.dx*170,vy:0,vz:rand(260,340),r:0,vr:rand(4,7)*(q.dx<0?-1:1),d:e.d,l:1.4,b:0})},
 wound(){const q=G.er;if(q.inv>0||q.dl>0||q.off>0||q.end)return;q.hp--;G.hits++;bad();buzz([60,30,120]);G.shake=.5;G.flash=.3;kick(rand(-1,1)*160,120,.4);snd('whinny',.8,{x:q.x});q.F.push({n:'h0',x:q.x,y:q.y,z:0,vx:q.d*60,vz:240,r:0,vr:q.d*2.6,d:q.d,l:1.7,b:0});for(let i=0;i<8;i++)dust(q.x+rand(-20,20),q.y,20);q.off=.75;q.inv=2.7;for(const e of q.E){const x=e.x-q.x,y=e.y-q.y,m=Math.hypot(x,y)||1;if(m<150){e.x+=x/m*(150-m);e.y+=y/m*(150-m);e.w=0}}if(q.hp<=0)return lose()},
 up(d){const q=G.er,N=this.N[G.lv],lv=G.lv;music(d,.118,true);q.t+=d;q.inv-=d;q.cd-=d;if(!q.hi&&G.t>.5){q.hi=1;talk('mon','მეფეო, ალყაში ვართ!')}
  if(q.off>0&&(q.off-=d)<=0){toast(['','მეოთხე ცხენი!','მესამე ცხენი!','მეორე ცხენი!'][q.hp],1);horn();ring(q.x,q.y-10,150,'#ffd76a',.6,10);if(q.hp===1)talk('dav','ცხენი მომიყვანეთ! ბრძოლა არ დამთავრებულა!')}
  if(q.dl>0){const s=Math.min(d,q.dl)*900;q.dl-=d;const ox=q.x,oy=q.y;q.x=cl(q.x+q.dx*s,24,W-24);q.y=cl(q.y+q.dy*s,H*.17,H-24);if(Math.random()<.9)dust(q.x,q.y,13);
   for(const e of q.E)if(!e.dead){const vx=q.x-ox,vy=q.y-oy,l=vx*vx+vy*vy||1,u=cl(((e.x-ox)*vx+(e.y-oy)*vy)/l,0,1);if(Math.hypot(e.x-ox-vx*u,(e.y-oy-vy*u)*1.1)<38)this.kill(e)}
   if(q.dl<=0){q.cd=.07;fx('arc',q.x+q.d*6,q.y-24,{r:60,l:.2,d:q.d});if(q.cut>2){G.stop=.09;toast(q.cut+' ერთი შეტევით!');G.score+=q.cut*30;kick(q.dx*90,q.dy*70,.2)}if(q.cut)clang()}}
  if(!q.end){if((q.nx-=d)<0&&q.E.length<[7,10,13][lv]+(q.k>N/2?2:0)){q.nx=[.62,.46,.36][lv];const a=rand(0,6.283),x=cl(200+Math.cos(a)*300,-26,W+26),y=cl(H*.55+Math.sin(a)*H*.6,H*.14,H+26),z=Math.random(),n=q.t<5||z<.6?'fs':z<.82?'fa':'fc';if(n==='fc'){if(q.LN.length<1+(lv>0)){const h=Math.random()<.5;q.LN.push(h?{x0:q.x<200?W+40:-40,y0:q.y,vx:q.x<200?-1:1,vy:0,t:1.05}:{x0:q.x,y0:q.y<H*.55?H+40:H*.1,vx:0,vy:q.y<H*.55?-1:1,t:1.05})}}else q.E.push({s:n,x,y,w:0,cd:rand(.4,1.2),t:rand(0,9),d:1})}}
  q.LN=q.LN.filter(l=>{if((l.t-=d)>0)return true;for(let i=0;i<3;i++)q.E.push({s:'fc',x:l.x0-l.vx*i*46,y:l.y0-l.vy*i*46+(l.vx?0:0),vx:l.vx*330,vy:l.vy*330,t:0,d:l.vx<0?-1:1,cd:0,w:0});snd('whinny',.4,{x:l.x0,gap:1});return false});
  for(const e of q.E){e.t+=d;if(e.dead)continue;if(e.vx!=null){e.x+=e.vx*d;e.y+=e.vy*d;if(Math.random()<d*16)dust(e.x,e.y,12);if(e.x<-150||e.x>W+150||e.y<H*.1-150||e.y>H+150)e.dead=2;if(Math.hypot(e.x-q.x,e.y-q.y)<26)this.wound();continue}
   const x=q.x-e.x,y=q.y-e.y,m=Math.hypot(x,y)||1,sp=e.w>0?0:e.s==='fa'?(m>165?44:m<110?-30:0):m>42?[46,58,70][lv]:0;e.mv=sp!==0;let sx=0,sy=0;for(const o of q.E)if(o!==e&&!o.dead&&o.vx==null){const a=e.x-o.x,b=e.y-o.y,r=Math.hypot(a,b);if(r<30&&r>.1){sx+=a/r;sy+=b/r}}e.x+=(x/m*sp+sx*34)*d;e.y+=(y/m*sp+sy*34)*d;e.d=x<0?-1:1;e.cd-=d;
   if(e.s==='fa'){if(e.cd<0&&m<300&&q.off<=0){e.cd=[3.4,2.7,2.1][lv]*rand(.8,1.2);bow();const v=[125,160,190][lv];q.B.push({x:e.x,y:e.y-20,vx:x/m*v,vy:(y)/m*v,t:0})}}
   else if(e.w>0){if((e.w-=d)<=0){e.cd=1.1;fx('cut',e.x+x/m*20,e.y-18+y/m*14,{an:Math.atan2(y,x),r:30,l:.2,col:'#ff8a70'});if(m<56)this.wound()}}else if(m<48&&e.cd<0&&q.off<=0)e.w=[.8,.6,.48][lv]}
  q.B=q.B.filter(b=>{b.t+=d;b.x+=b.vx*d;b.y+=b.vy*d;if(Math.hypot(b.x-q.x,b.y+20-q.y)<17){this.wound();return false}return b.t<3&&b.x>-20&&b.x<W+20&&b.y>0&&b.y<H+20});
  q.E=q.E.filter(e=>!e.dead);q.F=q.F.filter(f=>{f.x+=f.vx*d;f.vz-=980*d;f.z+=f.vz*d;f.r+=f.vr*d;if(f.z<=0){f.z=0;if(f.vz<-80){f.b++;dust(f.x,f.y,16);f.vz*=-.4;f.vx*=.5;f.vr*=.5}else{f.vz=0;f.vx*=1-Math.min(1,d*9);f.vr=0;f.b=3}}return(f.l-=d)>0});
  setHud(0,0,q.k/N);if(q.k>=N&&!q.end){q.end=1;for(const e of q.E){puff(e.x,e.y-12,12)}q.E=[];q.B=[];q.LN=[];G.stop=.4;G.score+=q.hp*250;if(q.hp>2)award('horse');if(q.hp>1)G.bon++;toast('გამარჯვება!',1);horn();cheer(1);for(let i=0;i<4;i++)boom([40,360,60,340][i],[H*.3,H*.36,H*.8,H*.74][i],70);ring(q.x,q.y,330,'#ffd76a',.9,12);done(2.2)}},
 draw(){const q=G.er;turf(0);SH={x:1.1,y:.32,a:.5};
  if(!CROWD||CROWD.h!==H){const [k,g]=cvs((W+18)*1.5,(H+18)*1.5);g.scale(1.5,1.5);let ok=1;const L=[];for(let i=0;i<64;i++){const a=i/64*6.283+Math.sin(i*7)*.05,R=1+(i%3)*.1;L.push([209+Math.cos(a)*214*R,H*.56+Math.sin(a)*H*.5*R,['fs','fc','fa','fs'][i%4],i])}L.sort((a,b)=>a[1]-b[1]);for(const [x,y,n] of L){const m=dark(n,-1);if(!m){ok=0;break}const w=m.width/.3*.37*1.25,h=m.height/.3*.37*1.25;g.save();g.globalAlpha=.9;g.translate(x,y);g.scale(x>209?-1:1,1);g.drawImage(m,-w/2,-h,w,h);g.restore()}if(ok)CROWD={k,h:H}}
  if(CROWD)c.drawImage(CROWD.k,-9,Math.sin(G.clock*1.6)*2-9,W+18,H+18);
  for(const l of q.LN){c.fillStyle=`rgba(224,40,20,${.26+.2*Math.sin(l.t*22)})`;if(l.vx)c.fillRect(-9,l.y0-30,W+18,38);else c.fillRect(l.x0-22,-9,44,H+18)}
  const L=[];for(const e of q.E)L.push([e.y,()=>{spr(e.s,e.x,e.y,1.02,e.d,{t:e.t,move:e.mv||e.vx!=null,fl:e.w>0&&(G.t*16|0)%2>0,soft:1});if(e.w>0)big('!',e.x,e.y-54,30,'#ff5a38',6)}]);for(const f of q.F)L.push([f.y,()=>{c.save();const z=Z;Z={mode:'camp'};tumble(f);Z=z;c.restore()}]);
  if(q.off<=0)L.push([q.y,()=>{lamp(q.x,q.y-20,130,'#fff0d4',1);if(q.inv>0&&(G.t*14|0)%2&&!q.end)return;if(q.dl>0)for(let i=1;i<4;i++)spr('hero',q.x-q.dx*i*20,q.y-q.dy*i*20,1.12,q.d,{t:G.t*2,flat:1,a:.28-.07*i});spr('hero',q.x,q.y,1.12,q.d,{t:q.dl>0?G.t*2:0,move:q.dl>0,rot:q.dl>0?q.d*.08:0})}]);bySort(L);
  drawFx(0);drawParts(0);PL=1;relight([[0,[196,120,108]],[.45,[255,196,160]],[1,[206,128,112]]],{v:.62,cl:.2});flames();for(const b of q.B)dart(b.x,b.y,Math.atan2(b.vy,b.vx),20,{tail:'#ff4a2a8c',tw:6,col:'#1d0d08',tip:'#ffd0c0',feather:'#ff7a5a'});drawFx(1);if(!calm)air('d',H,G.clock);
  for(let i=0;i<4;i++)spr('hero',44+i*46,H-10,.5,1,{flat:1,a:i<q.hp?1:.22});big(q.k+' / '+this.N[G.lv],W-62,H-16,24,'#ffcf7a',6);if(q.hp===1&&!q.end)edge('255,30,10',.3+.18*Math.sin(G.clock*7))}};

/* --- the two hundred: walk only while nobody looks, then strike the commanders --- */
ACT.two={cap:'3',m:1,n:'ორასი',hint:'დააჭირე და იარე. როცა სარდალი შენსკენ იხედება, გაჩერდი!',lose:'თვალს უყურე: წითელზე თითი აუშვი.',
 init(){const hp=[5,4,3][G.lv]+Math.min(2,G.help);G.tw={u:0,o:0,s:'away',t:1.6,hp,max:hp,inv:0,ph:0,g:0,mv:0,R:Array.from({length:18},(_,i)=>({x:i%2?rand(292,372):rand(28,108),y:i*62+rand(-10,10),n:pickOne(['fs','fa','fs','fc']),f:rand(0,9)})),C:[],hit:0,tg:null,tt:1}},
 up(d){const q=G.tw,lv=G.lv;q.inv-=d;q.t-=d;for(const [t,w,l] of[[.5,'rid','თეთრი დროშა ჩანს. ნელა...'],[8,'rid','იღიმიან. გვიჯერებენ!']])if(!q.ph&&G.t>t&&G.t-d<=t)talk(w,l);
  if(!q.ph){music(d,.34,false);const hold=ptr.on||keys[' ']||keys.ArrowUp||keys.w,go=hold&&q.inv<=0;q.mv+=((go?1:0)-q.mv)*Math.min(1,d*9);
   if(q.t<=0){if(q.s==='away'){q.s='turn';q.t=[.75,.55,.42][lv];tone(620,.12,'triangle',.1)}else if(q.s==='turn'){q.s='look';q.t=rand(.9,1.5);q.g=.2;drum(.5);buzz(15)}else{q.s='away';q.t=rand(1.1,2.5)}}
   if(q.s==='look'){q.g-=d;if(go&&q.g<0&&q.inv<=0){q.hp--;G.hits++;q.inv=1.1;q.u=Math.max(0,q.u-.05);bad();buzz(80);G.shake=.3;G.flash=.25;say(200,H*.52,'გაჩერდი!','#ff8a70',28);if(q.hp<=0)return lose()}}
   const v=q.mv*[.07,.064,.058][lv];q.u+=v*d;q.o+=q.mv*74*d;if(q.mv>.3&&Math.random()<d*8)dust(rand(170,230),H*.8,9);setHud(q.hp,q.max,q.u*.7);
   if(q.u>=1){q.ph=1;q.t=1.2;q.C=Array.from({length:16},(_,i)=>({x:44+(i%4)*104+rand(-18,18),y:H*(.3+.14*(i>>2))+rand(-12,12),n:pickOne(['fs','fa','fs','fc']),t:rand(0,9),d:Math.random()<.5?1:-1}));toast('ახლა!',1);talk('rid','ოქროს ნიშანი მეთაურია. ესროლეთ!');horn();G.shake=.4}return}
  music(d,.12,true);setHud(q.hp,q.max,.7+.3*q.hit/6);
  if(q.tg){q.tg.l-=d;if(q.tg.l<=0){q.tg=null;q.t=.35;q.hp--;G.hits++;bad();G.flash=.2;say(200,H*.24,'გაგექცა!','#ff8a70',24);if(q.hp<=0)return lose()}}
  else if(q.t<=0&&q.hit<6){let x,y,n=0;do{x=rand(50,W-50);y=rand(H*.3,H*.82)}while(q.lx!=null&&Math.hypot(x-q.lx,y-q.ly)<110&&n++<20);q.lx=x;q.ly=y;const T=[2.1,1.5,1.12][lv]*(1-.05*q.hit);q.tg={x,y,n:['ban','ilb','heavy'][q.hit%3],l:T,T};tone(760,.08,'triangle',.1)}},
 tap(p){const q=G.tw,a=q.tg;if(!q.ph||!a)return;if(Math.hypot(p.x-a.x,p.y-(a.y-24))<52)this.shoot();else{dust(p.x,p.y,12);G.score=Math.max(0,G.score-10);tone(180,.08,'square',.03)}},
 space(){if(G.tw.ph&&G.tw.tg&&G.tw.tg.l<G.tw.tg.T*.8)this.shoot()},
 shoot(){const q=G.tw,a=q.tg,x=a.x,y=a.y-24;q.tg=null;q.hit++;q.t=.32;G.score+=100+Math.round(100*a.l/a.T);bow();clang();buzz(18);fx('cut',x,y,{an:rand(-.9,-.4),r:110,l:.28,col:'#ffd76a'});fx('flash',x,y,{r:90,l:.2,col:'#fff0c0'});sparks(x,y,22,320,a.y);spill(x,y,a.y,['helm','shield','lance'],220,0);say(x,y-34,'მეთაური!','#ffe08a',22);kick(rand(-1,1)*60,50,.2);for(const e of q.C)if(Math.hypot(e.x-a.x,e.y-a.y)<120)e.run=(e.x<a.x?-1:1)*rand(60,130);
  if(q.hit>=6){G.heroAt={x:200,y:230};toast('ჯარი უმეთაუროდ დარჩა!',1);horn();cheer(.95);G.score+=300;G.shake=.6;done(1.7)}},
 draw(){const q=G.tw;turf(q.o);SH={x:-.8,y:.28,a:.45};const L=[],cy=H*.3;
  if(!q.ph){for(const e of q.R){const p=18*62,y=((e.y+q.o)%p+p)%p-60;if(y<H+50&&y>H*.16)L.push([y,()=>spr(e.n,e.x,y,1.04,e.x<200?1:-1,{t:e.f})])}
   L.push([cy,()=>{spr('tent',70,cy-8,1.1);spr('tent',330,cy-8,1.1);const k=q.s==='away'?1:-1;spr('ban',134,cy+4,1.15,-k,{t:0});spr('ban',268,cy+4,1.15,k,{t:0});spr('ilb',200,cy+12,1.5,q.s==='away'?1:-1,{t:0,fl:q.s==='look'&&(G.t*10|0)%2,soft:1})}]);
   const y=H*.84-q.u*H*.36;for(const [x,o,n] of[[-26,-14,'kip'],[24,-12,'frank'],[-13,14,'gc'],[16,16,'kip'],[0,0,'white']])L.push([y+o,()=>{lamp(200+x,y+o-14,60,'#fff0d8',.6);if(q.inv>0&&(G.t*14|0)%2)return;spr(n,200+x,y+o,1.05,1,{t:G.t,move:q.mv>.25})}])}
  else{for(const e of q.C)L.push([e.y,()=>{if(e.run)e.x+=e.run/60;spr(e.n,e.x,e.y,1.02,e.run?Math.sign(e.run):e.d,{t:e.t+(e.run?G.t:0),move:!!e.run})}]);const a=q.tg;if(a)L.push([a.y+1,()=>{lamp(a.x,a.y-22,110,'#fff0c8',1);spr(a.n,a.x,a.y,1.4,a.x>200?-1:1,{t:G.t,move:1})}])}
  bySort(L);mist(4,'#dfe4ee',.22,q.o*.3);drawFx(0);drawParts(0);PL=1;relight([[0,[196,196,214]],[.4,[226,214,214]],[1,[206,200,206]]],{cl:.3,v:.34});flames();drawFx(1);
  if(q.ph){const a=q.tg;if(a){const u=a.l/a.T;c.lineWidth=5;c.strokeStyle='#0d0807';c.beginPath();c.arc(a.x,a.y-24,40,0,7);c.stroke();c.strokeStyle=u<.35?'#ff4a2a':'#ffd76a';c.lineWidth=4;c.beginPath();c.arc(a.x,a.y-24,40,-1.5708,-1.5708+6.283*u);c.stroke()}for(let i=0;i<6;i++){c.fillStyle='#0d0807';c.beginPath();c.arc(200+(i-2.5)*26,H-24,10,0,7);c.fill();c.fillStyle=i<q.hit?'#ffd76a':'#ffffff30';c.beginPath();c.arc(200+(i-2.5)*26,H-24,6.5,0,7);c.fill()}}
  else{const o=q.s==='away'?.08:q.s==='turn'?.5:1,y=H*.175,col=q.s==='look'?'#ff4a2a':q.s==='turn'?'#ffb13b':'#7fc98a';c.fillStyle='#0d0807d8';c.beginPath();c.ellipse(200,y,54,32,0,0,7);c.fill();c.strokeStyle=col;c.lineWidth=5;c.beginPath();c.moveTo(162,y);c.quadraticCurveTo(200,y-34*o-2,238,y);c.quadraticCurveTo(200,y+34*o+2,162,y);c.stroke();if(o>.3){c.fillStyle=col;c.beginPath();c.arc(200,y,11*o,0,7);c.fill();c.fillStyle='#0d0807';c.beginPath();c.arc(200,y,5*o,0,7);c.fill()}
   if(q.s==='look')edge('255,40,20',.22);big(up(LL(q.s==='look'?'გაჩერდი!':'იარე')),200,H-26,30,col,7)}}};

/* --- Demetrius: down from the mountain. Choose the better side: +, x, - --- */
ACT.deme={cap:'6',m:2,n:'დემეტრე',hint:'გადაასრიალე თითი. აირჩიე კარი, სადაც მეტი მხედარი დაგხვდება!',lose:'ცოტა მხედარი გყავდა. კარგად დაითვალე და მეტი აირჩიე!',F:[70,95,125],
 init(){G.dm={x:200,y:H*.3,tx:200,ty:H*.3,y0:H*.3,y1:H*.3,d:1,o:0,n:20,R:[],O:[],D:[],r:0,nr:1.1,nd:0,no:2.6,s:1,end:0,pop:0};for(let i=0;i<12;i++)G.dm.D.push({n:pickOne(['pine','pine','rock','bush']),x:i%2?rand(-10,30):rand(W-30,W+10),y:rand(0,H),s:rand(1.1,1.5)})},
 drag:pull('dm'),
 gate(){const q=G.dm,n=q.n,P=pickOne([()=>{const a=5*rand(2,5)|0;return[['+',a],['×',2]]},()=>[['+',10+5*(Math.random()*4|0)],['+',5+5*(Math.random()*3|0)]],()=>[['−',5+5*(Math.random()*3|0)],['+',5*(1+Math.random()*3|0)]],()=>[['×',Math.random()<.4?3:2],['+',10+10*(Math.random()*5|0)]],()=>[['÷',2],['−',5+5*(Math.random()*4|0)]]])();if(n>140)P.forEach(p=>{if(p[0]==='×')p[1]=2});if(Math.random()<.5)P.reverse();return P},
 calc:(n,[o,v])=>o==='+'?n+v:o==='×'?n*v:o==='−'?n-v:Math.ceil(n/v),
 up(d){const q=G.dm,V=q.end?0:[150,175,200][G.lv]+G.t*2.2;music(d,.122,true);if(!q.end)steer(q,d,360);q.o+=V*d;q.pop=Math.max(0,q.pop-d*3);q.s+=((1+Math.min(1.1,q.n/130))-q.s)*Math.min(1,d*4);
  for(const [t,w,l] of[[.4,'dem','მამა ნიშანს იძლევა! ყველა ჩემთან!'],[9,'mon','უფრო მეტი! უფრო სწრაფად!']])if(G.t>t&&G.t-d<=t)talk(w,l);
  for(const L of[q.R,q.O,q.D])for(const e of L)e.y-=V*d;q.D=q.D.filter(e=>e.y>-90);if((q.nd-=V*d)<0){q.nd=rand(28,64);q.D.push({n:pickOne(['pine','pine','rock','bush']),x:Math.random()<.5?rand(-10,26):rand(W-26,W+10),y:H+90,s:rand(1.1,1.5)})}
  if(q.r<8&&(q.nr-=d)<0){q.nr=[3,2.6,2.3][G.lv];q.r++;q.R.push({y:H+60,g:this.gate()});q.no=q.nr*.5}
  if(q.no>0&&(q.no-=d)<=0&&q.r<8){const e=Math.random()<.55&&q.r>1;q.O.push(e?{k:'foe',m:4+(q.n*rand(.12,.24)|0),x:rand(70,330),y:H+60}:{k:'rock',x:rand(60,340),y:H+50,n:pickOne(['rock','rock','pine'])})}
  for(const r of q.R)if(!r.u&&r.y<q.y+16){r.u=1;const i=q.x<200?0:1,p=r.g[i],b=q.n;q.n=cl(this.calc(q.n,p),1,400);r.i=i;const up=q.n>=b;say(i?300:100,q.y-46,(up?'+':'−')+Math.abs(q.n-b),up?'#ffe08a':'#ff8a70',34);q.pop=1;G.score+=up?80:0;if(this.calc(b,r.g[i])>=this.calc(b,r.g[1-i])){good();q.gd=(q.gd||0)+1}else nope();if(up){ring(q.x,q.y,90);cheer(.35)}}
  q.R=q.R.filter(r=>r.y>-60);const w=18+Math.sqrt(q.n)*3.2;
  q.O=q.O.filter(o=>{if(!o.u&&Math.abs(o.x-q.x)<w+(o.k==='foe'?26:16)&&Math.abs(o.y-q.y)<w*.6+14){o.u=1;const l=o.k==='foe'?o.m:Math.max(2,q.n*.1|0);q.n=Math.max(1,q.n-l);say(o.x,o.y-40,'−'+l,'#ff8a70',28);thud(o.x,.7);buzz(30);G.shake=.2;clods(o.x,o.y,8,260,o.y);if(o.k==='foe'){G.score+=o.m*6;spill(o.x,o.y-16,o.y,['helm','shield','lance','helm'],220,0);clang();return false}}return o.y>-60});
  if(Math.random()<d*30)dust(q.x+rand(-w,w),q.y-10,15);
  setHud(0,0,cl(q.r/8-.05,0,.94));
  if(q.r>=8&&!q.R.some(r=>!r.u)&&!q.end&&(q.tl=(q.tl||0)+d)>1.1){q.end=1;q.f=q.f0=Math.round(this.F[G.lv]*(1-.15*Math.min(3,G.help)));q.et=0;horn();toast('გვერდიდან!',1);cheer(1)}
  if(q.end){q.et+=d;q.y+=(H*.44-q.y)*Math.min(1,d*3);if(q.et>1&&!q.dn){const k=Math.max(1,Math.round((q.f0*.55+10)*d*1.25));q.ac=(q.ac||0)+(q.f0*.6)*d;while(q.ac>=1&&q.f>0&&q.n>0){q.ac--;q.f--;if(Math.random()<.62)q.n--}if(Math.random()<d*18){const x=q.x+rand(-120,120);spill(x,H*.6,H*.64,[pickOne(['helm','shield','lance','sword'])],220,0);sparks(x,H*.58,8,240,H*.64);clang()}if(Math.random()<d*9)boom(q.x+rand(-130,130),H*.6,52);G.shake=Math.max(G.shake,.14);
    if(q.f<=0){q.dn=1;G.score+=q.n*10+400;if(q.gd>=8)award('count');if(q.n>60)G.bon++;toast('ფრთა გაიხსნა!',1);horn();cheer(1);talk('dem','მამა, გზა ღიაა!');done(2.1)}else if(q.n<=0)return lose()}}},
 draw(){const q=G.dm;turf(-q.o);SH={x:.5,y:.4,a:.5};const L=[];
  for(const e of q.D)L.push([e.y,()=>spr(e.n,e.x,e.y,e.s,1,{sw:SWAY[e.n]||0,ph:e.x})]);
  for(const o of q.O)L.push([o.y,()=>{if(o.k==='foe'){for(let i=0;i<Math.min(9,o.m);i++)spr(i%3?'fs':'fa',o.x+((i*37)%5-2)*13,o.y+((i*23)%5-2)*8,.95,o.x>200?-1:1,{t:i});big(String(o.m),o.x,o.y-52,28,'#ff8a70',6)}else spr(o.n,o.x,o.y,1.5,1)}]);
  const n=Math.min(LQ?22:40,Math.round(q.n)),P=[];for(let i=0;i<n;i++){const a=i*2.4,r=Math.sqrt(i)*8.6;P.push([q.x+Math.cos(a)*r*1.1,q.y+Math.sin(a)*r*.7,i])}
  if(q.n>0)for(const [x,y,i] of P)L.push([y,()=>spr(i?['gc','gc','kip','alan'][i%4]:'king',x,y+(q.end&&q.et>1?Math.sin(G.t*13+i)*5:0),i?.92:1.08,q.d,{t:G.t+i*.37,move:1})]);
  if(q.end){const m=Math.min(LQ?26:44,q.f);for(let i=0;i<m;i++){const x=200+((i*67)%21-10)*19,y=H*(.66+((i*31)%9)*.033)+(1-cl(q.et,0,1))*200;L.push([y,()=>spr(['fs','fc','fs','fa'][i%4],x,y+Math.sin(G.t*9+i)*2,.98,x<200?1:-1,{t:G.t+i,move:q.et>1})])}}
  bySort(L);
  for(const r of q.R)for(const i of[0,1]){const p=r.g[i],x=i?300:100,g=p[0]==='+'||p[0]==='×',u=r.u?(r.i===i?.15:.35):1;c.globalAlpha=u;c.fillStyle=g?'#1f6a4470':'#8a1d1270';c.fillRect(x-88,r.y-58,176,58);c.fillStyle='#2a160c';c.fillRect(x-94,r.y-72,9,80);c.fillRect(x+85,r.y-72,9,80);c.fillStyle='#7a4f2a';c.fillRect(x-92,r.y-70,5,76);c.fillRect(x+87,r.y-70,5,76);c.fillStyle=g?'#7fe0a0':'#ff8a70';c.fillRect(x-86,r.y-62,172,5);big(p[0]+p[1],x,r.y-14,42,'#fff',8);c.globalAlpha=1}
  drawFx(0);drawParts(0);PL=1;lamp(q.x,q.y-10,170,'#fff2d8',.6);relight([[0,[214,226,214]],[.5,[255,244,216]],[1,[255,230,190]]],{cl:.35,v:.28,sx:0});sunGlow(-10,-10,.8);drawFx(1);
  if(!calm){c.fillStyle='#fff3c426';for(let i=0;i<8;i++){const y=H-((q.o*1.7+i*157)%(H+140));c.fillRect((i*97+30)%W,y,1.8,70)}}
  const s=36+q.pop*14;big(String(Math.max(0,Math.round(q.n))),q.x,q.y-62-Math.sqrt(q.n)*2,s,'#ffd76a',8);if(q.end)big(String(q.f),200,H*.95,40,'#ff8a70',8)}};

/* ================= saved progress ================= */
// one place for each level: s = the story (state at the start of a round), e = endless (highest wave), r = enduro (last year reached)
const SK=['i','score','bon','hits','quiz','pow','help'],SV={s:[],e:[],r:[]};
try{const q=JSON.parse(localStorage.getItem('didgori-sv')||'{}'),n3=q.n===3,ok=(o,k,a,b)=>o&&k.every(n=>Number.isFinite(o[n]))&&o[k[0]]>=a&&o[k[0]]<=b?o:null;if(!n3&&q.n!==2&&Array.isArray(q.s))for(const o of q.s)if(o)o.i={2:2,3:3,4:4,5:5,6:7,7:8,8:9,9:10,10:11,11:16}[o.i];if(!n3&&Array.isArray(q.s))for(const o of q.s)if(o)o.i={2:18,3:19,4:20,5:23,6:24,7:25,8:26,9:28,10:29,11:30,12:34,13:35,14:36,15:37,16:38}[o.i];for(let l=0;l<3;l++){const s=ok(q.s?.[l],SK,1,38);SV.s[l]=s&&Number.isInteger(s.i)&&![7,15,32].includes(s.i)?s:null;const e=ok(q.e?.[l],['w','pow','score'],2,99);SV.e[l]=e&&Number.isInteger(e.w)?e:null;const r=ok(q.r?.[l],['y','t','f'],1184,NOW-1);SV.r[l]=r&&ERA.some(m=>m[0]===r.y)?r:null}}catch(e){}
const keep=()=>{try{localStorage.setItem('didgori-sv',JSON.stringify({...SV,n:3}))}catch(e){}};
function save(){if(G.i>0&&G.i<39&&ST[G.i]!=='#end')SV.s[G.lv]=Object.fromEntries(SK.map(k=>[k,G[k]]));else if(G.i===39)SV.s[G.lv]=null;else return;keep()}
const nth=n=>n<21||n%20===0?'მე-'+n:n+'-ე',stepN=i=>{for(;i<ST.length;i++){const k=ST[i].slice(1);if(ST[i][0]==='>'&&ACT[k].n)return ACT[k].n;if(k==='lip')return LIP.n;if(k==='wit')return WIT.n;if(k==='quiz')return'კითხვები'}return''};
// the line under „გაგრძელება“
const where={s:()=>{const q=SV.s[G.lv];return q&&`თავი ${chOf(q.i)+1}: ${stepN(q.i)}`},endless:()=>{const q=SV.e[G.lv];return q&&(lang==='en'?'from wave '+q.w:nth(q.w)+' ტალღიდან')},enduro:()=>{const q=SV.r[G.lv];return q&&(lang==='en'?'from the year '+q.y:q.y+' წლიდან')}};
const more=(id,t)=>`<button class="go" id="${id}">გაგრძელება<small>${t}</small></button>`;
const cont=a=>{horn();fresh();G.ck=a==='endless'?SV.e[G.lv]:SV.r[G.lv];play(a,true)};
// endless and enduro: go on from the last place, or from the start
function mode(a){wake();const t=where[a]();if(!t){fresh();return play(a)}show(`<div class="sheet"><h2>${ACT[a].n}</h2>${more('k',t)}<button class="opt" id="a">თავიდან დაწყება</button><button class="txt" id="b">მთავარი გვერდი</button></div>`);$('k').onclick=()=>cont(a);$('a').onclick=()=>{fresh();play(a)};$('b').onclick=home}

/* ================= flow ================= */
const next=()=>{G.i++;save();STEPS[G.i]()};
function done(t){G.wait={t,f:()=>{G.run=false;G.solo?soloEnd(true):(army(10),next())}}}
let MB={};try{MB=JSON.parse(localStorage.getItem('didgori-mn')||'{}')||{}}catch(e){}
// game, picture, part of the picture, one line
const MINI=[['ertsu','ert',.5,.6,'ოთხი ცხენი, ერთი მეფე'],['deme','prince',.25,.7,'აირჩიე და დაითვალე'],['raid','cas',.2,.8,'დახაზე გზა ღამეში'],['read','monk',.75,.9,'ძველი ქართული ასოები'],['flee','burn',.4,.9,'გადაარჩინე ხალხი'],['drum','chaos',.5,.95,'დაიჭირე რიტმი'],['siege','tbil',.1,.2,'დაანგრიე კედლები'],['build','gel',.62,.35,'ააშენე ტაძარი'],['duel','foe',.5,.36,'მოიგერიე ხმალი'],['endless','chase',.4,.8,'ტალღა ტალღაზე'],['line','monk',.25,.4,'დაალაგე ისტორია'],['enduro','moto',.35,.4,'1121 წლიდან დღემდე']];
const num=n=>(+n||0).toLocaleString('ru-RU'),mBest=a=>a==='endless'?endB&&num(endB):a==='enduro'?tmB?NOW:yrB>1121&&yrB:MB[a]&&num(MB[a]);
function games(){Object.assign(G,{scene:'home',run:false,solo:0});hud.hidden=hornB.hidden=true;show(`<div id="md" class="gm"><h2>თამაშები</h2><b>${LV[G.lv]}</b><div class="ls">${MINI.map(([a,,,,t])=>{const no=a==='enduro'&&!open3(),b=!no&&mBest(a);return`<button data-g="${a}"><canvas width="340" height="280"></canvas>${no?'<i>?</i>':''}<span>${no?'???':pName(a)}<small>${no?'დამალული თამაში':b?'რეკორდი: '+b:t}</small></span></button>`}).join('')}</div><button class="go" id="x">დახურვა</button></div>`);
  ov.querySelectorAll('[data-g]').forEach((b,i)=>{const [a,n,x,y]=MINI[i],k=b.firstChild,g=k.getContext('2d'),f=()=>{const m=pic(n);if(!k.isConnected)return;if(!m)return setTimeout(f,150);const h=m.naturalHeight*(n==='foe'?.5:.62),w=h*340/280;if(a==='enduro'&&!open3())g.filter='brightness(.16)';g.drawImage(m,(m.naturalWidth-w)*x,(m.naturalHeight-h)*y,w,h,0,0,340,280)};f();b.onclick=()=>mini(a)});$('x').onclick=home}
function mini(a){wake();if(a==='enduro'&&!open3()){drum(.3);show(`<div class="sheet"><h2>???</h2><p>ეს რეჟიმი დამალულია. ლაშქრის აკრეფისას ერთ უცნაურ მხედარს შეეხე...</p><button class="go" id="a">გასაგებია</button></div>`);return $('a').onclick=games}if(a==='endless'||a==='enduro')return mode(a);if(a==='line')return timeline(a);horn();fresh();G.solo=1;play(a)}
function soloEnd(win){const a=G.act,s=G.score,old=+MB[a]||0,rec=s>old,x=a==='siege'?`ციხე: ${G.sg.st+(win?1:0)}`:a==='build'?`ზუსტი ქვა: ${G.bd.pf}/${PB.length}`:a==='drum'?`ზუსტი დარტყმა: ${Math.round(G.dr.ok/G.dr.L.length*100)}%`:'';if(rec){MB[a]=s;try{localStorage.setItem('didgori-mn',JSON.stringify(MB))}catch(e){}}G.run=false;G.wait=null;G.talk=G.toast=null;hud.hidden=hornB.hidden=true;G.scene=win?'win':'lose';if(win){snd('win',.8);snd('applause',.6,{d:.4})}
  const pts=army(win?25+(rec?10:0):8),chl=chL(a,s);count('mini');poster(num(s),ACT[a].n);
  const view=()=>{show(`<div class="sheet"><span class="big">${num(s)}</span><p>${ACT[a].n}. ${x}</p>${chl||`<p class="hey">${rec?'ახალი რეკორდი!':'რეკორდი: '+num(old)}</p>`}<button class="go" id="a">კიდევ ერთხელ</button>${shB()}${armyB(pts)}<div class="two"><button class="txt" id="gm">თამაშები</button><button class="txt" id="b">მთავარი გვერდი</button></div></div>`);armyGo(view);$('a').onclick=()=>{horn();fresh();G.solo=1;play(a,true)};$('gm').onclick=games;$('b').onclick=home;shGo(lang==='en'?`Didgori 1121, ${L(ACT[a].n)}: ${s} points. Can you beat me?`:`დიდგორი 1121, ${ACT[a].n}: ${s} ქულა. შენ რამდენს მოაგროვებ?`,link('c/',`${a}.${s}.${G.lv}`))};view()}
/* ================= four chapters ================= */
// > a round, # a page, the rest is a story from TALE
const ST=['c1','>flee','c1b','>train','c1c','>read','c1d','#end','c2','>raid','c2b','#lip','c2c','>ertsu','c2d','#end','c3','>gather','eve','>sneak','r200','>two','>camp','mid','>drum','>ride','prince','>deme','>boss','>duel','vic','#wit','#end','c4','>siege','gate','>build','epi','#quiz','#result'];
const CHS=[{at:0,n:'უფლისწული',y:'1080 - 1089',p:'burn',t:'როგორ გაიზარდა დავითი',f:['ბავშვობიდან იცოდა, რას უშვრება ომი ქვეყანას.','კარგი აღმზრდელი ჰყავდა: გიორგი ჭყონდიდელი.','მთელი ცხოვრება კითხულობდა. ერთი წიგნი წელიწადში 24-ჯერ!']},
 {at:8,n:'მეფე',y:'1089 - 1118',p:'ert',t:'რამ გააძლიერა ქვეყანა',f:['ჯერ ხალხი დააბრუნა სოფლებში, მერე იფიქრა დიდ ომზე.','მოღალატე დიდებულებს ძალა წაართვა.','ბრძოლაში პირველ რიგში იდგა და ახალი ჯარი შექმნა.']},
 {at:16,n:'დიდგორი',y:'1121',p:'win',t:'დიდი ბრძოლა',f:['ბრძოლის ადგილი თვითონ აირჩია: ვიწრო ხეობა.','ჯერ მეთაურებს დაარტყა, მერე ჯარს.','რეზერვი მთის უკან დამალა და სწორ დროს გამოიყვანა.']},
 {at:33,n:'აღმაშენებელი',y:'1122 - 1130',p:'gel',t:'თბილისი და გელათი',f:[]}];
const chOf=i=>i<8?0:i<16?1:i<33?2:3;
// best score of every chapter, for each level
let CB=[[0,0,0,0],[0,0,0,0],[0,0,0,0]];try{const q=JSON.parse(localStorage.getItem('didgori-cb')||'null');if(Array.isArray(q))CB=CB.map((r,l)=>r.map((_,i)=>Math.max(0,+q[l]?.[i]||0)))}catch(e){}
const total=()=>CB[G.lv].reduce((a,b)=>a+b,0),chDone=n=>{const o=CB[G.lv][n];CB[G.lv][n]=Math.max(o,G.score||1);store('cb',CB);return G.score>o};
const goCh=n=>{horn();fresh();G.i=CHS[n].at;G.dir=1;count('story');if(n===2&&PK.b)G.pow=2;save();STEPS[G.i]()};
function chaps(first){if(first!==1)wake();Object.assign(G,{scene:'home',run:false,solo:0});hud.hidden=hornB.hidden=true;const B=CB[G.lv],nx=B.findIndex(x=>!x);
  show(`<div id="md" class="chs"><h2>${first===1?'ეს როგორ დაიწყო?':'თავები'}</h2><b>${LV[G.lv]}</b><div class="ls">${CHS.map((q,i)=>`<button data-c="${i}" class="${i===(nx<0?-1:nx)?'nx':''}" style="background-image:url(art/${q.p}.webp?v=16);background-position:50% ${[95,50,30,40][i]}%"><i>${i+1}</i><span><em>${q.y}</em>${q.n}<small>${B[i]?'ქულა: '+num(B[i]):q.t}</small></span>${B[i]?'<u aria-hidden="true">✓</u>':i===2&&!B[0]&&!B[1]?'<u class="d">პირდაპირ ბრძოლა</u>':''}</button>`).join('')}</div><button class="txt" id="x">მთავარი გვერდი</button></div>`);
  ov.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>goCh(+b.dataset.c));$('x').onclick=home}
function chEnd(){const n=chOf(G.i),C=CHS[n],s=G.score,rec=chDone(n);G.run=false;hud.hidden=hornB.hidden=true;G.talk=G.toast=null;
  award(['ch1','ch2','win'][n]);if(n===2){if(G.lv===2)award('hard');count('fin')}
  // the next chapter is saved at once
  const N=CHS[n+1],hits=G.hits,w=G.jd||0;G.i=N.at;G.score=0;save();G.score=s;snd('win',.8);snd('applause',.6,{d:.4});const pts=army([20,30,60][n]*(1+G.lv*.4)|0);
  G.scene='win';if(n<2)G.scene='story',G.pic=['crown','win'][n],G.pt=0,G.ty=G.tv=H*.3;const st=n===2?[[1,'დიდგორი მოიგე'],[hits<=8,'8 დარტყმაზე მეტი არ მიგიღია'],[w>3,'მოწმეები იცანი']]:null;poster(num(s),`${C.n}, ${C.y}`);
  const view=()=>{show(`<div class="sheet che"><small>თავი ${n+1} დასრულდა</small><h2>${C.n}</h2>${st?`<div class="stars">${st.map(x=>`<span class="${x[0]?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l3.200 6.800 7.300 1-5.300 5.200 1.300 7.400L12 18.300l-6.500 3.600 1.300-7.400L1.500 9.300l7.300-1z"/></svg>${x[1]}</span>`).join('')}</div>`:''}<ol>${C.f.map(x=>`<li>${x}</li>`).join('')}</ol><p>ქულა: <b>${num(s)}</b>${rec?'. ახალი რეკორდი!':''}</p><button class="go" id="a">თავი ${n+2}: ${N.n}</button>${shB()}${armyB(pts)}<button class="txt" id="b">მთავარი გვერდი</button></div>`);armyGo(view);
   $('a').onclick=()=>{horn();fresh();G.i=N.at;G.dir=0;if(n===1&&PK.b)G.pow=2;STEPS[G.i]()};$('b').onclick=home;shGo(lang==='en'?`Didgori 1121, chapter ${n+1}: ${s} points. Can you beat me?`:`დიდგორი 1121, თავი ${n+1}, „${C.n}“: ${s} ქულა. შენ რამდენს მოაგროვებ?`,link())};view()}

/* --- cards with a decision: s small line, t question, o answers, h what history says, r the answer in two lines --- */
const LIP={p:'cas',n:'ღალატი',q:[
 {s:'1093',t:'ლიპარიტ ბაღვაში კლდეკარის ერისთავია. ფარულად შენს წინააღმდეგ ემზადება.',o:['დავაპატიმრებ','თვალს დავხუჭავ','სიკვდილით დავსჯი'],h:0,r:'დავითმა დააპატიმრა, რომ ლიპარიტს ჭკუა ესწავლა. მემატიანე ასე წერს.'},
 {s:'დაახლოებით 2 წლის შემდეგ',t:'ლიპარიტი ერთგულებას გეფიცება და თავისუფლებას ითხოვს.',o:['გავათავისუფლებ','ციხეში დარჩეს','მიწებს წავართმევ'],h:0,r:'დავითმა ფიცი მიიღო და გაათავისუფლა.'},
 {s:'მცირე ხანში',t:'მან ფიცი გატეხა და ისევ ღალატობს!',o:['ქვეყნიდან გავაძევებ','ისევ ვაპატიებ','თანამდებობას მივცემ'],h:0,r:'ჯერ ისევ ციხე, მერე ბიზანტია. მესამე შანსი აღარ იყო.'},
 {p:'crown',s:'სასამართლო',t:'უბრალო კაცი ჩივის: დიდებულმა დამჩაგრა. რას იზამ?',o:['ყველას მოვუსმენ','დიდებული მართალია','ჩემი საქმე არ არის'],h:0,r:'დავითმა შექმნა სააჯო კარი. იქ ჩაგრულს შეეძლო ეჩივლა.'}]};
const WIT={p:'monk',n:'მოწმეები',q:[
 {p:'riders',s:'ვინ წერს ამას?',t:'„200 ყივჩაღი მოვიდა. გვეგონა, დასანებებლად. მათ კი ისრები დაგვაყარეს.“',o:['იბნ ალ-ასირი, არაბი','გოტიე კანცლერი, ფრანგი','ქართველი მემატიანე'],h:0,r:'არაბი ისტორიკოსი იბნ ალ-ასირი. მტერიც წერს, რომ ხრიკმა იმუშავა.'},
 {p:'council',s:'ვინ წერს ამას?',t:'„მეფემ წინ 200 ფრანკი რაინდი დააყენა.“',o:['გოტიე კანცლერი, ფრანგი','იბნ ალ-ასირი, არაბი','ქართველი მემატიანე'],h:0,r:'გოტიე კანცლერი. ფრანგმა ფრანკები შეაქო. ვინ იყო ის 200, დღემდე კამათობენ.'},
 {p:'chaos',s:'ვინ წერს ამას?',t:'„თავიდან ჩვენ ვიგებდით. მერე ქართველები უცებ მობრუნდნენ.“',o:['იბნ ალ-კალანისი, დამასკოდან','ქართველი მემატიანე','გოტიე კანცლერი, ფრანგი'],h:0,r:'იბნ ალ-კალანისი. მისი თქმით, ქართველებმა უკან დახევა მოიჩვენეს.'},
 {p:'win',s:'ვინ წერს ამას?',t:'„ძლევაჲ საკვირველი!“',o:['ქართველი მემატიანე','იბნ ალ-კალანისი, დამასკოდან','იბნ ალ-ასირი, არაბი'],h:0,r:'ქართველი მემატიანე. ის დავითის დროს ცხოვრობდა.'},
 {p:'camp',s:'დაფიქრდი',t:'გოტიე წერს: მტერი 600 000 იყო. იბნ ალ-ასირი წერს: 30 000. რას იფიქრებ?',o:['ძველი რიცხვები ხშირად გაზვიადებულია','600 000 ზუსტია, ხომ წერია','ბრძოლა საერთოდ არ ყოფილა'],h:0,r:'დღეს ზოგი ისტორიკოსი 30-40 ათასს ფიქრობს, ზოგი 100-250 ათასს. ამიტომ ერთ წყაროს არასოდეს ენდობიან.'}]};
function judge(K,key){let i=0;G.jd=0;A=null;G.parts=[];G.talk=G.toast=null;G.scene='story';G.ty=G.tv=H*.36;G.run=false;hud.hidden=hornB.hidden=true;const n=K.q.length;
  const go=()=>{const q=K.q[i],o=q.o.map((_,j)=>j).sort(()=>Math.random()-.5),P=q.p||K.p;if(G.pic!==P){G.pic=P;G.pt=0;G.punch=.6}
   show(`<div id="quiz" class="jd"><div id="seg">${K.q.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div><small>${q.s}</small><h2>${q.t}</h2>${o.map(j=>`<button class="opt" data-j="${j}">${q.o[j]}</button>`).join('')}</div>`);
   ov.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const ok=+b.dataset.j===q.h;if(ok){G.jd++;G.score+=200;G.bon++;good();G.punch=1}else{drum();G.score+=40}ov.querySelectorAll('.opt').forEach(x=>{x.disabled=true;if(+x.dataset.j===q.h)x.classList.add('ok');else if(x===b)x.classList.add('no');else x.remove()});
    const e=document.createElement('p');e.innerHTML=q.r;tr(e);const z=document.createElement('button');z.className='go';z.textContent=L(++i<n?'შემდეგი':'გაგრძელება');z.onclick=()=>{drum(.3);if(i<n)go();else{if(G.jd===n)award(key);army(10);next()}};$('quiz').append(e,z);z.focus({preventScroll:true})})};
  show(`<div id="splash"><h2>${K.n}</h2><p>${key==='wit'?'ვინ რა დაწერა ბრძოლაზე? იცანი ავტორი!':'მეფემ უნდა გადაწყვიტოს. რას იზამდი დავითის ადგილას?'}</p><em class="src">${key==='wit'?'აზრით გადმოცემული, არა სიტყვასიტყვით':'მატიანე წერს'}</em><button class="go">დაწყება</button></div>`);G.pic=K.p;G.pt=0;fit(ov.querySelector('h2'),64);$('splash').onclick=()=>{horn();go()}}
const PG={end:chEnd,lip:()=>judge(LIP,'lip'),wit:()=>judge(WIT,'wit'),quiz:()=>quiz(),result:()=>result()};
const STEPS=ST.map(s=>s[0]==='>'?()=>play(s.slice(1)):s[0]==='#'?PG[s.slice(1)]:()=>story(s==='c3'&&G.dir?'c3d':s));
function play(a,fast){const K=ACT[a];G.act=a;G.t=0;G.tl=0;G.talk=null;G.show=null;G.moto=null;A=null;G.parts=[];G.fx=[];G.wait=null;if(a!=='camp')G.toast=null;G.scene='play';G.run=false;hudK='';K.init();hud.hidden=false;hornB.hidden=!HORN.has(a);setHud(Z&&SHOOT.has(a)?Z.P.hp:0,Z&&SHOOT.has(a)?Z.max:0,0);const go=()=>{wake();clear();G.scene='play';hud.hidden=false;if(HORN.has(a))hornB.hidden=false;G.run=true};if(fast||!K.cap)return go();
  hud.hidden=hornB.hidden=true;const foeS=a==='boss';if(foeS)G.scene='foe';show(`<div id="splash" class="${foeS?'foe':''}">${foeS?`<h2>${K.n}</h2><div><p>${K.hint}</p><button class="go">შებრძოლება</button></div>`:`${G.solo?'':`<span class="cap" aria-hidden="true">${K.cap}</span>`}<h2>${K.n}</h2><p>${K.hint}</p>${K.m&&!G.solo?`<em class="src">${SRC[K.m]}</em>`:''}${['gather','enduro','train','read','raid','ertsu','two'].includes(a)?'':'<svg class="hand" viewBox="0 0 120 56" aria-hidden="true"><path d="M14 28h92M14 28l10-8M14 28l10 8M106 28l-10-8M106 28l-10 8" fill="none" stroke="#c39a56" stroke-width="3"/><circle cx="60" cy="28" r="13" fill="#efe1bb"><animate attributeName="cx" values="34;86;34" dur="1.8s" repeatCount="indefinite"/></circle></svg>'}<button class="go">დაწყება</button>`}</div>`);fit(ov.querySelector('h2'),foeS?100:64);$('splash').onclick=()=>{horn();go()}}
function lose(){G.run=false;G.wait=null;G.talk=null;nope();snd('crow',.6);const a=G.act;G.toast=null;G.parts=[];G.fx=[];hud.hidden=hornB.hidden=true;if(a==='endless')return endOver();if(G.solo)return soloEnd(false);G.scene='lose';G.help++;save();show(`<div class="sheet"><h2>კიდევ სცადე</h2><p>${ACT[a].lose||(a==='sneak'?'დაგინახეს! ბუჩქში დაიმალე.':'ახლა მეტი სიცოცხლე გექნება.')}</p><button class="go" id="a">კიდევ ერთხელ</button><button class="txt" id="b">მთავარი გვერდი</button></div>`);$('a').onclick=()=>{horn();play(a,true)};$('b').onclick=home}
const QZ=[[['რომელ წელს იყო დიდგორის ბრძოლა?','1121','1221'],['რამდენი იყო დავითის ჯარი?','56 000','600 000'],['ვინ იმალებოდა მთის უკან?','დემეტრე','ილღაზი']],
 [['ვინ სარდლობდა მოწინააღმდეგეს?','ილღაზი','თემურლენგი'],['რომელი ქალაქი აიღო დავითმა 1122-ში?','თბილისი','ბათუმი'],['რამდენ ხანში გადაწყდა ბრძოლა?','3 საათში','3 კვირაში']],
 [['ვინ გადმოვიდა კავკასიიდან 1118-ში?','ყივჩაღები','ფრანკები'],['რა ჰქვია მეფის რჩეულ მხედრებს?','მონასპა','თავადები'],['რა უწოდა მატიანემ გამარჯვებას?','ძლევაჲ საკვირველი','დიდი ხაფანგი']]];
const QC=[[['რამდენი წლის გამეფდა დავითი?','16','30'],['ვინ გაზარდა დავითი?','გიორგი ჭყონდიდელმა','ილღაზიმ'],['რა დაემართა ქუთაისს 1080 წელს?','დაიწვა','დედაქალაქი გახდა']],
 [['რამდენი ცხენი მოუკლეს მეფეს ერწუხთან?','სამი','არცერთი'],['როდის შეწყვიტა დავითმა ხარკის გადახდა?','1099','1125'],['ვინ უღალატა მეფეს?','ლიპარიტმა','დემეტრემ']]];
function quiz(){const QP=[...QZ[G.lv],...(CB[G.lv][0]?QC[0]:[]),...(CB[G.lv][1]?QC[1]:[])].map(q=>[Math.random(),q]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]);let i=0;G.quiz=0;A=null;G.parts=[];G.ty=G.tv=H*.6;G.scene='story';G.pic='gel';G.run=false;hud.hidden=hornB.hidden=true;const go=()=>{const q=QP[i],o=[1,2].sort(()=>Math.random()-.5);show(`<div id="quiz"><h2>${q[0]}</h2>${o.map(j=>`<button class="opt" data-j="${j}">${q[j]}</button>`).join('')}</div>`);ov.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const ok=b.dataset.j==='1';ov.querySelectorAll('.opt').forEach(x=>{x.disabled=true;if(x.dataset.j==='1')x.classList.add('ok');else if(x===b)x.classList.add('no')});if(ok){G.quiz++;G.score+=300;good()}else nope();setTimeout(()=>{if(!ov.querySelector('#quiz'))return;++i<3?go():next()},ok?750:1400)})};go()}
function result(back){G.scene='win';G.run=false;hud.hidden=hornB.hidden=true;if(back!==true)chDone(3);const s=total(),rec=back===true?G.rec:s>best;G.rec=rec;if(s>best){best=s;try{localStorage.setItem('didgori-best',s)}catch(e){}}const st=(snd('win',.8),snd('applause',.6,{d:.4}),G.quiz===3&&award('quiz'),0)||[[CB[G.lv].every(x=>x),'ოთხივე თავი გაიარე'],[G.quiz>1,'2 სწორი პასუხი მაინც'],[G.lv>0,'საშუალო ან რთული დონე']],n=st.filter(x=>x[0]).length;if(back!==true){G.apt=army([60,100,150][G.lv]);G.chl=chL('story',s);count('fin')}
  show(`<div class="sheet"><span class="big">${s.toLocaleString('ru-RU')}</span><p>${rec?'ახალი რეკორდი! ':''}ოთხი თავის ქულა. დონე: ${LV[G.lv]}</p>${CB[G.lv].every(x=>x)?'':'<p class="hey">ყველა თავი ჯერ არ გაგივლია!</p>'}<div class="stars">${st.map(x=>`<span class="${x[0]?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l3.200 6.800 7.300 1-5.300 5.200 1.300 7.400L12 18.300l-6.500 3.600 1.300-7.400L1.500 9.300l7.300-1z"/></svg>${x[1]}</span>`).join('')}</div>${G.chl||''}${shB('go')}${armyB(G.apt)}<button class="opt" id="cs">თავები</button><button class="opt" id="gm">თამაშები</button><div class="two"><button class="txt" id="hs">ისტორია</button><button class="txt" id="ag">მთავარი გვერდი</button></div>${instB()}</div>`);armyGo(()=>result(true));instGo();$('gm').onclick=games;
  $('cs').onclick=chaps;$('ag').onclick=home;$('hs').onclick=()=>hist(()=>result(true));poster(s.toLocaleString('ru-RU'),`დიდგორის ბრძოლა. ვარსკვლავი: ${n}/3`);shGo(lang==='en'?`Didgori 1121: ${s} points, ${n}/3 stars. Can you beat me?`:`დიდგორი 1121: ${s} ქულა, ${n}/3 ვარსკვლავი. შენ რამდენს მოაგროვებ?`,link('c/',`story.${s}.${G.lv}`))}
function home(){clearInterval(tlT);TL=null;if(SRV()&&TB)getTB();Object.assign(G,{i:0,solo:0,scene:'home',run:false,act:'',score:0,bon:0,hits:0,quiz:0,pow:1,help:0,parts:[],fx:[],mud:[],show:null,moto:null,toast:null,talk:null,wait:null});A=null;hud.hidden=hornB.hidden=true;
  show(`<div id="home"><div><h1 id="tt">დიდგორი</h1><div id="strip"><b>1121</b><span lang="ka" title="დიდგორი ასომთავრულად">ႣႨႣႢႭႰႨ</span><b>12.08</b></div></div><div id="menu"><div id="lv" role="group" aria-label="დონე">${LV.map((l,i)=>`<button data-l="${i}" aria-pressed="${i===G.lv}">${l}</button>`).join('')}</div><div id="go1"></div><div class="modes"><button class="opt gmb${dayDone()?'':' hot'}" id="dy">დღის გამოცანა<small>${dayDone()?`${DL.res.filter(x=>x).length} / 5${DL.s>1?', '+inRow(DL.s):''}`:`#${dayN()}, 1 წუთი`}</small></button><button class="opt gmb" id="wr">ვინ იქნებოდი?<small>ჩასვი შენი ფოტო</small></button><button class="opt gmb" id="gm">თამაშები<small>${MINI.length} მინი თამაში</small></button><button class="opt gmb" id="ku">კუთხეები<small>${kuL()}</small></button></div><div class="three"><button class="txt" id="me">კოლექცია ${mine.length+cards.length}/${MD.length+CARDS.length}</button><button class="txt" id="hs">ისტორია</button><button class="txt" id="la" lang="${lang==='en'?'ka':'en'}">${lang==='en'?'ქართ':'English'}</button></div></div></div>`);if(lang==='en')$('la').textContent='ქართული';fitT();$('gm').onclick=()=>{wake();drum(.3);games()};$('dy').onclick=()=>{wake();drum(.3);timeline('day')};$('wr').onclick=()=>{drum(.3);who()};$('ku').onclick=()=>{wake();drum(.3);regions()};$('me').onclick=()=>medals(0);$('la').onclick=()=>{setLang(lang==='en'?'ka':'en');home()};
  ov.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{G.lv=+b.dataset.l;try{localStorage.setItem('didgori-lv',G.lv)}catch(e){}ov.querySelectorAll('[data-l]').forEach(x=>x.setAttribute('aria-pressed',x===b));go1();drum(.2)});const go1=()=>{const t=where.s(),b=$('go1');b.className=t?'cont':'';b.innerHTML=t?more('ct',t)+'<button class="opt" id="st">თავები</button>':'<button class="go" id="st">თამაში</button>';tr(b);$('st').onclick=begin;if(t)$('ct').onclick=()=>{wake();horn();fresh();Object.assign(G,SV.s[G.lv]);STEPS[G.i]()}};go1();$('hs').onclick=()=>hist(home)}
function fitT(){const h=$('tt');if(!h)return;h.style.cssText='font-size:100px;display:inline-block';const w=h.offsetWidth,b=$('strip').offsetWidth,f=100*b/w,S=Math.min(1.75,innerHeight*.21/f);h.style.cssText=`font-size:${f}px;transform:scaleY(${S});height:${f*S*.93}px;line-height:.98`}
document.fonts?.ready.then(fitT);document.fonts?.addEventListener?.('loadingdone',fitT);

/* ================= friends, the daily time line, the regions, your own photo ================= */
const BASE='https://didgori.ramstart.com/',SRV=()=>SITE()||/^(localhost|127\.)/.test(location.hostname);
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('didgori-'+k)||'null');localStorage.setItem('didgori-'+k,JSON.stringify(v))}catch(e){return null}};
const link=(p='',s)=>BASE+p+(s||lang==='en'?'?':'')+(s?'s='+s:'')+(s&&lang==='en'?'&':'')+(lang==='en'?'lang=en':'');
// the share window of the phone; where there is none, the text is copied. A link shows a picture by itself in Facebook and Messenger
async function share(t,u){count('sh');const e=$('cp'),own=u||link();if(navigator.share){try{await navigator.share({text:t,url:own});return}catch(x){if(x.name==='AbortError')return}}try{await navigator.clipboard.writeText(t+'\n'+own);if(e)e.textContent=L('დაკოპირდა! ჩასვი ჩატში')}catch(x){if(e)e.textContent=L('გადაიღე სქრინშოტი')}}
// a picture: the share window (for stories) or a file
async function pict(f){if(!f)return;count('sh');if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(x){if(x.name==='AbortError')return}}const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove()}
const shB=(k='opt')=>`<div class="shr"><button class="${k}" id="cp">გამოიწვიე მეგობარი</button><button class="opt" id="im" aria-label="სურათის გაზიარება"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="15.500" cy="9" r="1.700" fill="currentColor"/></svg></button></div>`;
const shGo=(t,u)=>{$('cp').onclick=()=>share(t,u);$('im').onclick=()=>pict(shotF)};

/* --- a friend's score in the link: ?s=game.score.level --- */
let CG=null;
const PLAYS=['ertsu','deme','raid','read','flee','drum','siege','build','duel','endless','enduro','story','line'],pName=a=>a==='story'?'დიდგორის ბრძოლა':a==='line'?'დროის ხაზი':ACT[a].n;
function chL(a,v){if(!CG||CG.a!==a)return'';const n=a==='enduro'?CG.n:num(CG.n);if(a==='enduro'?v>=CG.n:v>CG.n){CG=null;award('chal');return`<p class="hey">${lang==='en'?`You beat your friend's ${n}!`:`აჯობე! მეგობარს ${n} ჰქონდა.`}</p>`}return`<p class="hey">${lang==='en'?`Your friend has ${n}. Try again!`:`მეგობარს ${n} აქვს. კიდევ სცადე!`}</p>`}
const inRow=n=>lang==='en'?`${n} days in a row`:`ზედიზედ ${n} დღე`;
function chPage(){count('ch');G.lv=CG.lv;show(`<div class="sheet"><p class="hey">მეგობარი გიწვევს</p><span class="big">${CG.a==='enduro'?CG.n:num(CG.n)}</span><p>${pName(CG.a)}. ${CG.a==='line'?'':'დონე: '+LV[CG.lv]+'. '}აჯობებ?</p><button class="go" id="a">მივიღე გამოწვევა</button><button class="txt" id="b">მთავარი გვერდი</button></div>`);$('a').onclick=()=>{wake();horn();fresh();const a=CG.a;if(a==='story')chaps();else if(a==='line')timeline('line');else{G.solo=a==='endless'||a==='enduro'?0:1;play(a)}};$('b').onclick=home}

/* --- totals on the server (api.php): only regions and counters, nothing about a single player --- */
// name; the order is the same as in api.php and stats.php
const KU=['თბილისი','ქართლი','კახეთი','იმერეთი','სამეგრელო','გურია','აჭარა','სვანეთი','რაჭა-ლეჩხუმი','აფხაზეთი','მესხეთი','ჯავახეთი','თუშეთი','ფშავ-ხევსურეთი','ხევ-მთიულეთი','ემიგრანტები','ფრანკები'];
const KN={15:'ქართველები უცხოეთში',16:'სტუმრები მთელი მსოფლიოდან'};
// r my region, q points that wait for the internet, j not counted yet, t all my points
const RG=Object.assign({r:null,q:0,j:1,t:0},store('rg'));if(!Number.isInteger(RG.r)||!KU[RG.r])RG.r=null;for(const k of['q','t'])RG[k]=Math.max(0,+RG[k]||0);
let TB=null,evq=[],evT=0,busy=0;
const count=(...k)=>{if(!SRV())return;evq.push(...k);clearTimeout(evT);evT=setTimeout(flush,900)};
async function flush(){if(!SRV()||busy)return;const b={e:evq.splice(0,8)},p=RG.r!=null?Math.min(300,RG.q):0,j=RG.r!=null&&RG.j;if(p||j){b.r=RG.r;b.p=p;if(j)b.j=1}else if(!b.e.length)return;busy=1;try{const x=await fetch('api.php',{method:'POST',body:JSON.stringify(b),keepalive:true}),d=await x.json();if(d.ok){if(p||j){RG.q-=p;if(j)RG.j=0;store('rg',RG)}if(d.s)setTB(d)}else if(x.status!==400)throw 0}catch(e){evq=b.e.concat(evq).slice(0,24);busy=0;return}busy=0;if(evq.length||RG.r!=null&&RG.q>0)setTimeout(flush,400)}
function setTB(d){TB={...d,at:Date.now()};const e=$('ku');if(e&&G.scene==='home'&&$('home'))e.lastElementChild.textContent=L(kuL());if($('kl'))kuRows()}
async function getTB(){if(!SRV()||TB&&Date.now()-TB.at<3e4)return;try{const d=await(await fetch('api.php')).json();if(d.ok)setTB(d)}catch(e){}}
// every game sends fighters to the army of the region
const army=p=>{RG.q=Math.min(3000,RG.q+p);RG.t+=p;store('rg',RG);clearTimeout(evT);evT=setTimeout(flush,900);return p};
const armyB=p=>`<button class="txt arm" id="ar">${RG.r==null?lang==='en'?`+${p} fighters. Choose your region!`:`+${p} მებრძოლი. აირჩიე შენი კუთხე!`:`${KU[RG.r]}: +${p} მებრძოლი`}</button>`,armyGo=back=>{$('ar').onclick=()=>regions(back)};
const rank=()=>TB?KU.map((n,i)=>[i,TB.s[i]]).sort((a,b)=>b[1]-a[1]||(b[0]===RG.r)-(a[0]===RG.r)||a[0]-b[0]):KU.map((n,i)=>[i,0]);
const place=n=>lang==='en'?`${n}${n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th'} place`:n===1?'პირველ ადგილზეა':nth(n)+' ადგილზეა';
const kuL=()=>{const r=rank(),me=RG.r;if(me!=null&&TB&&TB.s[me]>0)return`${L(KU[me])} #${r.findIndex(x=>x[0]===me)+1}`;return TB&&r[0][1]>0?`#1 ${L(KU[r[0][0]])}`:'ვინ გაიმარჯვებს?'};
let kuB=null;
function regions(back){kuB=back||home;Object.assign(G,{scene:'home',run:false});hud.hidden=hornB.hidden=true;getTB();const pick=RG.r==null;
  show(`<div id="md" class="ku"><h2>${pick?'საიდან ხარ?':'კუთხეები'}</h2><b id="kd"></b><p>${pick?'აირჩიე შენი კუთხე. ყოველი თამაში მის ჯარს მებრძოლებს დაუმატებს.':'ყოველი თამაში შენი კუთხის ჯარს მებრძოლებს უმატებს. კვირის ბოლოს ერთი იმარჯვებს.'}</p><div class="ls" id="kl"></div>${pick?'':'<button class="go" id="cp">მოუხმე შენებს</button>'}<div class="two">${pick?'':'<button class="txt" id="kc">კუთხის შეცვლა</button>'}<button class="txt" id="x">დახურვა</button></div></div>`);kuRows();$('x').onclick=()=>kuB();
  if(!pick){$('kc').onclick=()=>{RG.r=null;regions(kuB)};$('cp').onclick=()=>{const r=rank().filter(x=>x[1]>0),n=r.findIndex(x=>x[0]===RG.r)+1,k=L(KU[RG.r]);share((lang==='en'?'Battle of the regions\n':'კუთხეების ბრძოლა\n')+r.slice(0,3).map((x,i)=>`${['🥇','🥈','🥉'][i]} ${L(KU[x[0]])}: ${num(x[1])}`).join('\n')+(r.length?'\n':'')+(lang==='en'?`I play for ${k}${n?`: ${place(n)}`:''}. Help us!`:`მე ვთამაშობ: ${k}. ${n?place(n)+'. ':''}დაგვეხმარე!`),link('k/'))}}}
function kuRows(){const e=$('kl');if(!e)return;const r=rank(),m=Math.max(1,r[0][1]),pick=RG.r==null,d=TB&&Math.max(0,TB.end-(Date.now()-TB.at)/1e3);if($('kd'))$('kd').textContent=!TB?'':L(d>864e2?`${Math.ceil(d/864e2)} დღე დარჩა`:`${Math.ceil(d/3600)} საათი დარჩა`);
  const old=e.querySelectorAll('[data-r]');if(pick&&old.length&&TB){old.forEach((b,i)=>b.lastElementChild.textContent=num(TB.s[i]));return}const y=e.scrollTop;e.innerHTML=(TB&&TB.last?`<p class="hey">გასულ კვირას გაიმარჯვა: ${KU[TB.last[0]]}, ${num(TB.last[1])}</p>`:'')+(!SRV()?'<p>ცხრილი საიტზე მუშაობს: didgori.ramstart.com</p>':TB&&!r[0][1]?'<p class="hey">ამ კვირაში ჯერ არავის უთამაშია. იყავი პირველი!</p>':'')+(pick?KU.map((n,i)=>[i,TB?TB.s[i]:0]):r).map(([i,s],n)=>`<button data-r="${i}" class="${i===RG.r?'me':''}"${pick?'':' tabindex="-1"'}><i style="width:${s/m*100}%"></i><em>${pick||!s?'':n+1}</em><span>${KU[i]}${KN[i]?`<small>${KN[i]}</small>`:''}</span><b>${num(s)}</b></button>`).join('');tr(e);e.scrollTop=y;
  if(pick)e.querySelectorAll('[data-r]').forEach(b=>b.onclick=()=>{RG.r=+b.dataset.r;store('rg',RG);wake();horn();buzz(30);clearTimeout(evT);flush();regions(kuB)})}

/* --- the time line: put events in order. Every day the same six for everybody, one try --- */
const DAY0=20817; // day 1 = 31 December 2026, a new day starts at midnight in Tbilisi
const dayN=()=>Math.floor((Date.now()+144e5)/864e5)-DAY0,toNext=()=>864e5-(Date.now()+144e5)%864e5;
const needDays=()=>window.DAYS?Promise.resolve():new Promise((r,j)=>{const s=document.createElement('script');s.src='days.js?v=16';s.onload=()=>window.DAYS?r():j();s.onerror=j;document.head.append(s)});
const gapY=y=>y>1950?8:y>1800?12:y>1400?20:y>500?30:60,apart=(a,b)=>Math.abs(a[0]-b[0])>=gapY(Math.min(a[0],b[0]));
// 21 days use 63 Georgian and 63 other events once, then they are mixed again. New events go to the end of days.js only between two rounds
function dayEv(n){const D=window.DAYS,per=21,q=rnd(977+Math.floor((n-1)/per)*7919),mix=a=>{for(let i=a.length-1;i>0;i--){const j=q()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};q();const L2=[1,0].map(g=>mix(D.map((e,i)=>i).filter(i=>D[i][1]===g)));let p=[];
  for(let d=0;d<=(n-1)%per;d++){p=[];for(let s=0;s<6;s++){const l=L2[s%2];let k=l.findIndex(i=>p.every(x=>apart(D[x],D[i])));if(k<0)k=0;p.push(l.splice(k,1)[0])}mix(p)}return p}
const yShort=e=>{const y=e[0];return y<-1e5?lang==='en'?'1.8 million years ago':'1,8 მლნ წლის წინ':(e[2]?'~':'')+(y<0?lang==='en'?num(-y)+' BC':'ძვ. წ. '+num(-y):y)};
const yLong=e=>yShort(e).replace('~',L('დაახლ.')+' '),eT=e=>lang==='en'?e[5]:e[3],eF=e=>lang==='en'?e[6]:e[4];
const DL=Object.assign({d:0,res:[],s:0,b:0,sh:0,last:0,n:0},store('dl'));if(!Array.isArray(DL.res))DL.res=[];
const RANKS=['ენდუროს მრბოლელი','მწყემსი','მზვერავი','მონასპის მხედარი','მეფის მრჩეველი','მემატიანე'];
let TL=null,tlT=0;
const dayDone=()=>DL.d===dayN()&&DL.res.length>=5;
async function timeline(mode){wake();hud.hidden=hornB.hidden=true;Object.assign(G,{scene:'home',run:false,act:''});try{await needDays()}catch(e){show('<div class="sheet"><h2>უი!</h2><p>ინტერნეტი არ არის. ცოტა ხანში ისევ სცადე.</p><button class="go" id="b">მთავარი გვერდი</button></div>');$('b').onclick=home;return}
  const D=window.DAYS;if(mode==='day'){const n=dayN();if(DL.d!==n){DL.d=n;DL.res=[]}const ev=dayEv(n);TL={mode,n,q:ev.slice(1),on:[ev[0]],res:DL.res.slice(0,5),ok:new Map()};TL.res.forEach((r,i)=>{TL.ok.set(TL.q[i],r);TL.on.push(TL.q[i])});TL.q=TL.q.slice(TL.res.length);sortT();if(!TL.q.length)return tlEnd()}
  else{const o=D.map((e,i)=>i).sort(()=>Math.random()-.5);TL={mode:'line',q:o.slice(1),on:[o[0]],res:[],ok:new Map(),miss:0,good:0}}
  tlDraw()}
const sortT=()=>TL.on.sort((a,b)=>window.DAYS[a][0]-window.DAYS[b][0]);
const sqs=()=>TL.mode==='day'?`<div class="sq" role="img" aria-label="${TL.res.filter(x=>x).length} / 5">${[0,1,2,3,4].map(i=>`<i class="${TL.res[i]===1?'ok':TL.res[i]===0?'no':i===TL.res.length?'at':''}"></i>`).join('')}</div>`:`<div class="hrt" role="img" aria-label="სიცოცხლე: ${3-TL.miss}">${[0,1,2].map(i=>HEART.replace('"F"',i<3-TL.miss?'"#e2341f"':'"#4a2f1f"')).join('')}</div>`;
// one event of the list
const row=(i,fresh)=>{const e=window.DAYS[i],r=TL.ok.get(i);return`<div class="ev ${r===1?'ok':r===0?'no':''}${fresh?' new':''}"><b>${yShort(e)}</b><span>${eT(e)}</span></div>`};
function tlNext(){const D=window.DAYS;if(TL.mode==='line'){const k=TL.q.findIndex(i=>TL.on.every(x=>apart(D[x],D[i])));if(k<0)return null;if(k)TL.q.unshift(TL.q.splice(k,1)[0])}return TL.q[0]}
function tlDraw(){const cur=tlNext();if(cur==null)return tlEnd();const day=TL.mode==='day';
  show(`<div id="tl"><header><h2>დროის ხაზი</h2><b>${day?'#'+TL.n:num(TL.good)}</b>${sqs()}</header><div class="now"><small>სად ჯდება ეს ამბავი?</small><strong>${eT(window.DAYS[cur])}</strong></div><div class="ls">${TL.on.map((i,k)=>`<button class="gap" data-k="${k}">${k?'აქ':'უფრო ადრე'}</button>${row(i)}`).join('')}<button class="gap" data-k="${TL.on.length}">უფრო გვიან</button></div>${day&&TL.res.length?'':'<button class="txt" id="x">მთავარი გვერდი</button>'}</div>`);
  const l=ov.querySelector('.ls');if(TL.y!=null)l.scrollTop=TL.y;ov.querySelectorAll('.gap').forEach(b=>b.onclick=()=>tlPut(+b.dataset.k,l));if($('x'))$('x').onclick=home}
function tlPut(k,l){const D=window.DAYS,i=TL.q.shift(),y=D[i][0],a=TL.on[k-1],b=TL.on[k],ok=(a==null||D[a][0]<=y)&&(b==null||D[b][0]>=y)?1:0,late=a!=null&&D[a][0]>y;TL.y=l.scrollTop;TL.on.push(i);sortT();TL.res.push(ok);TL.ok.set(i,ok);if(ok)TL.good=(TL.good||0)+1;else TL.miss=(TL.miss||0)+1;
  if(TL.mode==='day'){DL.res=TL.res.slice();if(TL.res.length>=5&&DL.last!==TL.n){const gone=TL.n-DL.last;DL.s=gone===1?DL.s+1:gone===2&&DL.sh>0?(DL.sh--,DL.s+1):1;DL.b=Math.max(DL.b,DL.s);DL.last=TL.n;DL.n++;if(DL.s%7===0)DL.sh=Math.min(2,DL.sh+1);TL.pts=army(10+10*TL.good);count('dd')}store('dl',DL)}
  if(ok){good();buzz(20)}else{nope();buzz([40,30,60])}const e=D[i],end=TL.mode==='day'?!TL.q.length:TL.miss>=3;
  show(`<div id="tl"><header><h2>დროის ხაზი</h2><b>${TL.mode==='day'?'#'+TL.n:num(TL.good)}</b>${sqs()}</header><div class="now ${ok?'ok':'no'}"><small>${ok?'სწორია!':late?'უფრო ადრე იყო!':'უფრო გვიან იყო!'}</small><b>${yLong(e)}</b><p>${eF(e)}</p></div><div class="ls">${TL.on.map(j=>row(j,j===i)).join('')}</div><button class="go" id="nx1">${end?'შედეგი':'შემდეგი'}</button></div>`);
  const n=ov.querySelector('.new'),q=ov.querySelector('.ls');q.scrollTop=n.offsetTop-q.clientHeight/2+n.clientHeight/2;$('nx1').focus({preventScroll:true});$('nx1').onclick=()=>{TL.y=Math.max(0,n.offsetTop-q.clientHeight/2);drum(.2);end?tlEnd():tlDraw()}}
const hms=t=>{t=Math.max(0,t/1e3|0);return[t/3600|0,(t/60|0)%60,t%60].map(x=>String(x).padStart(2,'0')).join(':')};
function tlEnd(){const day=TL.mode==='day',ok=TL.res.filter(x=>x).length,all=TL.on.map(i=>{const e=window.DAYS[i],r=TL.ok.get(i);return`<div class="ev ${r===1?'ok':r===0?'no':''}"><b>${yShort(e)}</b><span>${eT(e)}<small>${eF(e)}</small></span></div>`}).join('');let rec=false,cl1='';
  if(!day&&!TL.fin){TL.fin=1;const old=+MB.line||0;rec=TL.rec=ok>old;if(rec){MB.line=ok;store('mn',MB)}TL.pts=army(Math.min(60,3*ok+3));TL.ch=chL('line',ok);count('line');if(ok>=15)award('line')}else rec=TL.rec;if(day&&DL.s>=7)award('day7');
  if(ok===5&&day||rec)snd('applause',.6);
  const view=()=>{show(`<div id="tl" class="end"><header><h2>${day?RANKS[ok]:num(ok)}</h2><b>${day?ok+' / 5':''}</b>${day?sqs():''}</header><p>${day?`${DL.s>1?inRow(DL.s)+'. ':''}${DL.sh?`ფარი: ${DL.sh}. `:''}შემდეგი გამოცანა: <span id="cd">${hms(toNext())}</span>`:`${rec?'ახალი რეკორდი!':'რეკორდი: '+num(MB.line)}`}</p>${TL.ch||''}<button class="go" id="cp">${day?'გაუგზავნე მეგობრებს':'გამოიწვიე მეგობარი'}</button>${TL.pts?armyB(TL.pts):''}<div class="ls">${all}</div><div class="two"><button class="txt" id="ln1">${day?'უსასრულო ხაზი':'კიდევ ერთხელ'}</button><button class="txt" id="b">მთავარი გვერდი</button></div></div>`);if(TL.pts)armyGo(view);$('b').onclick=home;$('ln1').onclick=()=>timeline('line');
   const s=TL.res.map(x=>x?'🟩':'🟥').join('');$('cp').onclick=()=>day?share(lang==='en'?`Time line #${TL.n}\n${s} ${ok}/5${DL.s>1?`\n🔥 ${DL.s} days in a row`:''}\nCan you put history in order?`:`დროის ხაზი #${TL.n}\n${s} ${ok}/5${DL.s>1?`\n🔥 ზედიზედ ${DL.s} დღე`:''}\nშენ დაალაგებ ისტორიას სწორად?`,link('daily/')):share(lang==='en'?`Time line: I put ${ok} events of history in the right order. Can you beat me?`:`დროის ხაზი: ისტორიის ${ok} ამბავი სწორად დავალაგე. აჯობებ?`,link('c/',`line.${ok}.1`));
   clearInterval(tlT);if(day)tlT=setInterval(()=>{const e=$('cd');if(!e)return clearInterval(tlT);const t=toNext();e.textContent=hms(t);if(dayN()!==TL.n){clearInterval(tlT);timeline('day')}},1000)};view()}

/* --- who would you be in 1121? Five questions, then your own photo in the costume. The photo never leaves the phone --- */
// picture, size, the hole for the face [left, top, right, bottom], background, its place, title, text
const ME={knight:[690,673,[254,211,436,402],'riders',.5,.5,'მონასპის რაინდი','მეფის 5 000 რჩეული მხედრიდან ერთი. პირველი შედიხარ და ბოლო გამოდიხარ.'],
 king:[698,659,[257,155,440,383],'kut',.85,.5,'მეფე','შენ გეგმას იქ ხედავ, სადაც სხვები მხოლოდ მტერს ხედავენ.'],
 queen:[567,656,[192,148,375,380],'tbil',.5,.4,'დედოფალი','დავითის დედოფალი გურანდუხტი ყივჩაღთა მთავრის ქალიშვილი იყო. ამ ქორწინებამ კავშირი გააძლიერა.'],
 archer:[666,681,[242,204,424,419],'pass',.5,.5,'ყივჩაღი მშვილდოსანი','სტეპის სწრაფი მხედარი. დიდგორთან დაახლოებით 15 000 ასეთი მეომარი იდგა.'],
 monk:[658,627,[238,83,420,349],'gel',.5,.4,'მემატიანე','შენ რომ არა, 900 წლის მერე ამ ამბავს ვერავინ გაიგებდა.'],
 moto:[655,648,[233,170,424,311],'moto',.3,.5,'ენდუროს მრბოლელი','შენ საერთოდ სხვა საუკუნიდან ხარ. ბენზინი 1121-ში არ იყიდება!']};
const ASK=[['დილის 6 საათია. დღეს ბრძოლაა. რას აკეთებ?',['knight','ჯავშანი უკვე მაცვია'],['king','გეგმას ბოლოჯერ ვამოწმებ'],['archer','ცხენით მთა დავზვერე'],['monk','გუშინდელ ამბავს ვწერ']],
 ['მტერი ბევრად მეტია. შენი აზრი?',['knight','მით უკეთესი!'],['king','ხეობა ვიწროა, მოვატყუებთ'],['archer','შორიდან დავიწყოთ'],['monk','ამ რიცხვს ვინ დაიჯერებს?']],
 ['ჩანთაში აუცილებლად გიდევს...',['knight','ხმლის სალესი ქვა'],['king','რუკა'],['archer','პური და ყველი'],['monk','წიგნი']],
 ['მეგობრები გირეკავენ, როცა...',['knight','საქმე რთულდება'],['king','რამეა გადასაწყვეტი'],['archer','სადმე წასვლა უნდათ'],['monk','რამე დაავიწყდათ']],
 ['1121-ში ყველაზე მეტად რა მოგენატრებოდა?',['knight','ფეხბურთი'],['king','ყავა'],['monk','ტელეფონი'],['moto','ჩემი მოტოციკლი']]];
let PH={im:null,x:0,y:0,z:1,k:'knight'},meT=0;
function who(){wake();let n=0;const P={};G.scene='story';G.pic='council';G.pt=0;A=null;G.ty=G.tv=H*.5;G.run=false;hud.hidden=hornB.hidden=true;G.parts=[];
  const ask=()=>{const q=ASK[n];show(`<div id="quiz" class="who"><div class="sq">${ASK.map((_,i)=>`<i class="${i<n?'ok':i===n?'at':''}"></i>`).join('')}</div><h2>${q[0]}</h2>${q.slice(1).map((a,i)=>`<button class="opt" data-i="${i+1}">${a[1]}</button>`).join('')}</div>`);ov.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const k=q[+b.dataset.i][0];P[k]=(P[k]||0)+(k==='moto'?2.5:1);drum(.35);buzz(15);if(++n<ASK.length)return ask();const w=Object.keys(P).sort((a,b)=>P[b]-P[a]);count('who');if(!store('who')){store('who',1);army(10)}snd('win',.7);me(w[0])})};ask()}
const EL=(g,q,a)=>{g.beginPath();g.ellipse((q[0]+q[2])/2,(q[1]+q[3])/2,(q[2]-q[0])/2+a,(q[3]-q[1])/2+a,0,0,7)};
let faceC=null;
// the face gets the look of the game: big pixels, fewer colours, warm light
function faceUp(){const q=PH.im;if(!q)return;const [,,h]=ME[PH.k],w=h[2]-h[0]+28,hh=h[3]-h[1]+28,s=2.3,[k,g]=faceC||(faceC=cvs(10,10));k.width=Math.round(w/s);k.height=Math.round(hh/s);const z=Math.max(w/q.width,hh/q.height)*PH.z/s;g.imageSmoothingQuality='high';g.fillStyle='#2a1a13';g.fillRect(0,0,k.width,k.height);g.drawImage(q,k.width/2-q.width*z/2+PH.x/s,k.height/2-q.height*z/2+PH.y/s,q.width*z,q.height*z);
  const d=g.getImageData(0,0,k.width,k.height),a=d.data;let lo=255,hi=0,m=0;for(let i=0;i<a.length;i+=4){const v=a[i]*.3+a[i+1]*.6+a[i+2]*.1;m+=v;if(v<lo)lo=v;if(v>hi)hi=v}m/=a.length/4;const c1=Math.min(1.5,190/Math.max(60,hi-lo)),br=128-m*1;for(let i=0;i<a.length;i+=4){for(let j=0;j<3;j++){let v=(a[i+j]-m)*c1+m+br*.35;v*=[1.06,.98,.88][j];a[i+j]=Math.round(v/15)*15}}g.putImageData(d,0,0)}
function meDraw(g,S,mark){const [w,h,q,bg,fx1,fy1,name]=ME[PH.k],K=S/1080,m=pic(bg),b=pic('m_'+PH.k);g.save();g.scale(K,K);g.fillStyle='#0d0807';g.fillRect(0,0,1080,1350);if(m){const z=Math.max(1080/m.naturalWidth,1150/m.naturalHeight)*1.12,W1=m.naturalWidth*z,H1=m.naturalHeight*z;g.filter='brightness(.62) saturate(1.1)';g.drawImage(m,(1080-W1)*fx1,(1150-H1)*fy1,W1,H1);g.filter='none'}
  if(b){const z=1.62,cx=(q[0]+q[2])/2,X=540-cx*z,Y=1185-h*z;g.save();g.translate(X,Y);g.scale(z,z);g.save();EL(g,q,7);g.clip();g.fillStyle='#1c110c';g.fillRect(q[0]-20,q[1]-20,q[2]-q[0]+40,q[3]-q[1]+40);if(PH.im&&faceC){g.imageSmoothingEnabled=false;g.drawImage(faceC[0],q[0]-14,q[1]-14,q[2]-q[0]+28,q[3]-q[1]+28);g.imageSmoothingEnabled=true;const s=g.createRadialGradient(cx,(q[1]+q[3])/2,(q[2]-q[0])*.3,cx,(q[1]+q[3])/2,(q[3]-q[1])*.62);s.addColorStop(0,'#1a0c0600');s.addColorStop(1,'#1a0c06a8');g.fillStyle=s;g.fillRect(q[0]-20,q[1]-20,q[2]-q[0]+40,q[3]-q[1]+40)}else if(mark){g.fillStyle='#c39a56';g.font='900 130px Krt,serif';g.textAlign='center';g.fillText('?',cx,(q[1]+q[3])/2+44)}g.restore();g.drawImage(b,0,0,w,h);g.restore()}
  const s=g.createLinearGradient(0,860,0,1150);s.addColorStop(0,'#0d080700');s.addColorStop(1,'#0d0807');g.fillStyle=s;g.fillRect(0,860,1080,490);g.textAlign='left';const put=(t,y,s,col,f,W1=976)=>{g.font=`900 ${s}px ${f}`;const l=g.measureText(t).width;if(l>W1)g.font=`900 ${s*W1/l}px ${f}`;g.fillStyle=col;g.fillText(t,52,y)};
  put(L('1121 წელს მე ვარ'),1104,46,'#efe1bb','Ubr,sans-serif');put(up(L(name)),1222,124,'#f0b84a','Krt,serif');put('didgori.ramstart.com',1300,42,'#c39a56','Ubr,sans-serif');if(RG.r!=null){const t=L(KU[RG.r]);g.font='900 42px Ubr,sans-serif';g.textAlign='right';g.fillStyle='#efe1bb';g.fillText(t,1028,1300)}g.restore()}
function me(k){PH.k=k;G.scene='home';G.run=false;const paint=()=>{const c1=$('mc');if(!c1)return;meDraw(c1.getContext('2d'),c1.width,1);if(!pic('m_'+PH.k)||!pic(ME[PH.k][3]))setTimeout(paint,200)};
  const view=()=>{const q=ME[PH.k];show(`<div id="me1"><canvas id="mc" width="720" height="900"></canvas><p>${PH.im&&!PH.ok?'გაასწორე თითით: სახე ჩაფხუტში ზუსტად უნდა ჩაჯდეს.':q[7]}</p><div class="cos" role="group" aria-label="კოსტიუმი">${Object.keys(ME).map(n=>`<button data-c="${n}" aria-label="${ME[n][6]}" aria-pressed="${n===PH.k}"><canvas width="96" height="96"></canvas></button>`).join('')}</div>${PH.im?'<label class="zm">ზომა<input type="range" id="zz" min="60" max="320" value="'+Math.round(PH.z*100)+'"></label>':''}<div class="shr"><button class="go" id="${PH.im?'im':'ph'}">${PH.im?'გააზიარე სურათი':'ჩასვი შენი ფოტო'}</button>${PH.im?'<button class="opt" id="ph" aria-label="სხვა ფოტო"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h4l2-3h4l2 3h4v13H4z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="13" r="4" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>':''}</div><div class="two"><button class="txt" id="cp">ლინკი მეგობარს</button><button class="txt" id="b">მთავარი გვერდი</button></div>${PH.im?'':'<small>ფოტო შენს ტელეფონში რჩება. არსად იგზავნება.</small>'}<input type="file" id="fi" accept="image/*" hidden></div>`);
   ov.querySelectorAll('[data-c]').forEach(b=>{const n=b.dataset.c,g=b.firstChild.getContext('2d'),f=()=>{const m=pic('m_'+n);if(!b.isConnected)return;if(!m)return setTimeout(f,200);const [w,,h]=ME[n],z=96/((h[2]-h[0])*2.3),cx=(h[0]+h[2])/2;g.fillStyle='#1c110c';g.fillRect(0,0,96,96);g.drawImage(m,48-cx*z,96-h[3]*z-14,w*z,ME[n][1]*z)};f();b.onclick=()=>{PH.k=n;drum(.25);faceUp();view()}});
   const c1=$('mc');paint();$('b').onclick=home;$('ph').onclick=()=>$('fi').click();$('fi').onchange=e=>{const f=e.target.files[0];if(f)photo(f,view)};$('cp').onclick=()=>share(lang==='en'?`In 1121 I am: ${L(ME[PH.k][6])}. Who would you be?`:`1121 წელს მე ვარ: ${ME[PH.k][6]}. შენ ვინ იქნებოდი?`,link('me/'));
   if(PH.im){const T=new Map();let d0=0,z0=1;const sc1=()=>{const r=c1.getBoundingClientRect();return 1080/Math.min(r.width,r.height*.8)/1.62},again=()=>{PH.ok=1;faceUp();paint();clearTimeout(meT);meT=setTimeout(mkCard,250)};c1.style.touchAction='none';
    c1.onpointerdown=e=>{c1.setPointerCapture(e.pointerId);T.set(e.pointerId,[e.clientX,e.clientY]);if(T.size===2){const [a,b]=[...T.values()];d0=Math.hypot(a[0]-b[0],a[1]-b[1]);z0=PH.z}};c1.onpointermove=e=>{const o=T.get(e.pointerId);if(!o)return;const p=[e.clientX,e.clientY];T.set(e.pointerId,p);if(T.size===2){const [a,b]=[...T.values()];PH.z=cl(z0*Math.hypot(a[0]-b[0],a[1]-b[1])/Math.max(20,d0),.6,3.2);$('zz').value=PH.z*100}else{PH.x+=(p[0]-o[0])*sc1();PH.y+=(p[1]-o[1])*sc1()}again()};c1.onpointerup=c1.onpointercancel=e=>T.delete(e.pointerId);
    $('zz').oninput=e=>{const z=e.target.value/100;PH.x*=z/PH.z;PH.y*=z/PH.z;PH.z=z;again()};$('im').onclick=()=>pict(shotF);mkCard()}};view()}
function mkCard(){const [k,g]=cvs(1080,1350);meDraw(g,1080);k.toBlob(b=>{if(b)shotF=new File([b],'didgori-1121-me.jpg',{type:'image/jpeg'})},'image/jpeg',.9)}
function photo(f,then){const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{const z=Math.min(1,900/Math.max(i.naturalWidth,i.naturalHeight)),[k,g]=cvs(i.naturalWidth*z,i.naturalHeight*z);g.drawImage(i,0,0,k.width,k.height);URL.revokeObjectURL(u);Object.assign(PH,{im:k,x:0,y:0,z:1.5,ok:0});faceUp();count('ph');good();then()};i.onerror=()=>{URL.revokeObjectURL(u);const s=ov.querySelector('#me1 small')||ov.querySelector('#me1 p');if(s)s.textContent=L('ეს ფაილი ვერ გაიხსნა. სცადე სხვა ფოტო.')};i.src=u}

/* --- the first game of a new player: action at once, the story after it --- */
const COLD=[[0,()=>{Z.P.fire=4;for(let i=0;i<4;i++)foe('lancer',W-20+i*22,H*.48+i*46)}],[.3,()=>toast('გადაასრიალე თითი!')],[1.5,()=>{for(let i=0;i<4;i++)foe('lancer',W+30+i*20,H*.55+i*40)}],[2.4,()=>{for(let i=0;i<3;i++)foe('archer',W+30+i*30,H*.45+i*70);Z.K.push({k:'fire',x:W-60,y:Z.P.y,t:0})}],[3.2,()=>{for(let i=0;i<4;i++)foe('spear',W+40+i*34,H*.45+i*46)}],[4.6,()=>talk('mon','მეფეო, ბევრნი არიან!')],[5,()=>stampede(1)],[6.4,()=>{Z.K.push({k:'kip',x:W-60,y:Z.P.y,t:0})}],[7,()=>{for(let i=0;i<5;i++)foe(i%2?'archer':'lancer',W+30+i*30,rand(top(),H-40))}],[8.6,()=>{foe('heavy',W+40,H*.6);rain(7)}],[9.6,motoRun],[10.6,()=>{for(let i=0;i<14;i++)foe('lancer',W+30+(i%4)*36+rand(0,20),top()+(i+.5)*(H-top()-20)/14,{v:210})}]];
ACT.cold={init(){arena('ride');G.pow=3;Z.P.inv=99;Z.horn=0;hornB.hidden=true},
 spawn(){while(Z.ev<COLD.length&&G.t>=COLD[Z.ev][0])COLD[Z.ev++][1]()},
 up(d){music(d,.125,true);Z.P.inv=Math.max(Z.P.inv,2);Z.P.hp=Z.max;shooter(d);if(!G.run)return;setHud(0,0,G.t/12.6);Z.horn=0;hornB.classList.remove('on');if(G.t>12.6&&!Z.over){Z.over=1;Z.Q=[];Z.B=[];G.stop=2.6;G.flash=.12;G.shake=.4;snd('whinny',.6);horn();toast('ეს როგორ დაიწყო?',1);G.toast.l=1.37;G.wait={t:.36,f:()=>{G.run=false;fresh();G.mud=[];chaps(1)}}}},
 draw:drawShooter,drag:dragHero,space(){}};
const newbie=()=>!best&&!SV.s.some(x=>x)&&!store('cold');
function begin(){wake();horn();fresh();if(newbie()){store('cold',1);return play('cold')}chaps()}

/* --- where the visitor comes from: a challenge, the daily puzzle, a video --- */
function arrive(){if(!SRV())return;const q=new URLSearchParams(location.search),p=location.pathname,d=dayN(),v=store('vis'),e=['v'];if(v==null)e.push(best||SV.s.some(x=>x)?'r':'n');else if(v!==d)e.push('r');store('vis',d);
  const f=q.get('f')||(document.referrer.match(/facebook|tiktok|instagram|youtube|t\.me/)||[])[0];if(f)e.push('f_'+f.replace('t.me','telegram'));count(...e);
  const s=/^([a-z]+)\.(\d{1,7})\.([0-2])$/.exec(q.get('s')||'');if(p!=='/'||q.has('s')||q.has('f'))try{history.replaceState(null,'','/'+(lang==='en'?'?lang=en':''))}catch(x){}
  if(s&&PLAYS.includes(s[1])&&+s[2]>0){CG={a:s[1],n:+s[2],lv:+s[3]};chPage()}else if(/^\/daily/.test(p))timeline('day');else if(/^\/me/.test(p))who();else if(/^\/k\//.test(p))regions();setTimeout(getTB,1200)}

/* ================= history in one minute ================= */
const bar=L=>{const m=Math.max(...L.map(x=>x[2]));return L.map(x=>`<div class="row${x[3]?' us':''}">${x[0]} <b>${x[1]}</b><i style="width:${Math.max(.8,x[2]/m*100)}%"></i></div>`).join('')};
// phones that can install the site: the browser gives window.inst (see index.html of the website)
const instB=()=>window.inst?'<button class="txt" id="ins">დააყენე ტელეფონზე</button>':'',instGo=()=>{const e=$('ins');if(e)e.onclick=()=>{window.inst.prompt();window.inst=null;e.remove()}};
const HI=[
 ['win','1121','12 აგვისტოს, თბილისიდან 40 კილომეტრში, საქართველოს ბედი ერთ დღეში შეიცვალა.','<p>10 აგვისტოს კოალიცია დიდგორსა და მანგლისთან დაბანაკდა. 11-ში დავითი მცხეთიდან ნიჩბისის ხეობით წავიდა. 12-ში ბრძოლა იყო.</p><p>გოტიე კანცლერი წერს, რომ დავითმა ხეობის გასასვლელი ტოტებით ჩაკეტა. უკან დასახევი გზა აღარ იყო.</p><p>მატიანემ გამარჯვებას „ძლევაჲ საკვირველი“ უწოდა. დიდგორობას დღესაც 12 აგვისტოს აღნიშნავენ. ველზე მოქანდაკე მერაბ ბერძენიშვილის მემორიალი დგას.</p>'],
 ['kut','16','წლის იყო დავითი, როცა გამეფდა. დიდგორისას უკვე 48-ის იქნებოდა.','<p>დავით IV აღმაშენებელი 1073 წელს დაიბადა. 1089-ში მამამ, გიორგი მეორემ, ტახტი დაუთმო. დავითი დაახლოებით 16 წლის იყო. 1099-ში სელჯუკებს ხარკი აღარ გადაუხადა. გარდაიცვალა 1125 წელს და გელათშია დაკრძალული.</p>'],
 ['burn','1080','სელჯუკებმა ქუთაისი დაწვეს. დავითი მაშინ 7 წლის იყო.','<p>ქართულ ისტორიაში ამ დროს „დიდი თურქობა“ ჰქვია. მემატიანე წერს, რომ ხალხი მთებში გაიქცა და ბევრი სიცივემ და შიმშილმა იმსხვერპლა. 1088 წელს თმოგვის მიწისძვრაც დაემატა.</p><p>ბავშვობაზე წყაროები ცოტას ამბობენ. ვიცით, რომ გიორგი ჭყონდიდელმა გაზარდა. ვარჯიში, წიგნის გაკვეთილი და ღამის გზა მთაში ჩვენ წარმოვიდგინეთ.</p>'],
 ['monk','24','ამდენჯერ წაიკითხა ერთი წიგნი, „სამოციქულო“, ერთ წელიწადში.','<p>ყოველი წაკითხვის მერე ბოლოში ნიშანს სვამდა. მემატიანემ ნიშნები დათვალა. ლაშქრობაში პატარა ბიბლიოთეკა დაჰქონდა, ჯორებით და აქლემებით.</p><p>ქართულს სამი დამწერლობა აქვს: ასომთავრული, ნუსხური და მხედრული. დღეს მხედრულით ვწერთ. თამაშში ასომთავრული ასოებია.</p>'],
 ['ert','3 ცხენი','მოუკლეს მეფეს ერწუხთან, 1104 წელს. ბრძოლა მეოთხეზე დაასრულა.','<p>დავითმა განძის ათაბაგის ჯარი დაამარცხა და კახეთ-ჰერეთი შემოიერთა. მემატიანე წერს, რომ სხვა მეთაურებივით ჯარის უკან არ იდგა.</p><p>მანამდე, 1093 წელს, ლიპარიტ ბაღვაში დააპატიმრა, მერე აპატია, ახალი ღალატის მერე კი ბიზანტიაში გააძევა. 1103-ში რუის-ურბნისის კრება მოიწვია. დააარსა სააჯო კარი, სადაც ჩაგრულს შეეძლო ეჩივლა.</p>'],
 ['pass','56 000','კაცი იდგა დავითის მხარეს, და არა მარტო ქართველები.','<p>ქართველებში იყო მონასპა, მეფის დაახლოებით 5 000 რჩეული მხედარი. ზოგი წყარო სომხებსაც ახსენებს.</p><p>ყივჩაღები სტეპის მხედრები იყვნენ. დავითის ცოლი გურანდუხტი მათი მთავრის, ათრაქას, ქალიშვილი იყო. 1118 წელს დაახლოებით 40 000 ოჯახი ჩამოსახლდა.</p>',bar([['ქართველები','40 000',40],['ყივჩაღები','15 000',15],['ალანები (ოსები)','500',.5],['ფრანკები','100-დან 500-მდე',.4]].map(x=>[...x,1]))],
 ['camp','რამდენი?','მოწინააღმდეგის რიცხვზე წყაროები დღემდე კამათობენ.','<p>ისტორიკოსი მიქაბერიძე დიდ რიცხვებს გადაჭარბებულად მიიჩნევს. წყაროების უმეტესობით, მოწინააღმდეგე მაინც ბევრად მეტი იყო.</p>',bar([['დავითის ჯარი','56 000',56,1],['არაბული წყაროები','30 000',30],['ქართველი ისტორიკოსები','100 000-დან 250 000-მდე',250],['სმბატ სპარაპეტი','400 000',400],['მათე ედესელი, გოტიე','დაახლ. 600 000',600]])],
 ['chaos','200','მხედარმა თავი გადამრბენლად მოაჩვენა. მერე მოულოდნელად დაარტყა.','<p>ამ ხრიკს წყაროები სხვადასხვანაირად ჰყვებიან. ზოგი 200 მხედარს ახსენებს. იბნ ალ-ასირი ყივჩაღთა პატარა რაზმზე წერს. გოტიე კანცლერი კი 200 ფრანკზე, რომლებიც ჯარს წინ მიუძღოდნენ.</p>'],
 ['foe','ილღაზი','ორი წლით ადრე ჯვაროსნები დაამარცხა. დიდგორთან თავში დაიჭრა და გაიქცა.','<p>ნაჯმ ად-დინ ილღაზი მარდინის მმართველი იყო, არტუყიდების გვარიდან. 1119 წელს ანტიოქიის ჯვაროსნები დაამარცხა. კოალიციაში იყვნენ დუბაის იბნ სადაკა და თუღან-არსლანიც.</p><p>სულთანმა მაჰმუდ II-მ ლაშქარი თბილისის, განჯისა და დმანისის ვაჭრების საჩივრის შემდეგ გამოგზავნა.</p>'],
 ['prince','დემეტრე','მეფის შვილი მთის უკან იმალებოდა და გვერდიდან დაარტყა.','<p>რომელი ფრთა ვის ჰქონდა, მარცხენა თუ მარჯვენა, ამაზე წყაროები არ თანხმდება. დემეტრე მოგვიანებით გამეფდა, როგორც დემეტრე პირველი.</p>'],
 ['chase','3 საათი','ეყო ბრძოლის ბედს. დევნა კი დღეობით გაგრძელდა.','<p>დევნა ერთი წყაროთი სამ დღეს გაგრძელდა, მეორით რვას. ქართველების დანაკარგი უცნობია. ძველი ქრონიკები მოწინააღმდეგის 400 000 დაღუპულს ახსენებენ, თურქული წყაროები კი ათიათასობით დაღუპულსა და 4 000 ტყვეს.</p>'],
 ['tbil','1122','დავითმა თბილისი აიღო და დედაქალაქი ქუთაისიდან აქ გადმოიტანა.','<p>არაბული წყაროები წერენ, რომ აღებისას ქალაქი გაძარცვეს. მოგვიანებით დავითმა მუსლიმებსა და ებრაელებს გადასახადი შეუმცირა. დაიწყო საქართველოს ოქროს ხანა.</p>'],
 ['gel','თამაშია!','გუშაგები, საყვირი, დოლი, ქვის სატყორცნი, ორთაბრძოლა ილღაზთან, ვარჯიში და, რა თქმა უნდა, ენდუროს მრბოლელი ჩვენ მოვიგონეთ.','<p>ხმლების სცენები ნამდვილი მემორიალის ფოტოებითაა გაკეთებული. მთავარი თარიღები და რიცხვები წყაროებიდანაა. გმირების სიტყვები, მზვერავი, ტალღები, ნივთები და ქულები გამოგონილია. ნახატები AI-ით შეიქმნა: დროშები, ტანსაცმელი და შენობები მხატვრულია. ფრანკის ასეთი ჩაფხუტი, მაგალითად, უფრო გვიან გაჩნდა.</p><p>დროის ხაზი: „დაახლ.“ და ნიშანი ~ ნიშნავს, რომ ზუსტი წელი უცნობია ან წყაროები კამათობენ.</p><p>საიტი მხოლოდ საერთო რიცხვებს ითვლის: რამდენჯერ ითამაშეს და რამდენი ქულა აქვს კუთხეს. სახელს არ ვინახავთ. შენი ფოტო ტელეფონიდან არსად იგზავნება.</p><p>თამაშის ვერსია: 7.2</p><p>წყაროები: <a href="https://en.wikipedia.org/wiki/Battle_of_Didgori">Wikipedia: Didgori</a>, <a href="https://en.wikipedia.org/wiki/David_IV_of_Georgia">David IV</a>, <a href="https://georgianencyclopedia.ge/ka/form_eng/692">Georgian Encyclopedia</a>, <a href="https://warhistory.org/2018/05/15/battle-of-didgori-1121/">WarHistory</a>, <a href="https://www.thecollector.com/battle-didgori-kingdom-georgia-seljuks/">TheCollector</a>, <a href="https://en.wikipedia.org/wiki/Great_Turkish_Invasion">1080</a>, <a href="https://mematiane.ge/product-details.php?id=4678&amp;lang=ge">ერწუხი 1104</a>, <a href="https://dspace.uni.lodz.pl/bitstream/handle/11089/42632/15-23_Narimanishvili.pdf">Narimanishvili: Ilghazi</a>, <a href="https://en.wikipedia.org/wiki/Siege_of_Tbilisi_(1122)">Tbilisi 1122</a>, <a href="https://whc.unesco.org/en/list/710/">UNESCO: Gelati</a></p>']];
// Donation link: put the address between the quotes and the button starts to work. While it is empty, the page says „მალე“.
const DONATE='';
const credit=()=>`<div class="by"><a href="https://ramstart.com/" target="_blank" rel="noopener"><small>თამაში შექმნა</small><b>RAMSTART</b><i>ramstart.com</i></a>${DONATE?`<a class="don" href="${DONATE}" target="_blank" rel="noopener">მხარი დაუჭირე თამაშს</a>`:'<span class="don off">მხარი დაუჭირე თამაშს<small>მალე</small></span>'}</div>`;
function hist(back){show(`<div id="hist"><div class="deck" tabindex="0">${HI.map((h,i)=>`<section class="slide"><div class="im${h[4]?' low':''}" style="background-image:url(art/${h[0]}.webp?v=16);background-position:${FX[h[0]][0]*100}% ${h[0]==='foe'?62:40}%"></div><div class="in"><span class="big">${h[1]}</span><p>${h[2]}</p>${h[4]||''}<details><summary>მეტი</summary>${h[3]}</details>${i===HI.length-1?credit():''}</div></section>`).join('')}</div><nav><button id="pv">წინა</button><b id="no">1 / ${HI.length}</b><button id="nxt">შემდეგი</button></nav></div>`);
  const d=ov.querySelector('.deck'),at=()=>Math.round(d.scrollLeft/d.clientWidth),go=i=>(snd('page',.9),i<0||i>=HI.length)?back():d.scrollTo({left:i*d.clientWidth,behavior:calm?'auto':'smooth'}),lab=()=>{const i=at();$('no').textContent=`${i+1} / ${HI.length}`;$('pv').textContent=L(i?'წინა':'დახურვა');$('nxt').textContent=L(i===HI.length-1?'დახურვა':'შემდეგი')};d.querySelectorAll('.big').forEach(e=>fit(e,86));d.onscroll=lab;lab();$('pv').onclick=()=>go(at()-1);$('nxt').onclick=()=>go(at()+1);d.focus({preventScroll:true});ov.onkeydown=e=>{if(!$('hist'))return;if(e.key==='ArrowRight')go(at()+1);if(e.key==='ArrowLeft')go(at()-1);if(e.key==='Escape')back();if(e.key.startsWith('Arrow'))e.preventDefault()}}

/* ================= loop ================= */
function size(){const r=app.getBoundingClientRect(),q=Math.min(devicePixelRatio||1,[2,1.25,1][LQ]),o=H;if(r.width<10)return;sc=r.width/W;H=r.height/sc;cv.width=r.width*q;cv.height=r.height*q;ground=null;fitT();if(Z&&Math.abs(o-H)>1){const k=H/o;for(const L of[Z.E,Z.D,Z.K,Z.A,Z.S,Z.B])for(const e of L)e.y*=k;Z.P.y*=k;Z.P.ty*=k}if(G.act==='sneak'&&G.band&&Math.abs(o-H)>1){const k=H/o;[G.band,...G.pat,...G.bush].forEach(q=>q.y*=k)}}
const ro=new ResizeObserver(size);ro.observe(app);
const LIVE=new Set(['flee','raid','ertsu','two','deme','read']);
function step(d){G.clock+=d;G.scr=0;spring('cx','cvx',d);spring('cy','cvy',d);spring('zm','zv',d,150,17);G.pt=(G.pt||0)+d;if(G.stop>0){G.stop-=d;d*=.15}if(G.run){G.t+=d;const w=G.wait;if(w&&(w.t-=d)<=0){G.wait=null;w.f()}else if(!w||Z&&Z.over&&SHOOT.has(G.act)||LIVE.has(G.act))ACT[G.act].up(d)}
  G.parts=G.parts.filter(p=>fall(p,d));G.fx=G.fx.filter(f=>{f.x+=(f.vx-(f.wd?G.scr*f.wd:0))*d;f.y+=f.vy*d;return(f.t+=d)<f.l});G.mud=G.mud.filter(m=>{m.t+=d;return(m.l-=d)>0});if(G.show&&(G.show.t+=d)>9)G.show=null;engine(G.eng||0,G.engf||90);G.eng=0;if(G.toast&&(G.toast.l-=d)<0)G.toast=null;if(G.talk&&(G.talk.l-=d)<0)G.talk=null;if(G.scene==='story'){if(A)actUp(d);G.tv=(G.tv||H*.5)+((G.ty||H*.5)-(G.tv||H*.5))*Math.min(1,d*6)}G.punch=Math.max(0,(G.punch||0)-d*2.2);G.shake=Math.max(0,G.shake-d);G.flash=Math.max(0,G.flash-d)}
function draw(){const k=cv.width/W,s=calm?0:Math.min(G.shake,.5)*15,T=G.clock,ox=s*.5*(Math.sin(T*71)+Math.sin(T*43+1.3))+(G.cx||0),oy=s*.5*(Math.sin(T*83+2)+Math.sin(T*37))+(G.cy||0);PL=0;c.setTransform(k,0,0,k,0,0);const cam=()=>{const z=1+Math.max(0,G.zm||0,Math.abs(ox)/200,Math.abs(oy)/(H*.45));c.setTransform(k*z,0,0,k*z,((1-z)*200+ox)*k,((1-z)*H*.55+oy)*k)};const n=G.scene;
  if(n==='home')still('cover',H,G.clock);else if(n==='foe')still('foe',H,G.clock);else if(n==='win'||n==='lose'||n==='moto'||n==='dusk')still(n,H*.62,G.clock);
  else if(n==='story'){const h=H*.68,y=cl(G.tv||H*.5,H*.3,h);cam();still(G.pic,h,G.pt);if(A){c.save();c.beginPath();c.rect(0,0,W,h);c.clip();drawAct(h);c.restore()}if(G.show){c.save();c.beginPath();c.rect(0,0,W,h);c.clip();drawShow(h);c.restore()}c.fillStyle=grad(y-60,y+70,'#0d080700','#0d0807');c.fillRect(-9,y-60,W+18,132);c.fillStyle='#0d0807';c.fillRect(-9,y+70,W+18,H);drawFx();drawParts();drawMud()}
  else{cam();ACT[G.act].draw();SH=null;EM.length=LS.length=0;drawParts(PL?1:undefined);drawMud();drawToast();drawTalk()}
  if(n==='win'||n==='lose'||n==='moto'||n==='dusk'){c.fillStyle=grad(H*.35,H*.62,'#0d080700','#0d0807');c.fillRect(0,H*.35,W,H*.27+2);drawFx();drawParts();drawMud()}
  if(n==='home'){c.fillStyle=grad(H*.66,H,'#0d080700','#0d0807e0');c.fillRect(0,H*.66,W,H*.34)}
  if(G.flash>0){c.setTransform(k,0,0,k,0,0);const q=c.createRadialGradient(200,H/2,H*.2,200,H/2,H*.62);q.addColorStop(0,'#ff200000');q.addColorStop(1,`rgba(255,40,10,${G.flash*2})`);c.fillStyle=q;c.fillRect(0,0,W,H)}}
// on a slow phone the picture gets simpler by itself
// the places have their own sound: wind, night, horses, battle, music
const HEAR={burn:{night:[.5],battle:[.35],calm:[.3]},cave:{wind:[1],calm:[.4]},yard:{calm:[.8]},cas:{night:[1],war:[.25]},vil:{calm:[.8]},eq:{wind:[.7],calm:[.3]},ert:{war:[.5],cavalry:[.35]},swords:{wind:[.9],calm:[.3]},dusk:{wind:[.9],calm:[.35]},trib:{wind:[.35],calm:[.5]},pass:{wind:[1],cavalry:[.25],calm:[.3]},camp:{night:[1],calm:[.25]},council:{night:[1],calm:[.35]},march:{night:[.9],cavalry:[.22],calm:[.25]},riders:{cavalry:[.55],wind:[.4],war:[.3]},chaos:{battle:[.9],war:[.45]},prince:{cavalry:[.3],battle:[.35],war:[.4]},chase:{cavalry:[.7],battle:[.4],war:[.5]},tbil:{wind:[.9],calm:[.4]},monk:{night:[.35],calm:[.6]},gel:{calm:[.8]}},ENTER={swords:['crow',.4],riders:['whinny',.5],chaos:['charge',.6],chase:['charge',.7],monk:['fire',.7],camp:['whinny',.25]};
let seenP='';function ambience(){const s=G.scene,a=G.act,run=G.run,w={};
  if(s==='story'){if(seenP!==G.pic&&SND.war){seenP=G.pic;const e=ENTER[G.pic];if(e)snd(e[0],e[1],{gap:2})}Object.assign(w,HEAR[G.pic]||{calm:[.6]});if(A&&A.q.fx==='hoof')w.gallop=[.9*(A.done?cl(1-(A.f||0)/6,.1,1):A.p)]}
  else if(s==='play'){seenP='';const k=run?1:.3;
    if(a==='gather'){w.war=[.5*k];if(run){w.cavalry=[.3];w.wind=[.2]}}
    else if(a==='sneak'){w.calm=[.35*k];w.night=[k]}
    else if(a==='drum'){w.wind=[.25*k];if(run)w.cavalry=[.18]}
    else if(a==='siege'){w.wind=[.7*k];w.war=[.32*k];if(run)w.battle=[.2]}
    else if(a==='build'){w.calm=[.75*k];w.wind=[.15*k]}
    else if(a==='flee'||a==='raid'){w.night=[.8*k];w.calm=[.3*k];if(run)w.war=[.35];if(a==='raid'&&run&&G.ra?.st==='run')w.gallop=[.6]}
    else if(a==='read'){w.calm=[.7*k];w.night=[.4*k]}
    else if(a==='train'){w.calm=[.7*k];if(run&&G.tn?.k===2&&!(G.tn.z>4))w.gallop=[.6]}
    else if(a==='two'&&!G.tw?.ph){w.wind=[.6*k];w.calm=[.5*k];if(run&&G.tw?.mv>.3)w.cavalry=[.35]}
    else if(a==='enduro'){w.war=[.5*k,1.05];if(run)w.wind=[.3]}
    else{w.war=[.72*k,a==='duel'?1.07:a==='boss'?1.03:a==='endless'&&Z?1+Math.min(.12,.012*(Z.wave||0)):1];if(run){w.battle=[a==='duel'?.35:.55];if(a!=='duel'&&a!=='camp')w.gallop=[.5];if(a==='camp')w.night=[.35];if(Z&&Z.C.length>5)w.cavalry=[.8]}}}
  else{seenP='';w.calm=[s==='lose'||s==='moto'?.3:.6]}
  if(MO[0]>.01&&(run||s==='story'))w.moto=MO;return w}
let last=0;function loop(n){const d=Math.min(.04,(n-last)/1000||0);if(G.run&&LQ<2){lag+=(Math.min(60,n-last||0)-lag)*.03;if(lag>27){LQ++;lag=14;size()}}last=n;if(!window.didgori.hold)step(d);draw();if(ac)bed(ambience());requestAnimationFrame(loop)}
window.didgori={ST,CHS,chaps,goCh,chEnd,judge,get PK(){return PK},set PK(v){PK=v},get CB(){return CB},total,save,where,G,SV,next,lose,step,draw,play,home,STEPS,blow,get A(){return A},finish,award,medals,newCard,SND,LP,snd,ambience,get ac(){return ac},setLang,L,ACT,get Z(){return Z},get H(){return H},top,timeline,dayEv,dayN,regions,who,me,photo,RG,DL,PH,get TL(){return TL},get CG(){return CG},set CG(v){CG=v},chPage,setTB,begin,army,flush,get shot(){return shotF},mini,needDays};
for(const t of['pointerdown','touchend','click','keydown'])addEventListener(t,()=>{if(!ac||ac.state==='suspended')wake()},{passive:true,capture:true});
const start=s=>{setTimeout(getSnd,1500);setLang(lang);size();home();pic('cover');const rest=()=>{if(rest.d)return;rest.d=1;['sprites','sprites2','pano','grass','sprites3','fieldA','sprites4'].forEach(pic);setTimeout(()=>['swords',...Object.keys(FX)].forEach(pic),1200);setTimeout(()=>needDays().catch(()=>{}),2500)};IM.cover.addEventListener('load',rest);setTimeout(rest,2500);document.fonts?.load('900 20px Krt','Ო0');if(s&&s.i>0&&STEPS[s.i]){Object.assign(G,s);STEPS[s.i]()}requestAnimationFrame(loop);arrive()};
const hot=window.claude?.hot;hot?.snapshot?.(()=>G.scene==='home'?{}:({i:G.i,lv:G.lv,score:G.score,quiz:G.quiz,bon:G.bon,hits:G.hits,pow:G.pow,help:G.help}));
hot?.ready?hot.ready(start):start(hot?.data);
}
