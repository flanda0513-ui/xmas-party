(function(){
const A=window.ART,T=A.T,WW=A.WW,WH=A.WH,TABLES=A.TABLES;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const str=(s,n)=>typeof s==="string"?s.slice(0,n):"";
const num=(v,d=0)=>typeof v==="number"&&isFinite(v)?v:d;
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const GIFTS=[["🧣","温暖围巾"],["🧸","泰迪熊"],["🍫","巧克力"],["☕","咖啡一年"],["🎧","降噪耳机"],["📚","一本好书"],["🕯️","香薰蜡烛"],["🍷","红酒"],["🌵","小多肉"],["🧦","圣诞袜"],["🎮","游戏机"],["🏖️","休假一天"]];
const WRAP=[["#c8323a","红色"],["#2f7d46","绿色"],["#f2c94c","金色"],["#3b7dc4","蓝色"]];
const CH={lobby:"大厅"};TABLES.forEach(t=>CH[t.id]=t.name);
const ROLE_IDS=A.ROLES.map(r=>r.id);
const NS="xmasparty26-q7k3m9z";
const BROKERS=["wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt"];

// ---------- state ----------
const KEY="xmas-party-town-v1";
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){}
const S={uid:saved.uid||null,accts:{},players:{},msgs:{},gifts:{},pos:{},x:20*T,y:16*T,dir:0,moving:false,tx:null,ty:null,ch:"lobby",tab:"chat",anim:0};
function save(){try{localStorage.setItem(KEY,JSON.stringify({uid:S.uid}))}catch(e){}}
const me=()=>S.uid?S.players[S.uid]:null;
const pname=uid=>S.players[uid]?.name||"神秘嘉宾";

function cleanLook(l){l=l||{};return{role:ROLE_IDS.includes(l.role)?l.role:"teacher",skin:Math.max(0,Math.min(A.SKIN.length-1,num(l.skin)|0)),hair:Math.max(0,Math.min(A.HAIRS.length-1,num(l.hair)|0)),hairc:Math.max(0,Math.min(A.HAIRC.length-1,num(l.hairc)|0))}}
function cleanP(p){if(!p||typeof p!=="object")return null;const uid=str(p.uid,40);if(!uid)return null;return{uid,name:str(p.name,12)||"神秘嘉宾",look:cleanLook(p.look),ts:num(p.ts)}}
function cleanM(m){if(!m||typeof m!=="object")return null;const id=str(m.id,40),ch=str(m.ch,10);if(!id||!(ch in CH))return null;const t=str(m.text,200).trim();if(!t)return null;return{id,ch,from:str(m.from,40),text:t,ts:num(m.ts,Date.now()),sys:!!m.sys}}
function cleanG(g){if(!g||typeof g!=="object")return null;const id=str(g.id,40);if(!id)return null;return{id,from:str(g.from,40),to:str(g.to,40),item:Math.max(0,Math.min(GIFTS.length-1,num(g.item)|0)),wrap:Math.max(0,Math.min(WRAP.length-1,num(g.wrap)|0)),note:str(g.note,80),ts:num(g.ts,Date.now()),opened:!!g.opened,openedAt:num(g.openedAt)}}

// ---------- network (two public MQTT brokers, de-duplicated) ----------
const clients=[];let anyUp=false,synced=false,firstUp=0,fails=0;
function netStatus(){const up=clients.filter(c=>c.connected).length;$("net").textContent=up?`已连线 ✓`:"连接服务器中…";$("net").classList.toggle("bad",!up);anyUp=up>0}
function pub(sub,obj,retain){const s=JSON.stringify(obj);for(const c of clients)if(c.connected)c.publish(NS+"/"+sub,s,{qos:0,retain:!!retain})}
function startNet(){
 if(!window.mqtt){$("net").textContent="离线模式";return}
 for(const url of BROKERS){let c;try{c=mqtt.connect(url,{clientId:"xp_"+rid(),clean:true,reconnectPeriod:4000,connectTimeout:10000,keepalive:30})}catch(e){continue}
  clients.push(c);
  c.on("connect",()=>{c.subscribe(NS+"/#",{qos:0});if(!firstUp){firstUp=Date.now();setTimeout(()=>{synced=true;loginReady()},2500)}netStatus();if(S.uid&&me()){pub("player/"+S.uid,me(),true);sendPos(true)}});
  c.on("close",()=>{netStatus();if(!firstUp&&++fails>=BROKERS.length&&!synced){synced=true;loginReady();$("net").textContent="离线预览"}});c.on("offline",netStatus);c.on("error",()=>{});
  c.on("message",(topic,payload)=>{let d;try{d=JSON.parse(new TextDecoder().decode(payload))}catch(e){return}onNet(topic.slice(NS.length+1),d)})}
 setTimeout(()=>{if(!synced){synced=true;loginReady()}},9000);
 netStatus()}
function onNet(t,d){const k=t.split("/")[0];
 if(k==="acct"){const eh=str(t.split("/")[1],40);if(eh&&d&&typeof d.h==="string"){const o=S.accts[eh];if(!o||num(d.ts)<num(o.ts)||!o.h)S.accts[eh]={h:d.h.slice(0,100),ts:num(d.ts)}}return}
 if(k==="player"){const p=cleanP(d);if(!p)return;const o=S.players[p.uid];if(o&&o.ts>=p.ts)return;S.players[p.uid]=p;dirty.people=dirty.gifts=dirty.chat=1;return}
 if(k==="pos"){const uid=str(t.split("/")[1],40);if(!uid||uid===S.uid||!d)return;const p=S.pos[uid]||(S.pos[uid]={x:num(d.x),y:num(d.y),dx:num(d.x),dy:num(d.y)});
  p.tx=Math.max(0,Math.min(WW,num(d.x)));p.ty=Math.max(0,Math.min(WH,num(d.y)));p.dir=num(d.d)|0;p.mv=!!d.m;p.ch=str(d.ch,10);p.ts=num(d.ts);p.seen=Date.now();p.off=!!d.off;return}
 if(k==="msg"){const m=cleanM(d);if(!m||S.msgs[m.id])return;S.msgs[m.id]=m;if(!m.sys&&Date.now()-m.ts<15000)bubbles[m.from]={text:m.text,until:Date.now()+6000};
  if(m.ch===S.ch){dirty.chat=1;if(S.tab!=="chat"&&m.from!==S.uid&&!m.sys)$("dChat").hidden=false}return}
 if(k==="gift"){const g=cleanG(d);if(!g)return;const o=S.gifts[g.id];if(o){if(g.opened&&!o.opened){o.opened=true;o.openedAt=g.openedAt;dirty.gifts=1;const w=where(g.to);if(w)burst(w.x,w.y-20)}return}
  S.gifts[g.id]=g;dirty.gifts=1;if(g.to===S.uid&&!g.opened&&Date.now()-g.ts<60000)toast(`🎁 ${pname(g.from)} 送了你一份礼物！点这里去拆`,7000,()=>setTab("gift"));
  if(Date.now()-g.ts<15000){const w=where(g.from);if(w)burst(w.x,w.y-20)}return}}
const dirty={chat:1,gifts:1,people:1};
setInterval(()=>{if(dirty.chat){dirty.chat=0;renderChat()}if(dirty.gifts){dirty.gifts=0;renderGifts()}if(dirty.people||S.tab==="ppl"){dirty.people=0;if(S.tab==="ppl")renderPeople()}renderWho()},400);

// ---------- login ----------
async function sha(s){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
async function pwHash(email,pw){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveBits"]);
 const b=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:new TextEncoder().encode("xp26:"+email),iterations:60000},k,256);return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
function loginReady(){const b=$("loginBtn");if(b.dataset.wait){b.disabled=false;b.textContent="登录 / 注册";delete b.dataset.wait}}
$("loginForm").onsubmit=async e=>{e.preventDefault();const email=$("em").value.trim().toLowerCase(),pw=$("pw").value;$("loginErr").textContent="";
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$("loginErr").textContent="请填写正确的邮箱";return}
 if(pw.length<4){$("loginErr").textContent="密码至少 4 位";return}
 const b=$("loginBtn");if(!synced){b.disabled=true;b.dataset.wait=1;b.textContent="正在连接服务器…";await new Promise(r=>{const i=setInterval(()=>{if(synced){clearInterval(i);r()}},200)})}
 b.disabled=true;b.textContent="登录中…";
 const eh=(await sha("xp26:"+email)).slice(0,24),h=await pwHash(email,pw);
 const a=S.accts[eh];
 if(a&&a.h&&a.h!==h){b.disabled=false;b.textContent="登录 / 注册";$("loginErr").textContent="密码不对。这个邮箱已经注册过了，再试一次？忘了的话请找组织者。";return}
 if(!a){S.accts[eh]={h,ts:Date.now()};pub("acct/"+eh,{h,ts:Date.now()},true)}
 S.uid=eh;save();b.disabled=false;b.textContent="登录 / 注册";$("pw").value="";
 if(me()){enterGame(false)}else{showCreator()}};
