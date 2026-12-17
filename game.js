(function(){
const A=window.W3,T=A.PX,WW=A.WW,WH=A.WH,TABLES=A.TABLES;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const str=(s,n)=>typeof s==="string"?s.slice(0,n):"";
const num=(v,d=0)=>typeof v==="number"&&isFinite(v)?v:d;
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const GIFTS=[["🧣","Cozy scarf"],["🧸","Teddy bear"],["🍫","Chocolates"],["☕","A year of coffee"],["🎧","Headphones"],["📚","A good book"],["🕯️","Scented candle"],["🍷","Red wine"],["🌵","Little succulent"],["🧦","Xmas socks"],["🎮","Game console"],["🏖️","A day off"]];
const WRAP=[["#c8323a","red"],["#2f7d46","green"],["#f2c94c","gold"],["#3b7dc4","blue"]];
const CH={lobby:"Lobby"};TABLES.forEach(t=>CH[t.id]=t.name);
const ROLE_IDS=A.ROLES.map(r=>r.id);
const NS="xmasparty26-q7k3m9z"+((/[?&]room=([a-z0-9]{1,20})/.exec(location.search)||[])[1]?"-"+/[?&]room=([a-z0-9]{1,20})/.exec(location.search)[1]:"");
const BROKERS=["wss://public:public@public.cloud.shiftr.io","wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt"];

// ---------- state ----------
const KEY="xmas-party-town-v1";
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){}
const TESTU=/[?&]room=[a-z0-9]/.test(location.search)&&(/[?&]tu=([a-z0-9]{1,12})/.exec(location.search)||[])[1];if(TESTU)saved={};
const S={food:{},item:"",sit:-1,act:null,actAt:0,actStart:0,yaw:0,uid:saved.uid||null,accts:{},players:{},msgs:{},gifts:{},pos:{},x:20*T,y:16*T,dir:0,moving:false,tx:null,ty:null,ch:"lobby",tab:"chat",anim:0};
function save(){if(TESTU)return;try{localStorage.setItem(KEY,JSON.stringify({uid:S.uid}))}catch(e){}}
const me=()=>S.uid?S.players[S.uid]:null;
const pname=uid=>S.players[uid]?.name||"Mystery guest";

function cleanLook(l){l=l||{};return{role:ROLE_IDS.includes(l.role)?l.role:"teacher",skin:Math.max(0,Math.min(A.SKIN.length-1,num(l.skin)|0)),hair:Math.max(0,Math.min(A.HAIRS.length-1,num(l.hair)|0)),hairc:Math.max(0,Math.min(A.HAIRC.length-1,num(l.hairc)|0))}}
function cleanP(p){if(!p||typeof p!=="object")return null;const uid=str(p.uid,40);if(!uid)return null;return{uid,name:str(p.name,12)||"Mystery guest",look:cleanLook(p.look),ts:num(p.ts)}}
function cleanM(m){if(!m||typeof m!=="object")return null;const id=str(m.id,40),ch=str(m.ch,10);if(!id||!(ch in CH))return null;const t=str(m.text,200).trim();if(!t)return null;return{id,ch,from:str(m.from,40),text:t,ts:num(m.ts,Date.now()),sys:!!m.sys}}
function cleanG(g){if(!g||typeof g!=="object")return null;const id=str(g.id,40);if(!id)return null;return{id,from:str(g.from,40),to:str(g.to,40),item:Math.max(0,Math.min(GIFTS.length-1,num(g.item)|0)),wrap:Math.max(0,Math.min(WRAP.length-1,num(g.wrap)|0)),note:str(g.note,80),ts:num(g.ts,Date.now()),opened:!!g.opened,openedAt:num(g.openedAt)}}

// ---------- network (two public MQTT brokers, de-duplicated) ----------
const clients=[];let anyUp=false,synced=false,firstUp=0,fails=0;
function netStatus(){const up=clients.filter(c=>c.connected).length;$("net").textContent=up?`Online ✓`:"Connecting…";$("net").classList.toggle("bad",!up);anyUp=up>0}
function pub(sub,obj,retain){const s=JSON.stringify(obj);for(const c of clients)if(c.connected)c.publish(NS+"/"+sub,s,{qos:0,retain:!!retain})}
function startNet(){
 if(!window.mqtt){$("net").textContent="Offline";return}
 for(const url of BROKERS){let c;try{c=mqtt.connect(url,{clientId:"xp_"+rid(),clean:true,reconnectPeriod:4000,connectTimeout:10000,keepalive:30})}catch(e){continue}
  clients.push(c);
  c.on("connect",()=>{c.subscribe(NS+"/#",{qos:0});if(!firstUp){firstUp=Date.now();setTimeout(()=>{synced=true;loginReady()},2500)}netStatus();if(S.uid&&me()){pub("player/"+S.uid,me(),true);sendPos(true)}});
  c.on("close",()=>{netStatus();if(!firstUp&&++fails>=BROKERS.length&&!synced){synced=true;loginReady();$("net").textContent="Offline preview"}});c.on("offline",netStatus);c.on("error",()=>{});
  c.on("message",(topic,payload)=>{let d;try{d=JSON.parse(new TextDecoder().decode(payload))}catch(e){return}onNet(topic.slice(NS.length+1),d)})}
 setTimeout(()=>{if(!synced){synced=true;loginReady()}},9000);
 netStatus()}
function onNet(t,d){const k=t.split("/")[0];if(k==="cf"){cfNet(t,d);return}
 if(k==="acct"){const eh=str(t.split("/")[1],40);if(eh&&d&&typeof d.h==="string"){const o=S.accts[eh];if(!o||num(d.ts)<num(o.ts)||!o.h)S.accts[eh]={h:d.h.slice(0,100),ts:num(d.ts)}}return}
 if(k==="player"){const p=cleanP(d);if(!p)return;const o=S.players[p.uid];if(o&&o.ts>=p.ts)return;S.players[p.uid]=p;dirty.people=dirty.gifts=dirty.chat=1;return}
 if(k==="pos"){const uid=str(t.split("/")[1],40);if(!uid||uid===S.uid||!d)return;const p=S.pos[uid]||(S.pos[uid]={x:num(d.x),y:num(d.y),dx:num(d.x),dy:num(d.y)});
  p.tx=Math.max(0,Math.min(WW,num(d.x)));p.ty=Math.max(0,Math.min(WH,num(d.y)));p.dir=num(d.d)|0;p.mv=!!d.m;p.ch=str(d.ch,10);p.ts=num(d.ts);p.seen=Date.now();p.off=!!d.off;p.r=typeof d.r==="number"?d.r:null;p.it=str(d.it,12);p.c=num(d.c,-1)|0;
  const a=str(d.a,12),at=num(d.at);if(a!==p.a||at!==p.at){p.a=a;p.at=at;p.actStart=performance.now()-Math.max(0,Math.min(3000,Date.now()-at))}return}
 if(k==="food"){const tid=str(t.split("/")[1],4);if(!(tid in CH)||!d||typeof d!=="object")return;const ts=num(d.ts),o=S.food[tid];if(o&&o.ts>=ts)return;const c={};for(const kk of TABLE_ITEMS)c[kk]=Math.max(0,Math.min(A.FOOD_MAX[kk],num(d.c?.[kk],A.FOOD_MAX[kk])|0));S.food[tid]={c,ts};A.setFood(tid,c);return}
 if(k==="music"){if(!d||typeof d!=="object")return;const ts=num(d.ts);if(ts<=musicState.ts)return;musicState={tr:num(d.tr,-1)|0,ts,by:str(d.by,40)};applyMusic();return}
 if(k==="msg"){const m=cleanM(d);if(!m||S.msgs[m.id])return;S.msgs[m.id]=m;if(!m.sys&&Date.now()-m.ts<15000)bubbles[m.from]={text:m.text,until:Date.now()+6000};
  if(m.ch===S.ch){dirty.chat=1;if(S.tab!=="chat"&&m.from!==S.uid&&!m.sys)$("dChat").hidden=false}return}
 if(k==="gift"){const g=cleanG(d);if(!g)return;const o=S.gifts[g.id];if(o){if(g.opened&&!o.opened){o.opened=true;o.openedAt=g.openedAt;dirty.gifts=1;const w=where(g.to);if(w)burst(w.x,w.y-20)}return}
  S.gifts[g.id]=g;dirty.gifts=1;if(g.to===S.uid&&!g.opened&&Date.now()-g.ts<60000)toast(`🎁 ${pname(g.from)} sent you a gift! Tap to open`,7000,()=>setTab("gift"));
  if(Date.now()-g.ts<15000){const w=where(g.from);if(w)burst(w.x,w.y-20)}return}}
const dirty={chat:1,gifts:1,people:1};
setInterval(()=>{if(dirty.chat){dirty.chat=0;renderChat()}if(dirty.gifts){dirty.gifts=0;renderGifts()}if(dirty.people||S.tab==="ppl"){dirty.people=0;if(S.tab==="ppl")renderPeople()}renderWho()},400);

// ---------- login ----------
async function sha(s){const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
async function pwHash(email,pw){const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveBits"]);
 const b=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:new TextEncoder().encode("xp26:"+email),iterations:60000},k,256);return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
function loginReady(){const b=$("loginBtn");if(b.dataset.wait){b.disabled=false;b.textContent="Log in / Sign up";delete b.dataset.wait}}
$("loginForm").onsubmit=async e=>{e.preventDefault();const email=$("em").value.trim().toLowerCase(),pw=$("pw").value;$("loginErr").textContent="";
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$("loginErr").textContent="Please enter a valid email";return}
 if(pw.length<4){$("loginErr").textContent="Password needs at least 4 characters";return}
 const b=$("loginBtn");if(!synced){b.disabled=true;b.dataset.wait=1;b.textContent="Connecting to server…";await new Promise(r=>{const i=setInterval(()=>{if(synced){clearInterval(i);r()}},200)})}
 b.disabled=true;b.textContent="Logging in…";
 const eh=(await sha("xp26:"+email)).slice(0,24),h=await pwHash(email,pw);
 const a=S.accts[eh];
 if(a&&a.h&&a.h!==h){b.disabled=false;b.textContent="Log in / Sign up";$("loginErr").textContent="Wrong password. This email is already registered. Try again, or ask the organizer if you forgot it.";return}
 if(!a){S.accts[eh]={h,ts:Date.now()};pub("acct/"+eh,{h,ts:Date.now()},true)}
 S.uid=eh;save();b.disabled=false;b.textContent="Log in / Sign up";$("pw").value="";
 if(me()){enterGame(false)}else{showCreator()}};
