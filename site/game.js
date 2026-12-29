'use strict';
{
/* ================= basics ================= */
const $=i=>document.getElementById(i),cv=$('cv'),c=cv.getContext('2d'),app=$('app'),ov=$('ov'),hud=$('hud'),hornB=$('horn');
const VERSION='3.2'; // 2026-12-29: recorded sounds and music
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
const LOOPS={gallop:3.68,cavalry:6,battle:12,wind:11,night:10,moto:2,war:14.72,calm:24},MANY={bow:3,clang:3,swing:2,hit:3,mud:2},FILES='bow1 bow2 bow3 clang1 clang2 clang3 swing1 swing2 hit1 hit2 hit3 mud1 mud2 volley land hurt block boom horn drum charge whinny sheath fire gate page chest crow heart train fw skid crash can applause good win'.split(' ').concat(Object.keys(LOOPS)),RAW={},SND={};
const b64=t=>{const b=atob(t),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer};
// on the website every sound is its own file; where files can't be read, SNDLIB names one script that holds them all
function getSnd(){if(RAW.drum)return;const lib=window.SNDLIB&&new Promise(r=>{const e=document.createElement('script');e.src=window.SNDLIB;e.onload=()=>r(window.SNDB||{});e.onerror=()=>r({});document.head.append(e)});for(const n of FILES)RAW[n]=lib?lib.then(o=>o[n]&&b64(o[n])):fetch('snd/'+n+'.mp3?v=6').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)}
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
const IM={};const pic=n=>{if(!IM[n]){const i=IM[n]=new Image();i.onload=()=>{ground=null};i.src='art/'+n+'.webp?v=6'}return IM[n].naturalWidth?IM[n]:null};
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
function spr(n,x,y,s=1,dir=1,o={}){const hero=n==='hero';if(hero)n='h'+((o.t||0)*11%4|0);const q=SP[n],m=pic(q[4]);if(!m)return;const k=q[5]*s,w=q[2]*k,h=q[3]*k,foot=FOOT.has(n),t=(o.t||0)*(foot?9:12),b=o.move?Math.abs(Math.sin(t*.5))*(foot?1.5:3.5)*s:0;
  if(!o.flat){c.fillStyle='#0005';c.beginPath();c.ellipse(x,y,w*.38,4*s,0,0,7);c.fill()}
  c.save();c.translate(x,y+1-b-(o.z||0));if(o.rot)c.rotate(o.rot);c.scale(n==='scout'?-dir:dir,1);if(o.move&&!hero)c.rotate(Math.sin(t*.5)*.035);if(o.a!=null)c.globalAlpha*=o.a;
  const g=o.move&&!hero&&!STIFF.has(n)?gait(n):null,put=()=>g?c.drawImage(g[((t/Math.PI/2*6|0)%6+6)%6],-w/2-PAD*k,-h,w+PAD*2*k,h):c.drawImage(m,q[0],q[1],q[2],q[3],-w/2,-h,w,h);put();
  if(o.fl){c.globalCompositeOperation='lighter';c.globalAlpha*=o.soft?.35:.8;put();if(!o.soft)put()}c.restore()}
function cover(m,x,y,w,h,fx=.5,fy=.5,z=1){const k=Math.max(w/m.naturalWidth,h/m.naturalHeight)*z,sw=w/k,sh=h/k;c.drawImage(m,(m.naturalWidth-sw)*fx,(m.naturalHeight-sh)*fy,sw,sh,x,y,w,h)}
const grad=(y0,y1,...s)=>{const q=c.createLinearGradient(0,y0,0,y1);s.forEach((k,i)=>q.addColorStop(i/(s.length-1),k));return q};