$("logout").onclick=()=>{S.uid=null;save();location.reload()};

// ---------- character creator ----------
let look={role:"teacher",skin:0,hair:0,hairc:0},pvDir=0;
$("roleGrid").innerHTML=A.ROLES.map(r=>`<button type="button" class="pick" data-r="${r.id}"><canvas width="18" height="32" style="width:27px;height:48px;image-rendering:pixelated"></canvas>${r.name}</button>`).join("");
$("skinRow").innerHTML=A.SKIN.map((c,i)=>`<button type="button" class="sw" data-i="${i}" style="background:${c}" aria-label="肤色${i+1}"></button>`).join("");
$("hairRow").innerHTML=A.HAIRS.map(h=>`<button type="button" class="pick" style="min-height:40px;padding:0 10px" data-i="${h.id}">${h.name}</button>`).join("");
$("haircRow").innerHTML=A.HAIRC.map((c,i)=>`<button type="button" class="sw" data-i="${i}" style="background:${c}" aria-label="发色${i+1}"></button>`).join("");
function paintSprite(cv,lk,dir,frame){const g=cv.getContext("2d");g.clearRect(0,0,cv.width,cv.height);g.drawImage(A.sprite(lk,dir||0,frame||0),0,0)}
function syncCreator(){for(const b of $("roleGrid").children){b.setAttribute("aria-pressed",b.dataset.r===look.role);paintSprite(b.querySelector("canvas"),{...look,role:b.dataset.r},0,0)}
 for(const b of $("skinRow").children)b.setAttribute("aria-pressed",+b.dataset.i===look.skin);
 for(const b of $("hairRow").children)b.setAttribute("aria-pressed",+b.dataset.i===look.hair);
 for(const b of $("haircRow").children)b.setAttribute("aria-pressed",+b.dataset.i===look.hairc)}
