import {THREE,W,H,clamp,lerp,E,p,rnd,LANES,laneZ,U,Ribbon,spark,pose,setCamera,camAt,screenPoint,panel,panels,io,draw,type} from './world.js';
// The scenes run on the clock in cues.json; timeline.json maps the narration's time onto it (audio/retime.py).
const J=async f=>(await fetch(f)).json(),TL=await J('cues.json'),RT=await J('timeline.json'),v=TL.vo,BAR=TL.duration/TL.bars,at=k=>TL.scenes[k]*BAR;
const cue=t=>{const x=clamp(t,0,RT.duration)/RT.step,i=Math.min(Math.floor(x),RT.warp.length-2);return lerp(RT.warp[i],RT.warp[i+1],x-i)};
const S=[],on=f=>S.push(f),V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const dot=c=>`<i class="dot" style="background:${c}"></i>`,col=k=>LANES.find(l=>l[0]===k)[1];

/* ===== poses ===== */
const PA=pose(-60,85,60,-60,85,0),PB=pose(-20,83,56,-20,83,0),PC1=pose(2,8.5,25,6,4.6,0),PC2=pose(8,15,22,12.5,1.2,.6),PC3=pose(22,25,35,22,2.6,0),
 PD=pose(31,8,21,43,4.9,0),PE1=pose(60,10,25,60,5.2,0),PE2=pose(83,9.5,20,71,5,0),PE3=pose(94,9.5,18,81,5,0),PF=pose(98,14,30,98,7,0),PG=pose(103,8,21,115,5,0),
 PH=pose(124,34,44,124,34,0),PI=pose(119,16,29,136,7.6,0),PJ=pose(150,8.6,15,150,3.1,-4),PK=pose(186,21,31,186,2.2,0),PL=pose(226,17,31,212,8.4,0),PM=pose(238,18,1.15,238,0,1.15,0,0,-1);
const sh=(P,dx=0,dy=0,dz=0)=>{const q=[...P];q[0]+=dx;q[3]+=dx;q[1]+=dy;q[4]+=dy;q[2]+=dz;return q};
setCamera([[0,sh(PA,0,0,3)],[8.3,PA],[10.3,sh(PB,-5,0,0)],[13.8,sh(PB,-2.4)],[22.9,PB],[27.4,sh(PB,1.2,.6,2)],[29.7,sh(PB,1.6,-3,2)],
 [33.3,PC1],[35.4,sh(PC1,.8)],[37,PC2],[40.4,sh(PC2,2)],[42.1,PC3],[43.4,sh(PC3,1,1,1)],[45.3,PD],[51.6,sh(PD,1)],[53.2,PE1],[55.8,sh(PE1,.8)],
 [57.3,PE2],[62.8,sh(PE2,.8)],[64.6,PE3],[69.2,sh(PE3,.8)],[71,PF],[81.8,sh(PF,1.2,0,-1.2)],[83.7,PG],[94.6,sh(PG,1.2)],[96.5,PH],[109.4,sh(PH,1,0,-1.5)],
 [111.8,PI],[132.3,sh(PI,1.6)],[134.2,PJ],[142.8,sh(PJ,.8)],[144.9,PK],[157.8,sh(PK,1.2,.6,.6)],[159.7,PL],[173.6,sh(PL,1.4,0,-1)],[176,PM],[182.5,sh(PM,0,-.7)]]);

/* ===== the throughline itself: timed waypoints ===== */
const CUR=[438,707]; // where the agent's cursor sits on screen at PA
const way=[[8.1,screenPoint(PA,CUR[0],CUR[1],20)],[8.65,screenPoint(PA,760,930,20)],[9.35,screenPoint(PA,1700,640,22)],[10.3,screenPoint(PB,-100,420,28)],[11.2,screenPoint(PB,500,560,28)],
 [14,screenPoint(PB,860,860,28)],[18,screenPoint(PB,1180,240,28)],[22.5,screenPoint(PB,1560,820,28)],[27,screenPoint(PB,1500,560,25)],[29.6,V3(-12,72,20)],[31.2,V3(-10,30,8)],[32.5,V3(-6,3,2)]];
{const lanePts=[[33.6,2,.7,4],[35.5,8,.7,-4],[37.6,15,.7,5],[40,21,.8,-5],[42,28,.8,5],[44,36,.8,-3],[45.4,42,1.0,5],[49,47,.8,-4],[52.4,56,.8,4],[53.8,62,.8,-4],[57.5,70,1,4],[61,75,.8,-5],[64.4,80,1,4],[68,87,.8,-4],
 [70.8,95,1,1.5],[75,101,.8,-5],[80.5,107,.8,1],[83.7,113,1,-4],[88,117,1,5],[93.8,119,3,2]];
 for(const[t,x,y,z]of lanePts)way.push([t,V3(x,y,z)]);
 way.push([95.9,V3(112,24,-6)],[97.2,V3(113,37,-4)],[101.6,V3(124,34.4,-1)],[103,V3(133,38,-2)],[108.6,V3(138,30,-4)],[110.7,V3(131,10,2)],[112,V3(132,1,5)],[117,V3(137,.8,-5)],[124,V3(141,.8,5)],[130.5,V3(144,.8,-5)],
 [134.6,V3(148.5,.5,2.6)],[139.5,V3(155,.5,2.4)],[143,V3(163,.8,4)],[145,V3(172,.8,-6)],[149,V3(180,.8,6)],[153,V3(188,.8,-6)],[157.5,V3(198,.8,5)],[160,V3(206,.8,-5)],[166,V3(214,.8,5)],[172.2,V3(224,.8,-3)]);
 const k=1/6,m=(X,Y)=>V3(238+(X-33)*k,.35,(Y-32)*k),bz=(a,b,c,d,s)=>[0,1].map(i=>(1-s)**3*a[i]+3*s*(1-s)**2*b[i]+3*s*s*(1-s)*c[i]+s**3*d[i]);
 const B=[[[10,46],[20,46],[22,20],[30,20]],[[30,20],[38,20],[40,44],[46,44]],[[46,44],[52,44],[52,22],[56,18]]];
 way.push([174.6,V3(231.5,.35,m(10,46).z)]);
 for(let i=0;i<=30;i++){const j=Math.min(2,Math.floor(i/10)),q=bz(...B[j],i/10-j);way.push([175.3+1.7*i/30,m(q[0],q[1])])}}