/* moving air over a picture: s snow, r rain, e embers, d dust */
function air(a,h,t){for(let i=0;i<40;i++){const q=i*97.3%1000/1000,z=i*53.7%1000/1000;
  if(a==='s'){c.fillStyle='#ffffffc0';c.fillRect((q*W+Math.sin(t+i)*12+W)%W,(z*h+t*(22+q*26))%h,2.4,2.4)}
  if(a==='r'){c.fillStyle='#cfdde270';const y=(z*h+t*(420+q*160))%h;c.fillRect((q*W-y*.12+W)%W,y,1.4,13)}
  if(a==='e'&&i<26){const u=(z+t*(.07+q*.08))%1;c.globalAlpha=1-u;c.fillStyle=i%3?'#ffb14a':'#ff7a2c';c.fillRect((q*W+Math.sin(t*1.5+i)*14+W)%W,h*(1-u*.85),2.6,2.6);c.globalAlpha=1}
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
function puff(x,y,n,col='#e9d9a6',v=70){for(let i=0;i<n&&G.parts.length<260;i++)G.parts.push({x,y,vx:rand(-v,v),vy:rand(-v*.8,v*.25),l:rand(.3,.7),r:rand(2,5),col})}
/* soft pictures, rings, blasts, sword cuts, mud on the glass */
const SOFT={};function soft(col){if(!SOFT[col]){const k=SOFT[col]=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d'),q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,col);q.addColorStop(.45,col+'99');q.addColorStop(1,col+'00');g.fillStyle=q;g.fillRect(0,0,64,64)}return SOFT[col]}
function fx(k,x,y,o={}){if(G.fx.length<(LQ?55:150))G.fx.push({k,x,y,t:0,l:.5,vx:0,vy:0,r:30,col:'#ffd76a',...o})}
const dust=(x,y,r=13,col='#cdb98a')=>fx('soft',x+rand(-5,5),y-rand(0,5),{col,r:r*rand(.7,1.2),l:rand(.4,.75),vx:rand(-50,-14),vy:rand(-22,-5),a:.42,g:1.3});
const ring=(x,y,r,col='#ffd76a',l=.45,w=7)=>fx('ring',x,y,{r,col,l,w});
function boom(x,y,r=64){fx('flash',x,y,{r:r*1.5,l:.26,col:'#ffb14a'});ring(x,y,r,'#ffcf7a',.34,9);for(let i=0;i<5;i++)fx('soft',x+rand(-18,18),y+rand(-14,8),{col:i%2?'#3a2a20':'#6b5240',r:rand(16,28),l:rand(.55,.95),vx:rand(-26,26),vy:rand(-70,-24),a:.6,g:1.5});puff(x,y,12,'#ffb14a',210);puff(x,y,6,'#fff0b0',150);blast();G.shake=Math.max(G.shake,.2)}
function drawFx(){for(const f of G.fx){const u=f.t/f.l,v=1-u;
  if(f.k==='soft'){const r=f.r*(1+u*f.g);c.globalAlpha=f.a*v;c.drawImage(soft(f.col),f.x-r,f.y-r,r*2,r*2)}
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
function mudTrail(x,y,d,s=1){if(Math.random()<.75)G.parts.push({x:x-d*22*s,y:y-3*s,vx:-d*rand(30,150),vy:rand(-130,-30)*s,l:rand(.3,.6),r:rand(3,6)*s,col:pickOne(['#4a2f1a','#6b4527','#2c1a0e']),gr:420});if(Math.random()<.4)dust(x-d*20*s,y,11*s,'#8a6a44')}
function drawParts(){for(const p of G.parts){c.globalAlpha=cl(p.l*2,0,1);if(p.txt){c.font=`900 ${p.s}px Krt,serif`;c.textAlign='center';c.lineWidth=5;c.lineJoin='round';c.strokeStyle='#0d0807';c.strokeText(p.txt,p.x,p.y);c.fillStyle=p.col;c.fillText(p.txt,p.x,p.y)}else{c.fillStyle=p.col;c.fillRect(p.x-p.r/2,p.y-p.r/2,p.r,p.r)}}c.globalAlpha=1}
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
function pause(){if(G.scene!=='play'||!G.run)return;G.run=false;show(`<div class="sheet"><h2>პაუზა</h2><button class="go" id="a">გაგრძელება</button><button class="txt" id="b">მთავარი გვერდი</button></div>`);$('a').onclick=()=>{clear();G.run=true};$('b').onclick=home}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();ac?.suspend?.().catch(()=>{})}else if(ac)ac.resume().catch(()=>{})});
const show=h=>{ov.hidden=false;ov.innerHTML=h;tr(ov)},clear=()=>{ov.hidden=true;ov.innerHTML=''};

/* ================= story ================= */
// b: the big word. d: beats. t: text, p: another picture, c + a: two answers (the first is what history says) and the replies,
// do: something the player does with a finger (hold, tap, swipe, rub, spots), l: what to do, fx: what the picture does, ok: text after it
const TALE={
 pro:[{p:'swords',b:'დიდგორი',s:'დღეს',d:[
    {t:'დილის ნისლში რაღაც ჩანს...',do:'rub',fx:'mist',l:'ნისლი გაფანტე',ok:'უზარმაზარი ხმლები! ვინ დატოვა ისინი აქ?'},
    {t:'პასუხი წარსულშია. დრო უკან ბრუნდება...',rew:1089,show:'vortex'}]},
  {p:'crown',b:'16',s:'საქართველო, 1089',d:[
    {t:'წლის ხარ. მამა, გიორგი მეორე, ტახტს გითმობს.'},
    {t:'ტაძარში სიჩუმეა. გვირგვინი მძიმეა.',do:'hold',s:1.3,fx:'crown',l:'დაიდგი გვირგვინი',ok:'ახლა შენ მეფე ხარ.'},
    {p:'kut',t:'მაგრამ ბევრი სოფელი ცარიელია. სელჯუკები ყოველ წელს ბრუნდებიან.'}]},
  {p:'trib',b:'ხარკი',s:'1099',d:[
    {t:'ათი წელი ძალას აგროვებდი. დღეს ისინი ისევ ოქროს ითხოვენ.'},
    {t:'ეზოში ყველა გაჩუმდა. შენს პასუხს ელოდებიან.',c:['არ მივცემ','მივცემ'],a:['სწორედ ასე ქნა დავითმა!','სინამდვილეში დავითმა უარი თქვა.']},
    {t:'ზანდუკი ცარიელი დარჩება.',do:'swipe',dir:'down',fx:'lid',l:'დახურე ზანდუკი',ok:'ხარკი აღარ იქნება. ამას ომი მოჰყვება.'}]},
  {p:'pass',b:'40 000',s:'დარიალი, 1118',d:[
    {t:'ჯარი გჭირდება. მთებს იქით ყივჩაღები არიან, შენი ცოლის ხალხი.',do:'rub',fx:'snow',l:'თოვლი თითით გაწმინდე',ok:'40 000 ოჯახი გადმოდის! თითო ოჯახი თითო მეომარს გაძლევს.'}]},
  {p:'camp',b:'1121',s:'ზაფხული',d:[
    {t:'სულთანმა ლაშქარი გამოგზავნა. სათავეში ილღაზია, ვინც ჯვაროსნები დაამარცხა.'},
    {t:'საღამოს მათ ბანაკს უთვალთვალებ.',do:'spots',l:'იპოვე 5 ცეცხლი',at:[[122,290],[312,328],[302,252],[400,268],[496,314]],ok:'ხუთი კი არა, ცეცხლებს ბოლო არ უჩანს...'}]}],
 eve:[{p:'council',b:'საბჭო',s:'1121 წლის აგვისტო',d:[
    {t:'ცეცხლთან ყველა შეიკრიბა: შენი ვაჟი, ყივჩაღები, ფრანკები.'},
    {t:'„მეფეო, სად დავხვდეთ?“',c:['ტყიან მთებში','ღია ველზე'],a:['სწორია! ვიწროში დიდი ჯარი ვერ იშლება.','დავითმა ტყიანი მთები აირჩია: ვიწროში დიდი ჯარი ვერ იშლება.']}]},
  {p:'march',b:'ჩუმად',s:'ნიჩბისის ხეობა, 11 აგვისტო',d:[
    {t:'უკან გზა ტოტებით ჩაკეტე. ახლა ან გაიმარჯვებ, ან აქ დარჩები.'},
    {t:'ჩუ! მტრის მზვერავი ახლოსაა.',do:'hold',s:2.6,fx:'breath',l:'სუნთქვა შეიკავე',ok:'გაიარა. ვერავინ დაგინახა.'}]},
  {p:'riders',b:'200',s:'12 აგვისტო, დილა',d:[
    {t:'მხედარი შენი ბანაკიდან გარბის. მტერს ასე ეგონება.',do:'swipe',dir:'up',fx:'flag',l:'ასწიე თეთრი დროშა',ok:'მტერი მათ უშვებს. ხრიკი დაიწყო!'}]}],
 mid:[{p:'chaos',b:'ქაოსი',d:[
    {t:'მათი მეთაურები დაჭრილები არიან. ბრძანებას აღარავინ იძლევა.'},
    {t:'შენი ლაშქარი ნიშანს ელოდება.',do:'tap',n:8,fx:'drum',l:'დაჰკარი დოლს',ok:'მიწა შეირყა. მთელი ლაშქარი დაიძრა!'}]}],
 prince:[{p:'prince',b:'დემეტრე',d:[
    {t:'შენი ვაჟი მთის უკან იმალება. ხმაური ესმის, მაგრამ ჯერ ვერ მოდის.'},
    {t:'როდის მისცემ ნიშანს?',c:['როცა ღრმად შემოვლენ','ახლავე'],a:['სწორია! მაშინ გვერდიდან დარტყმა უფრო ძლიერია.','მოიცადე. როცა ღრმად შემოვლენ, დარტყმა უფრო ძლიერია.']}]}],
 epi:[{p:'chase',b:'3 საათი',d:[
    {t:'მეტი არ დასჭირდა. ილღაზი თავში დაჭრილი გარბის.'},
    {t:'მზე ჩადის. ხელი დაგეღალა.',do:'swipe',dir:'down',fx:'sword',l:'ხმალი ჩააგე',ok:'დიდგორის ველი შენია.'}]},
  {p:'tbil',b:'1122',s:'თებერვალი',d:[
    {t:'თოვს. თბილისის კარიბჭესთან დგახარ.',do:'tap',n:7,fx:'gate',l:'შეაღე კარიბჭე',ok:'ქალაქი აღებულია! ახლა დედაქალაქი აქ იქნება.'},
    {t:'მოგვიანებით მუსლიმებსა და ებრაელებს გადასახადი შეუმცირე.'}]},
  {p:'monk',b:'მატიანე',d:[
    {t:'მემატიანე ფიქრობს: „რკინის ცხენზეც დავწერო?“ არა, მაინც არავინ დაიჯერებს.'},
    {t:'სანთელი ინთება. მემატიანე შენს დღეს იწერს.',do:'rub',fx:'ink',l:'გადაუსვი თითი და წაიკითხე',ok:'„ძლევაჲ საკვირველი“. ანუ საოცარი გამარჯვება.'},
    {p:'gel',t:'დავითი 1125 წელს გარდაიცვალა. გელათში განისვენებს.'}]},
  {p:'dusk',b:'დღეს',s:'დიდგორის ველი',d:[
    {t:'ახლა იცი, რატომ დგას აქ ეს ხმლები.'},
    {t:'ქარი ჩადგა. ველზე სიჩუმეა.',do:'hold',s:2.2,fx:'hoof',l:'მოუსმინე ველს',ok:'თითქოს ისევ ისმის ცხენების ხმა...'},
    {t:'მოიცა... ეს რა ხმაა?',show:'moto'},
    {t:'ენდუროს მრბოლელიც სახლში დაბრუნდა!'}]}]};
function fit(e,max){e.style.fontSize=max+'px';const w=e.scrollWidth,b=e.parentElement.clientWidth-parseFloat(getComputedStyle(e.parentElement).paddingLeft)*2;if(w>b)e.style.fontSize=max*b/w+'px'}
const ICON={hold:'<path d="M12 3a5 5 0 0 1 5 5v5M7 13V8a5 5 0 0 1 5-5M12 8v13M7 17l2 4M17 17l-2 4"/>',tap:'<path d="M12 2v6M4 5l4 5M20 5l-4 5M6 14h12v6H6z"/>',up:'<path d="M12 21V4M5 11l7-7 7 7"/>',down:'<path d="M12 3v17M5 13l7 7 7-7"/>',rub:'<path d="M3 8c4-6 6 6 9 0s6 6 9 0M3 17c4-6 6 6 9 0s6 6 9 0"/>'};
let A=null; // the action the player is doing right now
function story(k){const P=TALE[k];let i=0,b=0,ready=false,armed=false,tm=0;hud.hidden=hornB.hidden=true;G.run=false;G.parts=[];G.talk=G.toast=null;
  const line=t=>{const e=$('ln');e.innerHTML=L(t).split(' ').map((w,n)=>`<span style="animation-delay:${n*45}ms">${w}</span>`).join(' ');place()},
   place=()=>{const e=ov.querySelector('.big');if(e)G.ty=(e.getBoundingClientRect().top-app.getBoundingClientRect().top)/sc},
   open=()=>{const p=P[i];b=0;G.ty=G.tv=H*.55;show(`<div id="story"><div id="seg">${P.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</div><button id="skip">გამოტოვება</button><span class="big">${p.b}</span><p id="ln" aria-live="polite"></p><div id="act"></div><small id="nx">${p.s||''}<b>შეეხე ეკრანს</b></small></div>`);G.scene='story';G.pic=p.p;G.pt=0;fit(ov.querySelector('.big'),innerHeight<620?64:92);
     const s=$('story');s.onclick=()=>{if(ready&&armed)go()};$('skip').onclick=e=>{e.stopPropagation();quit();next()};s.onpointerdown=e=>{armed=ready;wake();press(e)};s.onpointermove=move;s.onpointerup=s.onpointercancel=()=>{if(A)A.on=false};s.onkeydown=e=>{if(A&&!A.done&&(e.key==='Enter'||e.key===' ')&&e.target.id!=='skip'){e.preventDefault();if(A.type==='hold')A.on=true;else if(!e.repeat)A.type==='tap'?hit():finish()}else if(e.key==='Enter'||e.key===' ')armed=ready};s.onkeyup=()=>{if(A)A.on=false};beat()},
   set=()=>{ready=false;clearTimeout(tm);tm=setTimeout(()=>{ready=true;const n=$('nx');if(n)n.classList.add('on')},380)},
   quit=()=>{clearTimeout(tm);A=null;G.show=null},
   beat=()=>{const p=P[i],q=p.d[b],z=$('act');A=null;ready=false;clearTimeout(tm);$('nx').classList.remove('on');z.innerHTML='';ov.querySelector('.big').classList.toggle('sm',!!(q.do||q.c||b));if(q.p&&q.p!==G.pic){G.pic=q.p;G.pt=0;G.flash=0;G.punch=.6}
     if(q.c){const o=[0,1].sort(()=>Math.random()-.5);z.className='two';z.innerHTML=o.map(j=>`<button class="opt" data-j="${j}">${q.c[j]}</button>`).join('');tr(z);z.querySelectorAll('.opt').forEach(x=>x.onclick=e=>{e.stopPropagation();const ok=x.dataset.j==='0';if(ok){G.bon++;good()}else drum();G.punch=1;z.innerHTML='';line(q.a[ok?0:1]);set()})}
     else if(q.do){z.className='orb';z.innerHTML=`<button aria-label="${q.l}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[q.do==='swipe'?q.dir:q.do]||''}</svg><b></b></button><strong>${q.l}</strong>`;tr(z);A={type:q.do,q,n:q.n||1,k:0,p:0,v:0,on:false,t:0,got:new Set(),w:[],end:()=>{z.innerHTML='';z.className='';if(q.ok)line(q.ok);good();set()}};z.firstChild.className=q.do+' '+(q.dir||'');tm=setTimeout(()=>{if(A&&!A.done&&$('nx')){$('nx').classList.add('on','help');$('nx').querySelector('b').onclick=e=>{e.stopPropagation();finish()}}},11000)}
     else{z.className='';set()}
     line(q.t);G.show=q.show?{k:q.show,t:0}:null;if(q.rew)back(q.rew)},
   back=y=>{ready=false;clearTimeout(tm);const e=ov.querySelector('.big'),a=new Date().getFullYear(),t0=performance.now(),T=calm?1:2100;let o=a;e.classList.remove('sm');if($('nx').firstChild.nodeType===3)$('nx').firstChild.data=' ';const f=()=>{if(!e.isConnected)return;const u=cl((performance.now()-t0)/T,0,1),v=Math.round(a-(a-y)*(u<.5?2*u*u:1-2*(1-u)*(1-u)));e.textContent=v;fit(e,innerHeight<620?64:92);G.punch=u<1?.5+u*.8:1;if(Math.floor(o/45)!==Math.floor(v/45))tone(300+u*500,.05,'square',.025);o=v;place();if(u<1)requestAnimationFrame(f);else{G.flash=.1;G.shake=.3;drum(.6);set()}};requestAnimationFrame(f)},
   go=()=>{ready=false;drum(.2);$('nx').classList.remove('help');if(++b<P[i].d.length)return beat();if(++i<P.length)return open();quit();next()};
  open()}
const finish=()=>{if(!A||A.done)return;A.done=1;A.p=1;A.k=A.n;G.punch=1;const f=A.q.fx;
  if(f==='lid'){G.shake=.4;if(!snd('chest',.9)){thud();drum(.5)}puff(200,H*.5,30,'#c9b78e',150)}if(f==='sword'&&!snd('sheath',.8)){hiss(.35,.14,3200,2);tone(700,.3,'triangle',.05,250)}if(f==='flag')swoosh();if(f==='crown'){horn();G.flash=0;for(let i=0;i<40;i++)puff(200+rand(-60,60),H*.26,1,'#ffd76a',150)}if(f==='drum'){horn();cheer(.9);G.shake=.5}if(f==='gate'){G.shake=.4;horn();if(!snd('gate',1))thud()}A.end()};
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
addEventListener('keydown',e=>{keys[e.key]=1;if(e.key==='Escape')return pause();if(ov.querySelector('#hist'))return;if(!G.run){if((e.key==='Enter'||e.key===' ')&&document.activeElement===document.body){const b=$('story')||$('splash');if(b){e.preventDefault();b.click()}}return}if(e.key.startsWith('Arrow'))e.preventDefault();if(e.key===' '&&!e.repeat){e.preventDefault();ACT[G.act].space?.()}});
addEventListener('keyup',e=>{keys[e.key]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0;ptr.on=false});
const axis=()=>[(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0)];

/* ================= acts ================= */
const ACT={};
function field(tint){const m=pic('fieldA');c.fillStyle='#7d7431';c.fillRect(0,0,W,H);if(m)cover(m,0,0,W,H);if(tint){c.globalCompositeOperation='multiply';c.fillStyle=tint;c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over'}}
function glow(x,y,r,col){const q=c.createRadialGradient(x,y,2,x,y,r);q.addColorStop(0,col);q.addColorStop(1,col.slice(0,7)+'00');c.globalCompositeOperation='lighter';c.fillStyle=q;c.fillRect(x-r,y-r,r*2,r*2);c.globalCompositeOperation='source-over'}

/* --- I: gather the army --- */
const TR=[{n:'ქართველი',v:5000,s:'gc'},{n:'ყივჩაღი',v:5000,s:'kip'},{n:'ალანი',v:500,s:'alan'},{n:'ფრანკი',v:200,s:'frank'}];
const LINES={camp:[[2.6,'rid','მათი მეთაურები აქ არიან!'],[13,'rid','ბანაკი აირია! არ გაჩერდე!']],ride:[[3.4,'mon','მეფეო, შენს უკან ვართ!'],[16.4,'kip','ისრები არ დაზოგოთ!'],[29.6,'dem','მამა, ჯერ ვიცდი...'],[36.2,'moto','უკაცრავად, თბილისი საით არის?'],[39.6,'dav','პირდაპირ! მერე მარჯვნივ!'],[45,'dav','წინ! უკან გზა არ არის!'],[60,'mon','ხაზი იშლება!']],boss:[[2.4,'ilg','აქამდე როგორ მოხვედი?']]};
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
 draw(){field('#ffe9c8');for(let i=0;i<3;i++){const x=((i*260+G.clock*16)%(W+420))-210;c.globalAlpha=.2;c.drawImage(soft('#1a2410'),x-150,H*(.24+i*.2)-60,300,120)}c.globalAlpha=1;c.fillStyle=grad(H*.74,H,'#0d080700','#0d0807e6','#0d0807f5');c.fillRect(0,H*.74,W,H*.26);
  G.got.forEach((k,i)=>{if(!G.fly.some(f=>f.i===i))spr(TR[k].s,...slot(i),.86,1,{flat:1,t:G.clock+i,move:1})});
  const L=G.run4.map(a=>[a.f*H,()=>{glow(a.x,a.f*H-18,46,'#ffd76a55');for(const [x,y] of[[-22,-9],[20,-7],[0,7]])spr(TR[a.k].s,a.x+x*1.15,a.f*H+y,1.18,a.d,{t:G.t+x,move:1})}]),m=G.moto;if(m)L.push([m.f*H+1,()=>rider(m.x,m.f*H,m.k===2?(m.z>3?2:0):m.k,1.62,m.d,m.z)]);L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());drawFx();
  for(const f of G.fly){const u=f.t*f.t*(3-2*f.t),[x,y]=slot(f.i);spr(TR[G.got[f.i]].s,f.x+(x-f.x)*u,f.y+(y-f.y)*u-Math.sin(u*Math.PI)*46,1.18-.32*u,1,{flat:1,t:G.t,move:1})}
  c.font='900 58px Krt,serif';c.textAlign='center';c.lineWidth=8;c.lineJoin='round';c.strokeStyle='#0d0807';const t=G.men.toLocaleString('ru-RU');if(G.men){c.strokeText(t,200,H*.79);c.fillStyle='#efe1bb';c.fillText(t,200,H*.79)}}};
// touched the rider: history breaks and everything starts from the beginning
const OOPS=['ლაშქარში ენდუროს მრბოლელი აიყვანე. ისტორია აირია და ბრძოლა წააგე!','ისევ ის! მეფეს ჰკითხა, ბენზინგასამართი სად არისო.','ახლა მთელ მონასპას მოტოციკლი უნდა. ომზე აღარავინ ფიქრობს!','ილღაზიმ მოტოციკლი დაინახა და სელფი მოითხოვა. ბრძოლა გადაიდო!'];
let oops=0;function caught(){const q=G.moto;G.run=false;G.shake=.5;G.flash=.2;G.talk=null;if(!snd('skid',.75))hiss(.5,.25,1700,4);wah();buzz([60,40,160]);toast('უი!',1);say(q.x,q.f*H-80,'ვააა!','#ffe08a',30);puff(q.x,q.f*H-20,26,'#5b3a20',200);for(let i=0;i<9;i++)splat(40+(i%3)*160+rand(-40,40),H*(.16+(i/3|0)*.3)+rand(-50,50),rand(46,96));
 setTimeout(()=>{if(G.scene!=='play'||G.act!=='gather')return;G.moto=null;award('moto');G.scene='moto';G.toast=null;hud.hidden=true;show(`<div class="sheet"><h2>უი!</h2><p>${OOPS[oops++%OOPS.length]}</p><p class="hey">მაგრამ მოტოციკლი შენთან დარჩა!</p><button class="opt" id="en">ენდუროთი სახლში</button><button class="go" id="a">თავიდან დაწყება</button><button class="txt" id="b">მთავარი გვერდი</button></div>`);$('en').onclick=()=>{wake();fresh();play('enduro')};$('a').onclick=()=>{horn();fresh();STEPS[0]()};$('b').onclick=home},950)}
const fresh=()=>Object.assign(G,{i:0,score:0,bon:0,hits:0,quiz:0,pow:1,help:0,parts:[],fx:[],toast:null,talk:null,show:null});

/* --- II: sneak past the guards --- */
const RAY=96,ANG=.42,GY=172;
ACT.sneak={cap:'2',n:'ხაფანგი',hint:'გადაასრიალე თითი. სინათლეში არ მოხვდე',
 init(){const n=3+G.lv,sp=[36,50,64][G.lv];G.susp=0;G.seen=0;G.band={x:200,y:H-40,d:1};G.goal={x:200,y:GY};G.to=null;
  G.pat=Array.from({length:n},(_,i)=>({x:70+((i*137)%260),y:H*(.38+.42*i/(n-1)),d:i%2?1:-1,s:sp*(1+.12*(i%3))}));G.bush=G.pat.map((p,i)=>({x:i%2?104:296,y:p.y+H*.21/(n-1)}))},
 tap(p){G.to=p},drag(p,dx,dy,mouse){if(ptr.on)G.to=p},
 up(d){music(d,.3,false);const b=G.band;let [dx,dy]=axis();if(ptr.on&&G.to){dx=G.to.x-b.x;dy=G.to.y-b.y}else{dx*=9;dy*=9}const m=Math.hypot(dx,dy);b.mv=m>4;if(b.mv){const v=Math.min(72*d,m);b.x=cl(b.x+dx/m*v,34,366);b.y=cl(b.y+dy/m*v,150,H-22);if(Math.abs(dx)>3)b.d=dx>0?1:-1}
  const hid=b.hid=G.bush.some(q=>Math.hypot(q.x-b.x,q.y-b.y)<28);let seen=false;for(const p of G.pat){p.x+=p.d*p.s*d;if(p.x>345)p.d=-1;if(p.x<55)p.d=1;const ex=b.x-p.x,ey=b.y-p.y,r=Math.hypot(ex,ey);p.see=!hid&&(r<20||(r<RAY&&Math.abs(Math.atan2(ey,ex*p.d))<ANG));if(p.see)seen=true}
  if(seen)G.seen=1;G.susp=cl(G.susp+(seen?[55,85,115][G.lv]:-14)*d,0,100);if(seen&&Math.floor(G.t*7)!==Math.floor((G.t-d)*7))tone(880,.06,'square',.03);setHud(0,0,G.susp/100);
  if(G.susp>=100)return lose();{const q=1-(b.y-GY)/(H-40-GY),w=[[.03,'თეთრი დროშა ჩანს. ნელა...'],[.4,'ჩვენს შესახვედრად გამოდიან.'],[.74,'ახლოს ვართ. იარაღი დამალეთ!']][G.tl];if(w&&q>w[0]){G.tl++;talk('rid',w[1])}}
  if(Math.hypot(b.x-200,b.y-GY)<38){G.score+=500;G.heroAt={x:200,y:230};toast('დარტყმა!',1);G.shake=.5;G.flash=.15;horn();cheer(.9);if(!G.seen)award('shadow');puff(200,GY-8,40,'#ffd76a',160);next()}},
 draw(){field('#6f7fc0');spr('tent',84,GY,.85);spr('tent',316,GY,.85);spr('tent',200,GY+2,1.3);spr('fire',132,GY+22,.6,1,{flat:1});glow(132,GY+12,70+Math.sin(G.clock*9)*5,'#ff9a3c99');spr('fire',268,GY+22,.6,-1,{flat:1});glow(268,GY+12,70+Math.sin(G.clock*8+1)*5,'#ff9a3c99');
  c.strokeStyle='#ffd24a';c.lineWidth=3;c.setLineDash([7,7]);c.lineDashOffset=-G.t*16;c.beginPath();c.ellipse(200,GY+2,56,19,0,0,7);c.stroke();c.setLineDash([]);
  for(const p of G.pat){const q=c.createRadialGradient(p.x,p.y-10,4,p.x,p.y-10,RAY),k=p.see?'#ff3b22':'#ffdf80';q.addColorStop(0,k+'e0');q.addColorStop(.75,k+'80');q.addColorStop(1,k+'30');c.fillStyle=q;c.beginPath();c.moveTo(p.x,p.y-10);c.arc(p.x,p.y-10,RAY,p.d>0?-ANG:Math.PI-ANG,p.d>0?ANG:Math.PI+ANG);c.fill()}
  const L=G.bush.map(q=>[q.y+9,()=>spr('bush',q.x,q.y+14,1.15,1,{a:G.band.hid?.78:1})]);G.pat.forEach((p,i)=>L.push([p.y,()=>{spr(i%2?'scout':'fc',p.x,p.y+4,1.05,p.d,{t:G.t+i,move:1});if(p.see){c.font='900 34px Krt,serif';c.textAlign='center';c.lineWidth=6;c.strokeStyle='#0d0807';c.strokeText('!',p.x,p.y-54);c.fillStyle='#ff4a38';c.fillText('!',p.x,p.y-54)}}]));
  const b=G.band;L.push([b.y,()=>{for(const [x,y,n] of[[-20,-8,'gc'],[18,-7,'gc'],[-10,6,'gc'],[11,5,'white']])spr(n,b.x+x,b.y+y,.92,b.d,{t:G.t+x,move:b.mv})}]);L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());if(!calm)for(let i=0;i<4;i++){const x=((i*170+G.t*(9+i*4))%(W+300))-150;c.globalAlpha=.16;c.drawImage(soft('#cfd8ea'),x-130,H*(.3+i*.17)-44,260,88)}c.globalAlpha=1;drawFx();if(G.susp>45)edge('255,50,20',(G.susp-45)/110)}};

/* ================= horseback shooter: camp, ride and boss share it ================= */
let Z=null,ground=null;const SHOOT=new Set(['camp','ride','boss','endless']),HORN=new Set(['ride','boss','endless']);
const hy=()=>Z.mode==='camp'?70:H*.29,top=()=>Z.mode==='camp'?120:hy()+58,sz=y=>Z.mode==='camp'?1.2:.98+.52*(y-hy())/(H-hy());
const FOE={lancer:{s:'fc',hp:2,v:150,p:20},spear:{s:'fs',hp:2,v:0,p:15},archer:{s:'fa',hp:2,v:0,p:20,shoot:2.3},heavy:{s:'heavy',hp:7,v:0,p:50},scout:{s:'scout',hp:3,v:120,p:30,shoot:1.7},ban:{s:'ban',hp:5,v:105,p:60},boss:{s:'ilb',hp:1,v:0,p:1000}};
const DROP={camp:['quiver','fire','shield','bread'],ride:['quiver','kip','fire','shield','quiver','bread','gc','fire','quiver','frank','bread','shield'],boss:['bread','fire','quiver','kip','shield','bread'],endless:['quiver','fire','kip','bread','shield','quiver','gc','fire','bread','quiver','frank','shield']};
const GOT={fire:'ცეცხლოვანი ისრები!',quiver:'მეტი ისარი!',shield:'ფარი!',bread:'+1 სიცოცხლე',kip:'ყივჩაღი შენთანაა!',gc:'მონასპა შენთანაა!',frank:'ფრანკი შენთანაა!'};
function arena(mode){const ride=mode!=='camp',max=[7,5,4][G.lv]+Math.min(2,G.help);Z={mode,max,P:{x:ride?96:200,y:ride?H*.66:200,hp:max,inv:1.6,sh:0,cd:.4,dir:1,t:0},S:[],E:[],B:[],K:[],D:[],A:[],R:[],LN:[],Q:[],C:[],F:[],horn:Math.min(60,G.bon*20),combo:0,ct:0,sx:0,next:.8,ev:0,dt:5,di:0,kills:0,dn:0};Z.P.tx=Z.P.x;Z.P.ty=Z.P.y;hornB.hidden=!ride;hornB.classList.remove('on');
  if(ride)for(let i=0;i<7;i++)decor(rand(0,W));else Z.D=[[62,190,'tent',1],[338,210,'tent',1],[58,H*.62,'tent',1.05],[345,H*.68,'cart',.9],[120,H*.8,'fire',.75],[290,H*.42,'fire',.75],[90,H*.4,'drum',.7],[318,H*.86,'tent',1]].map(([x,y,n,s])=>({x,y,n,s}));dropCard({camp:8,ride:21,boss:9}[mode])}
const after=(t,f)=>Z.Q.push({t,f});
function decor(x){const n=pickOne(Z.mode==='boss'?['rock','bush','fire','cart','fire','flag','drum']:['rock','bush','bush','rock','bush','pine','cart','flag','rock']);Z.D.push({x,y:rand(hy()+14,H-6),n,s:rand(.6,.95),d:Math.random()<.5?1:-1})}
function foe(type,x,y,o={}){const f=FOE[type];Z.E.push({type,s:f.s,x,y,hp:(o.hp||f.hp*[.8,1,1.25][G.lv])*(Z.mul||1),v:o.v||f.v,vx:0,vy:0,cd:rand(.5,1.4),t:rand(0,9),fl:0,d:-1,y0:y,...o})}
const mid=e=>e.y-22*sz(e.y);
function shot(x,y,a,dmg,o={}){Z.S.push({x,y,vx:Math.cos(a)*560,vy:Math.sin(a)*560,dmg,l:1.1,hit:new Set(),...o})}
function aim(x,y,all){let b=null,m=1e9;for(const e of Z.E){const dx=e.x-x,dy=mid(e)-y,r=Math.hypot(dx,dy);if(!all&&(dx<14||Math.abs(dy)>dx*1.1||e.x>W+20))continue;if(all&&r>270)continue;const w=all?r:dx+Math.abs(dy)*1.5;if(w<m){m=w;b=e}}return b}
function lead(e,x,y){const t=Math.hypot(e.x-x,mid(e)-y)/560;return Math.atan2(mid(e)+(e.vy||0)*t-y,e.x+(e.vx||0)*t-x)}
function hurt(e,d){if(e.dead||e.safe)return;e.hp-=d;e.fl=.09;puff(e.x-6,mid(e),4,'#fff3c4',90);if(e.hp<=0)kill(e);else thud(e.x,.26)}
function kill(e){e.dead=1;Z.combo++;Z.ct=2.6;{const w={10:'კარგია!',20:'ძლიერია!',35:'გმირი ხარ!',60:'ძლევაჲ!'}[Z.combo];if(w){toast(w);ring(Z.P.x,Z.P.y-20,190,'#ffd76a',.6,10);[523,659,784].forEach((f,i)=>setTimeout(()=>tone(f,.18,'triangle',.1),i*80))}if(Z.combo===25)award('combo')}Z.kills++;const m=Math.min(5,1+(Z.combo/8|0)),p=FOE[e.type].p*m;G.score+=p;thud(e.x,.55);if(Math.random()<.05)snd('whinny',.3,{x:e.x,gap:3});if(e.type==='boss')return bossDown(e);say(e.x,mid(e)-20,'+'+p,m>2?'#ffb13b':'#fff',m>2?22:17);puff(e.x,mid(e),9,'#e9d9a6',130);for(let i=0;i<3;i++)dust(e.x,e.y-6,17);fx('flash',e.x,mid(e),{r:44,l:.14,col:'#fff0c0'});if(e.type==='heavy'||e.type==='ban')boom(e.x,mid(e),70);Z.F.push({n:e.s,x:e.x,y:e.y,z:0,vx:Z.mode==='camp'?(e.x-Z.P.x)*1.6:160,vz:210,r:0,vr:rand(5,9),d:e.d,l:.8});Z.horn=Math.min(100,Z.horn+(e.type==='heavy'?9:5));
  if(e.type==='heavy')G.stop=.05;if(G.t>Z.dt||e.type==='ban'){const L=DROP[Z.mode];let k=L[Z.di++%L.length];if((k==='bread'&&Z.P.hp>=Z.max)||(k==='quiver'&&G.pow>4))k='shield';Z.K.push({k,x:e.x,y:e.y,t:0});Z.dt=G.t+[5.5,6.5,8][G.lv]}}
function wound(){const P=Z.P;if(P.inv>0||Z.over)return;buzz(P.sh?20:70);if(P.sh){ring(P.x,P.y-26,90,'#ffcf6b',.4,9);P.sh=0;P.inv=.9;if(!snd('block',.8))clang();puff(P.x,P.y-24,16,'#ffcf6b',130);toast('ფარმა გიშველა');return}P.hp--;G.hits++;Z.w=(Z.w||0)+1;P.inv=1.3;G.shake=.4;G.flash=.3;Z.combo=0;bad();if(P.hp<=0)lose()}
function take(k){good();ring(k.x,k.y-14,70);if(k.k==='scroll'){G.score+=150;puff(k.x,k.y-14,16,'#efe1bb',120);newCard();return}if(k.k==='fire'){Z.P.fire=8;toast(GOT.fire);G.score+=100;blast();return}puff(k.x,k.y-14,16,'#ffd76a',120);G.score+=100;toast(GOT[k.k]);if(k.k==='quiver')G.pow=Math.min(5,G.pow+1);if(k.k==='shield')Z.P.sh=1;if(k.k==='bread')Z.P.hp=Math.min(Z.max,Z.P.hp+1);if(SP[k.k][4]==='sprites'){if(Z.A.length>2)Z.A.shift();Z.A.push({k:k.k,x:-30,y:Z.P.y,cd:1,dash:0})}}
function rain(n){toast('ისრების წვიმა!');snd('volley',.7,{gap:.5});for(let i=0;i<n;i++)after(i*.16,()=>Z.R.push({x:i%3?rand(30,W-40):cl(Z.P.x+rand(-14,14),20,W-20),y:i%3?rand(top(),H-30):cl(Z.P.y+rand(-10,10),top(),H-20),t:1}))}
function stampede(k){toast('ფრთხილად!');snd('whinny',.55,{x:380});const used=[];for(let i=0;i<k;i++){let y,g=0;do y=rand(top()+10,H-36);while(used.some(u=>Math.abs(u-y)<70)&&++g<30);used.push(y);Z.LN.push({y,t:1.1})}}
function wall(){const a=top()+6,n=Math.floor((H-34-a)/46),gap=1+(Math.random()*(n-2)|0);for(let i=0;i<=n;i++)if(i!==gap&&i!==gap+1)foe(i%2?'heavy':'spear',W+40+(i%2)*14,a+i*46,{hp:i%2?5:3})}
// blast of a fire arrow
function burst(x,y,boss){boom(x,y,58);for(const e of Z.E)if(!e.dead&&Math.hypot(e.x-x,mid(e)-y)<62)hurt(e,e.type==='boss'?.8:2.2)}
// the lost rider crosses the battle
function motoRun(){Z.C.push({n:'mo1',moto:1,x:-150,y:cl(Z.P.y,top()+50,H-90),vx:270,vy:0,d:1,hit:new Set(),t:0})}
function blow(){if(!Z||Z.horn<100||!G.run)return;Z.horn=0;buzz([30,30,90]);for(let i=0;i<3;i++)after(i*.13,()=>ring(Z.P.x,Z.P.y-20,420,i%2?'#fff0c0':'#ffb13b',.8,14));hornB.classList.remove('on');horn();cheer(.95);G.shake=.6;Z.B=[];const boss=Z.mode==='boss';toast(boss?'დემეტრე მოდის!':'შეტევა!',1);if(boss)talk('dem','მოვდივარ, მამა!');const n=13;for(let i=0;i<n;i++){const y=top()+(H-30-top())*((i*7)%n)/(n-1);Z.C.push(boss?{n:i?'gc':'king',x:W+30+i*17,y:hy()+18+(i%4)*10,vx:-330,vy:rand(110,300),d:-1,hit:new Set()}:{n:i===5?'king':'gc',x:-40-(i%5)*34,y,vx:430,vy:0,d:1,hit:new Set()})}}
hornB.onclick=blow;

function shooter(d){const P=Z.P,ride=Z.mode!=='camp',V=ride?165:0;Z.sx+=V*d;P.t+=d;P.inv-=d;
  {const l=LINES[G.act]?.[G.tl];if(l&&G.t>l[0]&&!Z.over){G.tl++;talk(l[1],l[2])}}
  // hero
  const [ax,ay]=axis();if(ax||ay){P.tx=cl(P.x+ax*40,24,W-24);P.ty=cl(P.y+ay*40,top(),H-24)}
  const mx=P.tx-P.x,my=P.ty-P.y,m=Math.hypot(mx,my),v=Math.min(m,(ax||ay?250:640)*d);if(m>.5){P.x+=mx/m*v;P.y+=my/m*v}P.mv=ride||m>3;
  if(ride){if(Math.random()<d*24)dust(P.x-24,P.y,13)}else if(P.mv&&Math.random()<d*12)dust(P.x,P.y,10);
  if(P.fire>0){P.fire-=d;if(Math.random()<d*20)fx('soft',P.x+rand(-8,20),P.y-34,{col:'#ff8a2b',r:9,l:.35,vy:-40,a:.6,g:.4})}if(P.hp===1&&!Z.over&&Math.floor(G.t*1.6)!==Math.floor((G.t-d)*1.6))snd('heart',.9,{gap:1,j:0})||tone(58,.18,'sine',.3,40);
  // the sword works by itself when somebody is close
  P.sw=(P.sw||0)-d;if(P.sw<=0&&!Z.over){const N=Z.E.filter(e=>!e.dead&&!e.safe&&e.type!=='boss'&&e.x<W&&Math.hypot(e.x-P.x-(ride?14:0),(e.y-P.y)*1.25)<62);if(N.length){P.sw=[1.3,1.7,2.2][G.lv];const D=ride?1:N[0].x<P.x?-1:1;fx('arc',P.x+D*6,P.y-24,{r:58,l:.2,d:D});swoosh();if(!ride)P.dir=D;for(const e of N)hurt(e,4)}}
  P.cd-=d;if(P.cd<=0&&!Z.over){const x=P.x+(ride?18:0),y=P.y-34*sz(P.y),t=aim(x,y,!ride);if(ride||t){const a=t?lead(t,x,y):0,n=[1,1,2,3,5][G.pow-1],D=G.pow>=4?1.4:1;if(!ride)P.dir=Math.cos(a)<0?-1:1;for(let i=0;i<n;i++)shot(x,y+(n===2?(i-.5)*9:0),a+(n>2?(i-(n-1)/2)*.13:0),D,{hot:G.pow>=4,pierce:G.pow>=4?1:0,fire:P.fire>0&&i===(n>>1)});bow();P.cd=[.32,.23,.25,.25,.23][G.pow-1]}else P.cd=.08}
  // allies
  Z.A.forEach((a,i)=>{const [ox,oy]=[[-52,-42],[-54,42],[-90,2]][i];a.cd-=d;if(a.dash>0){a.dash-=d;a.x+=430*d;for(const e of Z.E)if(!a.hit.has(e)&&Math.hypot(e.x-a.x,e.y-a.y)<34){a.hit.add(e);hurt(e,3)}if(a.dash<=0)a.x=-40}else{a.x+=(P.x+ox-a.x)*Math.min(1,d*4);a.y+=(cl(P.y+oy,top(),H-20)-a.y)*Math.min(1,d*4);if(a.cd<=0){const t=aim(a.x,a.y-26,!ride);if(a.k==='kip'){if(t)shot(a.x+10,a.y-28,lead(t,a.x+10,a.y-28),1,{});a.cd=.7}else if(t&&Math.abs(t.y-a.y)<46&&a.x>0){a.dash=.8;a.hit=new Set();a.cd=2.6}}}});
  // spawning
  if(!Z.over)ACT[G.act].spawn(d);
  // foes
  for(const e of Z.E){e.t+=d;e.fl-=d;const px=e.x,py=e.y;if(e.type==='boss')boss(e,d);else if(ride){const g=V*.52*sz(e.y);if(e.type==='scout'){if(e.x>300||e.t>14)e.x-=e.v*d;e.y=cl(e.y0+Math.sin(e.t*1.8)*70,top(),H-24)}else e.x-=(e.v||g)*d;if(e.x<-60)e.dead=1}
    else{const dx=P.x-e.x,dy=P.y-e.y,r=Math.hypot(dx,dy)||1,sp=(e.type==='lancer'||e.type==='ban'?82:e.type==='archer'&&r<150?0:44)*[.8,1,1.15][G.lv];e.x+=dx/r*sp*d;e.y+=dy/r*sp*d;e.d=dx<0?-1:1;e.mv=sp>0}
    e.vx=(e.x-px)/d;e.vy=(e.y-py)/d;
    const F=FOE[e.type];if(F.shoot&&(e.cd-=d)<0&&e.x<W-10&&e.x>P.x*(ride?1:0)+(ride?60:0)){e.cd=F.shoot*[1.5,1,.75][G.lv]*rand(.8,1.2);arrow(e,Math.atan2(P.y-24-mid(e),P.x-e.x))}
    if(!e.dead&&Math.hypot(e.x-P.x,(e.y-P.y)*1.25)<(e.type==='boss'?40:29)){if(P.inv<=0){wound();if(e.type!=='boss')hurt(e,99)}}}
  // arrows
  Z.S=Z.S.filter(s=>{s.x+=s.vx*d;s.y+=s.vy*d;s.l-=d;if(s.fire)fx('soft',s.x,s.y,{col:'#ff9a3c',r:8,l:.22,a:.75,g:.6});for(const e of Z.E)if(!e.dead&&!s.hit.has(e)&&Math.abs(e.x-s.x)<(e.type==='boss'?32:23)&&Math.abs(mid(e)-s.y)<(e.type==='boss'?42:29)){s.hit.add(e);hurt(e,s.dmg);if(s.fire){burst(s.x,s.y);return false}if(!s.pierce--)return false}return s.l>0&&s.x<W+20&&s.x>-20&&s.y>0&&s.y<H+10});
  Z.B=Z.B.filter(s=>{s.x+=s.vx*d;s.y+=s.vy*d;if(P.inv<=0&&Math.hypot(s.x-P.x,s.y-(P.y-24))<15){wound();return false}return s.x>-20&&s.x<W+30&&s.y>0&&s.y<H+20});
  // items
  Z.K=Z.K.filter(k=>{k.t+=d;const dx=P.x-k.x,dy=P.y-k.y,r=Math.hypot(dx,dy);if(r<92){k.x+=dx/r*300*d;k.y+=dy/r*300*d}else if(ride)k.x-=46*d;if(r<30){take(k);return false}return k.x>-20&&k.t<14});
  // falling arrows, charging lanes, cavalry, thrown riders, timers
  Z.R=Z.R.filter(r=>{r.t-=d;if(r.t>0)return true;puff(r.x,r.y,8,'#d8c690',80);dust(r.x,r.y,18);ring(r.x,r.y,34,'#ffdf80',.25,4);if(!snd('land',.38,{x:r.x,j:.25}))thud();Z.D.push({x:r.x,y:r.y,n:'arrow',s:1});if(Math.hypot(r.x-P.x,(r.y-P.y)*1.4)<24)wound();return false});
  Z.LN=Z.LN.filter(l=>{l.t-=d;if(l.t>0)return true;if(!l.only)for(let i=0;i<4;i++)foe('lancer',W+40+i*54,l.y,{v:330,hp:2});return false});
  Z.C=Z.C.filter(k=>{k.x+=k.vx*d;k.y+=k.vy*d;if(k.moto){k.t+=d;k.vy=Math.sin(k.t*4.4)*190;k.y=cl(k.y,top()+14,H-30);k.n=k.t%1.1<.55?'mo1':'mo0';G.eng=cl(1.2-Math.abs(k.x-200)/420,0,1);G.engf=170+60*Math.sin(k.t*10);mudTrail(k.x,k.y,1,1.4);if(!k.sp&&k.x>260){k.sp=1;for(let i=0;i<3;i++)splat(rand(40,360),rand(120,H*.8),rand(24,48))}}else if(Math.random()<d*14)dust(k.x-k.d*20,k.y,14);for(const e of Z.E)if(!e.dead&&!k.hit.has(e)&&Math.hypot(e.x-k.x,e.y-k.y)<40){k.hit.add(e);if(k.moto&&k.hit.size<4)say(e.x,e.y-60,'ბოდიში!','#ffe08a',22);hurt(e,e.type==='boss'?e.max*.016:9)}return(k.d>0||k.x>-80)&&k.x<W+320&&k.y<H+60});
  Z.F=Z.F.filter(f=>{f.x+=f.vx*d;f.vz-=620*d;f.z=Math.max(0,f.z+f.vz*d);f.r+=f.vr*d;return(f.l-=d)>0});
  for(const q of Z.Q)q.t-=d;const due=Z.Q.filter(q=>q.t<=0);Z.Q=Z.Q.filter(q=>q.t>0);due.forEach(q=>q.f());
  Z.E=Z.E.filter(e=>!e.dead);if((Z.ct-=d)<0)Z.combo=0;
  if(ride){Z.D=Z.D.filter(q=>{q.x-=V*sz(q.y)*d;return q.x>-70});if((Z.dn-=d)<0){Z.dn=rand(.25,.7);decor(W+60)}Z.horn=Math.min(100,Z.horn+d*1.5);if(Z.horn>=100&&!hornB.classList.contains('on')){hornB.classList.add('on');good()}hornB.style.setProperty('--p',Z.horn)}
}
function arrow(e,a,v){const s=(v||[125,165,200][G.lv])*(Z.ends?1+.06*Z.wave:1);Z.B.push({x:e.x+e.d*14,y:mid(e)-6,vx:Math.cos(a)*s,vy:Math.sin(a)*s});hiss(.06,.05,1900)}

/* --- drawing the shooter --- */
function makeGround(){const m=pic('grass');if(!m)return null;const h=Math.ceil(H-H*.29),iw=Math.round(m.naturalWidth*h/m.naturalHeight*1.15),ov=110,w=iw-ov,q=Math.min(2,sc*Math.min(devicePixelRatio||1,LQ?1.25:2)),mk=(a,b)=>{const k=document.createElement('canvas');k.width=a*q;k.height=b*q;const g=k.getContext('2d');g.scale(q,q);return[k,g]},[k,g]=mk(w*2,h);
  const tile=(flip,fade)=>{const [t,u]=mk(iw,h);u.save();if(flip){u.translate(0,h);u.scale(1,-1)}u.drawImage(m,0,0,iw,h);u.restore();if(fade){u.globalCompositeOperation='destination-in';const l=u.createLinearGradient(0,0,ov,0);l.addColorStop(0,'#0000');l.addColorStop(1,'#000');u.fillStyle=l;u.fillRect(0,0,iw,h)}return t};
  g.drawImage(tile(1,0),-w,0,iw,h);g.drawImage(tile(0,1),0,0,iw,h);g.drawImage(tile(1,1),w,0,iw,h);return{k,w,h,q}}
function land(){const y0=hy(),m=pic('pano');c.fillStyle='#8a7c3a';c.fillRect(0,0,W,H);if(m){const k=y0/470,w=m.naturalWidth*k,x=(Z.sx*.05)%(w*2);for(let i=0;i<3;i++){const X=i*w-x;if(X>W||X+w<0)continue;c.save();if(i%2){c.translate(X+w,0);c.scale(-1,1)}else c.translate(X,0);c.drawImage(m,0,212,m.naturalWidth,470,0,0,w+.6,y0);c.restore()}}
  if(!calm&&!LQ){for(let i=0;i<3;i++){const x=((i*190+90-Z.sx*.05)%(W+160)+W+160)%(W+160)-80;for(let j=0;j<5;j++){const u=(j/5+G.clock*.05)%1,r=12+u*34;c.globalAlpha=.5*(1-u);c.drawImage(soft('#1d1512'),x+u*30-r,y0-6-u*92-r,r*2,r*2)}c.globalAlpha=.55+.2*Math.sin(G.clock*7+i);c.drawImage(soft('#ff8a2b'),x-15,y0-20,30,22)}c.globalAlpha=1;
   const v=(G.clock%4.2)/1.7;if(v<1.25){c.strokeStyle='#150c08';c.lineWidth=1.6;c.beginPath();for(let i=0;i<14;i++){const u=v-(i%5)*.045;if(u<0||u>1)continue;const x=-20+u*(W+60)-i*9,q=(u-.5)*2,y=y0*.18+q*q*y0*.72+(i%4)*7;c.moveTo(x-9,y-q*9);c.lineTo(x,y)}c.stroke()}}
  ground=ground||makeGround();if(ground){const {k,w,h,q}=ground;for(let y=0;y<h;y+=9){const s=sz(y0+y),W2=W/s,o=((Z.sx-200/s)%(w*2)+w*2)%(w*2);const a=Math.min(W2,w*2-o);c.drawImage(k,o*q,y*q,a*q,9*q,0,y0+y,a*s,9.5);if(a<W2)c.drawImage(k,0,y*q,(W2-a)*q,9*q,a*s-.5,y0+y,(W2-a)*s+1,9.5)}}
  c.fillStyle=grad(y0,y0+70,'#0d080770','#0d080700');c.fillRect(0,y0,W,70);
  for(let i=0;i<(LQ?4:9);i++){const w=W+80,x=((i*53+G.clock*(20+i%3*7))%w+w)%w-40;spr(['gc','kip','gc','frank'][i%4],x,y0+9+(i%3)*5,.4+(i%3)*.05,1,{flat:1,t:G.clock+i*.6,move:1})}}
function dropCard(t){after(t,()=>{if(cards.length<CARDS.length)Z.K.push({k:'scroll',x:Z.mode==='camp'?rand(70,330):W-26,y:rand(top()+70,H-200),t:0})})}
function scroll(x,y,s=1){c.save();c.translate(x,y);c.rotate(-.18);c.scale(s,s);c.fillStyle='#2a180e';c.fillRect(-14,-13,28,26);c.fillStyle='#f0dfb0';c.fillRect(-11,-11,22,22);c.fillStyle='#b01f13';for(let i=0;i<3;i++)c.fillRect(-7,-6+i*5,i===2?8:14,2);for(const e of[-13,9]){c.fillStyle='#2a180e';c.fillRect(-17,e-1,34,7);c.fillStyle='#d9b877';c.fillRect(-15,e,30,4)}c.restore()}
function item(k,x,y,t){if(k==='scroll'){const b=Math.sin(t*5)*4;glow(x,y-18,54,'#fff0c0aa');scroll(x,y-18+b,1.15);return}const b=Math.sin(t*5)*4;glow(x,y-16,40,'#ffcf5c88');c.strokeStyle='#ffd76a';c.lineWidth=2.5;c.fillStyle='#0d0807b0';c.beginPath();c.arc(x,y-18+b,21,0,7);c.fill();c.stroke();const q=SP[k],s=32/Math.max(q[2],q[3])/q[5];spr(k,x,y-18+b+q[3]*q[5]*s/2,s,1,{flat:1})}
function drawShooter(){const P=Z.P,ride=Z.mode!=='camp';if(ride)land();else field('#ffd9b0');
  if(Z.mode==='boss'){c.globalCompositeOperation='multiply';c.fillStyle='#ff8a62';c.fillRect(0,0,W,H);c.globalCompositeOperation='source-over'}
  for(const l of Z.LN){c.fillStyle=`rgba(224,40,20,${.22+.2*Math.sin(l.t*22)})`;c.fillRect(0,l.y-26,W,34);c.fillStyle='#ffdf80';for(let i=0;i<3;i++){const x=W-14-i*20-(l.t*60%20);c.beginPath();c.moveTo(x,l.y-22);c.lineTo(x-13,l.y-9);c.lineTo(x,l.y+4);c.lineTo(x-5,l.y-9);c.fill()}}
  for(const r of Z.R){const k=1-r.t;c.strokeStyle='#ff4a2a';c.lineWidth=2.5;c.beginPath();c.ellipse(r.x,r.y,24,11,0,0,7);c.stroke();c.fillStyle='#ff3a1c55';c.beginPath();c.ellipse(r.x,r.y,24*k,11*k,0,0,7);c.fill();if(r.t<.28){const z=r.t/.28*260;c.strokeStyle='#22140c';c.lineWidth=3;c.beginPath();c.moveTo(r.x+z*.16,r.y-z);c.lineTo(r.x+z*.16+5,r.y-z-30);c.stroke()}}
  const L=[];for(const q of Z.D)L.push([q.y,()=>{if(q.n==='arrow'){c.strokeStyle='#2a180e';c.lineWidth=2.4;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x+5,q.y-20);c.stroke();c.fillStyle='#e9dfc8';c.fillRect(q.x+2.500,q.y-24,6,7);return}spr(q.n,q.x,q.y,q.s*(ride?sz(q.y):1),q.d||1,{flat:q.n==='fire'});if(q.n==='fire')glow(q.x,q.y-14,52+Math.sin(G.clock*10+q.x)*5,'#ff8c2e88')}]);
  for(const e of Z.E)L.push([e.y,()=>{const s=sz(e.y)*(e.type==='boss'?1.42:1);spr(e.s,e.x,e.y,s,e.d,{t:e.t,move:ride||e.mv,fl:e.fl>0,soft:e.type==='boss',a:e.a});if(e.type==='heavy'&&e.hp<7&&e.hp>0){c.fillStyle='#0009';c.fillRect(e.x-15,e.y-62*s,30,4);c.fillStyle='#ffcf5c';c.fillRect(e.x-15,e.y-62*s,30*cl(e.hp/9,0,1),4)}}]);
  for(const a of Z.A)L.push([a.y,()=>spr(a.k,a.x,a.y,sz(a.y)*.92,1,{t:G.t+a.y,move:1})]);for(const k of Z.C)L.push([k.y,()=>spr(k.n,k.x,k.y,sz(k.y)*(k.moto?1.25:1),k.d,{t:G.t+k.x*.01,move:1})]);for(const f of Z.F)L.push([f.y,()=>spr(f.n,f.x,f.y-14,sz(f.y),f.d,{z:f.z,rot:f.r,a:cl(f.l*2,0,1),flat:1})]);for(const k of Z.K)L.push([k.y,()=>item(k.k,k.x,k.y,k.t)]);
  L.push([P.y,()=>{if(P.inv>0&&(G.t*14|0)%2&&!Z.over)return;const s=sz(P.y)*1.02;spr('hero',P.x,P.y,s,P.dir,{t:P.mv?P.t:0,move:P.mv});if(P.sh){c.strokeStyle='#ffd76a';c.lineWidth=3;c.globalAlpha=.75+.25*Math.sin(G.t*8);c.beginPath();c.ellipse(P.x,P.y-28*s,40*s,36*s,0,0,7);c.stroke();c.globalAlpha=1}}]);
  L.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());
  for(const s of Z.S){const k=1/560,x=s.vx*k,y=s.vy*k,l=s.hot?30:22;c.lineCap='round';c.strokeStyle=s.hot?'#ff8a2b90':'#fff3c455';c.lineWidth=s.hot?6:3.5;c.beginPath();c.moveTo(s.x-x*l*1.7,s.y-y*l*1.7);c.lineTo(s.x,s.y);c.stroke();c.strokeStyle='#2a180e';c.lineWidth=2.6;c.beginPath();c.moveTo(s.x-x*l,s.y-y*l);c.lineTo(s.x,s.y);c.stroke();c.fillStyle=s.hot?'#fff0a0':'#f4f6f8';c.beginPath();c.moveTo(s.x+x*8,s.y+y*8);c.lineTo(s.x-y*4,s.y+x*4);c.lineTo(s.x+y*4,s.y-x*4);c.fill()}
  for(const s of Z.B){const v=Math.hypot(s.vx,s.vy),x=s.vx/v,y=s.vy/v;c.strokeStyle='#ff5a3a80';c.lineWidth=7;c.beginPath();c.moveTo(s.x-x*20,s.y-y*20);c.lineTo(s.x,s.y);c.stroke();c.strokeStyle='#1d0d08';c.lineWidth=3;c.beginPath();c.moveTo(s.x-x*18,s.y-y*18);c.lineTo(s.x,s.y);c.stroke();c.fillStyle='#ffd0c0';c.beginPath();c.arc(s.x,s.y,3.6,0,7);c.fill()}
  drawFx();
  if(ride&&!calm){c.fillStyle='#fff3c41c';for(let i=0;i<9;i++){const y=hy()+30+i*(H-hy())/9+Math.sin(i*7)*12,x=W-((Z.sx*(2.2+i*.15)+i*173)%(W+160));c.fillRect(x,y,60+i*6,1.6)}}
  if(Z.mode==='boss'&&!calm)air('e',H,G.clock);
  if(P.fire>0){c.fillStyle='#0d0807b0';c.fillRect(P.x-22,P.y+7,44,6);c.fillStyle='#ff9a3c';c.fillRect(P.x-21,P.y+8,42*P.fire/8,4)}
  if(P.hp===1&&!Z.over)edge('255,30,10',.32+.2*Math.sin(G.clock*7));else if(Z.combo>=15)edge('255,176,50',.22+.08*Math.sin(G.clock*9));
  if(Z.combo>2){const k=1+cl(Z.ct-2.4,0,.2)*2;c.save();c.translate(W-16,124);c.scale(k,k);c.font='900 44px Krt,serif';c.textAlign='right';c.lineWidth=7;c.lineJoin='round';c.strokeStyle='#0d0807';c.strokeText('×'+Z.combo,0,0);c.fillStyle=Z.combo>15?'#ffb13b':'#efe1bb';c.fillText('×'+Z.combo,0,0);c.restore()}}