$("roleGrid").onclick=e=>{const b=e.target.closest("[data-r]");if(b){look.role=b.dataset.r;syncCreator()}};
$("skinRow").onclick=e=>{const b=e.target.closest("[data-i]");if(b){look.skin=+b.dataset.i;syncCreator()}};
$("hairRow").onclick=e=>{const b=e.target.closest("[data-i]");if(b){look.hair=+b.dataset.i;syncCreator()}};
$("haircRow").onclick=e=>{const b=e.target.closest("[data-i]");if(b){look.hairc=+b.dataset.i;syncCreator()}};
const DIRS=[0,3,1,2];$("rotL").onclick=()=>{pvDir=(pvDir+3)%4};$("rotR").onclick=()=>{pvDir=(pvDir+1)%4};
setInterval(()=>{if(!$("createForm").hidden){const f=((performance.now()/250)|0)%4;paintSprite($("pv"),look,DIRS[pvDir],f)}},120);
function showCreator(){const p=me();if(p){look={...p.look};$("nm").value=p.name}syncCreator();$("screen").style.display="";$("loginForm").hidden=true;$("createForm").hidden=false;$("nm").focus()}
$("createForm").onsubmit=e=>{e.preventDefault();const n=$("nm").value.trim();if(!n){$("createErr").textContent="给自己起个名字吧";return}
 const first=!me();const p={uid:S.uid,name:n.slice(0,12),look:cleanLook(look),ts:Date.now()};S.players[S.uid]=p;pub("player/"+S.uid,p,true);enterGame(first)};
$("editMe").onclick=showCreator;
function enterGame(first){$("screen").style.display="none";sendPos(true);dirty.chat=dirty.gifts=dirty.people=1;
 if(first){toast("欢迎来到派对！走到桌子旁就能和同桌聊天 🎄");sysMsg("lobby",`${me().name}（${roleName(me().look.role)}）来到了派对大厅`)}}
const roleName=r=>(A.ROLES.find(x=>x.id===r)||{}).name||"";

// login background: pixel snow town
{const c=$("bg"),g=c.getContext("2d");const fl=Array.from({length:80},()=>({x:Math.random()*320,y:Math.random()*200,v:.2+Math.random()*.5}));const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
 function fr(){if($("screen").style.display==="none"){requestAnimationFrame(fr);return}const w=320,h=Math.round(320*innerHeight/innerWidth);if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  g.fillStyle="#1d2f55";g.fillRect(0,0,w,h);g.fillStyle="#26406e";g.fillRect(0,h*.45,w,h*.2);
  g.fillStyle="#eef4ff";g.fillRect(0,h*.78,w,h);g.fillStyle="#d6e2f5";for(let x=0;x<w;x+=16)g.fillRect(x,h*.78,8,2);
  // houses
  for(let i=0;i<6;i++){const hx=i*56+4,hy=h*.78-30;g.fillStyle=["#8b5a2b","#a8323a","#6b4226"][i%3];g.fillRect(hx,hy,40,30);g.fillStyle="#fff";g.fillRect(hx-3,hy-6,46,6);g.fillStyle="#f2c94c";g.fillRect(hx+8,hy+10,8,8);g.fillRect(hx+24,hy+10,8,8);g.fillStyle="#3e2618";g.fillRect(hx+17,hy+16,7,14)}
  // trees
  for(let i=0;i<5;i++){const tx=i*70+40,ty=h*.78;g.fillStyle="#2f7d46";for(let k=0;k<3;k++){g.beginPath();g.moveTo(tx-12+k*3,ty-6-k*9);g.lineTo(tx+12-k*3,ty-6-k*9);g.lineTo(tx,ty-20-k*9);g.fill()}g.fillStyle="#fff";g.fillRect(tx-1,ty-48,2,2)}
  g.fillStyle="#fff";for(const f of fl){if(!still){f.y+=f.v;f.x+=Math.sin(f.y/20)*.2;if(f.y>h){f.y=0;f.x=Math.random()*w}}g.fillRect(f.x|0,f.y|0,1,1)}
  requestAnimationFrame(fr)}requestAnimationFrame(fr)}