const main=new Ribbon(way.map(w=>w[1]),{seg:5200,w:.085,glow:9}),head=spark(3.4);main.u.hot.value=.006;
const headAt=t=>{let i=0;while(i<way.length-2&&t>way[i+1][0])i++;return clamp((i+clamp((t-way[i][0])/(way[i+1][0]-way[i][0])))/(way.length-1))};
const NW=way.length-1,logoU=(NW-30)/NW;
on(t=>{const h=headAt(t),fin=p(t,175.2,1.4,E.io);main.set(h,t>8.05?1:0,Math.max(0,h-lerp(.42,31.5/NW,p(t,174.6,2,E.io))));if(fin>0)main.u.tail.value=Math.max(main.u.tail.value,lerp(0,logoU,p(t,176.6,.9,E.io)));
 main.u.w.value=lerp(.06,.2,fin);main.u.glow.value=lerp(9,2.6,fin);
 head.position.copy(main.curve.getPoint(h));const c=camAt(t),D=Math.hypot(c[0]-head.position.x,c[1]-head.position.y,c[2]-head.position.z);
 head.visible=t>8;const beat=.5+.5*Math.cos((t/BAR*4%1)*Math.PI*2);head.scale.setScalar(clamp(D*.085,1.1,4)*p(t,8,.4,E.back)*(1+.12*beat)*(t>176.9?lerp(1,.9,p(t,176.9,.5)):1));
 U.lane.value.fill(1);U.dim.value=1;U.pulse.value=t>32.5?.26*Math.exp(-((t/BAR*2)%1)*4):0;U.hit.value.set(0,0,0,0);U.scan.value=-999;U.gap.value=0;U.grid.value=p(t,29.5,3)});

/* ===== A. the question ===== */
const bar=(s='')=>`<div class="bar"><i></i><i></i><i></i><span class="mut" style="font-size:22px;margin-left:14px">${s}</span></div>`;
{const T1=panel(PA,{x:960,y:520,w:1240,h:640,d:20,html:`<div class="card term">${bar('your agent')}
 <div class="ln"><span class="gold">❯ </span><span class="q1"></span></div><div class="out"></div><div class="ln q2w" style="margin-top:20px"><span class="gold">❯ </span><span class="q2"></span></div><div class="ln ans"></div><div class="ln q3" style="margin-top:20px"><span class="gold">❯ </span></div></div>`});
 const out=[['Reading 214 files'],['Extracting invoice service'],['1,308 tests passed',1],['Pull request opened',1]];
 T1.$('.out').innerHTML=out.map(o=>`<div class="ln" style="color:${o[1]?'var(--good)':'var(--ink2)'}">${o[1]?'✓':'●'} ${o[0]}</div>`).join('');const L=[...T1.$('.out').children];
 const cur=panel(PA,{x:CUR[0],y:CUR[1],w:17,h:35,d:20,html:'<span class="cur" style="display:block"></span>'});
 on(t=>{const a=io(t,.1,9.1,.9,.8);T1.set(a,{z:lerp(-160,0,p(t,0,2.5)),rx:lerp(.12,0,p(t,0,3)),ry:lerp(-.1,.0,p(t,0,6,E.io))});if(t>10)return cur.set(0);
  T1.$('.q1').textContent=type('refactor billing and get the tests green',t,.55,1.2);L.forEach((l,i)=>{const k=p(t,1.9+i*.42,.35);l.style.opacity=k;l.style.transform=`translateX(${(1-k)*-14}px)`});
  T1.$('.q2w').style.opacity=t>4.2?1:0;T1.$('.q2').textContent=type('what did I promise Priya?',t,4.5,1.3);
  T1.$('.q3').style.opacity=t>7.05?1:0;const A=T1.$('.ans');if(t<5.85)A.textContent='';else if(t<6.35){A.style.color='var(--mut)';A.textContent='·'.repeat(1+Math.floor((t-5.85)*7)%4)}else{A.style.color='var(--bad)';A.textContent=type("I don't have anything saved about that.",t,6.35,.75)}
  cur.set(t>7.1&&t<8.2?((t*2.4%1)<.6||t>7.75?1:0):0,{s:t>7.75?1+.5*p(t,7.75,.4):1})});}

/* ===== B. three kinds of memory ===== */
{const cw=520,mk=(x,ti,body,ry)=>panel(PB,{x,y:520,w:cw,h:590,d:20,ry,html:`<div class="card" style="padding:34px 36px"><div class="serif" style="font-size:46px;margin-bottom:24px">${ti}</div>${body}</div>`});
 const chips=['Prefers window seats','Has a dog called Biscuit','Works in design','Likes short answers'];
 const c1=mk(370,'Saved notes',chips.map((c,i)=>`<div class="n" style="background:#1b2029;border-radius:12px;padding:19px 22px;margin-bottom:17px;font-size:28px">${c}</div>`).join(''),.16);
 const md=['# About Jordan','- Works in design','- Vegetarian','- Uses pnpm, not npm','# Projects','- Kiln website redesign','- Trip in spring?','# Rules','- Keep replies short'];
 const c2=mk(960,'MEMORY.md',`<div class="mono" style="font-size:25px;line-height:45px;position:relative"><div class="abs sw" style="left:-20px;right:-20px;height:46px;background:rgba(217,166,74,.17);border-left:4px solid var(--gold)"></div>${md.map(l=>`<div style="color:${l[0]=='#'?'var(--gold)':'var(--ink2)'}">${l}</div>`).join('')}</div>`,0);
 const nd=[[225,60,'Jordan'],[70,170,'Priya'],[370,165,'Maya'],[130,310,'Pottery'],[330,330,'Cabin trip'],[225,205,'Friends']],ed=[[0,1],[0,2],[0,5],[5,1],[5,2],[1,3],[2,4],[0,4],[5,3]];
 const c3=mk(1550,'Agent-written wiki',`<svg width="448" height="410" style="overflow:visible">${ed.map(([a,b])=>`<line x1="${nd[a][0]}" y1="${nd[a][1]}" x2="${nd[b][0]}" y2="${nd[b][1]}" stroke="#5b6478" stroke-width="2.5" pathLength="1" stroke-dasharray="1"/>`).join('')}${nd.map(n=>`<g><rect x="${n[0]-74}" y="${n[1]-29}" width="148" height="58" rx="11" fill="#1b2029" stroke="#3b4454" stroke-width="1.5"/><text x="${n[0]}" y="${n[1]+9}" fill="#ece9e2" font-size="25" font-family="Geist" text-anchor="middle">${n[2]}</text></g>`).join('')}</svg>`,-.16);
 const cap=panel(PB,{x:960,y:925,w:1500,d:19,html:`<div class="serif" style="font-size:66px;text-align:center;text-shadow:0 0 30px #07090c,0 0 12px #07090c">Mostly, notes the AI wrote.</div>`});
 const lost=panel(PB,{x:1255,y:500,w:560,h:136,d:17.5,html:`<div class="card" style="border-color:var(--gold);padding:20px 28px"><div style="font-size:23px;color:var(--gold);margin-bottom:6px">Priya · Signal · Nov 2</div><div style="font-size:31px">Send me the pottery photos?</div></div>`});
 on(t=>{const b=v.b2,foc=[[b,b+2.1],[b+2.3,b+5.1],[b+5.4,b+9.3]],gone=p(t,29.4,1.0,E.in);
  [c1,c2,c3].forEach((c,i)=>{const e=p(t,v.b1+2.0+i*.33,.8,E.back),f=io(t,foc[i][0],foc[i][1],.5,.5),any=t>b&&t<b+9.3;
   c.set(Math.min(e,1)*(1-gone)*(t<v.b1?0:1),{y:(1-e)*160-f*14+gone*-260,z:(1-e)*-300+f*90,ry:0});c.el.style.filter=any?`brightness(${lerp(.5,1,f)})`:(t>24.6?`brightness(${lerp(1,.62,p(t,24.6,.8))})`:'none')});
  c1.$$('.n').forEach((n,i)=>{const k=p(t,b+.25+i*.32,.4,E.back);n.style.opacity=t<b?0:Math.min(1,k);n.style.transform=`scale(${k})`});
  const s=((t-b-2.9)/.85);c2.$('.sw').style.opacity=t>b+2.85&&t<b+5.4?1:0;c2.$('.sw').style.top=clamp((s%1),0,1)*360+'px';
  c3.$$('line').forEach((l,i)=>l.style.strokeDashoffset=1-p(t,b+6.9+i*.17,.5));c3.$$('g').forEach((g,i)=>g.style.opacity=t<b+5.4?0:p(t,b+5.9+i*.17,.4));
  cap.set(io(t,v.b3+1.3,29.7,.6,.4),{y:(1-p(t,v.b3+1.3,.7))*40});
  const f=Math.max(0,t-v.b3-5.6);lost.set(io(t,v.b3+3.4,31.2,.5,.5),{y:lerp(-560,0,p(t,v.b3+3.4,1.2))+f*f*430,rx:0,ry:.0,z:0,rz:f*.09})})}