if(TESTU){$("em").value=TESTU+"@test.local";$("pw").value="testroom";setTimeout(()=>$("loginForm").requestSubmit(),300)}
$("logout").onclick=()=>{S.uid=null;save();location.reload()};

// ---------- character creator ----------
let look={role:"teacher",skin:0,hair:0,hairc:0};let pvr=null;
$("roleGrid").innerHTML=A.ROLES.map(r=>`<button type="button" class="pick" data-r="${r.id}"><img alt="" width="48" height="48">${r.name}</button>`).join("");
$("skinRow").innerHTML=A.SKIN.map((c,i)=>`<button type="button" class="sw" data-i="${i}" style="background:${c}" aria-label="Skin tone ${i+1}"></button>`).join("");
$("hairRow").innerHTML=A.HAIRS.map(h=>`<button type="button" class="chipbtn" data-i="${h.id}">${h.name}</button>`).join("");
$("haircRow").innerHTML=A.HAIRC.map((c,i)=>`<button type="button" class="sw" data-i="${i}" style="background:${c}" aria-label="Hair colour ${i+1}"></button>`).join("");
function syncCreator(){for(const b of $("roleGrid").children){b.setAttribute("aria-pressed",b.dataset.r===look.role);if(has3d)try{b.querySelector("img").src=A.thumb({...look,role:b.dataset.r})}catch(e){}}
 for(const b of $("skinRow").children)b.setAttribute("aria-pressed",+b.dataset.i===look.skin);
 for(const b of $("hairRow").children)b.setAttribute("aria-pressed",+b.dataset.i===look.hair);
 for(const b of $("haircRow").children)b.setAttribute("aria-pressed",+b.dataset.i===look.hairc);
 if(has3d){try{if(!pvr)pvr=A.preview($("pv"));pvr.set(look)}catch(e){}}}
$("roleGrid").onclick=e=>{const b=e.target.closest("[data-r]");if(b){look.role=b.dataset.r;syncCreator()}};
$("skinRow").onclick=e=>{const b=e.target.closest("[data-i]");if(b){look.skin=+b.dataset.i;syncCreator()}};
$("hairRow").onclick=e=>{const b=e.target.closest("[data-i]");if(b){look.hair=+b.dataset.i;syncCreator()}};
$("haircRow").onclick=e=>{const b=e.target.closest("[data-i]");if(b){look.hairc=+b.dataset.i;syncCreator()}};
function showCreator(){const p=me();if(p){look={...p.look};$("nm").value=p.name}document.body.classList.add("login");$("screen").style.display="";$("loginForm").hidden=true;$("createForm").hidden=false;syncCreator();$("nm").focus()}
$("createForm").onsubmit=e=>{e.preventDefault();const n=$("nm").value.trim();if(!n){$("createErr").textContent="Give yourself a name";return}
 const first=!me();const p={uid:S.uid,name:n.slice(0,12),look:cleanLook(look),ts:Date.now()};S.players[S.uid]=p;pub("player/"+S.uid,p,true);enterGame(first)};
$("editMe").onclick=showCreator;
function enterGame(first){if(matchMedia("(max-width:820px),(max-height:520px) and (orientation:landscape)").matches)document.body.classList.add("mini");$("screen").style.display="none";document.body.classList.remove("login");sendPos(true);dirty.chat=dirty.gifts=dirty.people=1;
 if(first){toast("Welcome to the party! Walk up to a table to chat with people there 🎄");sysMsg("lobby",`${me().name} (${roleName(me().look.role)}) joined the party`)}}
const roleName=r=>(A.ROLES.find(x=>x.id===r)||{}).name||"";