// ---------- game world ----------
const cv=$("cv"),g=cv.getContext("2d");const world=document.createElement("canvas");world.width=WW;world.height=WH;const wg=world.getContext("2d");
const bgStatic=A.drawStatic();
let VW=0,VH=0,dpr=1,sc=2,camX=0,camY=0;
function resize(){const r=cv.getBoundingClientRect();dpr=devicePixelRatio||1;VW=r.width;VH=r.height;cv.width=Math.round(VW*dpr);cv.height=Math.round(VH*dpr);
 sc=Math.max(2,Math.floor(Math.min(cv.width/360,cv.height/280)))}
new ResizeObserver(resize).observe(cv);
const keys={};
addEventListener("keydown",e=>{if(e.target.matches("input,textarea,select"))return;const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].includes(k)){keys[k]=1;S.tx=null;e.preventDefault()}});
addEventListener("keyup",e=>{keys[e.key.toLowerCase()]=0});
addEventListener("blur",()=>{for(const k in keys)keys[k]=0});
function toWorld(px,py){return[(px*dpr)/sc+camX,(py*dpr)/sc+camY]}
cv.addEventListener("pointerdown",e=>{const r=cv.getBoundingClientRect();const[wx,wy]=toWorld(e.clientX-r.left,e.clientY-r.top);
 for(const o of online()){if(Math.abs(o.x-wx)<10&&wy>o.y-26&&wy<o.y+4){openCard(o.uid);return}}
 S.tx=wx;S.ty=wy});
function online(){const out=[];const now=Date.now();for(const uid in S.pos){const p=S.pos[uid];if(p.off||now-p.seen>20000||now-p.ts>180000)continue;const pl=S.players[uid];if(!pl)continue;out.push({uid,x:p.x,y:p.y,dir:p.dir,mv:p.mv,name:pl.name,look:pl.look})}return out}
function tableAt(x,y){for(const t of TABLES)if(x>t.x-22&&x<t.x+t.w+22&&y>t.y-30&&y<t.y+t.h+34)return t.id;return"lobby"}
function blocked(x,y){for(const r of A.SOLID)if(x>r.x-5&&x<r.x+r.w+5&&y>r.y-2&&y<r.y+r.h+2)return true;return false}
let lastPos=0,lastSent="";
function sendPos(force){if(!S.uid||!me())return;const now=Date.now();const k=[Math.round(S.x),Math.round(S.y),S.dir,S.moving?1:0,S.ch].join();
 if(!force&&(now-lastPos<140||k===lastSent))return;if(!force&&now-lastPos<4000&&k===lastSent)return;lastPos=now;lastSent=k;
 pub("pos/"+S.uid,{x:Math.round(S.x),y:Math.round(S.y),d:S.dir,m:S.moving?1:0,ch:S.ch,ts:now},true)}
setInterval(()=>{if(S.uid&&me()&&$("screen").style.display==="none"){lastSent="";sendPos(true)}},5000);
addEventListener("pagehide",()=>{if(S.uid)pub("pos/"+S.uid,{x:Math.round(S.x),y:Math.round(S.y),off:1,ts:Date.now()},true)});

const bubbles={};const sparks=[];const flakes=Array.from({length:60},()=>({x:Math.random()*WW,y:Math.random()*WH,v:8+Math.random()*14}));
const still=matchMedia("(prefers-reduced-motion:reduce)").matches;
let lastT=performance.now();
function step(t){const dt=Math.min(.05,(t-lastT)/1000);lastT=t;S.anim+=dt;
 if(me()&&$("screen").style.display==="none"){let dx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),dy=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);
  if(!dx&&!dy&&S.tx!=null){const ddx=S.tx-S.x,ddy=S.ty-S.y,d=Math.hypot(ddx,ddy);if(d<2)S.tx=null;else{dx=ddx/d;dy=ddy/d}}
  S.moving=!!(dx||dy);
  if(S.moving){const l=Math.hypot(dx,dy),sp=80;const nx=S.x+dx/l*sp*dt,ny=S.y+dy/l*sp*dt;
   if(Math.abs(dx)>Math.abs(dy))S.dir=dx>0?3:2;else S.dir=dy>0?0:1;
   let moved=false;if(!blocked(nx,ny)){S.x=nx;S.y=ny;moved=true}else if(!blocked(nx,S.y)){S.x=nx;moved=true}else if(!blocked(S.x,ny)){S.y=ny;moved=true}
   if(!moved)S.tx=null}
  const ch=tableAt(S.x,S.y);if(ch!==S.ch){S.ch=ch;onChannel()}
  sendPos(false)}
 for(const uid in S.pos){const p=S.pos[uid];if(p.tx==null)continue;const d=Math.hypot(p.tx-p.x,p.ty-p.y);if(d>120){p.x=p.tx;p.y=p.ty}else{const k=Math.min(1,dt*8);p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k}}
 draw(t,dt);requestAnimationFrame(step)}