/* ===== C. the record ===== */
{const h=panel(PC1,{x:960,y:300,w:1500,d:20,html:`<div class="serif h1" style="text-align:center">Keep the <i class="gold">real thing.</i></div>`});
 on(t=>h.set(io(t,v.c1+1.6,36.0,.6,.4),{y:(1-p(t,v.c1+1.6,.8))*50,z:p(t,33,4,E.lin)*60}));
 const cue={signal:.5,email:.91,cal:1.36,voice:1.85,claude:3.68,codex:4.42,sleep:4.9,places:5.1,notes:5.3};
 LANES.forEach(([k,c,n])=>{const L=panel(PC2,{x:0,y:0,w:460,html:`<div class="lane" style="justify-content:flex-end">${n}${dot(c)}</div>`,d:24});
  const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.5,0,0));L.base.p.set(3.6,.75,laneZ(k));L.base.q.copy(q);L.base.k=.0185;const a=v.c2+cue[k];
  on(t=>{L.set(io(t,a-.05,41.9,.35,.5),{x:(1-p(t,a-.05,.5))*-90});})});
 const tag=panel(PC3,{x:960,y:160,w:1500,d:22,html:`<div class="serif" style="font-size:88px;text-align:center;text-shadow:0 0 30px #07090c">One database. <i class="gold">Your computer.</i></div>`});
 on(t=>{tag.set(io(t,v.c2+6.2,44.7,.5,.4),{y:(1-p(t,v.c2+6.2,.8))*50});if(t>36&&t<45){U.scan.value=lerp(-10,70,p(t,v.c2+5.6,2.6,E.io));U.scanW.value=3;}if(t>32&&t<46)U.pulse.value+=.3*io(t,33,46,2,1)})}
const box=new Ribbon(0,{curve:{getPoint:u=>{const q=u*4%4,a=-18,b=62,c=9.6,y=.1;return q<1?V3(lerp(a,b,q),y,c):q<2?V3(b,y,lerp(c,-c,q-1)):q<3?V3(lerp(b,a,q-2),y,-c):V3(a,y,lerp(-c,c,q-3))}},seg:400,w:.05,glow:7});
on(t=>box.set(p(t,v.c2+5.9,1.6,E.io),.8*io(t,41,45.4,.1,.8)));

/* ===== D. nothing overwritten ===== */
{const title=panel(PD,{x:960,y:170,w:1700,d:21,html:`<div class="serif h1" style="text-align:center">Nothing gets overwritten.</div>`});
 const card=(x,y,ver,txt,hash,c='var(--line)')=>panel(PD,{x,y,w:800,h:250,d:19,s:1.16,html:`<div class="card" style="border-color:${c}"><div class="hd" style="justify-content:space-between"><span style="display:flex;gap:14px;align-items:center">${dot(col('signal'))}You → Priya</span><span class="mono gold">${ver}</span></div><div style="padding:24px 34px 0;font-size:38px">${txt}</div><div class="mono mut" style="font-size:22px;padding:14px 34px">sha-256 ${hash}</div></div>`});
 const c1=card(730,520,'version 1','Dinner at 7, usual place','9f2c…e41a'),c2=card(730,520,'version 2','Dinner at <b class="gold">7:30</b>, usual place','41b7…08dd','var(--gold)');
 const note=panel(PD,{x:1545,y:610,w:470,h:200,d:19,s:1.16,ry:-.12,html:`<div class="card" style="border-style:dashed;border-color:#5cbf8f;padding:26px 30px"><div style="color:var(--good);font-size:25px;margin-bottom:10px">Your fix</div><div style="font-size:33px">This was for Saturday</div></div>`});
 const a=v.d1;on(t=>{title.set(io(t,a+.3,52.6,.6,.5),{y:(1-p(t,a+.3,.7))*50});const up=p(t,a-.4,.9,E.back),s=p(t,a+2.0,.9,E.io);
  c1.set(io(t,a-.4,52.5,.4,.5),{y:(1-up)*380-s*80,x:-s*110,z:-s*220});c1.el.style.filter=`brightness(${lerp(1,.62,s)})`;c2.set(io(t,a+1.9,52.5,.4,.5),{y:lerp(300,70,p(t,a+1.9,.9,E.back)),x:60*p(t,a+1.9,.9)});
  note.set(io(t,a+4.5,52.5,.4,.5),{x:(1-p(t,a+4.5,.8))*180});if(t>43&&t<53)U.hit.value.set(41.5,laneZ('signal'),io(t,44,52.4,.6,.6),.6)})}