// ---------- game world ----------
const cv=$("cv");let has3d=true;try{A.init(cv,$("ov"))}catch(e){has3d=false;console.error(e)}
const keys={};
addEventListener("keydown",e=>{if(e.target.matches("input,textarea,select"))return;const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].includes(k)){keys[k]=1;S.tx=null;e.preventDefault()}});
addEventListener("keyup",e=>{keys[e.key.toLowerCase()]=0});
addEventListener("blur",()=>{for(const k in keys)keys[k]=0});
cv.addEventListener("pointerdown",e=>{if(!has3d||!me()||$("screen").style.display!=="none")return;const h=A.pick(e.clientX,e.clientY);if(!h)return;
 if(h.kind==="music"){openMusic();return}if(h.kind==="char"&&h.uid==="npc-waiter"){if(nearBar())openOrder();else{S.tx=36*T;S.ty=7.3*T;toast("Walking to the bar… 🛎️")}return}if(h.kind==="char"&&h.uid!==S.uid){if(cfThrowAt(h.uid))return;openCard(h.uid);return}if(h.kind==="floor"){S.tx=h.x;S.ty=h.y;tapFx=1}});
let tapFx=0;
const ACTS={sit:{e:"🪑",l:"Sit"},cheers:{e:"🥂",l:"Cheers",d:2.8},handshake:{e:"🤝",l:"Shake",d:2.8},wave:{e:"👋",l:"Wave",d:2.4},happy:{e:"😄",l:"Happy",d:3},dance:{e:"🎵",l:"Dance",d:4.5},gift:{e:"🎁",l:"Gift",d:2.8},eat:{e:"😋",l:"Eat",d:4.2},serve:{e:"🛎️",l:"Serve",d:2.6}};
const ITEMS={cake:{n:"Christmas cake",e:"🍰"},cupcake:{n:"Cupcake",e:"🧁"},cookie:{n:"Cookie",e:"🍪"},roast:{n:"Roast turkey",e:"🍗"},juice:{n:"Orange juice",e:"🧃"},wine:{n:"Red wine",e:"🍷"},
 cocoa:{n:"Hot cocoa",e:"☕"},mulled:{n:"Mulled wine",e:"🍷"},coffee:{n:"Coffee",e:"☕"},eggnog:{n:"Eggnog",e:"🥛"},champagne:{n:"Champagne",e:"🥂"},gingerbread:{n:"Gingerbread man",e:"🍪"}};
const TABLE_ITEMS=["cake","cupcake","cookie","roast","juice","wine"],BAR_ITEMS=["cocoa","mulled","coffee","eggnog","champagne","gingerbread"];
function actState(a,start,item){const def=ACTS[a];if(!def||!def.d)return{};const tt=(performance.now()-start)/1000;if(tt>def.d)return{};const it=a==="eat"&&ITEMS[item]?item:"";return{act:a,actT:tt,emo:it?ITEMS[it].e:def.e,item:it}}
function online(){const out=[];const now=Date.now();for(const uid in S.pos){const p=S.pos[uid];if(p.off||now-p.seen>20000||now-p.ts>180000)continue;const pl=S.players[uid];if(!pl)continue;
 out.push({uid,x:p.x,y:p.y,mv:p.mv,name:pl.name,look:pl.look,yaw:p.mv?null:p.r,sit:p.c>=0,chair:p.c,...actState(p.a,p.actStart,p.it)})}return out}
function tableAt(x,y){for(const t of TABLES)if(x>t.x-26&&x<t.x+t.w+26&&y>t.y-36&&y<t.y+t.h+40)return t.id;return"lobby"}
function blocked(x,y){for(const r of A.SOLID)if(x>r.x-5&&x<r.x+r.w+5&&y>r.y-3&&y<r.y+r.h+3)return true;return false}
let lastPos=0,lastSent="";
function sendPos(force){if(!S.uid||!me())return;const now=Date.now();const k=[Math.round(S.x),Math.round(S.y),S.moving?1:0,S.ch,S.act,S.actAt,S.sit,S.yaw.toFixed(1)].join();
 if(!force&&(now-lastPos<140||k===lastSent))return;lastPos=now;lastSent=k;
 pub("pos/"+S.uid,{x:Math.round(S.x),y:Math.round(S.y),d:S.dir,m:S.moving?1:0,ch:S.ch,ts:now,r:Math.round(S.yaw*100)/100,c:S.sit,a:S.act||"",at:S.actAt||0,it:S.item||""},true)}
function nearest(maxd){let best=null,bd=maxd;for(const o of online()){const d=Math.hypot(o.x-S.x,o.y-S.y);if(d<bd){bd=d;best=o}}return best}
function doAct(a,faceUid,item){if(!me())return;S.item=item||"";
 if(a==="sit"){if(S.sit>=0){standUp();sendPos(true);return}const taken=new Set(online().map(o=>o.chair));let bi=-1,bd=48;A.CHAIRS.forEach((c,i)=>{const d=Math.hypot(c.x-S.x,c.y-S.y);if(d<bd&&!taken.has(i)){bd=d;bi=i}});
  if(bi<0){toast("Walk up next to an empty chair first 🪑");return}const c=A.CHAIRS[bi];S.sit=bi;S.x=c.x;S.y=c.y;S.yaw=c.yaw;S.tx=null;const ch=tableAt(S.x,S.y);if(ch!==S.ch){S.ch=ch;onChannel()}sendPos(true);return}
 let o=faceUid?online().find(x=>x.uid===faceUid&&Math.hypot(x.x-S.x,x.y-S.y)<90):null;if(!o&&!["happy","dance","wave","eat"].includes(a))o=nearest(70);
 if(o&&S.sit<0)S.yaw=Math.atan2(o.x-S.x,o.y-S.y);
 S.act=a;S.actAt=Date.now();S.actStart=performance.now();sendPos(true)}
function standUp(){if(S.sit<0)return;const c=A.CHAIRS[S.sit];S.sit=-1;S.y=c.y+c.side*16}
setInterval(()=>{if(S.uid&&me()&&$("screen").style.display==="none"){lastSent="";sendPos(true)}},5000);
addEventListener("pagehide",()=>{if(S.uid)pub("pos/"+S.uid,{x:Math.round(S.x),y:Math.round(S.y),off:1,ts:Date.now()},true)});
const bubbles={};
let lastT=performance.now(),yawMe=0;
function step(t){const dt=Math.min(.05,(t-lastT)/1000);lastT=t;
 const playing=me()&&$("screen").style.display==="none";
 if(playing){let dx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),dy=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);
  if(!dx&&!dy&&S.tx!=null){const ddx=S.tx-S.x,ddy=S.ty-S.y,d=Math.hypot(ddx,ddy);if(d<2){if(S.wp){S.tx=S.wp.x;S.ty=S.wp.y;S.wp=null}else S.tx=null}else{dx=ddx/d;dy=ddy/d}}
  const auto=S.tx!=null&&!(keys.arrowright||keys.d||keys.arrowleft||keys.a||keys.arrowdown||keys.s||keys.arrowup||keys.w);
  S.moving=!!(dx||dy);if(!auto)S.wp=null;
  if(S.moving){if(S.sit>=0)standUp();if(S.act){S.act=null}S.yaw=Math.atan2(dx,dy);const l=Math.hypot(dx,dy),sp=location.hash==="#fast"?280:70;const nx=S.x+dx/l*sp*dt,ny=S.y+dy/l*sp*dt;
   let moved=false;if(!blocked(nx,ny)){S.x=nx;S.y=ny;moved=true}else if(!blocked(nx,S.y)){S.x=nx;moved=true}else if(!blocked(S.x,ny)){S.y=ny;moved=true}
   if(!moved){if(auto&&!S.wp){const ax=[3,14.5,26.5,37.5].map(v=>v*T).sort((a,b)=>Math.abs(a-S.x)-Math.abs(b-S.x))[0];S.wp={x:S.tx,y:S.ty};
     if(Math.abs(ax-S.x)>4){S.tx=ax;S.ty=S.y}else{S.tx=S.x;S.ty=S.wp.y}}else if(auto&&S.wp){const w=S.wp;S.wp=null;S.tx=S.x;S.ty=w.y;S.wp=w}else{S.tx=null;S.wp=null}S.moving=false}}
  const ch=tableAt(S.x,S.y);if(ch!==S.ch){S.ch=ch;onChannel()}
  sendPos(false)}
 for(const uid in S.pos){const p=S.pos[uid];if(p.tx==null)continue;const d=Math.hypot(p.tx-p.x,p.ty-p.y);if(d>120){p.x=p.tx;p.y=p.ty}else{const k=Math.min(1,dt*8);p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k}
  p.mv=d>.8}
 const list=online().map(o=>({...o,me:0}));const m=me();if(playing)list.push({uid:S.uid,x:S.x,y:S.y,mv:S.moving,name:m.name,look:m.look,me:1,yaw:S.yaw,sit:S.sit>=0,...actState(S.act,S.actStart,S.item)});
 list.push({uid:"npc-waiter",x:36*T,y:3.75*T,mv:false,name:"Noel · Waiter",lift:.6,look:{role:"waiter",skin:1,hair:0,hairc:1},yaw:waiterYaw(),...actState(waiter.act,waiter.start)});
 for(const o of list){const tm=cfTeamOf(o.uid);if(tm!=null)o.team=TEAMS[tm].c;const sp=cfSplat[o.uid];if(sp&&sp>Date.now()){o.emo="🎂";o.actT=1}}
 const counts={};for(const p of list){const c=tableAt(p.x,p.y);counts[c]=(counts[c]||0)+1}
 const unopened={};for(const gg of Object.values(S.gifts))if(!gg.opened)unopened[gg.to]=(unopened[gg.to]||0)+1;
 if(has3d)A.frame(t,dt,{list,follow:playing?{x:S.x,y:S.y}:null,counts,myCh:S.ch,bubbles,unopened});
 $("cnt").textContent=`${list.length-1} here now`;
 requestAnimationFrame(step)}