const dragHero=(p,dx,dy,mouse)=>{const P=Z.P;if(mouse&&!ptr.on){P.tx=cl(p.x,24,W-24);P.ty=cl(p.y+16,top(),H-24)}else if(ptr.on){P.tx=cl(P.tx+dx*1.35,24,W-24);P.ty=cl(P.ty+dy*1.35,top(),H-24)}};

/* --- II b: the strike inside the camp --- */
ACT.camp={init(){arena('camp');if(G.heroAt){Z.P.x=Z.P.tx=G.heroAt.x;Z.P.y=Z.P.ty=G.heroAt.y}toast('დარტყმა!',1)},T:[22,26,30],
 spawn(d){Z.next-=d;const T=this.T[G.lv];if(G.t<T-1&&Z.next<=0&&Z.E.length<[7,10,13][G.lv]){const a=rand(0,4)|0,x=a===0?-30:a===1?W+30:rand(40,W-40),y=a===2?96:a===3?H+30:rand(130,H-40);foe(pickOne(G.t<7?['spear','spear','lancer']:['spear','lancer','archer','lancer','heavy']),x,y,{});Z.next=[1.15,.8,.62][G.lv]*(1-.35*G.t/T)}},
 up(d){music(d,.135,true);shooter(d);if(!G.run)return;const T=this.T[G.lv];setHud(Z.P.hp,Z.max,G.t/T);if(G.t>=T&&!Z.over){Z.over=1;Z.E.forEach(e=>{puff(e.x,mid(e),10)});Z.E=[];Z.B=[];toast('გაარღვიე!',1);horn();cheer();done(1.4)}},draw:drawShooter,drag:dragHero};