/* ===== E. find ===== */
{const ti=panel(PE1,{x:960,y:330,w:900,d:20,html:`<div class="tool" style="text-align:center;font-size:150px">find</div>`}),
 q=panel(PE1,{x:960,y:560,w:1120,h:124,d:18.5,html:`<div class="card" style="display:flex;align-items:center;padding:0 40px;font-size:44px;border-color:var(--gold);border-radius:62px"><svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#d9a64a" stroke-width="2.2" style="margin-right:26px"><circle cx="10.5" cy="10.5" r="7"/><path d="M16 16l5.5 5.5" stroke-linecap="round"/></svg><span class="s"></span><span class="cur" style="height:46px;width:4px;margin-left:5px"></span></div>`});
 on(t=>{ti.set(io(t,v.e1+2.7,56.9,.4,.5),{y:(1-p(t,v.e1+2.7,.6))*50});q.set(io(t,v.e1+.7,57,.5,.5),{z:(1-p(t,v.e1+.7,.6))*-200});q.$('.s').textContent=type('cabin trip dates',t,v.e1+1.3,1.1);
  if(t>55&&t<59){U.scan.value=lerp(38,95,p(t,55.4,2.4,E.io));U.scanW.value=2.6}if(t>56&&t<70){const f=io(t,57,69.5,.6,.6);U.hit.value.set(t<64?70.5:79.5,laneZ(t<64?'signal':'email'),f,.6)}});
 const ch=[['…the 21st to the 23rd…',480,330,-.1],['…cabin has a wood stove…',1330,270,.07],['…dates still work for…',1010,520,-.04]].map(([s,x,y,r])=>panel(PE2,{x,y,w:520,h:104,d:18,rz:r,html:`<div class="card" style="display:grid;place-items:center;font-size:32px;color:var(--ink2);border-style:dashed">${s}</div>`}));
 ch.forEach((c,i)=>on(t=>{const x=p(t,v.e2+1.35,.5,E.in);c.set(io(t,v.e2+.1+i*.18,v.e2+1.95,.3,.3),{y:x*500,rz:x*(i-1||.6)*.8,s:lerp(.7,1,p(t,v.e2+.1+i*.18,.4,E.back))})}));
 const m=(w,c,tm,x,k='')=>`<div class="msg ${k}"><time>${tm}</time><div><span class="who" style="color:${c}">${w}</span><span class="tx">${x}</span></div></div>`;
 const ep=panel(PE2,{x:960,y:500,w:1130,h:516,d:19,s:1.24,html:`<div class="card"><div class="hd">${dot(col('signal'))}Signal · You and Maya · Sat, Mar 14</div><div style="padding-top:14px">${m('Maya','var(--signal)','18:02','Ok cabin weekend. Are we locking dates?')}${m('You (owner)','var(--good)','18:04','How about the 21st to the 23rd?','hit')}${m('Maya','var(--signal)','18:05','Perfect, I’ll book it')}${m('You (owner)','var(--good)','18:05','Amazing')}</div></div>`});
 const nx=panel(PE2,{x:960,y:905,w:760,d:17.6,html:`<div style="display:flex;justify-content:center"><span class="tag" style="border-color:var(--gold);color:var(--gold);font-size:29px;padding:14px 26px">newer match: email, Mar 16</span></div>`});
 on(t=>{const a=v.e2+1.75;ep.set(io(t,a,69.4,.6,.5),{y:(1-p(t,a,.8,E.back))*260,rx:(1-p(t,a,.9))*.5});ep.el.style.filter=t>64?`brightness(${lerp(1,.6,p(t,66,.8))})`:'none';
  const M=ep.$$('.msg');M.forEach((e,i)=>{const h=i==1;e.style.opacity=p(t,a+.25+(h?0:.35+Math.abs(i-1)*.15),.4);});M[1].style.background=`rgba(217,166,74,${.17*p(t,a+.4,.5)})`;M[1].style.boxShadow=`inset 5px 0 0 rgba(217,166,74,${p(t,a+.4,.5)})`;
  const w=p(t,v.e2+3.9,.3)*(1-p(t,v.e2+4.7,.5)),d=p(t,v.e2+4.8,.3)*(1-p(t,v.e2+5.7,.6));ep.$$('.who').forEach(e=>e.style.filter=`brightness(${1+w*.9})`);ep.$$('time').forEach(e=>{e.style.color=d>.1?'var(--gold)':'';});
  nx.set(io(t,v.e3+3.0,67.3,.4,.4),{x:(1-p(t,v.e3+3.0,.6))*-120})});
 const em=panel(PE3,{x:1000,y:390,w:1080,h:400,d:18,s:1.24,html:`<div class="card" style="border-color:var(--gold)"><div class="hd">${dot(col('email'))}Email · Maya Okafor · Mon, Mar 16</div><div style="padding-top:14px">${m('Maya','var(--email)','09:12','That weekend clashes with my sister’s visit.<br>Could we do the 28th to the 30th?')}${m('You (owner)','var(--good)','09:40','Works for me')}</div></div>`});
 const res=panel(PE3,{x:1000,y:800,w:1000,h:160,d:17,html:`<div class="serif card" style="font-size:88px;display:flex;justify-content:center;align-items:center;border-radius:75px"><span class="o mut" style="position:relative">21–23<i class="abs" style="left:-8px;top:54%;height:6px;background:var(--bad);width:0"></i></span><span class="n gold" style="margin-left:56px">28–30 March</span></div>`});
 on(t=>{const a=v.e3+3.55;em.set(io(t,a,69.9,.6,.5),{x:(1-p(t,a,.9))*620,ry:(1-p(t,a,1))*-.6});res.set(io(t,v.e3+2.4,69.9,.4,.5));res.$('i').style.width=p(t,v.e3+4.6,.35)*108+'%';res.$('.n').style.opacity=p(t,v.e3+4.95,.35);})}

/* ===== F. timeline ===== */
{const ti=panel(PF,{x:960,y:140,w:1100,d:21,html:`<div class="tool" style="text-align:center">timeline</div>`});on(t=>ti.set(io(t,69.8,82.3,.5,.5),{y:(1-p(t,69.8,.6))*50}));
 const CN=[4,6,12,5,3,8,5],CX=[.03,.16,.33,.49,.62,.78,.955],mo='Jan Feb Mar Apr May Jun Jul Aug Sep Oct'.split(' '),PWd=1620,wd=['migraine','bad headache','head is killing me'];let D=[],n=0;
 CN.forEach((c,i)=>{for(let j=0;j<c;j++,n++)D.push({i,j,sx:rnd(n+3)*PWd,sy:20+rnd(n*1.7+8)*440,w:n%4==0?wd[(n/4)%3]:''})});
 const B=panel(PF,{x:960,y:610,w:PWd,h:640,d:20,html:`<div class="abs" style="left:0;right:0;top:530px;height:2px;background:#5b6478"></div>${mo.map((m,i)=>`<div class="abs mut" style="top:548px;left:${i/9.35*PWd}px;font-size:26px">${m}</div>`).join('')}${CN.map((c,i)=>`<div class="abs r" style="left:${CX[i]*PWd-58}px;top:-0px;width:116px;border-radius:58px;border:2.5px solid var(--gold);background:rgba(217,166,74,.1)"></div>`).join('')}${D.map(d=>`<div class="abs d" style="left:0;top:0"><i style="position:absolute;left:-13px;top:-13px;width:26px;height:26px;border-radius:50%;background:var(--signal)"></i>${d.w?`<span class="abs" style="left:24px;top:-19px;font-size:28px;color:var(--ink);text-shadow:0 0 10px #07090c,0 0 5px #07090c">${d.w}</span>`:''}</div>`).join('')}`});
 const num=panel(PF,{x:960,y:960,w:1600,d:18,html:`<div style="text-align:center;font-size:58px;text-shadow:0 0 24px #07090c,0 0 10px #07090c" class="serif"><span class="a"></span></div>`});
 const once=panel(PF,{x:1020,y:330,w:560,d:17,html:`<div class="serif" style="font-size:74px;white-space:nowrap;text-shadow:0 0 24px #07090c,0 0 10px #07090c">12 texts, <i class="gold">1 migraine</i></div>`});
 const de=B.$$('.d'),rr=B.$$('.r'),g=v.f1+5.3;
 on(t=>{B.set(io(t,70.1,82.4,.4,.5),{rx:-.05});if(t<69||t>83)return;const bad=p(t,v.f2+.1,.6),col1=p(t,v.f2+2.05,.6,E.io);
  D.forEach((d,q)=>{const a=p(t,v.f1+1.9+rnd(q)*2.4,.5,E.back),k=p(t,g+rnd(q+50)*.5,1.0,E.io),per=d.i==2?2:1,tx=CX[d.i]*PWd+(CN[d.i]>5?(d.j%2?17:-17):0),row=CN[d.i]>5?Math.floor(d.j/2):d.j,ty=498-row*34;
   let x=lerp(d.sx,tx,k),y=lerp(d.sy+Math.sin(t*1.3+q)*9,ty,k);if(d.i==2){x=lerp(x,CX[2]*PWd,col1);y=lerp(y,498,col1)}
   const s=a*(d.i==2?1+col1*.5:1);de[q].style.transform=`translate(${x}px,${y}px) scale(${s})`;de[q].style.opacity=(t<v.f1+1.9?0:Math.min(1,a))*(d.i==2?1:lerp(1,.35,bad));const w=de[q].children[1];if(w)w.style.opacity=1-p(t,g-.1,.5)});
  rr.forEach((r,i)=>{const rows=CN[i]>5?Math.ceil(CN[i]/2):CN[i],hh=lerp(rows*34+46,80,i==2?col1:0);r.style.height=hh+'px';r.style.top=(538-hh)+'px';r.style.opacity=p(t,g+1.2+i*.07,.4)*(i==2?1:lerp(1,.35,bad))});
  const c=Math.round(43*clamp((t-v.f1-1.5)/2.8));num.$('.a').innerHTML=t<g+1.1?`${c} matches`:`43 matches → <span class="gold">7 migraines</span>`;
  num.set(io(t,v.f1+1.9,82.3,.4,.5));once.set(io(t,v.f2+.2,82.3,.4,.5),{x:(1-p(t,v.f2+.2,.6))*80});
  U.dim.value=lerp(1,.38,io(t,70.2,82.6,1,1));U.scan.value=lerp(60,140,p(t,v.f1+4.2,2.4,E.io));U.scanW.value=6})}