function burst(x,y){if(has3d&&!matchMedia("(prefers-reduced-motion:reduce)").matches)A.burst(x,y)}
function where(uid){if(uid===S.uid)return{x:S.x,y:S.y};const p=S.pos[uid];return p&&!p.off?{x:p.x,y:p.y}:null}
requestAnimationFrame(step);

// ---------- chat ----------
function onChannel(){$("where").textContent=CH[S.ch];dirty.chat=1;sendPos(true);if(S.ch!=="lobby")toast(`You joined the ${CH[S.ch]}. Only people at this table can see your chat.`,2500)}
function sysMsg(ch,text){const m={id:rid(),ch,from:S.uid,text,ts:Date.now(),sys:true};S.msgs[m.id]=m;pub("msg/"+m.id,m,true);dirty.chat=1}
$("chatForm").onsubmit=e=>{e.preventDefault();const v=$("chatIn").value.trim();if(!v||!me())return;$("chatIn").value="";
 const m={id:rid(),ch:S.ch,from:S.uid,text:v.slice(0,200),ts:Date.now()};S.msgs[m.id]=m;bubbles[S.uid]={text:m.text,until:Date.now()+6000};pub("msg/"+m.id,m,true);renderChat()};
const spriteURL={};
function avatarImg(uid){const p=S.players[uid];if(!p||!has3d)return"";try{return A.thumb(p.look)}catch(e){return""}}
function renderChat(){$("chatTitle").textContent=S.ch==="lobby"?"Lobby · everyone":CH[S.ch]+" · table chat";
 const list=Object.values(S.msgs).filter(m=>m.ch===S.ch).sort((a,b)=>a.ts-b.ts).slice(-150);const log=$("log");
 log.innerHTML=list.length?list.map(m=>{if(m.sys)return`<div class="sys">${esc(m.text)}</div>`;const mine=m.from===S.uid;const src=avatarImg(m.from);
  return`<div class="msg${mine?" me":""}">${src?`<img class="av" src="${src}" alt="">`:""}<div><div class="nm">${esc(pname(m.from))}</div><div class="bd">${esc(m.text)}</div></div></div>`}).join(""):`<div class="sys">No messages yet. Say hi! 👋</div>`;
 log.scrollTop=log.scrollHeight;if(S.tab==="chat")$("dChat").hidden=true}
function renderWho(){const here=[...(me()?[me().name+" (me)"]:[]),...online().filter(o=>tableAt(o.x,o.y)===S.ch).map(o=>o.name)];
 $("chatWho").textContent=S.ch==="lobby"?"Walk up to any table to start a table chat":"At this table: "+here.join(", ")}

// ---------- gifts ----------
let selGift=0,selWrap=0;
$("giftGrid").innerHTML=GIFTS.map((x,i)=>`<button type="button" class="pick" data-i="${i}" aria-pressed="${i===0}"><span>${x[0]}</span>${x[1]}</button>`).join("");
$("wrapRow").innerHTML=WRAP.map((w,i)=>`<button type="button" class="sw" data-i="${i}" style="background:${w[0]}" aria-label="${w[1]} wrapping" aria-pressed="${i===0}"></button>`).join("");
$("giftGrid").onclick=e=>{const b=e.target.closest(".pick");if(!b)return;selGift=+b.dataset.i;for(const x of $("giftGrid").children)x.setAttribute("aria-pressed",x===b)};
$("wrapRow").onclick=e=>{const b=e.target.closest(".sw");if(!b)return;selWrap=+b.dataset.i;for(const x of $("wrapRow").children)x.setAttribute("aria-pressed",x===b)};
$("giftSend").onclick=()=>{const to=$("giftTo").value;if(!to||!me()){toast("Pick a colleague first");return}
 const gg={id:rid(),from:S.uid,to,item:selGift,wrap:selWrap,note:$("giftMsg").value.trim().slice(0,80),ts:Date.now(),opened:false,openedAt:0};
 S.gifts[gg.id]=gg;pub("gift/"+gg.id,gg,true);doAct("gift",to);$("giftMsg").value="";toast(`🎁 Sent to ${pname(to)}! Waiting for them to open it.`);burst(S.x,S.y-20);
 sysMsg("lobby",`${me().name} sent ${pname(to)} a gift 🎁`);renderGifts()};
function openGift(id){const gg=S.gifts[id];if(!gg)return;
 $("rvIc").textContent=GIFTS[gg.item][0];$("rvTitle").textContent=GIFTS[gg.item][1];$("rvFrom").textContent=`A gift from ${pname(gg.from)}`;$("rvMsg").textContent=gg.note?`“${gg.note}”`:"";
 $("rvThanks").dataset.to=gg.from;$("reveal").classList.add("on");$("rvClose").focus();
 if(!gg.opened){gg.opened=true;gg.openedAt=Date.now();pub("gift/"+gg.id,gg,true);sysMsg(S.ch,`${me()?.name||""} opened ${GIFTS[gg.item][1]} ${GIFTS[gg.item][0]} from ${pname(gg.from)}`);burst(S.x,S.y-20)}
 renderGifts()}