/* --- III: the charge --- */
const EV=[[0,()=>toast('შეტევა!',1)],[13,()=>stampede(1)],[19,()=>foe('ban',W+50,H*.6,{})],[25,()=>rain([8,12,16][G.lv])],[33,wall],[36.5,motoRun],[41,()=>stampede(2)],[48,()=>foe('ban',W+50,H*.5,{})],[52,()=>rain([10,14,20][G.lv])],[57,()=>stampede(2)]];
ACT.ride={cap:'3',n:'შეტევა',hint:'გადაასრიალე თითი. ისრები თავისით მიფრინავს',T:64,
 init(){arena('ride')},
 spawn(d){while(Z.ev<EV.length&&G.t>=EV[Z.ev][0])EV[Z.ev++][1]();Z.next-=d;if(G.t<this.T-3&&Z.next<=0&&Z.E.length<16){const t=G.t,y=rand(top(),H-30),k=t<9?['lancer','lancer','spear']:t<24?['lancer','spear','archer','lancer']:t<40?['lancer','archer','scout','spear','heavy']:['lancer','scout','archer','heavy','lancer'];const n=pickOne(k);if(n==='lancer'&&Math.random()<.45){const y2=cl(y,top()+30,H-60);for(let i=0;i<3;i++)foe('lancer',W+40+Math.abs(i-1)*30,y2+(i-1)*34)}else if(n==='scout'&&Z.E.filter(e=>e.type==='scout').length>1)foe('lancer',W+40,y);else foe(n,W+40,y);Z.next=[1.2,.82,.62][G.lv]*(1-.38*t/this.T)}},
 up(d){music(d,.125,true);shooter(d);if(!G.run)return;setHud(Z.P.hp,Z.max,G.t/this.T);if(G.t>=this.T&&!Z.over){Z.over=1;Z.E.forEach(e=>puff(e.x,mid(e),12));Z.E=[];Z.B=[];Z.R=[];Z.LN=[];Z.Q=[];G.score+=500;if(!Z.w)award('clean');G.stop=.35;for(let i=0;i<5;i++)boom(rand(230,380),rand(top(),H-60),70);toast('ხაზი გაარღვიე!',1);horn();cheer(1);done(1.9)}},
 draw:drawShooter,drag:dragHero,space:blow};