function drawTree(c,t){const tx=20*T,ty=7*T;const R=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
 R(tx-5,ty-6,10,10,"#6b4226");
 const layers=[[44,ty-4],[38,ty-20],[30,ty-36],[22,ty-50],[14,ty-62]];
 layers.forEach(([w,y],i)=>{for(let r=0;r<16;r++){const ww=Math.round(w*(r/16));R(tx-ww,y-16+r,ww*2,1,r%4===0?"#245f36":"#2f7d46")}});
 const cols=["#f2c94c","#e04848","#fff","#6ec6ff"];
 for(let i=0;i<26;i++){const ly=layers[i%5],r=(i*7)%13+2,y=ly[1]-16+r,w=Math.round(ly[0]*(r/16))-2,x=tx+(((i*37)%(w*2+1))-w);const on=Math.sin(t/300+i)>-.3;R(x,y,2,2,on?cols[i%4]:"#1d4a2a")}
 R(tx-3,ty-82,6,6,"#f2c94c");R(tx-1,ty-85,2,12,"#f2c94c");R(tx-6,ty-80,12,2,"#f2c94c");
 const gifts=Math.min(10,4+Object.keys(S.gifts).length);
 for(let i=0;i<gifts;i++){const gx=tx-38+(i%5)*16,gy=ty+2+(i>=5?8:0);const col=["#c8323a","#3b7dc4","#f2c94c","#2f7d46","#9b5de5"][i%5];R(gx,gy,12,9,col);R(gx+5,gy,2,9,"#fff");R(gx,gy+3,12,2,"#fff")}}