$("rvClose").onclick=()=>$("reveal").classList.remove("on");
$("rvThanks").onclick=()=>{$("reveal").classList.remove("on");giftTo($("rvThanks").dataset.to)};
function giftTo(uid){setTab("gift");$("giftTo").value=uid;$("giftGrid").scrollIntoView({block:"center"})}
function renderGifts(){const ps=Object.values(S.players).filter(p=>p.uid!==S.uid).sort((a,b)=>a.name.localeCompare(b.name,"zh"));const cur=$("giftTo").value;
 $("giftTo").innerHTML=`<option value="">— Pick a colleague —</option>`+ps.map(p=>`<option value="${esc(p.uid)}">${esc(p.name)} (${esc(roleName(p.look.role))})</option>`).join("");if(cur)$("giftTo").value=cur;
 const mine=Object.values(S.gifts).filter(x=>x.to===S.uid).sort((a,b)=>(a.opened-b.opened)||(b.ts-a.ts));
 $("inbox").innerHTML=mine.length?mine.map(x=>x.opened?`<div class="box"><div class="ic">${GIFTS[x.item][0]}</div><div class="tx">${esc(GIFTS[x.item][1])}<small>From ${esc(pname(x.from))}${x.note?" · “"+esc(x.note)+"”":""}</small></div><button data-o="${esc(x.id)}">View</button></div>`
  :`<div class="box" style="border-color:${WRAP[x.wrap][0]}"><div class="ic">🎁</div><div class="tx">A gift in ${WRAP[x.wrap][1]} paper<small>From ${esc(pname(x.from))}</small></div><button class="gold" data-o="${esc(x.id)}">Open</button></div>`).join("")
  :`<div class="sys" style="text-align:left">No gifts yet. Send one to someone first, good things come back ✨</div>`;
 const un=mine.filter(x=>!x.opened).length;$("dGift").hidden=!un;$("dGift").textContent=un;
 const all=Object.values(S.gifts).sort((a,b)=>b.ts-a.ts);const sent=all.filter(x=>x.from===S.uid).length;
 $("feed").innerHTML=`<div class="feed">Sent <b>${sent}</b> · Received <b>${mine.length}</b> · Party total <b>${all.length}</b></div>`+all.slice(0,60).map(x=>`<div class="feed">${esc(pname(x.from))} → ${esc(pname(x.to))} ${x.opened?esc(GIFTS[x.item][0]+" "+GIFTS[x.item][1]):"🎁 not opened yet"}</div>`).join("")}
$("inbox").onclick=e=>{const b=e.target.closest("[data-o]");if(b)openGift(b.dataset.o)};

// ---------- people ----------
function renderPeople(){const on=online();const onIds=new Set(on.map(o=>o.uid));
 const rows=[...(me()?[{...me(),x:S.x,y:S.y,me:1,on:1}]:[]),...on.map(o=>({...o,on:1})),...Object.values(S.players).filter(p=>p.uid!==S.uid&&!onIds.has(p.uid)).map(p=>({...p,on:0}))];
 $("ppl").innerHTML=`<h2 style="color:var(--red);font-size:21px;margin-bottom:6px">${on.length+(me()?1:0)} here now · ${Object.keys(S.players).length} signed up</h2>`+rows.map(p=>`<div class="person" style="${p.on?"":"opacity:.55"}"><img class="av" src="${avatarImg(p.uid)}" alt=""><div class="tx">${esc(p.name)}${p.me?" (me)":""}<small>${esc(roleName(p.look.role))} · ${p.on?esc(CH[tableAt(p.x,p.y)]):"Away"}</small></div>${p.me?"":`<button class="gold" data-g="${esc(p.uid)}">Gift</button>${p.on?`<button data-w="${esc(p.uid)}">Walk over</button>`:""}`}</div>`).join("")}
$("ppl").onclick=e=>{const a=e.target.closest("[data-g]"),w=e.target.closest("[data-w]");if(a)giftTo(a.dataset.g);if(w)walkTo(w.dataset.w)};
function walkTo(uid){const p=S.pos[uid];if(!p)return;S.tx=p.x+(p.x>S.x?-16:16);S.ty=p.y+4}
let cardUid=null;
function openCard(uid){const p=S.players[uid];if(!p)return;cardUid=uid;if(has3d)try{$("pcSp").src=A.thumb(p.look,true)}catch(e){}$("pcName").textContent=p.name;$("pcWhere").textContent=roleName(p.look.role)+" · at the "+CH[tableAt(S.pos[uid].x,S.pos[uid].y)];$("pcard").classList.add("on");$("pcGift").focus()}
$("pcGift").onclick=()=>{$("pcard").classList.remove("on");giftTo(cardUid)};
$("pcGo").onclick=()=>{$("pcard").classList.remove("on");walkTo(cardUid)};
$("pcClose").onclick=()=>$("pcard").classList.remove("on");
for(const m of document.querySelectorAll(".modal"))m.addEventListener("pointerdown",e=>{if(e.target===m)m.classList.remove("on")});
addEventListener("keydown",e=>{if(e.key==="Escape")for(const m of document.querySelectorAll(".modal"))m.classList.remove("on")});

// ---------- tabs / toasts ----------
function setTab(p){S.tab=p;for(const b of $("tabs").children)b.setAttribute("aria-selected",b.dataset.p===p);for(const s of document.querySelectorAll(".pane"))s.classList.toggle("on",s.id==="p-"+p);
 if(p==="chat")renderChat();if(p==="gift")renderGifts();if(p==="ppl")renderPeople()}
$("tabs").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.id==="fold"){document.body.classList.toggle("mini");return}document.body.classList.remove("mini");setTab(b.dataset.p)};
function toast(t,ms=3500,fn){const box=$("toasts");for(const x of box.children)if(x.textContent===t)x.remove();while(box.children.length>=2)box.firstChild.remove();const d=document.createElement("div");d.className="toast panel";d.textContent=t;d.onclick=()=>{d.remove();fn&&fn()};$("toasts").append(d);setTimeout(()=>d.remove(),ms)}

$("acts").innerHTML=Object.entries(ACTS).filter(([k])=>!["gift","serve"].includes(k)).map(([k,v])=>`<button type="button" data-a="${k}" title="${v.l}"><span>${k==="eat"?"🍰":v.e}</span><em>${v.l}</em></button>`).join("")+`<button type="button" data-a="order" title="Order"><span>🛎️</span><em>Order</em></button><button type="button" data-a="throw" title="Throw cake" hidden><span>🎯</span><em>Throw</em></button>`;
$("acts").onclick=e=>{const b=e.target.closest("[data-a]");if(!b)return;if(b.dataset.a==="throw")cfThrowNearest();else if(b.dataset.a==="eat")openEat();else if(b.dataset.a==="order")openOrder();else doAct(b.dataset.a)};
addEventListener("keydown",e=>{if(e.target.matches("input,textarea,select")||$("screen").style.display!=="none")return;const m={"1":"sit","2":"cheers","3":"handshake","4":"wave","5":"happy","6":"dance"}[e.key];if(m)doAct(m)});
// ---------- food & bar ----------
const waiter={act:null,start:0};
function waiterYaw(){const d=Math.hypot(S.x-36*T,S.y-3.75*T);return d<110?Math.atan2(S.x-36*T,S.y-3.75*T):0}
function nearBar(){return S.x>32*T&&S.x<40*T&&S.y<8.2*T}
function foodOf(tid){return S.food[tid]?.c||Object.fromEntries(TABLE_ITEMS.map(k=>[k,A.FOOD_MAX[k]]))}
function openMenu(title,sub,html){$("menuT").textContent=title;$("menuS").textContent=sub;$("menuB").innerHTML=html;$("menuM").classList.add("on")}
function openEat(){if(S.ch==="lobby"){toast("Walk up to a table to grab some food 🍽️");return}const c=foodOf(S.ch);const any=TABLE_ITEMS.some(k=>c[k]>0);
 openMenu(`${CH[S.ch]}`,any?"Help yourself! What would you like?":"This table is all eaten up. Ask Noel at the bar to bring more!",
  TABLE_ITEMS.map(k=>`<button type="button" class="track" data-eat="${k}" ${c[k]>0?"":"disabled"}><span>${ITEMS[k].e}</span>${ITEMS[k].n}<em style="margin-left:auto;font-style:normal;color:var(--soft)">${c[k]} left</em></button>`).join(""))}