/* --- IV: Ilghazi --- */
ACT.boss={cap:'4',n:'ილღაზი',hint:'საყვირი დემეტრეს უხმობს. დროულად ჩაბერე!',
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
ACT.duel={cap:'5',n:'ორთაბრძოლა',hint:'საითაც ისარია, თითი სწრაფად იქით გაუსვი',
 init(){const hp=[6,5,4][G.lv]+Math.min(2,G.help);G.du={k:0,n:[8,10,12][G.lv],hp,max:hp,st:'wait',t:1.1,T:1,dir:0,bad:0,ox:0,oy:0,z:0,lock:true,sx:0,sy:0,ax:0}},
 up(d){music(d,.118,true);const D=G.du;setHud(D.hp,D.max,D.k/D.n);D.ox*=1-Math.min(1,d*7);D.oy*=1-Math.min(1,d*7);D.z=Math.max(0,D.z-d*1.6);
  {const w=[[.6,'dav','აქ მთავრდება, ილღაზი.'],[8.5,'ilg','კარგად იბრძვი, მეფეო...']][G.tl];if(w&&G.t>w[0]){G.tl++;talk(w[1],w[2])}}
  const [ax,ay]=axis(),kd=ax||ay?DIR.findIndex(q=>q[0]===(ax&&ay?0:ax)&&q[1]===ay):-1;if(kd>=0&&D.ax!==kd&&D.st==='cue')this.go(kd);D.ax=kd;
  D.t-=d;if(D.t>0)return;
  if(D.st==='cue')return this.miss();
  let q;do q=Math.random()*4|0;while(q===D.dir);D.dir=q;D.st='cue';D.hit=D.k%3===2;D.T=D.t=[2,1.45,1.1][G.lv]*(1-.38*D.k/D.n);D.lock=false;D.sx=ptr.x;D.sy=ptr.y;tone(D.hit?660:330,.08,'triangle',.09)},
 tap(p){const D=G.du;D.sx=p.x;D.sy=p.y;D.lock=false},
 drag(p){const D=G.du;if(!ptr.on||D.lock||D.st!=='cue')return;const x=p.x-D.sx,y=p.y-D.sy;if(Math.hypot(x,y)<44)return;D.lock=true;this.go(Math.abs(x)>Math.abs(y)?(x>0?0:2):(y>0?1:3))},
 go(k){const D=G.du;if(k!==D.dir)return this.miss();const [x,y]=DIR[k],an=Math.atan2(y,x)+rand(-.22,.22);D.k++;G.parts=G.parts.filter(p=>!p.txt);D.ox=x*26;D.oy=y*20;D.z=.5;G.score+=60+Math.round(140*D.t/D.T);fx('cut',200,H*.42,{an,r:290,l:.34,col:D.hit?'#ffb13b':'#bfe4ff'});swoosh();clang();buzz(18);puff(200+x*30,H*.42+y*30,D.hit?26:16,'#ffe9a8',260);fx('flash',200+x*20,H*.42+y*20,{r:120,l:.2,col:'#fff0c0'});if(D.hit){blast();G.shake=.35;say(200,H*.3,'დაჭრილია!','#ffcf5c',28)}else{G.shake=.16;say(200,H*.3,D.t>D.T*.55?'სწრაფია!':'დაიცავი!','#fff',24)}
  if(D.k>=D.n){D.st='end';G.stop=.7;G.shake=.8;for(const a of[.7,2.4])fx('cut',200,H*.42,{an:a,r:330,l:.8,col:'#ffd76a'});for(let i=0;i<5;i++)boom(200+rand(-90,90),H*.4+rand(-90,90),90);if(!D.bad)award('duel');G.score+=1000;toast('ილღაზი გარბის!',1);talk('ilg','უკან! დავიხიოთ!');horn();cheer(1);return done(2.8)}
  D.st='wait';D.t=[.42,.32,.22][G.lv]},
 miss(){const D=G.du;D.hp--;D.bad++;G.hits++;G.shake=.45;G.flash=.32;D.z=.9;bad();clang();buzz(90);fx('cut',200,H*.5,{an:rand(.5,1.1)*(Math.random()<.5?1:-1),r:310,l:.4,col:'#ff3b22'});D.st='wait';D.t=.75;D.lock=true;if(D.hp<=0)lose();else say(200,H*.3,'დაგარტყა!','#ff8a70',26)},
 draw(){const D=G.du,m=pic('foe'),k=.66*(1+.03*Math.sin(G.clock*1.4)+D.z*.09+.12*D.k/D.n);c.fillStyle='#174f54';c.fillRect(0,0,W,H);if(m){const w=m.naturalWidth*k,h=m.naturalHeight*k;c.drawImage(m,200-462*k+D.ox+Math.sin(G.clock*2.1)*5,H*.4-640*k+D.oy+Math.abs(Math.sin(G.clock*4))*4,w,h)}
  if(!calm)air('e',H,G.clock);c.fillStyle=grad(H*.5,H,'#0d080700','#0d0807d9','#0d0807');c.fillRect(0,H*.5,W,H*.5);
  if(D.st==='cue'){const u=1-D.t/D.T,y=H*.76,[x,q]=DIR[D.dir],col=D.hit?'#ffb13b':'#efe1bb',b=(G.clock*2.4%1)*16;c.fillStyle='#0d0807c0';c.beginPath();c.arc(200,y,70,0,7);c.fill();c.strokeStyle='#ffffff30';c.lineWidth=10;c.beginPath();c.arc(200,y,70,0,7);c.stroke();c.strokeStyle=u>.65?'#ff4a2a':col;c.beginPath();c.arc(200,y,70,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-u));c.stroke();
   c.save();c.translate(200+x*(b-8),y+q*(b-8));c.rotate(Math.atan2(q,x));c.fillStyle=D.hit?'#ffb13b':'#dc2f1d';c.beginPath();c.moveTo(44,0);c.lineTo(4,-36);c.lineTo(4,-15);c.lineTo(-40,-15);c.lineTo(-40,15);c.lineTo(4,15);c.lineTo(4,36);c.closePath();c.fill();c.lineWidth=3;c.strokeStyle='#efe1bb';c.stroke();c.restore();
   c.font='900 25px Krt,serif';c.textAlign='center';c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#0d0807';const t=up(D.hit?'დაარტყი!':'მოიგერიე!');c.strokeText(t,200,y+112);c.fillStyle=col;c.fillText(t,200,y+112)}
  drawFx();if(D.hp===1)edge('255,30,10',.35+.2*Math.sin(G.clock*7))}};

/* --- endless battle --- */
let endB=0;try{endB=+localStorage.getItem('didgori-end')||0}catch(e){}
ACT.endless={cap:'<i class="inf">8</i>',n:'უსასრულო',hint:'რამდენ ტალღას გაუძლებ?',
 init(){arena('ride');Z.wave=0;Z.mul=1;Z.ends=1},
 spawn(d){const w=1+Math.floor(G.t/15);if(w!==Z.wave){Z.wave=w;Z.mul=1+.25*(w-1);toast('ტალღა '+w,1);horn();if(w===6)award('wave');if(w===4||w===8)dropCard(5);if(w>1){const E=[()=>stampede(1+Math.min(2,w>>2)),()=>rain(8+w*2),wall,motoRun,()=>foe('ban',W+50,H*.6)];after(2.6,E[(w-2)%5]);after(8.5,E[[2,0,4,1,0,2][w%6]]);if(w>5)after(12,()=>stampede(2));Z.K.push({k:['fire','bread','quiver','shield','kip'][w%5],x:W-26,y:H*.66,t:0});talk(...pickOne([['mon','კიდევ მოდიან!'],['kip','სტეპი არ ნებდება!'],['dem','მამა, შენთან ვარ!'],['frank','ეს უკვე მომწონს!']]))}}
  Z.next-=d;if(Z.next<=0&&Z.E.length<15+Math.min(12,w*1.5)){const y=rand(top(),H-30),n=pickOne(w<2?['lancer','lancer','spear']:w<4?['lancer','spear','archer','lancer']:['lancer','scout','archer','heavy','lancer']);if(n==='lancer'&&Math.random()<.5){const q=cl(y,top()+30,H-60);for(let i=0;i<3;i++)foe('lancer',W+40+Math.abs(i-1)*30,q+(i-1)*34)}else if(n==='scout'&&Z.E.filter(e=>e.type==='scout').length>1)foe('lancer',W+40,y);else foe(n,W+40,y);Z.next=[1.15,.82,.64][G.lv]*Math.max(.26,1.06-.1*w)}},
 up(d){music(d,Math.max(.1,.128-.003*Z.wave),true);shooter(d);if(G.run)setHud(Z.P.hp,Z.max,G.t%15/15)},draw:drawShooter,drag:dragHero,space:blow};
function endOver(){const s=G.score,w=Z.wave,rec=s>endB;if(rec){endB=s;try{localStorage.setItem('didgori-end',s)}catch(e){}}G.scene='lose';show(`<div class="sheet"><span class="big">${s.toLocaleString('ru-RU')}</span><p>${rec?'ახალი რეკორდი! ':`რეკორდი: ${endB.toLocaleString('ru-RU')}. `}ტალღა: ${w}</p><button class="go" id="a">კიდევ ერთხელ</button><button class="opt" id="cp">გამოიწვიე მეგობარი</button><button class="txt" id="b">მთავარი გვერდი</button></div>`);$('a').onclick=()=>{fresh();horn();play('endless',true)};$('b').onclick=home;poster(s.toLocaleString('ru-RU'),`უსასრულო ბრძოლა. ტალღა: ${w}`);$('cp').onclick=()=>share(lang==='en'?`Didgori 1121, endless battle: wave ${w}, ${s} points. How long can you last?`:`დიდგორი 1121, უსასრულო ბრძოლა: ტალღა ${w}, ${s} ქულა. შენ რამდენს გაუძლებ?`)}

/* --- medals --- */
const MD=[['win','პირველი გამარჯვება','მოიგე დიდგორის ბრძოლა','king'],['shadow','ჩრდილი','ბანაკში ისე შედი, რომ ვერავინ დაგინახოს','bush'],['clean','ხელუხლებელი','შეტევა დარტყმის გარეშე დაასრულე','shield'],['combo','ქარიშხალი','25 მტერი ზედიზედ დაამარცხე','quiver'],['duel','ხმლის ოსტატი','ორთაბრძოლა შეცდომის გარეშე მოიგე','ilg'],['quiz','ისტორიკოსი','სამივე კითხვას სწორად უპასუხე','flag'],['hard','აღმაშენებელი','მოიგე რთულ დონეზე','h0'],['wave','უკან არ იხევს','უსასრულოში მე-6 ტალღამდე მიაღწიე','heavy'],['moto','???','საიდუმლო მედალი. ლაშქრის აკრეფისას ეძებე','mo2'],['time','დროში მოგზაური','ენდუროთი სახლამდე მიდი','mo1'],['flip','სალტოს ოსტატი','ერთ გასვლაზე 3 სალტო გააკეთე','mo0'],['cards','მემატიანე','თორმეტივე ბარათი შეაგროვე','drum']];
let mine=[];try{mine=JSON.parse(localStorage.getItem('didgori-md')||'[]').filter(x=>MD.some(m=>m[0]===x))}catch(e){}
const mq=[];let mb=0;function award(id){if(mine.includes(id))return;mine.push(id);try{localStorage.setItem('didgori-md',JSON.stringify(mine))}catch(e){}mq.push(id);if(!mb)banner()}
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
function oneCard(n){const q=CARDS.find(x=>x[0]===n);snd('page',1)||drum(.2);show(`<div id="one"><canvas width="720" height="760"></canvas><h2>${q[3]}</h2><p>${q[4]}</p><button class="go" id="x">დახურვა</button></div>`);face(ov.querySelector('canvas'),n);$('x').onclick=()=>medals(0)}
// a picture with the score, made on the phone, for the share window
let shotF=null;function poster(big,line){shotF=null;const site=SITE(),m=pic('cover');if(!site||!m||!navigator.canShare)return;const k=document.createElement('canvas'),g=k.getContext('2d');k.width=1080;k.height=1350;const z=Math.max(1080/m.naturalWidth,1350/m.naturalHeight),h=m.naturalHeight*z;g.drawImage(m,(1080-m.naturalWidth*z)/2,Math.min(0,(1350-h)*.35),m.naturalWidth*z,h);const q=g.createLinearGradient(0,640,0,1200);q.addColorStop(0,'#0d080700');q.addColorStop(1,'#0d0807f5');g.fillStyle=q;g.fillRect(0,640,1080,710);g.textAlign='left';const put=(t,x,y,s,col,f)=>{g.font=`900 ${s}px ${f}`;const w=g.measureText(t).width;if(w>980)g.font=`900 ${s*980/w}px ${f}`;g.fillStyle=col;g.fillText(t,x,y)};put(up(L('დიდგორი')),50,190,200,'#0d0807','Krt,serif');put(big,50,1130,230,'#f0b84a','Krt,serif');put(L(line),54,1210,50,'#efe1bb','Ubr,sans-serif');put(location.hostname,54,1290,44,'#c39a56','Ubr,sans-serif');k.toBlob(b=>{if(b)shotF=new File([b],'didgori-1121.jpg',{type:'image/jpeg'})},'image/jpeg',.88)}
const SITE=()=>/ramstart\.com$/.test(location.hostname);
// on the website the phone's own share window opens; elsewhere the text is copied
async function share(t){t=L(t);const e=$('cp'),site=SITE(),u=site?' '+location.origin+'/'+(lang==='en'?'?lang=en':''):'';if(site&&navigator.share){const f=shotF&&navigator.canShare?.({files:[shotF]})?{files:[shotF]}:{};try{await navigator.share({text:t+u,...f});return}catch(x){if(x.name==='AbortError')return}}try{await navigator.clipboard.writeText(t+u);e.textContent=L('დაკოპირდა! ჩასვი ჩატში')}catch(x){e.textContent=L('გადაიღე სქრინშოტი')}}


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
 init(){const hp=[5,4,3][G.lv],q=G.en={x:BX,y:0,vy:0,air:false,at:0,ang:0,acc:0,jb:0,hp,max:hp,inv:0,tum:0,v:200,year:1121,e:0,sy:0,cans:0,nit:0,flips:0,O:[],K:[],N:[],R:[],S:[],nx:560,sx:-40,t:0,n:0,msg:null,train:null,end:0,cards:[30,75]};q.y=this.g(q.x)},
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
 crash(o){const q=G.en;q.hp--;q.inv=1.7;q.tum=.75;q.v*=.45;q.ang=0;q.acc=0;G.hits++;G.shake=.5;G.flash=.3;if(!snd('crash',.85)){bad();hiss(.4,.25,1500,4)}buzz([50,30,90]);puff(BX,q.y-30,24,'#5b3a20',200);for(let i=0;i<4;i++)splat(rand(20,380),rand(110,H*.75),rand(34,72));say(BX+50,q.y-110,pickOne(['უი!','ვააა!','აუჩ!']),'#ffe08a',28);if(o)o.hit=.01;if(q.hp<=0){q.end=1.1;q.win=false}},
 up(d){const q=G.en;q.t+=d;music(d,.112,true);const lvl=[.88,1,1.1][G.lv];
  if(q.end){q.end-=d;q.v*=1-d*(q.win?.4:2.5);if(q.end<=0){G.run=false;return rideEnd(q.win)}}
  const goal=Math.min(385,232+q.t*1.35)*lvl*(q.nit>0?1.55:1);if(!q.end)q.v+=(goal-q.v)*Math.min(1,d*1.6);q.nit-=d;q.inv-=d;q.tum-=d;q.jb-=d;
  const px=q.x;q.x+=q.v*d;this.fill();const gy=this.g(q.x),sl=Math.atan2(this.g(q.x+13)-this.g(q.x-13),26),hold=ptr.on||keys[' ']||keys.ArrowUp;
  if(!q.air){const r=q.R.find(r=>px<=r.x+r.w&&q.x>r.x+r.w);if(r){q.air=true;q.at=0;q.acc=0;q.vy=-(455+q.v*.42);swoosh();ring(BX,q.y,46,'#ffcf7a',.3,5)}else if(q.jb>0&&!q.end){q.jb=0;q.air=true;q.at=0;q.acc=0;q.vy=-625;SND.moto||tone(180,.18,'sawtooth',.06,420);for(let i=0;i<4;i++)dust(BX-20,q.y,16,'#8a6a44')}else{q.y=gy;q.ang+=norm((q.nit>0?-.42:sl)-q.ang)*Math.min(1,d*14);mudTrail(BX-10,q.y,1,1.5)}}
  if(q.air){q.at+=d;q.vy+=1520*d;q.y+=q.vy*d;if(hold&&q.at>.12&&q.tum<=0){q.ang-=8.7*d;q.acc+=8.7*d}else{const n=norm(sl*.4-q.ang);q.ang+=cl(n,-6.5*d,6.5*d)}
   if(q.vy>0&&q.y>=gy){q.air=false;q.y=gy;const off=Math.abs(norm(q.ang-sl)),n=Math.floor(q.acc/(Math.PI*2)+.24);if(off>1&&q.inv<=0&&!q.end)this.crash();else{thud();for(let i=0;i<5;i++)dust(BX+rand(-26,20),q.y,17,'#8a6a44');if(n>0&&!q.end){q.flips+=n;q.year+=7*n;G.score+=250*n;good();buzz(25);ring(BX,q.y-40,120,'#ffd76a',.5,9);say(BX+60,q.y-120,(n>1?'ორმაგი სალტო!':'სალტო!')+' +'+7*n,'#ffcf5c',27);if(q.flips===3)award('flip')}}q.acc=0;q.ang=norm(q.ang)}}
  const yy=q.y-34;
  for(const o of q.O){if(o.hit){o.hit+=d;continue}const dx=o.x-q.x;if(Math.abs(dx)<44&&q.y>this.g(o.x)-34){if(q.nit>0){o.hit=.01;boom(BX+dx,this.g(o.x)-22,60);G.score+=60;say(BX+dx,this.g(o.x)-70,'+60','#ffcf5c',22)}else if(q.inv<=0&&!q.end){this.crash(o);if(q.hp<=0)return}}}
  q.K=q.K.filter(k=>{k.t+=d;const dx=k.x-q.x,y=this.g(k.x)-k.z;if(q.end||Math.hypot(dx,(y-yy)*.9)>47)return true;if(k.card){newCard();G.score+=150;ring(BX+dx,y,70);return false}G.score+=25;tone(620+q.cans*70,.09,'triangle',.07);snd('can',.4,{gap:.02});puff(BX+dx,y,7,'#ffcf5c',120);if(++q.cans>=8&&q.nit<=0){q.cans=0;q.nit=3.6;toast('ბენზინი!',1);blast();G.shake=.25;buzz(60)}return false});
  for(const n of q.N){const dx=n.x-q.x;if(dx<150&&!n.said){n.said=1;n.j=.01;if(Math.random()<.75)say(BX+dx,this.g(n.x)-92,pickOne(SHOUT),'#fff',19)}if(n.j){n.j+=d;n.z=Math.abs(Math.sin(n.j*9))*16}}
  if(q.cards.length&&q.t>q.cards[0]){q.cards.shift();if(cards.length<CARDS.length)q.K.push({x:q.x+W+40,z:58,card:1,t:0})}
  if(!q.end)q.year+=6.3*q.v/255*d;while(ERA[q.e]&&q.year>=ERA[q.e][0]){const [y,t]=ERA[q.e++];q.msg={y,t:L(t),l:3.4};good();ring(200,H*.4,300,'#ffd76a',.7,10);if(y===1872){q.train={x:-420};snd('train',.55)}if(y===1981||y===1991||y===1918)for(let i=0;i<5;i++)setTimeout(()=>{if(G.act==='enduro'&&G.run){const X=rand(60,340),Y=rand(170,H*.42),k=pickOne(['#ffcf5c','#ff6a4a','#fff0c0']);ring(X,Y,60,k,.7,5);puff(X,Y,16,k,150);if(!snd('fw',.6,{x:X,j:.3}))hiss(.2,.08,900)}},i*320)}
  if(q.msg&&(q.msg.l-=d)<0)q.msg=null;if(q.train&&(q.train.x+=95*d)>W+80)q.train=null;const w=SAYS[q.sy];if(w&&q.year>w[0]){q.sy++;talk(w[1],w[2])}
  G.score+=0;G.eng=q.tum>0?.25:.75;G.engf=(q.air?230:120)+q.v*.28+34*Math.sin(q.t*11)+(q.nit>0?90:0);
  if(q.nit>0&&Math.random()<d*60)fx('soft',BX-34,q.y-22,{col:pickOne(['#ff8a2b','#ffcf5c','#ff5a2a']),r:rand(10,20),l:.4,vx:-160,vy:-14,a:.8,g:.8});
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
 thing(o,x,y){const u=o.hit||0;c.save();if(u){c.globalAlpha=cl(1-u*1.4,0,1);c.translate(x+u*150,y-u*330+u*u*420);c.rotate(u*8);x=0;y=0;c.translate(0,20)}
  const r=(a,b,w,k,col)=>{c.fillStyle=col;c.fillRect(x+a,y+b,w,k)};if(!u){c.fillStyle='#0005';c.beginPath();c.ellipse(x,y+1,30,5,0,0,7);c.fill()}
  if(SP[o.k])spr(o.k,x,y+2,{cart:1.32,rock:1.32,fire:1.15,drum:1.2}[o.k]||1.2,1,{flat:1});
  else if(o.k==='cone'){for(const a of[-16,14]){r(a-15,-7,30,8,'#160c07');r(a-13,-6,26,5,'#d9541e');c.fillStyle='#160c07';c.beginPath();c.moveTo(x+a-12,y-6);c.lineTo(x+a-3,y-46);c.lineTo(x+a+3,y-46);c.lineTo(x+a+12,y-6);c.fill();c.fillStyle='#f0702a';c.beginPath();c.moveTo(x+a-9,y-8);c.lineTo(x+a-2,y-43);c.lineTo(x+a+2,y-43);c.lineTo(x+a+9,y-8);c.fill();r(a-6,-26,12,8,'#fff4dc')}}
  else if(o.k==='barrel'){r(-20,-50,40,52,'#160c07');r(-17,-47,34,46,o.x%2<1?'#2f6f86':'#a8361f');r(-17,-47,9,46,'#ffffff30');for(const b of[-36,-16])r(-19,b,38,4,'#160c07')}
  else{for(let i=0;i<3;i++){r(-25+(i%2)*3,-18-i*16,50,18,'#0f0b0a');r(-21+(i%2)*3,-15-i*16,42,4,'#3b3532');for(let j=0;j<6;j++)r(-22+(i%2)*3+j*8,-8-i*16,4,5,'#2a2523')}}
  c.restore()},
 draw(){const q=G.en,cam=q.x-BX,y0=H*.64,m=pic('pano'),t=hue(q.year);c.fillStyle='#c9b58a';c.fillRect(0,0,W,H);
  if(m){const nw=m.naturalWidth,k=y0/(nw*.315),w=nw*k,X0=(cam*.045)%(w*2);for(let i=0;i<4;i++){const X=i*w-X0;if(X>W||X+w<0)continue;c.save();if(i%2){c.translate(X+w,0);c.scale(-1,1)}else c.translate(X,0);c.drawImage(m,0,0,nw,nw*.315,0,0,w+.7,y0+1);c.restore()}}
  c.globalCompositeOperation='multiply';c.fillStyle=rgb(t);c.fillRect(0,0,W,y0+2);if(q.year>1925&&q.year<2015){c.fillStyle=`rgba(40,40,110,${.45*Math.sin((q.year-1925)/90*Math.PI)})`;c.fillRect(0,0,W,y0)}c.globalCompositeOperation='source-over';
  const hill=x=>y0-20-15*Math.sin((cam*.3+x)/86)-8*Math.sin((cam*.3+x)/37),dark=rgb(t,.17);
  for(const o of q.S){const x=o.x-cam*.3;if(x>-120&&x<W+120)this.sil(o,x,hill(x)+6,dark)}
  if(q.train){const x=q.train.x,dark=rgb(t,.07);c.fillStyle=dark;for(let i=0;i<4;i++){const X=x+i*74,y=hill(clamp0(X+30))-2;c.fillRect(X,y-24,68,22);c.fillStyle='#ffcf7a';for(let j=0;j<4;j++)if(i<3)c.fillRect(X+8+j*15,y-18,8,8);c.fillStyle=dark;if(i===3){c.fillRect(X+48,y-40,10,18);c.fillRect(X,y-36,24,14);if(!LQ&&Math.random()<.4)fx('soft',X+53,y-44,{col:'#e8dcc8',r:11,l:1.2,vx:-70,vy:-26,a:.5,g:1.8})}for(let j=0;j<3;j++){c.beginPath();c.arc(X+13+j*21,y-1,5,0,7);c.fill()}}}
  c.fillStyle=rgb(t,.2);c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=10)c.lineTo(x,hill(x));c.lineTo(W,H);c.fill();
  // the ground
  const path=o=>{c.beginPath();for(let x=-6;x<=W+6;x+=7)c.lineTo(x,this.g(cam+x)+o)};path(0);c.lineTo(W+6,H);c.lineTo(-6,H);c.closePath();const gm=pic('grass');if(gm){grassP=grassP||c.createPattern(gm,'repeat');c.save();const pw=gm.naturalWidth*.6;c.translate(-(cam%pw),0);c.scale(.6,.6);c.fillStyle=grassP;c.fill();c.restore()}else{c.fillStyle='#7d7431';c.fill()}
  c.globalCompositeOperation='multiply';path(0);c.lineTo(W+6,H);c.lineTo(-6,H);c.fillStyle=rgb(t.map(v=>Math.min(255,v+34)));c.fill();c.globalCompositeOperation='source-over';
  c.lineJoin='round';path(9);c.strokeStyle='#3a2414';c.lineWidth=18;c.stroke();path(6);c.strokeStyle='#6b4527';c.lineWidth=7;c.stroke();path(0);c.strokeStyle='#150c07';c.lineWidth=2.5;c.stroke();
  c.fillStyle='#24140a';for(let i=Math.floor(cam/31);i<(cam+W)/31;i++){const x=i*31-cam,k=(i*7919)%11;c.fillRect(x,this.g(cam+x)+5+k*.8,5+k,2.5)}
  c.fillStyle=grad(H*.8,H,'#0d080700','#0d0807d0');c.fillRect(0,H*.8,W,H*.2);
  for(const r of q.R){const x=r.x-cam;if(x>W||x<-r.w-10)continue;const a=this.g(r.x-1),b=this.g(r.x+r.w);c.fillStyle='#1a0f08';c.beginPath();c.moveTo(x-6,a+3);c.lineTo(x+r.w,b-4);c.lineTo(x+r.w+3,this.g(r.x+r.w+2)+4);c.fill();c.strokeStyle='#a9743c';c.lineWidth=6;c.beginPath();c.moveTo(x,a-1);c.lineTo(x+r.w-1,b-1);c.stroke();c.strokeStyle='#7a5128';c.lineWidth=4;for(let i=1;i<5;i++){const X=x+r.w*i/5,Y=a+(b-a)*i/5;c.beginPath();c.moveTo(X,Y+3);c.lineTo(X,this.g(r.x-1)+1);c.stroke()}}
  for(const n of q.N){const x=n.x-cam;if(x>-40&&x<W+40)spr(n.s,x,this.g(n.x)+1,1.3,-1,{z:n.z,t:G.clock})}
  for(const o of q.O){const x=o.x-cam;if(x>-80&&x<W+90&&(o.hit||0)<.75)this.thing(o,x,this.g(o.x)+1)}
  for(const k of q.K){const x=k.x-cam,y=this.g(k.x)-k.z+Math.sin(k.t*5)*3;if(x<-30||x>W+30)continue;if(k.card){glow(x,y,56,'#fff0c0aa');scroll(x,y,1.2);continue}if(!LQ)glow(x,y,24,'#ff9a3c55');c.fillStyle='#160c07';c.fillRect(x-11,y-11,22,25);c.fillRect(x-6,y-16,14,7);c.fillStyle='#d5301e';c.fillRect(x-8.5,y-8.5,17,20);c.fillStyle='#ffd9a0';c.fillRect(x-3.500,y-13,8,2.5);c.fillStyle='#ffcf5c';c.fillRect(x-5,y-1,10,3)}
  // the rider turns around his middle
  const gy=this.g(q.x);c.fillStyle='#0006';c.beginPath();c.ellipse(BX,gy+2,cl(46-(gy-q.y)*.16,16,46),6,0,0,7);c.fill();
  if(!(q.inv>0&&q.tum<=0&&(G.t*13|0)%2)){const cy=44,spin=hold2()&&q.air&&q.at>.12;c.save();c.translate(BX,q.y-cy);c.rotate(q.ang+(q.tum>0?-(.75-q.tum)*8.38:0));c.translate(0,cy);spr(q.nit>0&&!q.air?'mo1':q.air&&!spin&&q.tum<=0&&q.at>.1?'mo2':'mo0',0,2,1.78,1,{flat:1,t:G.clock*2.2,move:!q.air});c.restore()}
  if(q.nit>0&&!calm){c.fillStyle='#fff3c42e';for(let i=0;i<10;i++){const y=(i*83.7+20)%(H*.7)+70,x=W-((G.clock*1500+i*197)%(W+240));c.fillRect(x,y,130,2.4)}}
  drawFx();
  // year, petrol, what happened
  c.textAlign='right';c.lineJoin='round';c.font='900 50px Krt,serif';c.lineWidth=8;c.strokeStyle='#0d0807';const ys=String(Math.min(NOW,q.year|0));c.strokeText(ys,W-14,126);c.fillStyle='#ffcf7a';c.fillText(ys,W-14,126);
  c.fillStyle='#160c07';c.fillRect(14,93,17,19);c.fillRect(18,89,10,6);c.fillStyle='#d5301e';c.fillRect(16,95,13,15);c.fillStyle='#ffcf5c';c.fillRect(18.5,101,8,2.5);for(let i=0;i<8;i++){c.fillStyle='#0d0807c0';c.fillRect(36+i*15,95,13,15);c.fillStyle=q.nit>0?(i<q.nit/3.6*8?'#ffcf5c':'#ffffff26'):i<q.cans?'#ff7a2c':'#ffffff26';c.fillRect(38+i*15,97,9,11)}
  if(q.msg){const a=cl((3.4-q.msg.l)*6,0,1),o=cl(q.msg.l*3,0,1),Y=H*.34;c.save();c.globalAlpha=o;c.translate((1-a)*-W,0);c.fillStyle='#0d0807e8';c.beginPath();c.moveTo(0,Y-40);c.lineTo(W,Y-40);c.lineTo(W,Y+34);c.lineTo(0,Y+34);c.fill();c.fillStyle='#b01f13';c.fillRect(0,Y-40,8,74);c.textAlign='left';c.font='900 42px Krt,serif';c.fillStyle='#dc2f1d';c.fillText(q.msg.y,22,Y+9);const x=22+c.measureText(q.msg.y).width+16;c.font='800 17px Ubr,sans-serif';c.fillStyle='#efe1bb';const wd=q.msg.t.split(' ');let ln='',ls=[];for(const w of wd){if(c.measureText(ln+' '+w).width>W-x-14&&ln){ls.push(ln);ln=w}else ln=ln?ln+' '+w:w}ls.push(ln);ls.forEach((z,i)=>c.fillText(z,x,Y+3+(i-(ls.length-1)/2)*22,W-x-10));c.restore()}
  if(q.hp===1&&!q.end)edge('255,30,10',.28+.16*Math.sin(G.clock*7))}};