function drawFire(c,t){const fx=3*T+8,fy=5*T-8;for(let i=0;i<6;i++){const h=8+((Math.sin(t/90+i*1.7)+1)*6)|0;c.fillStyle=["#ff5a1a","#ff9a2a","#ffd060"][i%3];c.fillRect(fx-18+i*6,fy-h,5,h)}}
function draw(t,dt){
 const c=wg;c.drawImage(bgStatic,0,0);drawTree(c,t);drawFire(c,t);
 // garland lights
 for(let x=6;x<WW;x+=12){const on=Math.sin(t/350+x)>0;c.fillStyle=on?["#f2c94c","#e04848","#6ec6ff","#fff"][(x/12|0)%4]:"#3a1a1a";c.fillRect(x,6+Math.round(Math.sin(x/30)*3),2,3)}
 // characters
 const list=online().map(o=>({...o,me:0}));const m=me();if(m&&$("screen").style.display==="none")list.push({uid:S.uid,x:S.x,y:S.y,dir:S.dir,mv:S.moving,name:m.name,look:m.look,me:1});
 list.sort((a,b)=>a.y-b.y);
 const unopened={};for(const gg of Object.values(S.gifts))if(!gg.opened)unopened[gg.to]=(unopened[gg.to]||0)+1;
 for(const p of list){const fr=p.mv?(((S.anim*8)|0)%4):0;c.fillStyle="rgba(0,0,0,.25)";c.fillRect(Math.round(p.x)-6,Math.round(p.y)-1,12,3);
  c.drawImage(A.sprite(p.look,p.dir,fr),Math.round(p.x)-9,Math.round(p.y)-31);
  if(unopened[p.uid]){const bx=Math.round(p.x)+6,by=Math.round(p.y)-40+Math.round(Math.sin(t/200)*1.5);c.fillStyle="#c8323a";c.fillRect(bx,by,8,6);c.fillStyle="#fff";c.fillRect(bx+3,by,2,6);c.fillRect(bx,by+2,8,1)}}
 for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.life-=dt;if(s.life<=0){sparks.splice(i,1);continue}s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=90*dt;c.fillStyle=s.c;c.fillRect(s.x|0,s.y|0,2,2)}
 c.fillStyle="rgba(255,255,255,.75)";for(const f of flakes){if(!still){f.y+=f.v*dt;f.x+=Math.sin(t/900+f.v)*.15;if(f.y>WH){f.y=-2;f.x=Math.random()*WW}}c.fillRect(f.x|0,f.y|0,1,1)}
 // camera
 const vw=cv.width/sc,vh=cv.height/sc;
 camX=vw>=WW?-(vw-WW)/2:Math.max(0,Math.min(WW-vw,S.x-vw/2));camY=vh>=WH?-(vh-WH)/2:Math.max(0,Math.min(WH-vh,S.y-vh/2));
 if(!m||$("screen").style.display!=="none"){camX=vw>=WW?-(vw-WW)/2:(WW-vw)/2;camY=vh>=WH?-(vh-WH)/2:(WH-vh)/2}
 g.imageSmoothingEnabled=false;g.fillStyle="#1a100a";g.fillRect(0,0,cv.width,cv.height);
 g.drawImage(world,Math.round(-camX*sc),Math.round(-camY*sc),WW*sc,WH*sc);
 // labels at screen resolution
 const fs=Math.round(11*dpr*Math.max(1,sc/3));g.textAlign="center";g.textBaseline="middle";
 const SX=x=>Math.round((x-camX)*sc),SY=y=>Math.round((y-camY)*sc);
 g.font=`${fs+2}px "ZCOOL KuaiLe",sans-serif`;
 for(const tb of TABLES){const n=list.filter(p=>tableAt(p.x,p.y)===tb.id).length;const mine=S.ch===tb.id;const lbl=tb.name+(n?` · ${n}人`:"");const w=g.measureText(lbl).width+fs;const x=SX(tb.cx),y=SY(tb.y-26);
  g.fillStyle=mine?"#f2c94c":"#f8ecc9";g.strokeStyle="#6b4226";g.lineWidth=2*dpr;g.beginPath();g.roundRect(x-w/2,y-fs*.8,w,fs*1.6,4*dpr);g.fill();g.stroke();g.fillStyle="#3b2412";g.fillText(lbl,x,y+1)}
 g.font=`${fs}px system-ui,"PingFang SC",sans-serif`;
 for(const p of list){const nm=p.me?p.name+"（我）":p.name;const w=g.measureText(nm).width+fs*.8;const x=SX(p.x),y=SY(p.y)+fs*.9;
  g.fillStyle=p.me?"rgba(200,50,58,.9)":"rgba(59,36,18,.8)";g.beginPath();g.roundRect(x-w/2,y-fs*.7,w,fs*1.4,fs*.7);g.fill();g.fillStyle="#fff";g.fillText(nm,x,y+1);
  const b=bubbles[p.uid];if(b&&b.until>Date.now()){let tx=b.text;const max=fs*14;if(g.measureText(tx).width>max){while(tx.length&&g.measureText(tx+"…").width>max)tx=tx.slice(0,-1);tx+="…"}
   const bw=g.measureText(tx).width+fs*1.2,by=SY(p.y-34)-fs;g.fillStyle="#fffaf0";g.strokeStyle="#6b4226";g.lineWidth=2*dpr;g.beginPath();g.roundRect(x-bw/2,by-fs*.8,bw,fs*1.6,6*dpr);g.fill();g.stroke();
   g.fillStyle="#3b2412";g.fillText(tx,x,by+1)}}
 $("cnt").textContent=`在场 ${list.length} 人`}
function burst(x,y){if(still)return;for(let i=0;i<30;i++)sparks.push({x,y,vx:(Math.random()-.5)*120,vy:-Math.random()*110,life:.8+Math.random()*.8,c:["#f2c94c","#e04848","#fff","#2f7d46"][i%4]})}
function where(uid){if(uid===S.uid)return{x:S.x,y:S.y};const p=S.pos[uid];return p&&!p.off?{x:p.x,y:p.y}:null}
requestAnimationFrame(step);

// ---------- chat ----------
function onChannel(){$("where").textContent=CH[S.ch];dirty.chat=1;sendPos(true);if(S.ch!=="lobby")toast(`你坐到了「${CH[S.ch]}」，现在只有同桌能看到你们的聊天`,2500)}
function sysMsg(ch,text){const m={id:rid(),ch,from:S.uid,text,ts:Date.now(),sys:true};S.msgs[m.id]=m;pub("msg/"+m.id,m,true);dirty.chat=1}
$("chatForm").onsubmit=e=>{e.preventDefault();const v=$("chatIn").value.trim();if(!v||!me())return;$("chatIn").value="";
 const m={id:rid(),ch:S.ch,from:S.uid,text:v.slice(0,200),ts:Date.now()};S.msgs[m.id]=m;bubbles[S.uid]={text:m.text,until:Date.now()+6000};pub("msg/"+m.id,m,true);renderChat()};