function openOrder(){if(!nearBar()){S.tx=36*T;S.ty=7.3*T;toast("Walking to the bar… 🛎️");return}
 openMenu("Noel's bar 🛎️","Order something, or ask Noel to bring more food to a table.",
  BAR_ITEMS.map(k=>`<button type="button" class="track" data-order="${k}"><span>${ITEMS[k].e}</span>${ITEMS[k].n}</button>`).join("")+
  `<h3 style="margin:14px 0 8px;color:var(--coral2)">Refill a table</h3><div class="grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">`+TABLES.map(t=>{const c=foodOf(t.id);const tot=TABLE_ITEMS.reduce((a,k)=>a+c[k],0),max=TABLE_ITEMS.reduce((a,k)=>a+A.FOOD_MAX[k],0);return`<button type="button" class="chipbtn" data-refill="${t.id}">${esc(t.name)} · ${Math.round(tot/max*100)}%</button>`}).join("")+`</div>`)}
$("menuB").onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;
 if(b.dataset.eat){const k=b.dataset.eat,tid=S.ch;const c={...foodOf(tid)};if(c[k]<=0)return;c[k]--;const ts=Date.now();S.food[tid]={c,ts};A.setFood(tid,c);pub("food/"+tid,{c,ts},true);$("menuM").classList.remove("on");doAct("eat",null,k);
  if(TABLE_ITEMS.every(x=>c[x]<=0))sysMsg(tid,`${CH[tid]} is all eaten up! Ask Noel at the bar for more 🛎️`)}
 if(b.dataset.order){const k=b.dataset.order;$("menuM").classList.remove("on");waiter.act="serve";waiter.start=performance.now();toast(`Noel: “One ${ITEMS[k].n}, coming right up!”`,2500);
  setTimeout(()=>doAct("eat",null,k),1600)}
 if(b.dataset.refill){const tid=b.dataset.refill;const c=Object.fromEntries(TABLE_ITEMS.map(k=>[k,A.FOOD_MAX[k]]));const ts=Date.now();S.food[tid]={c,ts};A.setFood(tid,c);pub("food/"+tid,{c,ts},true);
  waiter.act="serve";waiter.start=performance.now();$("menuM").classList.remove("on");sysMsg("lobby",`Noel the waiter brought fresh food to the ${CH[tid]} 🍰`);toast(`Noel is bringing fresh food to the ${CH[tid]}!`)}};
$("menuX").onclick=()=>$("menuM").classList.remove("on");
setInterval(()=>{const eb=$("acts").querySelector('[data-a="eat"]'),ob=$("acts").querySelector('[data-a="order"]');if(eb)eb.hidden=S.ch==="lobby";if(ob)ob.hidden=!nearBar()},300);
// ---------- Cake Fight: team mini-game ----------
const TEAMS=[{n:"Red Reindeer",c:"#e8505a",e:"🦌"},{n:"Green Elves",c:"#3fa860",e:"🧝"},{n:"Gold Stars",c:"#d9a514",e:"⭐"},{n:"Blue Snowflakes",c:"#3b8fd8",e:"❄️"}];
const CFQ=location.hash==="#fast",CF_JOIN=CFQ?15000:30000,CF_ROUND=CFQ?14000:100000,CF_BREAK=CFQ?5000:12000,CF_FIGHT=3*CF_ROUND+2*CF_BREAK,CF_SHOW=60000,CF_RANGE=190;
const ROUNDS=[{n:"Round 1 · Warm-up",d:"1 point per splat"},{n:"Round 2 · Golden Cakes",d:"Every splat is worth 2 points!"},{n:"Round 3 · Cake Frenzy",d:"Super-fast reload, carry up to 8 cakes!"}];
function cfRound(){const el=Date.now()-cfG.t0,r=Math.min(2,Math.floor(el/(CF_ROUND+CF_BREAK))),w=el-r*(CF_ROUND+CF_BREAK);return w<CF_ROUND?{r,on:true,left:CF_ROUND-w}:{r,on:false,left:CF_ROUND+CF_BREAK-w}}
let cfG=null;const cfJ={},cfS={},cfSplat={},cfSeen={};let cfAmmo=3,cfLast=0,cfReload=0,cfShown=new Set(),cfAnn="",cfMy=0,cfTeamCache={g:"",n:0,map:null};
function hstr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function cfNet(t,d){const parts=t.split("/"),k=parts[1];if(!d||typeof d!=="object")return;
 if(k==="game"){const g={id:str(d.id,20),by:str(d.by,40),t0:num(d.t0),t1:num(d.t1),ts:num(d.ts)};if(!g.id||g.t1-g.t0>CF_FIGHT+1000||g.t1<g.t0)return;if(cfG&&cfG.ts>=g.ts)return;
  const fresh=!cfG||cfG.id!==g.id;cfG=g;if(fresh&&Date.now()<g.t0&&g.by!==S.uid&&me())toast(`🎂 ${pname(g.by)} started a Cake Fight! Tap here to join`,9000,cfJoin);return}
 const uid=str(parts[2],40);if(!uid)return;
 if(k==="j"){const o=cfJ[uid];if(o&&o.ts>=num(d.ts))return;cfJ[uid]={g:str(d.g,20),ts:num(d.ts)};return}
 if(k==="s"){const o=cfS[uid];const n=Math.max(0,Math.min(999,num(d.n)|0)),g=str(d.g,20);if(o&&o.g===g&&o.n>=n)return;cfS[uid]={g,n};return}
 if(k==="t"){const id=uid;if(cfSeen[id])return;cfSeen[id]=1;const from=str(d.from,40),to=str(d.to,40);if(from===S.uid)return;if(!cfG||str(d.g,20)!==cfG.id)return;cfShow(from,to,!!d.hit)}}
