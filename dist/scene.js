(()=>{"use strict";
const q=(s)=>document.querySelector(s), root=q('.scene'), cvs=q('.scene canvas'), ctx=cvs.getContext('2d'), boot=q('.scene-boot'), mark=q('.scene-mark'), hull=q('.scene-boxes'), hud=q('.scene-controls'), state=q('#scene-state'), close=q('#scene-close'), sound=q('#scene-sound'), play=q('#play-scene'), progress=q('#scene-progress');
if(!ctx)return;
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(pointer:fine)'), C=['#ff776d','#67d9ff','#a993ff','#49edbd','#ffd86a','#ff87ca','#7bb2ff','#ffa867'];
const shots=[
 {label:'Home',focus:'.hero',targets:['nav','.hero-backdrop','.hero .intro-sign','.hero h1','.hero .mono','.hero p:not(.mono):not(.intro-sign)','.visual','.hero .cta','.hero-rail .rail-card:nth-of-type(1)','.hero-rail .rail-card:nth-of-type(2)','.hero-rail .rail-card:nth-of-type(3)']},
 {label:'About',focus:'#about',targets:['#about .section-title','#about .about-copy']},
 {label:'Skills',focus:'#skills',targets:['#skills-heading',...Array.from({length:6},(_,i)=>'#skills .skill-card:nth-child('+(i+1)+')')]},
 {label:'Work',focus:'#work',targets:['#work .section-title','#work .card:nth-child(1)','#work .card:nth-child(2)','#work .card:nth-child(3)','#work .card:nth-child(1) > :not(.tile)','#work .card:nth-child(2) > :not(.tile)','#work .card:nth-child(3) > :not(.tile)']},
 {label:'Experience',focus:'#experience',targets:['#experience .section-title','.job:nth-child(1) > div','.job:nth-child(2) > div','.job:nth-child(3) > div']},
 {label:'Contact',focus:'#contact .contact-panel',targets:['.contact-kicker','#contact-heading','.contact-copy',...Array.from({length:4},(_,i)=>'.contact-link:nth-child('+(i+1)+')')]},
 {label:'Feedback',focus:'.note-panel',targets:['.note-intro .mono','#note-heading','.note-intro > p:last-child','.note-fields label:nth-child(1)','.note-fields label:nth-child(2)','.note-fields label:nth-child(3)','#note-send']}
];
const select=(s)=>[...document.querySelectorAll(s)];const all=[...new Set(shots.flatMap(s=>s.targets.flatMap(select)))], N=18, OPENING=1850, TEMPO=1.57;

const tech=[
 ['php','#b5baf2',null,true],['','​#ff6258','M2 5V15L8 18L13 15V10L8 13V7ZM8 13L2 15M13 10L16 8L20 10V15L16 17L13 15M16 8V3L20 5V10',false],
 ['JS','#f7df48'],['','#f4a37b','M4 13Q12 16 17 13L15 17Q11 20 6 17ZM17 14Q22 13 19 17L16 18M8 10Q14 7 10 5Q9 3 13 1M12 11Q10 9 14 7',false],
 ['Py','#ffd260'],['TS','#69abff'],
 ['','#54c8ff','M2 12L14 0H22L7 16ZM8 17L16 9H22L14 17L20 22H12Z',true],['Dart','#77dfff'],
 ['','#72d8f8','M11 2C20 2 8 20 4 18C-1 16 1 4 18 7C23 8 15 17 9 18C3 19 4 9 10 3M3 6C3 0 21 10 20 15C18 22 0 10 3 6',false],
 ['Node','#81d779'],['Rust','#ff986d'],['Go','#65d9ef'],
 ['C++','#78b2ff'],['C#','#c99aff'],['SQL','#83d2ff'],
 ['Swift','#ff8565'],['◆','#a7abff'],['API','#62e4bd']
].map(([label,color,path,fill=false])=>({label,color:color.replace(/\u200b/g,''),path:path?new Path2D(path):null,fill}));
function drawTech(p){
 const m=p.tech,compact=width<540;
 ctx.save();const x=p.x>width-44?p.x-20:p.x+19;ctx.translate(clamp(x,12,width-12),clamp(p.y+10,12,height-12));
 ctx.shadowBlur=5;ctx.shadowColor='#09090a';ctx.lineJoin='round';ctx.lineCap='round';
 ctx.fillStyle=m.color;ctx.strokeStyle=m.color;
 if(m.path){const k=compact?.58:.69;ctx.translate(-11*k,-11*k);ctx.scale(k,k);ctx.lineWidth=2.35;if(m.fill)ctx.fill(m.path);else ctx.stroke(m.path);}
 else{ctx.font='800 '+(compact?9.5:11.5)+'px ui-monospace,monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineWidth=3;ctx.strokeStyle='#09090ae0';ctx.strokeText(m.label,0,0);ctx.fillText(m.label,0,0);}
 ctx.restore();
}

const order=[2,17,14,0,1,3,4,5,6,7,8,9,10,11,12,13,15,16];
const names=['PHP','Laravel','JS','Java','Python','TS','Flutter','Dart','React','Node','Rust','Go','C++','C#','SQL','Swift','Kotlin','API'];
const agents=order.map(i=>({x:0,y:0,a:0,tech:tech[i],color:tech[i].color,name:names[i]}));
const boxes=Array.from({length:5},()=>{const b=document.createElement('div');b.className='scene-box';b.hidden=true;for(let i=0;i<4;i++){const g=document.createElement('i');g.className='grip';b.append(g)}b.append(document.createElement('small'));hull.append(b);return b});
const panel=document.createElement('div');panel.className='construction';panel.hidden=true;const panelLabel=document.createElement('b');panel.append(panelLabel);hull.prepend(panel);
// Offset and duration for each task, measured from the start of its shot.
const skillSelector=i=>'#skills .skill-card:nth-child('+i+')';
// Move, settle, build, reveal. Never pan the Skills camera while cards are building.
const skillBuild=625, skillStagger=45, skillHold=460, skillPan=410;
const skillGroups=[[1],[2,3],[4,5],[6]].reduce((groups,cards)=>{
 const prev=groups.at(-1);
 const camera=prev?prev.start+(prev.cards.length-1)*skillStagger+skillBuild+skillHold:0;
 groups.push({camera,cards,start:prev?camera+skillPan:670});
 return groups;
},[]);
const choreography=[
 [[650,930],[720,1350],[800,870],[1010,1570],[1390,880],[1620,1740],[970,1810],[2510,940],[1920,1280],[2220,1170],[2570,1280]],
 [[890,1480],[1180,2130]],
 [[470,550],...skillGroups.flatMap(({cards,start})=>cards.map((_,i)=>[start+i*skillStagger,skillBuild]))],
 [[870,1250],[900,1300],[1030,1410],[1190,1520],[1590,1430],[1730,1440],[1920,1460]],
 [[890,1310],[940,1570],[1240,1590],[1530,1540]],
 [[500,625],[620,810],[680,840],[1050,700],[1095,700],[1135,700],[1180,700]],
 [[385,680],[530,730],[585,690],[880,690],[925,690],[1125,760],[1450,640]]
];
// Start the next section as soon as the last task lands.
const shotStarts=[0];
const shotLengths=choreography.map((tasks,i)=>Math.max(...tasks.map(([at,span])=>at+span))+(shots[i].label==='Skills'?skillHold:0));
for(let i=0;i<shots.length-1;i++)shotStarts.push(shotStarts[i]+shotLengths[i]+35);
const INTRO=OPENING+shotStarts.at(-1)+shotLengths.at(-1)+140;
const shapeTasks=[new Set([0,1,6,7,8,9,10]),new Set(),new Set([1,2,3,4,5,6]),new Set([1,2,3]),new Set(),new Set([3,4,5,6]),new Set([3,4,5,6])];
const onPhone=()=>width<=620||(!fine.matches&&width<=850);
const topEdge=()=>onPhone()?Math.min(68,height*.20):72, bottomEdge=()=>onPhone()?Math.max(topEdge()+14,Math.min(height-74,hud.getBoundingClientRect().top-10||height-74)):height-70;
const clampRect=(r)=>{let left=clamp(r.left,8,width-10),top=clamp(r.top,topEdge(),bottomEdge()-2);return {x:left,y:top,w:Math.max(2,clamp(r.right,left+2,width-8)-left),h:Math.max(2,clamp(r.bottom,top+2,bottomEdge())-top)}};
const between=(a,b,k)=>({x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k)});
function put(b,x,y,w,h){b.style.transform='translate3d('+x+'px,'+y+'px,0)';b.style.width=w+'px';b.style.height=h+'px';}
function packRect(els){if(!els.length)return null;const rs=els.map(e=>e.getBoundingClientRect()); return clampRect({left:Math.min(...rs.map(r=>r.left))-1,right:Math.max(...rs.map(r=>r.right))+1,top:Math.min(...rs.map(r=>r.top))-1,bottom:Math.max(...rs.map(r=>r.bottom))+1});}
const craftCss=document.createElement('style');craftCss.textContent=
'.craft-text,.craft-shape{position:absolute;pointer-events:none;box-sizing:border-box;overflow:hidden}.craft-text[hidden],.craft-shape[hidden]{display:none}.craft-text{z-index:2;isolation:isolate}.craft-caret{display:inline-block;width:2px;height:.9em;margin:0 -2px 0 0;background:var(--craft-color,#6edcff);box-shadow:0 0 8px var(--craft-color,#6edcff);vertical-align:-.08em}.craft-shape{z-index:0;background:#395a7420}.craft-shape img{display:block;width:100%;height:100%;object-fit:fill}.craft-shape:not(:has(img))::before{content:"";position:absolute;inset:12px;background:linear-gradient(var(--craft-color),var(--craft-color)) top left/40% 3px no-repeat,repeating-linear-gradient(0deg,transparent 0 7px,#85c8ff33 7px 8px) 0 18px/70% 50% no-repeat;opacity:.55}';
document.head.append(craftCss);
const crafts=new Map();
function makeCraft(o){
 let g=crafts.get(o.j);if(g)return g;
 const box=document.createElement('div');box.setAttribute('aria-hidden','true');box.hidden=true;
 const target=o.shape?null:(o.els.find(el=>el.matches('h1,h2,h3,p,strong'))||o.els[0]?.querySelector('strong,h3'));
 g={box,target,worker:o.worker,last:'',release:false};hull.append(box);crafts.set(o.j,g);
 box.style.setProperty('--craft-color',o.worker.color);
 if(target){
   g.type='text';box.className='craft-text';g.full=target.textContent.trim();
   g.out=document.createTextNode('');g.caret=document.createElement('i');g.caret.className='craft-caret';box.append(g.out,g.caret);
   const c=getComputedStyle(target);
   for(const prop of ['font','lineHeight','letterSpacing','fontKerning','textTransform','color','textAlign','padding','backgroundColor','whiteSpace'])box.style[prop]=c[prop];
 }else{
   g.type='shape';box.className='craft-shape';
   const photo=o.els[0]?.matches('.portrait')&&o.els[0].querySelector('img');if(photo){const img=document.createElement('img');img.src=photo.currentSrc||photo.src;img.alt='';img.style.objectFit='cover';img.style.objectPosition='50% 86%';box.append(img);}
   const art=o.els[0]?.matches('.visual')&&o.els[0].querySelector('svg');
   if(art){const img=document.createElement('img');img.alt='';img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(art));box.append(img);}
 }
 return g;
}
function clearCrafts(){for(const g of crafts.values())g.box.remove();crafts.clear();}
function showCraft(g,o){
 const {local:u,rect:r}=o;
 const begun=u>=0,finished=u>=o.finish;
 g.box.hidden=!begun||finished;
 if(!begun||finished)return;
 if(g.type==='shape'){
   if(u<170){g.box.hidden=true;return;}
   const progress=ease(clamp((u-135)/(o.finish-135),0,1));
   const small=progress<.71?progress/.71*.76:.76+(progress-.71)/.29*.24;
   put(g.box,r.x,r.y,Math.max(3,r.w*small),Math.max(3,r.h*small));return;
 }
 if(u<366){g.box.hidden=true;return;}
 const real=g.target.getBoundingClientRect();
 put(g.box,real.left,real.top,real.width,real.height+5);
 const p=clamp((u-366)/(o.finish-366),0,1),chars=[...g.full],n=clamp(Math.floor(chars.length*(p+.035*Math.sin(3*Math.PI*p))),0,chars.length);
 const value=chars.slice(0,n).join('');if(value!==g.last){g.last=value;g.out.nodeValue=value;}
 g.caret.style.opacity=Math.floor(u/140)%2?.94:.62;
}


const released=new Set();
const pt={x:0,y:0,seen:false}; const trail=[];let followSince=0,flow=0; let mode='off', width=0,height=0, frame=0,begin=0,last=0,soundOn=true,ac,liveShot=-1,prev=-1,scrollA=0,scrollB=0,lastStatus='', audioRun=0;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)), lerp=(x,y,t)=>x+(y-x)*t, ease=x=>x*x*(3-2*x);
function setStatus(t){if(lastStatus!==t){lastStatus=t;state.textContent=t;}root.dataset.phase=mode;}
function size(){width=innerWidth;height=innerHeight;const dpr=Math.min(onPhone()?1.5:2,devicePixelRatio||1);cvs.width=width*dpr;cvs.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);if(mode==='build'&&liveShot>=0)scrollB=destination(shots[liveShot]);}
function destination(shot){if(shot===shots[0])return 0;const el=q(shot.focus);return Math.max(0,Math.min(document.documentElement.scrollHeight-height,scrollY+el.getBoundingClientRect().top-86));}
// Move the phone viewport to the elements currently being built. Desktop keeps its existing framing.
const phoneStory=[
 [[0,null],[930,'.hero h1'],[1960,'.visual']],
 [[0,null],[1310,'#about .about-copy']],
 [], // Skills uses its own move/hold sequence below.
 [[0,null],[930,'#work .card:nth-child(1)'],[1610,'#work .card:nth-child(2)'],[2310,'#work .card:nth-child(3)']],
 [[0,null],[1170,'#experience .job:nth-child(1)'],[1890,'#experience .job:nth-child(2)']],
 [[0,null],[825,'.contact-link:nth-child(1),.contact-link:nth-child(2),.contact-link:nth-child(3),.contact-link:nth-child(4)']],
 [[0,null],[590,'.note-fields label:nth-child(1),.note-fields label:nth-child(2)'],[1040,'.note-fields label:nth-child(3),#note-send']]
];
function phoneDestination(n,elapsed){
 const cues=phoneStory[n];
 const y=(sel)=>{if(!sel)return scrollB;const rs=select(sel).map(el=>el.getBoundingClientRect());if(!rs.length)return scrollB;
 const top=Math.min(...rs.map(r=>r.top)), heightInView=Math.max(...rs.map(r=>r.bottom))-top,span=bottomEdge()-topEdge();
 return clamp(scrollY+top-topEdge()-Math.max(8,(span-Math.min(span,heightInView))*.24),0,Math.max(0,document.documentElement.scrollHeight-height));};
 let j=cues.findLastIndex(([at])=>at<=elapsed);
 if(j<=0)return lerp(scrollA,scrollB,ease(clamp(elapsed/580,0,1)));
 return lerp(y(cues[j-1][1]),y(cues[j][1]),ease(clamp((elapsed-cues[j][0])/430,0,1)));
}
function skillsDestination(elapsed){
 const work=q('#work');
 const boundary=work?scrollY+work.getBoundingClientRect().top-height:document.documentElement.scrollHeight-height;
 const cap=Math.max(0,Math.min(document.documentElement.scrollHeight-height,boundary));
 const stayInSkills=value=>clamp(value,0,cap);
 const y=(index)=>{
   if(index===0)return stayInSkills(scrollB);
   const rs=skillGroups[index].cards.flatMap(i=>select(skillSelector(i))).map(el=>el.getBoundingClientRect());
   if(!rs.length)return stayInSkills(scrollB);
   const top=Math.min(...rs.map(r=>r.top));
   const span=bottomEdge()-topEdge(), groupHeight=Math.max(...rs.map(r=>r.bottom))-top;
   return stayInSkills(scrollY+top-topEdge()-Math.max(9,(span-Math.min(span,groupHeight))*.20));
 };
 const index=skillGroups.findLastIndex(({camera})=>camera<=elapsed);
 if(index<=0)return stayInSkills(lerp(scrollA,y(0),ease(clamp(elapsed/365,0,1))));
 const group=skillGroups[index];
 if(elapsed>=group.start)return y(index);
 return lerp(y(index-1),y(index),ease(clamp((elapsed-group.camera)/skillPan,0,1)));
}
function resetBoxes(){panel.hidden=true;boxes.forEach(b=>b.hidden=true);clearCrafts();released.clear();}
function reveal(el){if(!el||!el.classList.contains('scene-pending'))return;el.classList.remove('scene-pending');el.classList.add('scene-revealed');tap();}
function clearLayers(){all.forEach(el=>el.classList.remove('scene-pending','scene-revealed'));resetBoxes();}
const soundPreference='portfolio-intro-sound';
try{soundOn=localStorage.getItem(soundPreference)!=='off';}catch{}
function syncSound(){
 sound.setAttribute('aria-pressed',String(soundOn));
 sound.textContent=soundOn?'Sound on':'Sound off';
 sound.title=soundOn?'Intro sound enabled. Browser may require a tap or click.':'Enable intro sound';
}
function silence(){if(ac?.state==='running')ac.suspend().catch(()=>{});}
function wakeSound(){
 if(!soundOn||mode!=='build')return;
 try{
  const A=window.AudioContext||window.webkitAudioContext;
  if(!A)return;
  ac??=new A();
  if(ac.state!=='running')ac.resume().then(()=>{if(!soundOn||mode!=='build')silence();}).catch(()=>{});
 }catch{}
}
syncSound();
function tap(){if(!soundOn||!ac||ac.state!=='running')return;const now=ac.currentTime;if(now-audioRun<.055)return;audioRun=now;const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(420,now);o.frequency.exponentialRampToValueAtTime(165,now+.063);g.gain.setValueAtTime(.038,now);g.gain.exponentialRampToValueAtTime(.001,now+.075);o.connect(g);g.connect(ac.destination);o.start(now);o.stop(now+.08);}
function paint(p){
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a*.4);ctx.shadowBlur=5;ctx.shadowColor='#09090a';ctx.fillStyle=p.color;ctx.strokeStyle='#fff';ctx.lineWidth=1.15;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(3,15);ctx.lineTo(6.3,9.5);ctx.lineTo(12,7.5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();drawTech(p);
}
function clickPulse(x,y,color,age){
 if(age<0||age>340)return;
 ctx.save();ctx.globalAlpha=1-age/340;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,4+age/22,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.arc(x,y,2,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();ctx.restore();
}
function move(p,x,y,k){let a=Math.atan2(y-p.y,x-p.x);let goal=clamp(a+2.23,-.8,.8);p.a=lerp(p.a,goal,.08);p.x=lerp(p.x,clamp(x,3,width-16),k);p.y=lerp(p.y,clamp(y,3,height-21),k);paint(p);}
// Four sides are assembled by independent teams, then the name is fitted in place.
function assembleName(t){
 const r=mark.getBoundingClientRect(), pad=6, l=r.left-pad, right=r.right+pad, top=r.top-pad, bottom=r.bottom+pad;
 const corners=[{x:l,y:top},{x:right,y:top},{x:right,y:bottom},{x:l,y:bottom}];
 const entries=[{x:14,y:top-70},{x:right+65,y:80},{x:width-18,y:bottom+62},{x:l-55,y:height-100}];
 setStatus(t<1040?'Assembling nameplate':'Nameplate ready');
 boot.classList.toggle('assembled',t>=1000);
 boot.classList.toggle('signed',t>=1300);
 agents.forEach((p,i)=>{
   const side=i%4, rank=Math.floor(i/4), from=corners[side], to=corners[(side+1)%4];
   const e=entries[side], arrive=410+rank*43+side*28;
   const start={x:e.x+(rank-1.5)*13,y:e.y+(rank-1.5)*15};
   const travel=ease(clamp((t+50)/arrive,0,1)), build=ease(clamp((t-arrive)/(610+rank*45),0,1));
   const goal=t<arrive?between(start,from,travel):between(from,to,build*(rank===0?1:.71+rank*.045));
   if(rank===0&&t>=arrive){
     ctx.save();ctx.globalAlpha=.82;ctx.strokeStyle=p.color;ctx.lineWidth=1.2;ctx.shadowColor=p.color;ctx.shadowBlur=9;
     ctx.beginPath();ctx.moveTo(from.x,from.y);ctx.lineTo(goal.x,goal.y);ctx.stroke();ctx.restore();
   }
   if(rank>0){const d=(rank%2?1:-1)*(rank+3)*3;goal.x+=side%2?d:0;goal.y+=side%2?0:d;}
   if(width>600||rank<2){ctx.save();ctx.globalAlpha=rank?.33+.10*(4-rank):1;move(p,goal.x,goal.y,.55);ctx.restore();}
   if(rank===0)clickPulse(to.x,to.y,p.color,t-arrive-610);
 });
}
function finish(){
 clearLayers();document.documentElement.classList.remove('scene-lock');boot.hidden=true;
 mode=fine.matches&&!onPhone()?'follow':'standby';progress.value=100;silence();
 if(mode==='follow'){
   setStatus('Following your pointer');if(!pt.seen){pt.x=width*.61;pt.y=height*.45;}
   followSince=performance.now();trail.length=0;flow=0;
   for(const [i,p] of agents.entries()){
     p.followPhase=i*2.399+Math.random()*.55;
     p.followDelay=44+i*23+Math.random()*38;
     p.followLateral=(i%4-1.5)*9+(Math.random()-.5)*8;
     p.followPace=.62+Math.random()*.55;
   }
 }else{ctx.clearRect(0,0,width,height);setStatus('Intro complete');if(onPhone())hud.hidden=true;play.hidden=false;}
}
function trailPoint(at){
 for(let i=trail.length-1;i>0;i--){
   const a=trail[i-1],b=trail[i];
   if(a.t<=at){
     const k=clamp((at-a.t)/Math.max(1,b.t-a.t),0,1);
     return {x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k)};
   }
 }
 return trail[0]||pt;
}
function paintFollowers(now,dt){
 const before=trail.at(-1);
 const step=before?Math.hypot(pt.x-before.x,pt.y-before.y):0;
 const speed=clamp(step/Math.max(9,dt),0,2.3);
 flow=lerp(flow,speed,1-Math.pow(speed>flow?.82:.96,dt/16.6));
 if(!before||now-before.t>=7)trail.push({x:pt.x,y:pt.y,t:now});
 while(trail.length>2&&trail[1].t<now-950)trail.shift();
 const t=(now-followSince)*.001, tighten=ease(clamp(flow/1.05,0,1));
 for(const [i,p] of agents.entries()){
   const lag=p.followDelay, anchor=trailPoint(now-lag), older=trailPoint(now-lag-44);
   const angle=Math.atan2(anchor.y-older.y,anchor.x-older.x);
   const side=p.followLateral+5*Math.sin(t*2.3+p.followPhase);
   const wobble=p.followPhase+Math.sin(t*p.followPace+p.followPhase)*.54+t*.17;
   const spread=(26+(i%6)*11)*(1+.23*Math.sin(t*p.followPace*1.31+i));
   const roamX=Math.cos(wobble)*spread+10*Math.sin(t*1.23+i);
   const roamY=Math.sin(wobble)*spread*.72+8*Math.cos(t*1.79+i*.74);
   const free=1-tighten*.88;
   const x=anchor.x+roamX*free-Math.sin(angle)*side*tighten;
   const y=anchor.y+roamY*free+Math.cos(angle)*side*tighten;
   ctx.save();ctx.globalAlpha=.82+(i%3)*.085;
   move(p,x,y,1-Math.pow(.69+(i%6)*.027,dt/16.6));ctx.restore();
 }
}
function loop(now){
 if(mode==='off')return;
 const dt=Math.min(45,now-last||16.6);last=now;const t=(now-begin)*TEMPO;
 ctx.clearRect(0,0,width,height);
 if(mode==='build'){
   if(t>=INTRO){finish();}
   else if(t<OPENING){assembleName(t);}
   else {
     boot.classList.add('fade');if(t>2500)boot.hidden=true;
     const s=t-OPENING; const n=shotStarts.findLastIndex(at=>at<=s); const shot=shots[n], elapsed=s-shotStarts[n];
     if(liveShot!==n){if(liveShot>=0)shots[liveShot].targets.flatMap(select).forEach(reveal);liveShot=n;prev=-1;scrollA=scrollY;scrollB=destination(shot);resetBoxes();}
     const travelDone=shot.label==='Contact'||shot.label==='Feedback'?470:620;
     if(onPhone()||shot.label==='Skills'){const y=shot.label==='Skills'?skillsDestination(elapsed):phoneDestination(n,elapsed);if(Math.abs(scrollY-y)>1)window.scrollTo({top:y,behavior:'instant'});}
     else if(elapsed<travelDone+100)window.scrollTo({top:lerp(scrollA,scrollB,ease(clamp(elapsed/travelDone,0,1))),behavior:'instant'});
     const f=clampRect(q(shot.focus).getBoundingClientRect()), source={x:Math.min(width-25,f.x+42),y:Math.max(78,f.y-20)}, startCorner={x:f.x,y:f.y};
     const isSkills=shot.label==='Skills', compactShot=isSkills||shot.label==='Contact'||shot.label==='Feedback';
     const frameStart=compactShot?385:690, frameDone=compactShot?1040:2080;
     const draw=ease(clamp((elapsed-frameStart)/(frameDone-frameStart),0,1));
     const lead=elapsed<frameStart
       ?between(source,startCorner,ease(clamp(elapsed/frameStart,0,1)))
       :{x:f.x+f.w*draw,y:f.y+f.h*draw};
     panel.hidden=elapsed<frameStart;panelLabel.textContent=shot.label+' / '+(elapsed<frameDone?'Layout':'Assembly');
     panel.style.opacity=elapsed<frameDone?'0.84':String(clamp(.66-(elapsed-frameDone)/4800,.17,.66));
     put(panel,f.x,f.y,Math.max(3,f.w*draw),Math.max(3,f.h*draw));
     const tracks=shot.targets.map((sel,j)=>{
       const els=select(sel);
       const visible=els.some(el=>{const r=el.getBoundingClientRect();return r.bottom>topEdge()+4&&r.top<bottomEdge()-2;});
       const rect=packRect(els),[at,finish]=choreography[n][j];
       return {els,rect,local:elapsed-at,j,finish,visible,shape:shapeTasks[n].has(j),worker:agents[j+1]};
     });
     const active=tracks.filter(o=>o.visible&&o.rect&&o.local>-300&&o.local<o.finish+390);
     for(const g of crafts.values())g.box.hidden=true;
     const roles=new Set();
     if(elapsed>=frameStart&&elapsed<frameDone)roles.add('Layout');
     for(const o of active){
       const g=makeCraft(o);showCraft(g,o);
       if(o.local>=0&&o.local<o.finish)roles.add(g.type==='text'&&o.local>=366?'Typing':g.type==='shape'?'Placing':'Selecting');
     }
     for(const task of tracks){
       const {els,rect,local,finish,j}=task;if(!rect||local<finish)continue;
       if(!released.has(j)){released.add(j);els.forEach(reveal);}
     }
     const helpAt=compactShot?145:260;
     const helperSlots=onPhone()?2:5;
     const helpers=tracks.filter(o=>o.visible&&o.rect&&o.local>helpAt&&o.local<o.finish+90&&o.rect.w>36&&o.rect.h>8)
       .sort((a,b)=>Number(b.shape)-Number(a.shape)||a.j-b.j).slice(0,helperSlots);
     if(helpers.length)roles.add('Aligning');
     const next=shots[n+1], handoff=next?ease(clamp((elapsed-shotLengths[n]+330)/365,0,1)):0;
     setStatus(roles.size?shot.label+' · '+[...roles].slice(0,width<650?2:4).join(' + '):
       elapsed<frameStart?(n===0?'Building '+shot.label:'Moving into '+shot.label):next?'Handing off to '+next.label:'Finishing');
     const working=active.filter(t=>t.local>=0&&t.local<t.finish);
     boxes.forEach((b,k)=>{
       const o=working[k]; if(!o){b.hidden=true;return;}const {rect:r,local:u}=o,g=crafts.get(o.j); b.hidden=u<0;b.style.borderColor=o.worker.color;
       const d=g?.type==='shape'?ease(clamp((u-135)/(o.finish-135),0,1)):ease(clamp(u/340,0,1));put(b,r.x,r.y,Math.max(2,r.w*d),Math.max(2,r.h*d));
       b.lastElementChild.textContent=o.worker.name+' · '+(g?.type==='text'?'Type':Math.round(r.w*d)+' × '+Math.round(r.h*d));
     });
     agents.forEach((p,i)=>{
       if(i===0&&elapsed<frameDone+190){move(p,lead.x,lead.y,.6);clickPulse(p.x,p.y,p.color,elapsed-frameStart);return;}
       const o=tracks.find(o=>i===1+o.j&&o.visible&&o.rect&&o.local>=-490&&o.local<o.finish+410);
       if(o){
         const {rect:r,local:u}=o,g=crafts.get(o.j),entry=ease(clamp((u+490)/490,0,1));
         const start={x:clamp(r.x-85,12,width-16),y:clamp(r.y+45,75,height-90)};
         let point;if(u<0){point=between(start,{x:r.x,y:r.y},entry);point.y-=Math.sin(Math.PI*entry)*17;}
         else if(g?.type==='text'&&g.caret&&!g.box.hidden){const cr=g.caret.getBoundingClientRect();point={x:cr.right+1,y:cr.bottom+2};}
         else{const base=g?.type==='shape'?ease(clamp((u-135)/(o.finish-135),0,1)):ease(clamp(u/340,0,1));point={x:r.x+r.w*base,y:r.y+r.h*base};}
         move(p,point.x,point.y,u<0?.48:.91);
         clickPulse(r.x,r.y,p.color,u);clickPulse(point.x,point.y,p.color,u-o.finish);return;
       }
       const helper=helpers[i-(N-helperSlots)];
       if(helper){
         const {rect:r,local:u,finish}=helper;
         const progress=ease(clamp((u-helpAt-10)/Math.max(1,finish-helpAt+60),0,1));
         const vertical=(i%2)===0, x=r.x+r.w*progress,y=r.y+r.h*progress;
         ctx.save();ctx.globalAlpha=.57;ctx.strokeStyle=p.color;ctx.lineWidth=1;ctx.setLineDash([3,5]);ctx.beginPath();
         if(vertical){ctx.moveTo(r.x,r.y-8);ctx.lineTo(x,r.y-8);ctx.moveTo(x,r.y-8);ctx.lineTo(x,y);}
         else{ctx.moveTo(r.x-8,r.y);ctx.lineTo(r.x-8,y);ctx.moveTo(r.x-8,y);ctx.lineTo(x,y);}
         ctx.stroke();ctx.restore();
         move(p,vertical?x:r.x-8,vertical?r.y-8:y,.5);clickPulse(p.x,p.y,p.color,u-helpAt-40);return;
       }
       // Park idle collaborators at the canvas edge, instead of orbiting the work.
       if((onPhone()&&i>4)||(n>0&&handoff<.12&&i>2))return;
       const lane=i%9, right=i%2===0;
       const x=right?width-41-(lane%3)*33:18+(lane%3)*33;
       const y=lerp(clamp(96+Math.floor(lane/3)*29+(right?0:13),84,height-100),height-90-(lane%3)*20,handoff);
       ctx.save();ctx.globalAlpha=(n===0?.16:.05)+handoff*.38;move(p,x,y,1-Math.pow(.93,dt/16.6));ctx.restore();
     });
   }
   if(mode==='build')progress.value=clamp(Math.round(t/INTRO*100),0,100);
 } else if(mode==='follow') {
   paintFollowers(now,dt);
 }
 if(mode==='build'||mode==='follow')frame=requestAnimationFrame(loop);
}
function stop({focus=false}={}){cancelAnimationFrame(frame);mode='off';root.dataset.phase='off';root.hidden=hud.hidden=true;play.hidden=false;clearLayers();document.documentElement.classList.remove('scene-lock');ctx.clearRect(0,0,width,height);silence();if(focus)play.focus({preventScroll:true});}
function start(manual=false){if(mode==='standby')mode='off';if(mode!=='off')return;size();if(reduce.matches){play.hidden=false;return;}root.hidden=hud.hidden=false;play.hidden=true;mode='build';begin=performance.now();last=0;liveShot=-1;pt.seen=false;progress.value=0;
 document.documentElement.classList.add('scene-lock');window.scrollTo(0,0);boot.classList.remove('fade','assembled','signed');boot.hidden=false;all.forEach(el=>el.classList.add('scene-pending'));agents.forEach(p=>{p.x=width*.5;p.y=height*.5;p.a=0;});setStatus('Assembling nameplate');wakeSound();if(manual)close.focus({preventScroll:true});frame=requestAnimationFrame(loop);}
sound.addEventListener('click',()=>{
 soundOn=!soundOn;
 try{localStorage.setItem(soundPreference,soundOn?'on':'off');}catch{}
 syncSound();
 if(soundOn)wakeSound();else silence();
});
document.addEventListener('click',(e)=>{if(!e.target.closest('#scene-close,#scene-sound'))wakeSound();},{passive:true});
document.addEventListener('keydown',(e)=>{if(e.key!=='Escape'&&!e.target.closest('#scene-close,#scene-sound'))wakeSound();},{passive:true});
close.addEventListener('click',()=>stop({focus:true}));play.addEventListener('click',()=>start(true));
addEventListener('resize',size,{passive:true});addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen'){pt.x=e.clientX;pt.y=e.clientY;pt.seen=true;}},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&mode!=='off')stop({focus:true});});
document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',()=>{if(mode==='build')stop();}));
reduce.addEventListener('change',()=>{if(reduce.matches){stop();play.hidden=true;}else if(mode==='off')play.hidden=false;});
if(reduce.matches)play.hidden=true;
if(!reduce.matches&&!location.hash){const ready=()=>start();if(document.readyState==='complete')ready();else window.addEventListener('load',ready,{once:true});}
})();