const spriteURL={};
function avatarImg(uid){const p=S.players[uid];if(!p)return"";const k=JSON.stringify(p.look);if(!spriteURL[k]){spriteURL[k]=A.sprite(p.look,0,0).toDataURL()}return spriteURL[k]}
function renderChat(){$("chatTitle").textContent=S.ch==="lobby"?"大厅 · 所有人":CH[S.ch]+" · 同桌聊天";
 const list=Object.values(S.msgs).filter(m=>m.ch===S.ch).sort((a,b)=>a.ts-b.ts).slice(-150);const log=$("log");
 log.innerHTML=list.length?list.map(m=>{if(m.sys)return`<div class="sys">${esc(m.text)}</div>`;const mine=m.from===S.uid;const src=avatarImg(m.from);
  return`<div class="msg${mine?" me":""}">${src?`<img src="${src}" alt="" style="width:27px;height:48px;image-rendering:pixelated;flex:none">`:""}<div><div class="nm">${esc(pname(m.from))}</div><div class="bd">${esc(m.text)}</div></div></div>`}).join(""):`<div class="sys">这里还没人说话，打个招呼吧 👋</div>`;
 log.scrollTop=log.scrollHeight;if(S.tab==="chat")$("dChat").hidden=true}
function renderWho(){const here=[...(me()?[me().name+"（我）"]:[]),...online().filter(o=>tableAt(o.x,o.y)===S.ch).map(o=>o.name)];
 $("chatWho").textContent=S.ch==="lobby"?"走到任意一张桌子旁，就能开一桌小聊天":"同桌："+here.join("、")}

// ---------- gifts ----------
let selGift=0,selWrap=0;
$("giftGrid").innerHTML=GIFTS.map((x,i)=>`<button type="button" class="pick" data-i="${i}" aria-pressed="${i===0}"><span>${x[0]}</span>${x[1]}</button>`).join("");
$("wrapRow").innerHTML=WRAP.map((w,i)=>`<button type="button" class="sw" data-i="${i}" style="background:${w[0]}" aria-label="${w[1]}包装" aria-pressed="${i===0}"></button>`).join("");
$("giftGrid").onclick=e=>{const b=e.target.closest(".pick");if(!b)return;selGift=+b.dataset.i;for(const x of $("giftGrid").children)x.setAttribute("aria-pressed",x===b)};
$("wrapRow").onclick=e=>{const b=e.target.closest(".sw");if(!b)return;selWrap=+b.dataset.i;for(const x of $("wrapRow").children)x.setAttribute("aria-pressed",x===b)};
$("giftSend").onclick=()=>{const to=$("giftTo").value;if(!to||!me()){toast("先选一位要送的同事");return}
 const gg={id:rid(),from:S.uid,to,item:selGift,wrap:selWrap,note:$("giftMsg").value.trim().slice(0,80),ts:Date.now(),opened:false,openedAt:0};
 S.gifts[gg.id]=gg;pub("gift/"+gg.id,gg,true);$("giftMsg").value="";toast(`🎁 已送给 ${pname(to)}，等 TA 拆开吧！`);burst(S.x,S.y-20);
 sysMsg("lobby",`${me().name} 给 ${pname(to)} 送了一份礼物 🎁`);renderGifts()};
function openGift(id){const gg=S.gifts[id];if(!gg)return;
 $("rvIc").textContent=GIFTS[gg.item][0];$("rvTitle").textContent=GIFTS[gg.item][1];$("rvFrom").textContent=`来自 ${pname(gg.from)} 的礼物`;$("rvMsg").textContent=gg.note?`“${gg.note}”`:"";
 $("rvThanks").dataset.to=gg.from;$("reveal").classList.add("on");$("rvClose").focus();
 if(!gg.opened){gg.opened=true;gg.openedAt=Date.now();pub("gift/"+gg.id,gg,true);sysMsg(S.ch,`${me()?.name||""} 拆开了 ${pname(gg.from)} 送的${GIFTS[gg.item][1]} ${GIFTS[gg.item][0]}`);burst(S.x,S.y-20)}
 renderGifts()}