/* ===== G. orient + sql ===== */
{const a=v.g1,g2=v.g2,ti=panel(PG,{x:960,y:130,w:1100,d:21,html:`<div class="tool" style="text-align:center"><span></span></div>`});on(t=>{ti.set(io(t,82.7,95.1,.4,.4));ti.$('span').textContent=t<g2-.05?'orient':'sql'});
 const tile=(x,ry,h,b)=>panel(PG,{x,y:530,w:520,h:460,d:19,ry,html:`<div class="card" style="padding:34px 36px"><div class="mut" style="font-size:27px;margin-bottom:22px">${h}</div>${b}</div>`});
 const row=(a,b)=>`<div style="padding:15px 0;border-top:1.5px solid #1f2530"><div style="font-size:35px">${a}</div><div class="mut" style="font-size:25px">${b}</div></div>`;
 const pts=[6.4,7.1,6.8,7.6,7.2,5.9,7.3].map((h,i)=>[i*73,190-(h-5.4)*75]);
 const T3=[tile(375,.26,'Coming up',row('Dentist','Tue 9:30')+row('Pottery class','Thu 18:00')+row('Dinner with Priya','Sat 19:30')),
  tile(960,0,'Waiting on you',row('Sam: venue deposit','Signal, yesterday')+row('Priya: cover letter','voice note, by Friday')),
  tile(1545,-.26,'Sleep, last 7 nights',`<div class="serif" style="font-size:86px;line-height:1">7 h 18 m</div><svg width="446" height="215" style="overflow:visible;margin-top:26px"><path d="M${pts.map(q=>q.join(',')).join('L')}" fill="none" stroke="#ee7f78" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" pathLength="1" stroke-dasharray="1"/>${pts.map(q=>`<circle cx="${q[0]}" cy="${q[1]}" r="8" fill="#ee7f78"/>`).join('')}</svg>`)];
 const cs=[a+2.1,a+3.0,a+4.1];T3.forEach((c,i)=>on(t=>{const k=p(t,cs[i],.7,E.back),o=p(t,g2-.2,.5,E.in);c.set(Math.min(1,k)*(1-o)*(t<cs[i]?0:1),{y:(1-k)*320,z:(1-k)*-200-o*500});if(i==2){c.$('path').style.strokeDashoffset=1-p(t,cs[2]+.2,.9,E.io);c.$$('circle').forEach((q,j)=>q.style.opacity=t>cs[2]+.25+j*.1?1:0)}}));
 const code=['SELECT date_trunc(\'week\', happened_at) AS week,','       round(avg(duration_hours)::numeric, 2) AS hours','FROM api.ch_health_sleep','GROUP BY 1 ORDER BY 1'],hl=s=>s.replace(/(SELECT|FROM|GROUP BY|ORDER BY|AS)\b/g,'<span class="gold">$1</span>');
 const q=panel(PG,{x:960,y:555,w:1500,h:680,d:18.6,html:`<div class="card" style="padding:36px 48px"><div class="mono c" style="font-size:33px;line-height:50px;white-space:pre;height:216px"></div><svg width="1400" height="370" style="overflow:visible"></svg><span class="tag abs" style="right:40px;top:140px;font-size:27px;color:var(--good);border-color:var(--good)">read-only: can’t change anything</span></div>`});
 const bars=Array.from({length:52},(_,i)=>7.1+.75*Math.sin(i/4.6)+(rnd(i)-.5)*.5);q.$('svg').innerHTML=bars.map((b,i)=>`<rect x="${i*27}" width="19" rx="4" fill="#ee7f78"/>`).join('')+'<line x1="0" x2="1400" y1="350" y2="350" stroke="#3b4454" stroke-width="2"/>';const R=[...q.$('svg').children];
 on(t=>{q.$('.tag').style.opacity=p(t,g2+4.9,.3);q.$('.tag').style.transform=`scale(${lerp(1.7,1,p(t,g2+4.9,.45,E.back))})`;q.set(io(t,g2,95.3,.5,.5),{y:(1-p(t,g2,.7))*160,rx:(1-p(t,g2,.8))*-.4});const full=code.join('\n'),k=type(full,t,g2+.8,1.8);q.$('.c').innerHTML=k.split('\n').map(hl).join('\n');bars.forEach((b,i)=>{const h=(b-4.8)*98*p(t,g2+2.9+i*.018,.7,E.back);R[i].setAttribute('y',350-Math.max(0,h));R[i].setAttribute('height',Math.max(0,h))})})}