function cfPhase(){if(!cfG)return"none";const n=Date.now();if(n<cfG.t0)return"join";if(n<cfG.t1)return"fight";if(n<cfG.t1+CF_SHOW)return"done";return"none"}
function cfJoiners(){if(!cfG)return[];return Object.keys(cfJ).filter(u=>cfJ[u].g===cfG.id&&cfJ[u].ts<=cfG.t0+1500&&S.players[u])}
function cfTeams(){const js=cfJoiners();if(cfTeamCache.g===cfG.id+":"+js.length)return cfTeamCache;const n=js.length<=5?2:js.length<=11?3:4;const ord=js.slice().sort((a,b)=>hstr(a+cfG.id)-hstr(b+cfG.id)||(a<b?-1:1));const map={};ord.forEach((u,i)=>map[u]=i%n);cfTeamCache={g:cfG.id+":"+js.length,n,map};return cfTeamCache}
function cfTeamOf(uid){const ph=cfPhase();if(ph!=="fight"&&ph!=="done")return null;const t=cfTeams().map[uid];return t==null?null:t}
function cfScores(){const T=cfTeams();const sc=new Array(T.n).fill(0),top={};for(const u in T.map){const n=u===S.uid?cfMy:(cfS[u]&&cfS[u].g===cfG.id?cfS[u].n:0);sc[T.map[u]]+=n;top[u]=n}return{sc,top,T}}
function cfStart(){if(!me())return;const ph=cfPhase();if(ph==="join"||ph==="fight"){cfOpen();return}const now=Date.now();const g={id:rid(),by:S.uid,t0:now+CF_JOIN,t1:now+CF_JOIN+CF_FIGHT,ts:now};cfG=g;pub("cf/game",g,true);cfJoin();sysMsg("lobby",`${me().name} started a 🎂 Cake Fight match! Tap “Join” in the next 30 seconds`)}
function cfJoin(){if(!me()||cfPhase()!=="join")return;const j={g:cfG.id,ts:Date.now()};cfJ[S.uid]=j;pub("cf/j/"+S.uid,j,true);cfMy=0;cfAmmo=3;toast("You're in! Teams are picked when the fight starts 🎂",3000);renderCf()}
function cfEnemies(){const T=cfTeams(),mine=T.map[S.uid];return online().filter(o=>T.map[o.uid]!=null&&T.map[o.uid]!==mine)}
function cfThrowAt(uid){if(cfPhase()!=="fight"||cfTeamOf(S.uid)==null)return false;const RD=cfRound();if(!RD.on){toast(`Get ready! ${ROUNDS[Math.min(2,RD.r+1)].n} starts soon`,1600);return true}const CF_CD=RD.r===2?450:800;const T=cfTeams();if(T.map[uid]==null){toast("They're not in this round",1800);return true}if(T.map[uid]===T.map[S.uid]){toast("That's your teammate! 🤝",1800);return true}
 const now=Date.now();if(now-cfLast<CF_CD)return true;if(cfAmmo<=0){toast("Out of cake! Walk up to any table to grab more 🍰",2200);return true}
 const o=online().find(x=>x.uid===uid);if(!o)return true;const d=Math.hypot(o.x-S.x,o.y-S.y);if(d>CF_RANGE){toast("Too far! Get closer to throw",1600);S.tx=o.x+(o.x>S.x?-120:120);S.ty=o.y;return true}
 cfLast=now;cfAmmo--;const hit=Math.random()<(o.mv?.5:.88)-(d>120?.15:0);if(S.sit<0)S.yaw=Math.atan2(o.x-S.x,o.y-S.y);
 if(hit){cfMy+=RD.r===1?2:1;pub("cf/s/"+S.uid,{g:cfG.id,n:cfMy},true)}const id=rid();cfSeen[id]=1;pub("cf/t/"+id,{g:cfG.id,from:S.uid,to:uid,hit,ts:now},false);cfShow(S.uid,uid,hit);renderCf();return true}
function cfThrowNearest(){let best=null,bd=1e9;for(const o of cfEnemies()){const d=Math.hypot(o.x-S.x,o.y-S.y);if(d<bd){bd=d;best=o}}if(!best){toast("No rivals around. Go find one! 🏃",1800);return}cfThrowAt(best.uid)}
function cfShow(from,to,hit){const a=where(from),b=where(to);if(!a||!b)return;if(has3d)try{A.throwCake(a.x,a.y,b.x,b.y,hit)}catch(e){}
 if(hit)setTimeout(()=>{cfSplat[to]=Date.now()+2200;if(to===S.uid){const s=$("splat");s.classList.remove("on");void s.offsetWidth;s.classList.add("on");toast(`💥 ${pname(from)} caked you!`,1800)}else if(from===S.uid)toast(`🎯 Splat! You hit ${pname(to)}`,1400)},550)}
function cfOpen(){renderCfModal();$("cfM").classList.add("on")}
function renderCfModal(){const ph=cfPhase();let h="";
 if(ph==="none")h=`<p style="color:var(--soft)">A team food fight in 3 quick rounds (about 6 minutes). Players are split into teams. Grab cakes at any table, then tap a rival to throw. Each splat scores points for your team. Round 2 is worth double, round 3 is a frenzy. Highest team total wins!</p><button class="pri" id="cfGo" style="width:100%;margin-top:10px">Start a new round</button>`;
 else if(ph==="join"){const js=cfJoiners(),inn=cfJ[S.uid]&&cfJ[S.uid].g===cfG.id;h=`<p>Starting in <b>${Math.ceil((cfG.t0-Date.now())/1000)}s</b> · ${js.length} joined</p><p style="color:var(--soft);font-size:14px">${js.map(u=>esc(pname(u))).join(", ")}</p>`+(inn?`<p>You're in! 🎉</p>`:`<button class="pri" id="cfJn" style="width:100%">Join</button>`)}
 else if(ph==="fight"){const{sc,T}=cfScores();h=`<p>Round in progress. ${T.map[S.uid]==null?"You can join the next one.":""}</p>`+sc.map((v,i)=>`<div class="cfrow" style="background:${TEAMS[i].c}">${TEAMS[i].e} ${TEAMS[i].n}<b>${v}</b></div>`).join("")}
 else h=cfResultsHTML()+`<button class="pri" id="cfGo" style="width:100%;margin-top:10px">Play again</button>`;
 const cut=h.lastIndexOf("<button");setParts($("cfB"),cut>=0?h.slice(0,cut):h,cut>=0?h.slice(cut):"")}
function cfResultsHTML(){const{sc,top,T}=cfScores();const mem=i=>Object.keys(T.map).filter(u=>T.map[u]===i).map(u=>esc(pname(u))).join(", ");if(!Object.keys(T.map).length)return"<p>Not enough players joined.</p>";const order=sc.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);const best=order[0].v,win=order.filter(o=>o.v===best);
 let mvp=null,mv=0;for(const u in top)if(top[u]>mv){mv=top[u];mvp=u}
 return`<div style="font-size:56px;line-height:1.1">🏆</div><h2 style="color:var(--red)">${win.length>1?"It's a tie!":esc(TEAMS[win[0].i].n)+" win!"}</h2>`+(win.length===1?`<p style="margin:4px 0 8px">🎁 Winning team: <b>${mem(win[0].i)}</b></p>`:"")+order.map(o=>`<div class="cfrow" style="background:${TEAMS[o.i].c}">${TEAMS[o.i].e} ${TEAMS[o.i].n}<b>${o.v}</b></div><div style="font-size:13px;color:var(--soft);text-align:left;margin:-2px 6px 6px">${mem(o.i)}</div>`).join("")+(mvp?`<p style="margin-top:8px">⭐ MVP: <b>${esc(pname(mvp))}</b> with ${mv} splats</p>`:"")+(T.map[S.uid]!=null?`<p style="color:var(--soft)">You landed ${cfMy} splat${cfMy===1?"":"s"}</p>`:"")}