$("rvClose").onclick=()=>$("reveal").classList.remove("on");
$("rvThanks").onclick=()=>{$("reveal").classList.remove("on");giftTo($("rvThanks").dataset.to)};
function giftTo(uid){setTab("gift");$("giftTo").value=uid;$("giftGrid").scrollIntoView({block:"center"})}
function renderGifts(){const ps=Object.values(S.players).filter(p=>p.uid!==S.uid).sort((a,b)=>a.name.localeCompare(b.name,"zh"));const cur=$("giftTo").value;
 $("giftTo").innerHTML=`<option value="">— 选一位同事 —</option>`+ps.map(p=>`<option value="${esc(p.uid)}">${esc(p.name)}（${esc(roleName(p.look.role))}）</option>`).join("");if(cur)$("giftTo").value=cur;
 const mine=Object.values(S.gifts).filter(x=>x.to===S.uid).sort((a,b)=>(a.opened-b.opened)||(b.ts-a.ts));
 $("inbox").innerHTML=mine.length?mine.map(x=>x.opened?`<div class="box"><div class="ic">${GIFTS[x.item][0]}</div><div class="tx">${esc(GIFTS[x.item][1])}<small>来自 ${esc(pname(x.from))}${x.note?" · “"+esc(x.note)+"”":""}</small></div><button data-o="${esc(x.id)}">再看看</button></div>`
  :`<div class="box" style="border-color:${WRAP[x.wrap][0]}"><div class="ic">🎁</div><div class="tx">一份${WRAP[x.wrap][1]}包装的礼物<small>来自 ${esc(pname(x.from))}</small></div><button class="gold" data-o="${esc(x.id)}">拆开</button></div>`).join("")
  :`<div class="sys" style="text-align:left">还没收到礼物。先送别人一份吧，好运会回来的 ✨</div>`;
 const un=mine.filter(x=>!x.opened).length;$("dGift").hidden=!un;$("dGift").textContent=un;
 const all=Object.values(S.gifts).sort((a,b)=>b.ts-a.ts);const sent=all.filter(x=>x.from===S.uid).length;
 $("feed").innerHTML=`<div class="feed">我送出 <b>${sent}</b> 份 · 收到 <b>${mine.length}</b> 份 · 全场 <b>${all.length}</b> 份</div>`+all.slice(0,60).map(x=>`<div class="feed">${esc(pname(x.from))} → ${esc(pname(x.to))} ${x.opened?esc(GIFTS[x.item][0]+" "+GIFTS[x.item][1]):"🎁 还没拆"}</div>`).join("")}
$("inbox").onclick=e=>{const b=e.target.closest("[data-o]");if(b)openGift(b.dataset.o)};

// ---------- people ----------
function renderPeople(){const on=online();const onIds=new Set(on.map(o=>o.uid));
 const rows=[...(me()?[{...me(),x:S.x,y:S.y,me:1,on:1}]:[]),...on.map(o=>({...o,on:1})),...Object.values(S.players).filter(p=>p.uid!==S.uid&&!onIds.has(p.uid)).map(p=>({...p,on:0}))];
 $("ppl").innerHTML=`<h2 style="color:var(--red);font-size:21px;margin-bottom:6px">在场 ${on.length+(me()?1:0)} 人 · 已报名 ${Object.keys(S.players).length} 人</h2>`+rows.map(p=>`<div class="person" style="${p.on?"":"opacity:.55"}"><img src="${avatarImg(p.uid)}" alt="" style="width:27px;height:48px;image-rendering:pixelated;flex:none"><div class="tx">${esc(p.name)}${p.me?"（我）":""}<small>${esc(roleName(p.look.role))} · ${p.on?esc(CH[tableAt(p.x,p.y)]):"暂时离开"}</small></div>${p.me?"":`<button class="gold" data-g="${esc(p.uid)}">送礼</button>${p.on?`<button data-w="${esc(p.uid)}">走过去</button>`:""}`}</div>`).join("")}
$("ppl").onclick=e=>{const a=e.target.closest("[data-g]"),w=e.target.closest("[data-w]");if(a)giftTo(a.dataset.g);if(w)walkTo(w.dataset.w)};
function walkTo(uid){const p=S.pos[uid];if(!p)return;S.tx=p.x+(p.x>S.x?-16:16);S.ty=p.y+4}
let cardUid=null;
function openCard(uid){const p=S.players[uid];if(!p)return;cardUid=uid;paintSprite($("pcSp"),p.look,0,0);$("pcName").textContent=p.name;$("pcWhere").textContent=roleName(p.look.role)+" · 正在"+CH[tableAt(S.pos[uid].x,S.pos[uid].y)];$("pcard").classList.add("on");$("pcGift").focus()}
$("pcGift").onclick=()=>{$("pcard").classList.remove("on");giftTo(cardUid)};
$("pcGo").onclick=()=>{$("pcard").classList.remove("on");walkTo(cardUid)};
$("pcClose").onclick=()=>$("pcard").classList.remove("on");
for(const m of document.querySelectorAll(".modal"))m.addEventListener("pointerdown",e=>{if(e.target===m)m.classList.remove("on")});
addEventListener("keydown",e=>{if(e.key==="Escape")for(const m of document.querySelectorAll(".modal"))m.classList.remove("on")});

// ---------- tabs / toasts ----------
function setTab(p){S.tab=p;for(const b of $("tabs").children)b.setAttribute("aria-selected",b.dataset.p===p);for(const s of document.querySelectorAll(".pane"))s.classList.toggle("on",s.id==="p-"+p);
 if(p==="chat")renderChat();if(p==="gift")renderGifts();if(p==="ppl")renderPeople()}
$("tabs").onclick=e=>{const b=e.target.closest("button");if(b)setTab(b.dataset.p)};
function toast(t,ms=3500,fn){const d=document.createElement("div");d.className="toast panel";d.textContent=t;d.onclick=()=>{d.remove();fn&&fn()};$("toasts").append(d);setTimeout(()=>d.remove(),ms)}

startNet();
// returning visitor on this device: still ask for password (shared computers), but prefill nothing sensitive
})();