const clamp0=x=>cl(x,0,W),hold2=()=>ptr.on||keys[' ']||keys.ArrowUp;
function rideEnd(win){const q=G.en,y=Math.min(NOW,q.year|0),t=Math.round(q.t),mm=t=>`${t/60|0}:${String(t%60).padStart(2,'0')}`,rec=win?!tmB||t<tmB:y>yrB;if(win&&rec)tmB=t;if(y>yrB)yrB=y;try{localStorage.setItem('didgori-yr',yrB);if(tmB)localStorage.setItem('didgori-tm',tmB)}catch(e){}
  hud.hidden=true;G.toast=null;G.talk=null;G.mud=[];G.parts=[];G.fx=[];G.scene=win?'dusk':'moto';if(win){award('time');G.show=null;snd('applause',.7)}else nope();
  show(`<div class="sheet"><span class="big">${y}</span><p>${win?`სახლში ხარ! დრო: ${mm(t)}. სალტო: ${q.flips}.`:`დროში გაიჭედე! სახლამდე დარჩა: ${NOW-y} წელი. სალტო: ${q.flips}.`}</p><p class="hey">${rec?'ახალი რეკორდი!':win?`რეკორდი: ${mm(tmB)}`:`რეკორდი: ${tmB?mm(tmB):yrB}`}</p><button class="go" id="a">კიდევ ერთხელ</button><button class="opt" id="cp">გამოიწვიე მეგობარი</button><button class="txt" id="b">მთავარი გვერდი</button>${instB()}</div>`);instGo();poster(String(y),win?`ენდუროთი სახლში. დრო: ${mm(t)}`:'ენდუროთი დროში');
  $('a').onclick=()=>{horn();fresh();play('enduro',true)};$('b').onclick=home;$('cp').onclick=()=>share(lang==='en'?(win?`I rode an enduro bike from 1121 to ${NOW} in ${mm(t)}! Can you do it faster?`:`I left the year 1121 on an enduro bike and got stuck in ${y}. How far can you get?`):win?`ენდუროთი 1121 წლიდან ${NOW}-მდე ${mm(t)}-ში მივედი! შენ უფრო სწრაფად შეძლებ?`:`1121 წლიდან ენდუროთი გამოვიქეცი და ${y}-ში გავიჭედე. შენ სადამდე მიხვალ?`)}