/* ===== H. people ===== */
{const a=v.h1,stars=[['Maya',250,250,44],['Dev',1640,240,38],['Theo',310,850,36],['Samuel',1690,800,28],['Noor',1190,150,24],['Lena',660,180,22]];
 stars.forEach(([n,x,y,r],i)=>{const s=panel(PH,{x,y,w:320,d:30+i*3,html:`<div style="text-align:center"><div style="width:${r*2.2}px;height:${r*2.2}px;margin:0 auto 10px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#ffdf9c,#d9a64a 60%,#a8761f);box-shadow:0 0 70px 16px rgba(217,166,74,.28)"></div><span class="mut" style="font-size:32px">${n}</span></div>`});on(t=>s.set(io(t,a+.1+i*.14,103.3,.8,.5)*.75,{y:Math.sin(t*.6+i)*10}))});
 const ids=[['signal','+1 555 0141',430,540,2.16],['email','priya@solstice.example',1490,470,2.87],['voice','',960,850,4.02]];
 ids.forEach(([k,s,x,y,w],i)=>{const P=panel(PH,{x,y,w:560,h:110,d:19,html:`<div class="card" style="display:flex;align-items:center;justify-content:center;gap:20px;overflow:visible;border-radius:55px;border-color:${col(k)};font-size:33px">${dot(col(k))}${s||Array.from({length:26},(_,j)=>`<i class="w" style="width:8px;flex:none;margin:0 -7px;border-radius:4px;background:${col('voice')}"></i>`).join('')}</div>`});
  on(t=>{const e=p(t,a+w-.1,.6,E.back),m=p(t,a+4.95,.75,E.in);P.set(t<a+w-.1?0:Math.min(1,e)*(1-p(t,a+5.55,.2)),{x:lerp(0,960-x,m),y:lerp((1-e)*60,470-y,m),s:lerp(1,.25,m)});P.$$('.w').forEach((b,j)=>b.style.height=12+46*Math.abs(Math.sin(t*7+j*.9)*Math.sin(j*.6+t*2))+'px')})});
 const pr=panel(PH,{x:960,y:510,w:900,d:19,html:`<div style="text-align:center"><div style="width:190px;height:190px;margin:0 auto 26px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff0c8,#e4b256 55%,#a8761f);box-shadow:0 0 140px 50px rgba(217,166,74,.4)"></div><span class="serif" style="font-size:92px;text-shadow:0 0 30px #07090c">Priya Raman</span></div>`});
 const tm=panel(PH,{x:960,y:640,w:1240,h:500,d:18,html:`<div class="card term">${bar('your agent, with Throughline')}<div class="ln"><span class="gold">❯ </span><span class="q"></span></div><div class="an" style="margin-top:22px;font-family:Geist;font-size:43px">Send her <b class="gold">the photos from pottery class</b>.</div><div class="src" style="margin-top:34px;border:1.5px solid var(--line);border-left:6px solid ${col('signal')};border-radius:12px;padding:20px 28px;font-family:Geist;background:#0c1016"><div class="mut" style="font-size:24px;margin-bottom:6px">Signal · Priya · Nov 2 · original record</div><div style="font-size:34px">Send me the pottery photos? <span class="mut">You:</span> yes, promise</div></div></div>`});
 on(t=>{const b=v.h2,k=p(t,a+5.5,.6,E.back),u=p(t,b-.35,.8,E.io);pr.set(t<a+5.5?0:Math.min(1,k)*(1-p(t,109.9,.6,E.in)),{s:lerp(k,.5,u),y:-u*330});tm.set(io(t,b-.2,110.8,.6,.6),{y:(1-p(t,b-.2,.8))*300});
  tm.$('.q').textContent=type('what did I promise Priya?',t,b+1.33,.95);tm.$('.an').style.opacity=p(t,b+3.3,.35);const s=p(t,b+5.05,.5);tm.$('.src').style.opacity=s;tm.$('.src').style.transform=`translateY(${(1-s)*30}px)`})}

/* ===== I. understanding, built on the record ===== */
{const a=v.i1,hd=panel(PI,{x:960,y:330,w:1600,d:22,html:`<div class="serif h1" style="text-align:center">Now, <i class="gold">make sense</i> of it all.</div>`});on(t=>hd.set(io(t,a+1.3,v.i2+.3,.6,.4),{y:(1-p(t,a+1.3,.7))*50}));
 const cs=[v.i2-.05,v.i3-.05,v.i4-.05,133];
 const lens=[['Piranesi','Theo','Signal, Aug 9'],['The Overstory','Maya','Email, Sep 21'],['Project Hail Mary','Dev','Voice note, Oct 4'],['A Psalm for the Wild-Built','Priya','Signal, Nov 18']];
 const L=panel(PI,{x:960,y:430,w:1220,h:560,d:19,s:1.18,html:`<div class="card"><div class="hd" style="font-size:36px;color:var(--ink)"><b class="serif" style="font-size:50px">Lens</b><span class="q" style="color:var(--gold)"></span></div><table style="margin-top:8px"><tr><th>Book<th>Who<th>Source</tr>${lens.map(r=>`<tr class="r"><td style="font-size:34px">${r[0]}<td>${r[1]}<td class="mono gold" style="font-size:25px">${r[2]}</tr>`).join('')}</table></div>`});
 const C=(n)=>`<sup class="ci mono" style="font-size:22px;color:#07090c;background:var(--gold);border-radius:6px;padding:3px 9px;line-height:1.1;vertical-align:8px;margin-left:10px">${n}</sup>`;
 const G=panel(PI,{x:960,y:430,w:1300,h:570,d:19,s:1.18,html:`<div class="card" style="padding:38px 48px"><div style="display:flex;justify-content:space-between"><b class="serif" style="font-size:54px;font-weight:400">Cabin weekend</b><span class="tag" style="height:46px">Page</span></div><div style="font-size:33px;line-height:58px;margin:16px 0 22px"><div class="l">Four friends, three nights, one wood stove.${C(1)}</div><div class="l">Moved a week later for Maya’s sister’s visit.${C(2)}</div></div>
  <div class="tl" style="border-left:3px solid #3b4454;padding-left:30px;font-size:30px;line-height:55px"><div class="l"><span class="mono gold" style="font-size:25px">Mar 14 </span> Dates agreed: 21st to 23rd${C(3)}</div><div class="l"><span class="mono gold" style="font-size:25px">Mar 16 </span> Changed to 28th to 30th${C(4)}</div></div>
  <div class="bad" style="margin-top:26px;border:2px solid var(--bad);border-radius:12px;padding:16px 24px;font-size:30px;color:var(--bad)">✕ <span style="text-decoration:line-through">“Theo paid for everything.”</span>&nbsp; Rejected: no real source</div></div>`});
 const K=panel(PI,{x:960,y:430,w:1260,h:520,d:19,s:1.18,html:`<div class="card"><div class="hd">${dot(col('voice'))}Voice note · Kitchen, Saturday evening<span class="tag" style="margin-left:auto">Classifier: is it media?</span></div><div style="padding-top:12px">${[['0:04','Jordan','Should we pick up the bowls before the 10k?'],['0:11','TV','Five kitchen gadgets under forty dollars!',1],['0:18','Priya','After. Then we’ll have time for coffee.'],['0:25','TV','Call now and receive a second set free!',1]].map(m=>`<div class="msg ${m[3]?'tv':''}" style="position:relative"><time>${m[0]}</time><div><span class="who">${m[1]}</span>${m[2]}</div>${m[3]?`<span class="tag tg abs" style="right:34px;top:26px;color:var(--gold);border-color:var(--gold)">media noise</span>`:''}</div>`).join('')}</div></div>`});
 [L,G,K].forEach((P,i)=>on(t=>{const e=p(t,cs[i],.9,E.back),o=p(t,cs[i+1]-.1,.8,E.io),last=i==2;P.set(t<cs[i]?0:Math.min(1,e*1.4)*(1-(last?p(t,132.15,.4,E.in):p(t,cs[i+1]+.1,.6))),{x:(1-e)*760-(last?0:o*900),z:(1-e)*-300-(last?0:o*500),ry:(1-e)*-.7+(last?0:o*.7)})}));
 on(t=>{if(t<109||t>134)return;const b=v.i2;L.$('.q').textContent=type('which books did my friends recommend?',t,b+2.1,1.6);L.$$('.r').forEach((r,i)=>{const s=i<3?b+3.3+i*.25:b+4.75,k=p(t,s,.45);r.style.opacity=k;r.style.background=i==3?`rgba(217,166,74,${.22*k*(1-p(t,s+.5,1.2)*.5)})`:''});
  const c=v.i3;G.$$('.l').forEach((l,i)=>l.style.opacity=p(t,c+.5+i*.35,.4));G.$$('.ci').forEach((l,i)=>{const k=p(t,c+5.3+i*.16,.4,E.back);l.style.display='inline-block';l.style.transform=`scale(${t<c+5.3?0:k})`});const x=p(t,c+6.5,.4,E.back);G.$('.bad').style.opacity=t<c+6.5?0:1;G.$('.bad').style.transform=`scale(${lerp(.9,1,x)})`;
  K.$$('.tv').forEach((l,i)=>{const k=p(t,v.i4+.95+i*.3,.4);l.style.opacity=lerp(1,.5,k)});K.$$('.tg').forEach((l,i)=>l.style.opacity=p(t,v.i4+.95+i*.3,.3))});
 // citations: gold threads from the panel down into actual cells
 const from=(P,x,d)=>screenPoint(PI,x,P,d);const cite=[];[[720,745,'signal',128],[880,745,'email',134],[1060,745,'voice',138],[1220,745,'signal',143]].forEach(([x,y,k,cx],i)=>{const A=from(y,x,19),Bp=V3(cx+.5,.4,laneZ(k)),mid=A.clone().lerp(Bp,.5).add(V3(0,1.0,1.2));cite.push(new Ribbon([A,mid,Bp],{seg:80,w:.05,glow:7}))});
 cite.forEach(c=>c.mesh.material.depthTest=false);on(t=>cite.forEach((r,i)=>{const s1=v.i2+3.3+(i<3?i*.25:1.45),s2=v.i3+5.3+i*.16;const A=p(t,s1,.6,E.io)*(t<v.i3-.3?1:0)*(1-p(t,v.i3-.8,.4)),B=p(t,s2,.6,E.io)*(1-p(t,v.i4-.5,.4));r.set(Math.max(t<v.i3-.2?p(t,s1,.6,E.io):0,t>v.i3?p(t,s2,.6,E.io):0),Math.max(A>0?1-p(t,v.i3-.8,.4):0,B>0?1-p(t,v.i4-.5,.4):0))}));}