$("cfB").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.id==="cfGo"){cfStart();renderCfModal()}if(b.id==="cfJn"){cfJoin();renderCfModal()}};
$("rotX").onclick=()=>document.body.classList.add("rotX");
$("cfX").onclick=()=>$("cfM").classList.remove("on");$("cfBtn").onclick=cfOpen;
function setParts(el,i,a){if(!el.firstChild||el.dataset.p!=="1"){el.dataset.p="1";el.innerHTML='<span class="cfI"></span><span class="cfA"></span>'}const I=el.querySelector(".cfI"),Aa=el.querySelector(".cfA");if(I.dataset.h!==i){I.dataset.h=i;I.innerHTML=i}if(Aa.dataset.h!==a){Aa.dataset.h=a;Aa.innerHTML=a}}
function setBar(i,a=""){setParts($("cfBar"),i,a)}
function renderCf(){const ph=cfPhase(),bar=$("cfBar");const tb=$("acts").querySelector('[data-a="throw"]');if(tb)tb.hidden=!(ph==="fight"&&cfTeamOf(S.uid)!=null&&cfRound().on);
 if(ph==="none"||!me()){bar.hidden=true;$("cfBtn").textContent="🎂 Cake Fight";return}bar.hidden=false;
 if(ph==="join"){const inn=cfJ[S.uid]&&cfJ[S.uid].g===cfG.id,js=cfJoiners().length;$("cfBtn").textContent="🎂 Join";setBar(`🎂 Cake Fight starts in <span class="tl">${Math.ceil((cfG.t0-Date.now())/1000)}s</span> · ${js} joined`,inn?`✅ You're in`:`<button class="pri" data-cf="join">Join</button>`)}
 else if(ph==="fight"){const{sc,T}=cfScores(),mine=T.map[S.uid];$("cfBtn").textContent="🎂 Scores";setBar(sc.map((v,i)=>`<span class="tm${i===mine?" me":""}" style="background:${TEAMS[i].c}">${TEAMS[i].e} ${v}</span>`).join("")+(()=>{const RD=cfRound();return RD.on?`<span><b>R${RD.r+1}/3</b> ${ROUNDS[RD.r].n.split(" · ")[1]}</span><span class="tl">⏱ ${Math.ceil(RD.left/1000)}s</span>`:`<span class="tl">${ROUNDS[RD.r+1].n} in ${Math.ceil(RD.left/1000)}s</span>`})()+(mine!=null&&cfRound().on?`<span>Ammo ${cfAmmo>5?"🍰×"+cfAmmo:"🍰".repeat(cfAmmo)||"none, go to a table!"}</span>`:mine==null?`<span style="color:var(--soft)">Watching</span>`:""))}
 else{setBar(`🏆 Cake Fight over!`,`<button data-cf="res">See results</button>`);$("cfBtn").textContent="🎂 Cake Fight"}}
$("cfBar").onclick=e=>{const b=e.target.closest("[data-cf]");if(!b)return;if(b.dataset.cf==="join")cfJoin();if(b.dataset.cf==="res")cfOpen()};
setInterval(()=>{const ph=cfPhase();
 if(ph==="fight"&&cfTeamOf(S.uid)!=null){const RD=cfRound(),mx=RD.r===2?8:5;if(S.ch!=="lobby"&&cfAmmo<mx&&Date.now()-cfReload>(RD.r===2?250:650)){cfAmmo++;cfReload=Date.now()}if(!cfShown.has(cfG.id+"f")){cfShown.add(cfG.id+"f");const T=cfTeams(),t=TEAMS[T.map[S.uid]];toast(`You're on the ${t.e} ${t.n}! Tap rivals to throw cake. Stand at a table to grab more.`,5000);$("cfM").classList.remove("on")}
  if(RD.on&&!cfShown.has(cfG.id+"r"+RD.r)){cfShown.add(cfG.id+"r"+RD.r);toast(`🔔 ${ROUNDS[RD.r].n}: ${ROUNDS[RD.r].d}`,4000)}}
 if(ph==="fight"&&cfJoiners().length<2&&!cfShown.has(cfG.id+"x")&&Date.now()>cfG.t0+3000&&synced&&performance.now()>15000){cfShown.add(cfG.id+"x");if(cfJ[S.uid]?.g===cfG.id)toast("Not enough players joined the Cake Fight. Try again with a friend!",4000);cfG.t1=Date.now()-CF_SHOW-1;cfG.ts=Date.now();pub("cf/game",cfG,true)}
 if(ph==="done"&&cfAnn!==cfG.id){cfAnn=cfG.id;if(cfTeamOf(S.uid)!=null||cfJ[S.uid]?.g===cfG.id){cfOpen();burst(S.x,S.y-20)}
  if(cfG.by===S.uid&&Object.keys(cfTeams().map).length>=2)setTimeout(()=>{const{sc}=cfScores();const o=sc.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);const w=o.filter(x=>x.v===o[0].v);{const T=cfTeams();const mem=i=>Object.keys(T.map).filter(u=>T.map[u]===i).map(u=>pname(u)).join(", ");sysMsg("lobby",`🏆 Cake Fight results: ${w.length>1?"a tie!":TEAMS[w[0].i].n+" win! Congrats to "+mem(w[0].i)}. `+o.map(x=>`${TEAMS[x.i].e} ${x.v}`).join(" · "))}},2500)}
 if($("cfM").classList.contains("on")&&(ph==="join"||ph==="fight"))renderCfModal();renderCf()},500);

// ---------- music ----------
let musicState={tr:-1,ts:0,by:""};let myVol=.6;try{myVol=+(localStorage.getItem("xp-vol")??.6)}catch(e){}
function applyMusic(){const T=MUSIC.TRACKS;if(musicState.tr>=0&&musicState.tr<T.length){if(audioOK)MUSIC.play(musicState.tr,musicState.ts);A.setMusic(true);$("nowp").textContent="🎵 "+T[musicState.tr].name}else{MUSIC.stop();A.setMusic(false);$("nowp").textContent="🎵 Music off"}
 renderMusic()}
let audioOK=false;function unlockAudio(){if(audioOK)return;if(MUSIC.unlock()){audioOK=true;MUSIC.setVol(myVol);if(musicState.tr>=0)MUSIC.play(musicState.tr,musicState.ts)}}
addEventListener("pointerdown",unlockAudio,true);addEventListener("keydown",unlockAudio,true);
function pickTrack(i){unlockAudio();musicState={tr:i,ts:Date.now(),by:S.uid||""};pub("music",musicState,true);applyMusic();
 if(me())sysMsg("lobby",i>=0?`${me().name} put on “${MUSIC.TRACKS[i].name}” 🎵`:`${me().name} turned the music off`)}
function renderMusic(){$("trackList").innerHTML=MUSIC.TRACKS.map((t,i)=>`<button type="button" class="track${musicState.tr===i?" on":""}" data-t="${i}"><span>${musicState.tr===i?"♫":"▶"}</span>${esc(t.name)}</button>`).join("")+`<button type="button" class="track${musicState.tr<0?" on":""}" data-t="-1"><span>■</span>Music off</button>`;
 $("mBy").textContent=musicState.tr>=0&&musicState.by?`Picked by ${pname(musicState.by)}`:""}
function openMusic(){renderMusic();$("music").classList.add("on")}
$("trackList").onclick=e=>{const b=e.target.closest("[data-t]");if(b)pickTrack(+b.dataset.t)};
$("vol").value=myVol;$("vol").oninput=()=>{myVol=+$("vol").value;MUSIC.setVol(myVol);try{localStorage.setItem("xp-vol",myVol)}catch(e){}};
$("mClose").onclick=()=>$("music").classList.remove("on");$("nowp").onclick=openMusic;
applyMusic();
startNet();
// returning visitor on this device: still ask for password (shared computers), but prefill nothing sensitive
})();