/* ================= flow ================= */
const next=()=>{G.i++;STEPS[G.i]()};
function done(t){G.wait={t,f:()=>{G.run=false;next()}}}
const STEPS=[()=>story('pro'),()=>play('gather'),()=>story('eve'),()=>play('sneak'),()=>play('camp'),()=>story('mid'),()=>play('ride'),()=>story('prince'),()=>play('boss'),()=>play('duel'),()=>story('epi'),quiz,result];
function play(a,fast){const K=ACT[a];G.act=a;G.t=0;G.tl=0;G.talk=null;G.show=null;G.moto=null;A=null;G.parts=[];G.fx=[];G.wait=null;if(a!=='camp')G.toast=null;G.scene='play';G.run=false;hudK='';K.init();hud.hidden=false;hornB.hidden=!HORN.has(a);setHud(Z&&SHOOT.has(a)?Z.P.hp:0,Z&&SHOOT.has(a)?Z.max:0,0);const go=()=>{wake();clear();G.scene='play';hud.hidden=false;if(HORN.has(a))hornB.hidden=false;G.run=true};if(fast||!K.cap)return go();
  hud.hidden=hornB.hidden=true;const foeS=a==='boss';if(foeS)G.scene='foe';show(`<div id="splash" class="${foeS?'foe':''}">${foeS?`<h2>${K.n}</h2><div><p>${K.hint}</p><button class="go">შებრძოლება</button></div>`:`<span class="cap" aria-hidden="true">${K.cap}</span><h2>${K.n}</h2><p>${K.hint}</p>${a==='gather'||a==='enduro'?'':'<svg class="hand" viewBox="0 0 120 56" aria-hidden="true"><path d="M14 28h92M14 28l10-8M14 28l10 8M106 28l-10-8M106 28l-10 8" fill="none" stroke="#c39a56" stroke-width="3"/><circle cx="60" cy="28" r="13" fill="#efe1bb"><animate attributeName="cx" values="34;86;34" dur="1.8s" repeatCount="indefinite"/></circle></svg>'}<button class="go">დაწყება</button>`}</div>`);fit(ov.querySelector('h2'),foeS?100:64);$('splash').onclick=()=>{horn();go()}}
function lose(){G.run=false;G.wait=null;G.talk=null;nope();snd('crow',.6);const a=G.act;G.toast=null;G.parts=[];G.fx=[];hud.hidden=hornB.hidden=true;if(a==='endless')return endOver();G.scene='lose';G.help++;show(`<div class="sheet"><h2>კიდევ სცადე</h2><p>${a==='sneak'?'დაგინახეს! ბუჩქში დაიმალე.':'ახლა მეტი სიცოცხლე გექნება.'}</p><button class="go" id="a">თავიდან</button><button class="txt" id="b">მთავარი გვერდი</button></div>`);$('a').onclick=()=>{horn();play(a,true)};$('b').onclick=home}
const QZ=[[['რომელ წელს იყო დიდგორის ბრძოლა?','1121','1221'],['რამდენი იყო დავითის ჯარი?','56 000','600 000'],['ვინ იმალებოდა მთის უკან?','დემეტრე','ილღაზი']],
 [['ვინ სარდლობდა მოწინააღმდეგეს?','ილღაზი','თემურლენგი'],['რომელი ქალაქი აიღო დავითმა 1122-ში?','თბილისი','ბათუმი'],['რამდენ ხანში გადაწყდა ბრძოლა?','3 საათში','3 კვირაში']],
 [['ვინ გადმოვიდა კავკასიიდან 1118-ში?','ყივჩაღები','ფრანკები'],['რა ჰქვია მეფის რჩეულ მხედრებს?','მონასპა','თავადები'],['რა უწოდა მატიანემ გამარჯვებას?','ძლევაჲ საკვირველი','დიდი ხაფანგი']]];
function quiz(){let i=0;G.quiz=0;A=null;G.parts=[];G.ty=G.tv=H*.6;G.scene='story';G.pic='gel';G.run=false;hud.hidden=hornB.hidden=true;const go=()=>{const q=QZ[G.lv][i],o=[1,2].sort(()=>Math.random()-.5);show(`<div id="quiz"><h2>${q[0]}</h2>${o.map(j=>`<button class="opt" data-j="${j}">${q[j]}</button>`).join('')}</div>`);ov.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{const ok=b.dataset.j==='1';ov.querySelectorAll('.opt').forEach(x=>{x.disabled=true;if(x.dataset.j==='1')x.classList.add('ok');else if(x===b)x.classList.add('no')});if(ok){G.quiz++;G.score+=300;good()}else nope();setTimeout(()=>{if(!ov.querySelector('#quiz'))return;++i<3?go():next()},ok?750:1400)})};go()}
function result(back){G.scene='win';G.run=false;hud.hidden=hornB.hidden=true;const s=G.score,rec=back===true?G.rec:s>best;G.rec=rec;if(s>best){best=s;try{localStorage.setItem('didgori-best',s)}catch(e){}}const st=(snd('win',.8),snd('applause',.6,{d:.4}),award('win'),G.lv===2&&award('hard'),G.quiz===3&&award('quiz'),0)||[[1,'დიდგორი მოიგე'],[G.hits<=8,'8 დარტყმაზე მეტი არ მიგიღია'],[G.quiz>1,'2 სწორი პასუხი მაინც']],n=st.filter(x=>x[0]).length;
  show(`<div class="sheet"><span class="big">${s.toLocaleString('ru-RU')}</span><p>${rec?'ახალი რეკორდი! ':''}დონე: ${LV[G.lv]}</p><div class="stars">${st.map(x=>`<span class="${x[0]?'on':''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l3.200 6.800 7.300 1-5.300 5.200 1.300 7.400L12 18.300l-6.500 3.600 1.300-7.400L1.500 9.300l7.300-1z"/></svg>${x[1]}</span>`).join('')}</div><button class="go" id="cp">გამოიწვიე მეგობარი</button><div class="two"><button class="txt" id="en">უსასრულო ბრძოლა</button><button class="txt" id="mo">ენდურო</button></div><div class="two"><button class="txt" id="hs">ისტორია</button><button class="txt" id="ag">მთავარი გვერდი</button></div>${instB()}</div>`);instGo();$('en').onclick=()=>{wake();fresh();play('endless')};$('mo').onclick=()=>{wake();fresh();play('enduro')};
  $('ag').onclick=home;$('hs').onclick=()=>hist(()=>result(true));poster(s.toLocaleString('ru-RU'),`დიდგორის ბრძოლა. ვარსკვლავი: ${n}/3`);$('cp').onclick=()=>share(lang==='en'?`Didgori 1121: ${s} points, ${n}/3 stars. Can you beat me?`:`დიდგორი 1121: ${s} ქულა, ${n}/3 ვარსკვლავი. შენ რამდენს მოაგროვებ?`)}
function home(){Object.assign(G,{i:0,scene:'home',run:false,act:'',score:0,bon:0,hits:0,quiz:0,pow:1,help:0,parts:[],fx:[],mud:[],show:null,moto:null,toast:null,talk:null,wait:null});A=null;hud.hidden=hornB.hidden=true;
  show(`<div id="home"><div><h1 id="tt">დიდგორი</h1><div id="strip"><b>1121</b><span lang="ka" title="დიდგორი ასომთავრულად">ႣႨႣႢႭႰႨ</span><b>12.08</b></div></div><div id="menu"><div id="lv" role="group" aria-label="დონე">${LV.map((l,i)=>`<button data-l="${i}" aria-pressed="${i===G.lv}">${l}</button>`).join('')}</div><button class="go" id="st">თამაში</button><div class="modes"><button class="opt" id="mo">${open3()?'ენდურო':'???'}</button><button class="opt" id="en">უსასრულო</button></div><div class="three"><button class="txt" id="me">კოლექცია ${mine.length+cards.length}/${MD.length+CARDS.length}</button><button class="txt" id="hs">ისტორია</button><button class="txt" id="la" lang="${lang==='en'?'ka':'en'}">${lang==='en'?'ქართ':'English'}</button></div></div></div>`);if(lang==='en')$('la').textContent='ქართული';fitT();$('en').onclick=()=>{wake();fresh();play('endless')};$('me').onclick=()=>medals(0);$('la').onclick=()=>{setLang(lang==='en'?'ka':'en');home()};
  $('mo').onclick=()=>{wake();if(open3()){horn();fresh();return play('enduro')}drum(.3);show(`<div class="sheet"><h2>???</h2><p>ეს რეჟიმი დამალულია. ლაშქრის აკრეფისას ერთ უცნაურ მხედარს შეეხე...</p><button class="go" id="a">გასაგებია</button></div>`);$('a').onclick=home};
  ov.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{G.lv=+b.dataset.l;try{localStorage.setItem('didgori-lv',G.lv)}catch(e){}ov.querySelectorAll('[data-l]').forEach(x=>x.setAttribute('aria-pressed',x===b));drum(.2)});$('st').onclick=()=>{wake();horn();G.i=0;STEPS[0]()};$('hs').onclick=()=>hist(home)}
function fitT(){const h=$('tt');if(!h)return;h.style.cssText='font-size:100px;display:inline-block';const w=h.offsetWidth,b=$('strip').offsetWidth,f=100*b/w,S=Math.min(1.75,innerHeight*.21/f);h.style.cssText=`font-size:${f}px;transform:scaleY(${S});height:${f*S*.93}px;line-height:.98`}
document.fonts?.ready.then(fitT);document.fonts?.addEventListener?.('loadingdone',fitT);