/* ===== J. coverage ===== */
{const a=v.j1,gx=(x)=>(x-150)*62;const q=panel(PJ,{x:960,y:285,w:1300,h:335,d:13,s:1.2,html:`<div class="card" style="padding:32px 44px"><div class="mut" style="font-size:31px;margin-bottom:22px">Did Alex ever reply about the lease in July?</div><div class="th gold abs" style="font-size:26px;letter-spacing:8px;top:100px"></div><div class="no serif" style="font-size:56px;position:relative;display:inline-block">Alex never wrote back.<i class="abs" style="left:-6px;top:52%;height:6px;background:var(--bad);width:0"></i></div><div class="yes" style="font-size:35px;margin-top:20px;line-height:50px">I don’t see a reply. But some emails are missing,<br>so <b class="gold">I can’t be sure.</b></div></div>`});
 const lb=panel(PJ,{x:0,y:0,w:460,html:`<div style="text-align:center;font-size:44px;font-weight:600;color:var(--bad);text-shadow:0 0 14px #000,0 0 5px #000">Jul 8 – 12<div style="font-size:30px;font-weight:400;color:var(--ink2)">email not syncing</div></div>`});lb.base.p.set(150,1.5,-4);lb.base.k=.0088;
 on(t=>{if(t>127&&t<146)U.gap.value=1;const f=io(t,133.5,143.8,.8,.8);if(f>0){LANES.forEach((l,i)=>U.lane.value[i]=lerp(1,l[0]=='email'?1:.22,f))}
  lb.set(io(t,a+2.5,143.7,.5,.4),{y:(1-p(t,a+2.4,.6))*-60});q.set(io(t,a+1.8,143.8,.5,.4),{y:(1-p(t,a+1.8,.7))*-120});q.$('.no').style.opacity=p(t,a+5.8,.3)*lerp(1,.45,p(t,a+7.1,.4));q.$('.th').style.opacity=t<a+5.75?1:0;q.$('.th').textContent='●'.repeat(1+Math.floor(t*3)%3);q.$('i').style.width=p(t,a+6.85,.35)*103+'%';q.$('.yes').style.opacity=p(t,a+7.8,.4)});
 const br=new Ribbon([V3(147.4,.5,-2.8),V3(148.5,.5,-2.8),V3(151.5,.5,-2.8),V3(152.6,.5,-2.8)],{seg:20,w:.05,glow:6,color:'#e07a68'});on(t=>br.set(p(t,a+2.4,.7,E.io),io(t,a+2.4,143.8,.1,.4)))}

/* ===== K. privacy ===== */
{const a=v.k1,b=v.k2,keep={email:1,cal:1},nm={email:'Work email',sleep:'Health'};
 LANES.forEach(([k,c,n],i)=>{const L=panel(PK,{x:0,y:0,w:420,html:`<div class="lane" style="justify-content:flex-end;font-size:50px">${nm[k]||n}${dot(c)}</div>`});L.base.p.set(173.2,1,laneZ(k));L.base.q.setFromEuler(new THREE.Euler(-.5,0,0));L.base.k=.0185;
  on(t=>{const off=keep[k]?0:p(t,b+5.9+i*.06,.6,E.io);L.set(io(t,144.6+i*.05,158.7,.5,.4)*(1-off));if(t>143.5&&t<160.4){U.lane.value[i]=Math.min(U.lane.value[i],1-off*(1-p(t,158.9,1)))}})});
 const rows=[['chat.signal',3596,'signal'],['transcripts.voice',772,'voice'],['health.sleep',520,'sleep'],['email.inbox',347,'email'],['calendar.events',270,'cal'],['ai.claude_code',260,'claude']];
 const R=panel(PK,{x:1370,y:560,w:800,h:680,d:19,ry:-.1,html:`<div class="card"><div class="hd" style="font-size:31px;justify-content:space-between"><span class="w" style="color:var(--ink)"></span><svg width="54" height="30" viewBox="0 0 54 30" fill="none" stroke-width="4" class="key"><circle cx="13" cy="15" r="9"/><path d="M22 15H50M42 15V25M50 15V23"/></svg></div><div class="mono" style="font-size:24px;padding:22px 34px;color:var(--ink2);line-height:36px"><span class="gold">SELECT</span> channel, <span class="gold">count</span>(*)<br><span class="gold">FROM</span> api.messages <span class="gold">GROUP BY</span> 1</div>${rows.map(r=>`<div class="r" style="display:flex;align-items:center;gap:18px;padding:0 34px;border-top:1.5px solid #1f2530;font-size:30px;overflow:hidden;height:73px">${dot(col(r[2]))}<span class="mono" style="font-size:28px">${r[0]}</span><span class="mono" style="margin-left:auto">${r[1].toLocaleString('en-US')}</span></div>`).join('')}</div>`});
 const hd=panel(PK,{x:960,y:100,w:1700,d:21,html:`<div class="serif" style="font-size:84px;text-align:center;text-shadow:0 0 30px #07090c">The <i class="gold">database</i> enforces the rules.</div>`});
 const nots=panel(PK,{x:960,y:965,w:1500,d:17,html:`<div class="serif" style="display:flex;justify-content:center;gap:90px;font-size:62px;text-shadow:0 0 24px #07090c,0 0 8px #07090c"><span>Not in search.</span><span class="gold">Not even in a count.</span></div>`});
 on(t=>{hd.set(io(t,b+.1,158.5,.5,.4),{y:(1-p(t,b+.1,.6))*-40});R.set(io(t,a+1.3,158.6,.6,.5),{x:(1-p(t,a+1.3,.8))*500});if(t<143||t>160)return;const w=t>b+2.3;R.$('.w').textContent=w?'Work agent’s key':'Your key';R.$('.key').setAttribute('stroke',w?'#14b8a6':'#d9a64a');
  R.$$('.r').forEach((r,i)=>{const o=keep[rows[i][2]]?0:p(t,b+5.95+i*.07,.55,E.io);r.style.height=73*(1-o)+'px';r.style.opacity=1-o;r.style.borderTopWidth=1.5*(1-o)+'px'});
  nots.set(t<b+7?0:io(t,b+7,158.6,.1,.4));[...nots.$('div').children].forEach((s,i)=>{const k=p(t,b+[7.4,8.45][i],.35);s.style.opacity=k;s.style.transform=`translateY(${(1-k)*26}px)`})})}

/* ===== L. yours ===== */
{const a=v.l1,b=v.l2,z=panel(PL,{x:960,y:350,w:1700,d:20,html:`<div class="serif h1" style="text-align:center"><div class="x">No AI keys needed.</div><div class="y gold" style="font-style:italic;margin-top:14px">Your data stays home.</div></div>`});
 on(t=>{z.set(io(t,a+.2,165.1,.5,.4));z.$('.x').style.opacity=p(t,a+.8,.5);z.$('.y').style.opacity=p(t,a+3.5,.5)});
 const ring=new Ribbon(0,{curve:{getPoint:u=>{const n=u*Math.PI*2;return V3(212+17*Math.cos(n+1.9),.25,-1+11.5*Math.sin(n+1.9))}},seg:300,w:.06,glow:9});on(t=>ring.set(p(t,a+3.3,1.4,E.io),io(t,a+3.2,174,.1,1)));
 [['loom',360,300,.34,30],['people-constellation',1560,280,-.34,30],['query',330,800,.34,25],['person-brief',1590,800,-.34,25]].forEach(([n,x,y,ry,d],i)=>{const P=panel(PL,{x,y,w:760,d,ry,html:`<img src="shots/${n}.webp" style="width:760px;display:block;border-radius:14px;border:2px solid #2b313e;box-shadow:0 30px 70px #000">`});on(t=>{P.el.style.filter=`brightness(${lerp(1.1,.42,p(t,b+3.9,.6))})`;P.set(io(t,b+.35+i*.3,174.1,.7,.6),{z:lerp(-900,0,p(t,b+.35+i*.3,1.3)),y:Math.sin(t*.7+i*2)*7})})});
 const tm=panel(PL,{x:960,y:420,w:940,h:270,d:18,s:1.1,html:`<div class="card term" style="border-color:var(--gold)">${bar('terminal')}<div class="ln" style="font-size:42px"><span class="gold">$ </span><span class="q"></span></div><div class="ln ok" style="color:var(--good);font-size:30px;margin-top:14px">✓ Postgres, API and jobs are running</div></div>`});
 on(t=>{tm.set(io(t,b+.5,174,.5,.5),{y:(1-p(t,b+.5,.7))*200});tm.$('.q').textContent=type('scripts/install.sh',t,b+1.6,.9);tm.$('.ok').style.opacity=p(t,b+2.9,.4)});
 [['Claude Code',610,710,4.27],['Codex',900,760,5.11],['Hermes',1140,710,5.62],['Any MCP client',1000,880,6.7]].forEach(([n,x,y,w],i)=>{const P=panel(PL,{x:[640,960,1280,960][i],y:[690,690,690,810][i],w:i==3?460:290,h:92,d:17,html:`<div class="card" style="display:grid;place-items:center;font-size:35px;font-weight:600;border-radius:46px;border-color:var(--gold)">${n}</div>`});on(t=>{const k=p(t,b+w-.45,.5,E.back);P.set(t<b+w-.45?0:Math.min(1,k)*(1-p(t,173.7,.4)),{s:k})})});
 const fr=panel(PL,{x:960,y:120,w:1200,d:17,html:`<div class="serif" style="text-align:center;font-size:84px;text-shadow:0 0 24px #07090c,0 0 8px #07090c">Free and open source</div>`});on(t=>fr.set(io(t,b+.3,173.8,.4,.4)))}

/* ===== M. mark ===== */
{const w=panel(PM,{x:960,y:830,w:1700,d:15,html:`<div style="text-align:center"><div class="serif" style="font-size:150px;line-height:1.05">Throughline</div></div>`}),s=panel(PM,{x:960,y:952,w:1700,d:15,html:`<div style="text-align:center;font-size:44px;color:var(--ink2)">Memory your AI can check.<span class="mono gold" style="font-size:29px;margin-left:36px">github.com/joey12725/throughline</span></div>`});
 on(t=>{const e=1-p(t,181.4,.95,E.lin);w.set(p(t,v.m1-.05,.7)*e*(t<174.5?0:1),{y:(1-p(t,v.m1-.05,.9))*40});s.set(p(t,v.m1+.74,.6)*e*(t<174.5?0:1));if(t>173){U.dim.value=lerp(1,.0,p(t,174.2,1.6,E.io));U.grid.value=lerp(1,1.6,p(t,175,1))*e;if(t>181){main.u.a.value=e;head.material.opacity=e}}})}

window.seek=T=>{const t=cue(T);for(const f of S)f(t);draw(t)};
await document.fonts.load('400 20px Newsreader');await document.fonts.load('italic 400 20px Newsreader');await document.fonts.load('400 20px Geist');await document.fonts.load('400 20px JBM');
await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})));
if(new URLSearchParams(location.search).has('play')){const t0=performance.now();(function f(){seek(((performance.now()-t0)/1000+ +(new URLSearchParams(location.search).get('play')||0))%RT.duration);requestAnimationFrame(f)})()}
window.ready=true;