/* ================= history in one minute ================= */
const bar=L=>{const m=Math.max(...L.map(x=>x[2]));return L.map(x=>`<div class="row${x[3]?' us':''}">${x[0]} <b>${x[1]}</b><i style="width:${Math.max(.8,x[2]/m*100)}%"></i></div>`).join('')};
// phones that can install the site: the browser gives window.inst (see index.html of the website)
const instB=()=>window.inst?'<button class="txt" id="ins">დააყენე ტელეფონზე</button>':'',instGo=()=>{const e=$('ins');if(e)e.onclick=()=>{window.inst.prompt();window.inst=null;e.remove()}};
const HI=[
 ['win','1121','12 აგვისტოს, თბილისიდან 40 კილომეტრში, საქართველოს ბედი ერთ დღეში შეიცვალა.','<p>10 აგვისტოს კოალიცია დიდგორსა და მანგლისთან დაბანაკდა. 11-ში დავითი მცხეთიდან ნიჩბისის ხეობით წავიდა. 12-ში ბრძოლა იყო.</p><p>გოტიე კანცლერი წერს, რომ დავითმა ხეობის გასასვლელი ტოტებით ჩაკეტა. უკან დასახევი გზა აღარ იყო.</p><p>მატიანემ გამარჯვებას „ძლევაჲ საკვირველი“ უწოდა. დიდგორობას დღესაც 12 აგვისტოს აღნიშნავენ. ველზე მოქანდაკე მერაბ ბერძენიშვილის მემორიალი დგას.</p>'],
 ['kut','16','წლის იყო დავითი, როცა გამეფდა. დიდგორისას უკვე 48-ის იქნებოდა.','<p>დავით IV აღმაშენებელი 1073 წელს დაიბადა. 1089-ში მამამ, გიორგი მეორემ, ტახტი დაუთმო. დავითი დაახლოებით 16 წლის იყო. 1099-ში სელჯუკებს ხარკი აღარ გადაუხადა. გარდაიცვალა 1125 წელს და გელათშია დაკრძალული.</p>'],
 ['pass','56 000','კაცი იდგა დავითის მხარეს, და არა მარტო ქართველები.','<p>ქართველებში იყო მონასპა, მეფის დაახლოებით 5 000 რჩეული მხედარი. ზოგი წყარო სომხებსაც ახსენებს.</p><p>ყივჩაღები სტეპის მხედრები იყვნენ. დავითის ცოლი გურანდუხტი მათი მთავრის, ათრაქას, ქალიშვილი იყო. 1118 წელს დაახლოებით 40 000 ოჯახი ჩამოსახლდა.</p>',bar([['ქართველები','40 000',40],['ყივჩაღები','15 000',15],['ალანები (ოსები)','500',.5],['ფრანკები','100-დან 500-მდე',.4]].map(x=>[...x,1]))],
 ['camp','რამდენი?','მოწინააღმდეგის რიცხვზე წყაროები დღემდე კამათობენ.','<p>ისტორიკოსი მიქაბერიძე დიდ რიცხვებს გადაჭარბებულად მიიჩნევს. წყაროების უმეტესობით, მოწინააღმდეგე მაინც ბევრად მეტი იყო.</p>',bar([['დავითის ჯარი','56 000',56,1],['არაბული წყაროები','30 000',30],['ქართველი ისტორიკოსები','100 000-დან 250 000-მდე',250],['სმბატ სპარაპეტი','400 000',400],['მათე ედესელი, გოტიე','დაახლ. 600 000',600]])],
 ['chaos','200','მხედარმა თავი გადამრბენლად მოაჩვენა. მერე მოულოდნელად დაარტყა.','<p>ამ ხრიკს წყაროები სხვადასხვანაირად ჰყვებიან. ზოგი 200 მხედარს ახსენებს. იბნ ალ-ასირი ყივჩაღთა პატარა რაზმზე წერს. გოტიე კანცლერი კი 200 ფრანკზე, რომლებიც ჯარს წინ მიუძღოდნენ.</p>'],
 ['foe','ილღაზი','ორი წლით ადრე ჯვაროსნები დაამარცხა. დიდგორთან თავში დაიჭრა და გაიქცა.','<p>ნაჯმ ად-დინ ილღაზი მარდინის მმართველი იყო, არტუყიდების გვარიდან. 1119 წელს ანტიოქიის ჯვაროსნები დაამარცხა. კოალიციაში იყვნენ დუბაის იბნ სადაკა და თუღან-არსლანიც.</p><p>სულთანმა მაჰმუდ II-მ ლაშქარი თბილისის, განჯისა და დმანისის ვაჭრების საჩივრის შემდეგ გამოგზავნა.</p>'],
 ['prince','დემეტრე','მეფის შვილი მთის უკან იმალებოდა და გვერდიდან დაარტყა.','<p>რომელი ფრთა ვის ჰქონდა, მარცხენა თუ მარჯვენა, ამაზე წყაროები არ თანხმდება. დემეტრე მოგვიანებით გამეფდა, როგორც დემეტრე პირველი.</p>'],
 ['chase','3 საათი','ეყო ბრძოლის ბედს. დევნა კი დღეობით გაგრძელდა.','<p>დევნა ერთი წყაროთი სამ დღეს გაგრძელდა, მეორით რვას. ქართველების დანაკარგი უცნობია. ძველი ქრონიკები მოწინააღმდეგის 400 000 დაღუპულს ახსენებენ, თურქული წყაროები კი ათიათასობით დაღუპულსა და 4 000 ტყვეს.</p>'],
 ['tbil','1122','დავითმა თბილისი აიღო და დედაქალაქი ქუთაისიდან აქ გადმოიტანა.','<p>არაბული წყაროები წერენ, რომ აღებისას ქალაქი გაძარცვეს. მოგვიანებით დავითმა მუსლიმებსა და ებრაელებს გადასახადი შეუმცირა. დაიწყო საქართველოს ოქროს ხანა.</p>'],
 ['gel','თამაშია!','გუშაგები, საყვირი, ორთაბრძოლა ილღაზთან და, რა თქმა უნდა, ენდუროს მრბოლელი ჩვენ მოვიგონეთ.','<p>ხმლების სცენები ნამდვილი მემორიალის ფოტოებითაა გაკეთებული. მთავარი თარიღები და რიცხვები წყაროებიდანაა. გმირების სიტყვები, მზვერავი, ტალღები, ნივთები და ქულები გამოგონილია. ნახატები AI-ით შეიქმნა: დროშები, ტანსაცმელი და შენობები მხატვრულია. ფრანკის ასეთი ჩაფხუტი, მაგალითად, უფრო გვიან გაჩნდა.</p><p>თამაშის ვერსია: 3.2</p><p>წყაროები: <a href="https://en.wikipedia.org/wiki/Battle_of_Didgori">Wikipedia: Didgori</a>, <a href="https://en.wikipedia.org/wiki/David_IV_of_Georgia">David IV</a>, <a href="https://georgianencyclopedia.ge/ka/form_eng/692">Georgian Encyclopedia</a>, <a href="https://warhistory.org/2018/05/15/battle-of-didgori-1121/">WarHistory</a>, <a href="https://www.thecollector.com/battle-didgori-kingdom-georgia-seljuks/">TheCollector</a></p>']];
function hist(back){show(`<div id="hist"><div class="deck" tabindex="0">${HI.map(h=>`<section class="slide"><div class="im${h[4]?' low':''}" style="background-image:url(art/${h[0]}.webp?v=6);background-position:${FX[h[0]][0]*100}% ${h[0]==='foe'?62:40}%"></div><div class="in"><span class="big">${h[1]}</span><p>${h[2]}</p>${h[4]||''}<details><summary>მეტი</summary>${h[3]}</details></div></section>`).join('')}</div><nav><button id="pv">წინა</button><b id="no">1 / ${HI.length}</b><button id="nxt">შემდეგი</button></nav></div>`);
  const d=ov.querySelector('.deck'),at=()=>Math.round(d.scrollLeft/d.clientWidth),go=i=>(snd('page',.9),i<0||i>=HI.length)?back():d.scrollTo({left:i*d.clientWidth,behavior:calm?'auto':'smooth'}),lab=()=>{const i=at();$('no').textContent=`${i+1} / ${HI.length}`;$('pv').textContent=L(i?'წინა':'დახურვა');$('nxt').textContent=L(i===HI.length-1?'დახურვა':'შემდეგი')};d.querySelectorAll('.big').forEach(e=>fit(e,86));d.onscroll=lab;lab();$('pv').onclick=()=>go(at()-1);$('nxt').onclick=()=>go(at()+1);d.focus({preventScroll:true});ov.onkeydown=e=>{if(!$('hist'))return;if(e.key==='ArrowRight')go(at()+1);if(e.key==='ArrowLeft')go(at()-1);if(e.key==='Escape')back();if(e.key.startsWith('Arrow'))e.preventDefault()}}

/* ================= loop ================= */
function size(){const r=app.getBoundingClientRect(),q=Math.min(devicePixelRatio||1,LQ?1.25:2),o=H;if(r.width<10)return;sc=r.width/W;H=r.height/sc;cv.width=r.width*q;cv.height=r.height*q;ground=null;fitT();if(Z&&Math.abs(o-H)>1){const k=H/o;for(const L of[Z.E,Z.D,Z.K,Z.A,Z.S,Z.B])for(const e of L)e.y*=k;Z.P.y*=k;Z.P.ty*=k}if(G.act==='sneak'&&G.band&&Math.abs(o-H)>1){const k=H/o;[G.band,...G.pat,...G.bush].forEach(q=>q.y*=k)}}
const ro=new ResizeObserver(size);ro.observe(app);
function step(d){G.clock+=d;G.pt=(G.pt||0)+d;if(G.stop>0){G.stop-=d;d*=.15}if(G.run){G.t+=d;const w=G.wait;if(w&&(w.t-=d)<=0){G.wait=null;w.f()}else if(!w||Z&&Z.over&&SHOOT.has(G.act))ACT[G.act].up(d)}
  G.parts=G.parts.filter(p=>{p.x+=p.vx*d;p.y+=p.vy*d;if(p.gr)p.vy+=p.gr*d;return(p.l-=d)>0});G.fx=G.fx.filter(f=>{f.x+=f.vx*d;f.y+=f.vy*d;return(f.t+=d)<f.l});G.mud=G.mud.filter(m=>{m.t+=d;return(m.l-=d)>0});if(G.show&&(G.show.t+=d)>9)G.show=null;engine(G.eng||0,G.engf||90);G.eng=0;if(G.toast&&(G.toast.l-=d)<0)G.toast=null;if(G.talk&&(G.talk.l-=d)<0)G.talk=null;if(G.scene==='story'){if(A)actUp(d);G.tv=(G.tv||H*.5)+((G.ty||H*.5)-(G.tv||H*.5))*Math.min(1,d*6)}G.punch=Math.max(0,(G.punch||0)-d*2.2);G.shake=Math.max(0,G.shake-d);G.flash=Math.max(0,G.flash-d)}
function draw(){const k=cv.width/W,s=calm?0:Math.min(G.shake,.5)*16;c.setTransform(k,0,0,k,0,0);const n=G.scene;
  if(n==='home')still('cover',H,G.clock);else if(n==='foe')still('foe',H,G.clock);else if(n==='win'||n==='lose'||n==='moto'||n==='dusk')still(n,H*.62,G.clock);
  else if(n==='story'){const h=H*.68,y=cl(G.tv||H*.5,H*.3,h);c.setTransform(k,0,0,k,(Math.random()-.5)*s*k,(Math.random()-.5)*s*k);still(G.pic,h,G.pt);if(A){c.save();c.beginPath();c.rect(0,0,W,h);c.clip();drawAct(h);c.restore()}if(G.show){c.save();c.beginPath();c.rect(0,0,W,h);c.clip();drawShow(h);c.restore()}c.fillStyle=grad(y-60,y+70,'#0d080700','#0d0807');c.fillRect(-9,y-60,W+18,132);c.fillStyle='#0d0807';c.fillRect(-9,y+70,W+18,H);drawFx();drawParts();drawMud()}
  else{c.setTransform(k,0,0,k,(Math.random()-.5)*s*k,(Math.random()-.5)*s*k);ACT[G.act].draw();drawParts();drawMud();drawToast();drawTalk()}
  if(n==='win'||n==='lose'||n==='moto'||n==='dusk'){c.fillStyle=grad(H*.35,H*.62,'#0d080700','#0d0807');c.fillRect(0,H*.35,W,H*.27+2);drawFx();drawParts();drawMud()}
  if(n==='home'){c.fillStyle=grad(H*.66,H,'#0d080700','#0d0807e0');c.fillRect(0,H*.66,W,H*.34)}
  if(G.flash>0){c.setTransform(k,0,0,k,0,0);const q=c.createRadialGradient(200,H/2,H*.2,200,H/2,H*.62);q.addColorStop(0,'#ff200000');q.addColorStop(1,`rgba(255,40,10,${G.flash*2})`);c.fillStyle=q;c.fillRect(0,0,W,H)}}
// on a slow phone the picture gets simpler by itself
// the places have their own sound: wind, night, horses, battle, music
const HEAR={swords:{wind:[.9],calm:[.3]},dusk:{wind:[.9],calm:[.35]},trib:{wind:[.35],calm:[.5]},pass:{wind:[1],cavalry:[.25],calm:[.3]},camp:{night:[1],calm:[.25]},council:{night:[1],calm:[.35]},march:{night:[.9],cavalry:[.22],calm:[.25]},riders:{cavalry:[.55],wind:[.4],war:[.3]},chaos:{battle:[.9],war:[.45]},prince:{cavalry:[.3],battle:[.35],war:[.4]},chase:{cavalry:[.7],battle:[.4],war:[.5]},tbil:{wind:[.9],calm:[.4]},monk:{night:[.35],calm:[.6]},gel:{calm:[.8]}},ENTER={swords:['crow',.4],riders:['whinny',.5],chaos:['charge',.6],chase:['charge',.7],monk:['fire',.7],camp:['whinny',.25]};
let seenP='';function ambience(){const s=G.scene,a=G.act,run=G.run,w={};
  if(s==='story'){if(seenP!==G.pic&&SND.war){seenP=G.pic;const e=ENTER[G.pic];if(e)snd(e[0],e[1],{gap:2})}Object.assign(w,HEAR[G.pic]||{calm:[.6]});if(A&&A.q.fx==='hoof')w.gallop=[.9*(A.done?cl(1-(A.f||0)/6,.1,1):A.p)]}
  else if(s==='play'){seenP='';const k=run?1:.3;
    if(a==='gather'){w.war=[.5*k];if(run){w.cavalry=[.3];w.wind=[.2]}}
    else if(a==='sneak'){w.calm=[.35*k];w.night=[k]}
    else if(a==='enduro'){w.war=[.5*k,1.05];if(run)w.wind=[.3]}
    else{w.war=[.72*k,a==='duel'?1.07:a==='boss'?1.03:a==='endless'&&Z?1+Math.min(.12,.012*(Z.wave||0)):1];if(run){w.battle=[a==='duel'?.35:.55];if(a!=='duel'&&a!=='camp')w.gallop=[.5];if(a==='camp')w.night=[.35];if(Z&&Z.C.length>5)w.cavalry=[.8]}}}
  else{seenP='';w.calm=[s==='lose'||s==='moto'?.3:.6]}
  if(MO[0]>.01&&(run||s==='story'))w.moto=MO;return w}
let last=0;function loop(n){const d=Math.min(.04,(n-last)/1000||0);if(G.run&&!LQ){lag+=(Math.min(60,n-last||0)-lag)*.03;if(lag>27){LQ=1;size()}}last=n;if(!window.didgori.hold)step(d);draw();if(ac)bed(ambience());requestAnimationFrame(loop)}
window.didgori={G,step,draw,play,home,STEPS,blow,get A(){return A},finish,award,medals,newCard,SND,LP,snd,ambience,get ac(){return ac},setLang,L,ACT,get Z(){return Z},get H(){return H},top};
for(const t of['pointerdown','touchend','click','keydown'])addEventListener(t,()=>{if(!ac||ac.state==='suspended')wake()},{passive:true,capture:true});
const start=s=>{setTimeout(getSnd,1500);setLang(lang);size();home();['cover','swords','sprites','sprites2','sprites3','fieldA','pano','grass',...Object.keys(FX)].forEach(pic);document.fonts?.load('900 20px Krt','Ო0');if(s&&s.i>0&&STEPS[s.i]){Object.assign(G,s);STEPS[s.i]()}requestAnimationFrame(loop)};
const hot=window.claude?.hot;hot?.snapshot?.(()=>G.scene==='home'?{}:({i:G.i,lv:G.lv,score:G.score,quiz:G.quiz,bon:G.bon,hits:G.hits,pow:G.pow,help:G.help}));
hot?.ready?hot.ready(start):start(hot?.data);
}
