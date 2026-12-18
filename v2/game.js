(function(){
const A=window.W3,T=A.PX,WW=A.WW,WH=A.WH,TABLES=A.TABLES;
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const str=(s,n)=>typeof s==="string"?s.slice(0,n):"";
const num=(v,d=0)=>typeof v==="number"&&isFinite(v)?v:d;
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const GIFTS=[["G13","Crimson supercar",28888,"drive"],["G14","Ocean palace yacht",38888,"sail"],["G15","Private jet",58888,"fly"],["G16","Ice castle",88888,"rise"],["G17","Ruby crown",99999,"crown"],["G18","Christmas snow globe",2026,"snow"],
 ["G07","Diamond ring",13140,"simple"],["G08","Emerald necklace",6666,"simple"],["G09","Gold watch",8888,"simple"],["G02","Orange luxury tote",18888,"simple"],["G03","Black & gold chain bag",9999,"simple"],["G01","Monogram handbag",8888,"simple"],
 ["G04","Classic perfume",999,"simple"],["G06","Pink bow perfume",888,"simple"],["G05","Red lipstick",520,"simple"],["G10","Christmas red roses",520,"simple"],["G11","Christmas teddy bear",288,"simple"],["G12","Christmas surprise box",666,"simple"],["G19","$50 Eftpos Gift Card",9999999,"simple"]];
const giftSrc=i=>"assets/gifts/"+GIFTS[i][0]+".webp?v=1",giftIc=(i,c="")=>`<img class="gimg ${c}" src="${giftSrc(i)}" alt="">`;
const WRAP=[["#c8323a","red"],["#2f7d46","green"],["#f2c94c","gold"],["#3b7dc4","blue"]];
const CH={lobby:"Lobby"};TABLES.forEach(t=>CH[t.id]=t.name);
const ROLE_IDS=A.ROLES.map(r=>r.id);
const NS="xmasparty26v2-q7k3m9z"+((/[?&]room=([a-z0-9]{1,20})/.exec(location.search)||[])[1]?"-"+/[?&]room=([a-z0-9]{1,20})/.exec(location.search)[1]:"");
const BROKERS=["wss://public:public@public.cloud.shiftr.io","wss://broker.emqx.io:8084/mqtt","wss://broker.hivemq.com:8884/mqtt"];

// ---------- state ----------
const KEY="xmas-party-town-v1";
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){}
const TESTU=/[?&]room=[a-z0-9]/.test(location.search)&&(/[?&]tu=([a-z0-9]{1,12})/.exec(location.search)||[])[1];if(TESTU)saved={};
const S={food:{},item:"",sit:-1,act:null,actAt:0,actStart:0,yaw:0,uid:saved.uid||null,accts:{},players:{},msgs:{},gifts:{},pos:{},x:20*T,y:16*T,dir:0,moving:false,tx:null,ty:null,ch:"lobby",tab:"chat",anim:0};
S.wals={};const WAL0=1000;function wal(){const w=S.wals[S.uid];return w?w.c:WAL0}
function walAdd(n){if(!S.uid)return;const v=Math.max(0,wal()+n);S.wals[S.uid]={c:v,ts:Date.now()};pub("wal/"+S.uid,S.wals[S.uid],true);walUI()}
function walUI(){const e=$("wal");if(e)e.textContent="🪙 "+wal().toLocaleString("en");const w=wal();document.querySelectorAll("#giftGrid .gpick").forEach(b=>b.classList.toggle("poor",GIFTS[+b.dataset.i][2]>w));if(typeof sendLabel==="function")sendLabel()}
function save(){if(TESTU)return;try{localStorage.setItem(KEY,JSON.stringify({uid:S.uid}))}catch(e){}}
const me=()=>S.uid?S.players[S.uid]:null;
const pname=uid=>S.players[uid]?.name||"Mystery guest";

function cleanLook(l){l=l||{};const av=(A.AVATARS||[]).includes(l.av)?l.av:undefined;return{...(av?{av}:{}),role:ROLE_IDS.includes(l.role)?l.role:"teacher",skin:Math.max(0,Math.min(A.SKIN.length-1,num(l.skin)|0)),hair:Math.max(0,Math.min(A.HAIRS.length-1,num(l.hair)|0)),hairc:Math.max(0,Math.min(A.HAIRC.length-1,num(l.hairc)|0))}}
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
function onNet(t,d){const k=t.split("/")[0];if(k==="pg"){cfNet(t,d);return}if(k==="scr"){scrNet(t,d);return}if(k==="sign"||k==="egg"){gbNet(t,d);return}if(k==="cf")return;
 if(k==="hc"){if(d&&typeof d.id==="string"&&typeof d.x==="number"){const id=str(d.id,40);if(!hcs[id])hcs[id]={id,x:num(d.x),y:num(d.y),cv:Math.max(0,num(d.cv)|0),card:!!d.card,ts:num(d.ts)}}return}
 if(k==="hcc"){if(d&&typeof d.uid==="string"){const id=str(t.split("/")[1],40),c={uid:str(d.uid,40),ts:num(d.ts)};const o=hcc[id];if(!o||c.ts<o.ts||(c.ts===o.ts&&c.uid<o.uid)){if(o&&o.uid===S.uid&&c.uid!==S.uid){const h=hcs[id];toast(`${pname(c.uid)} opened that chest first!`,1600);if(h&&h.cv)walAdd(-h.cv)}hcc[id]=c}}return}
 if(k==="cardw"){const uid=str(t.split("/")[1],40);if(uid&&d&&typeof d.ts==="number"&&!cardW[uid]){cardW[uid]={id:str(d.id,40),ts:num(d.ts)};const ks=Object.keys(cardW).sort((x,y)=>cardW[x].ts-cardW[y].ts);for(const x of ks.slice(HC_CARDS))delete cardW[x];if(cardW[uid]&&Date.now()-d.ts<30000&&cfPhase()!=="fight")prizeShow(uid===S.uid?"🧰 JACKPOT! You found the Gift Card!":"🧰 Treasure jackpot!",[uid],(uid===S.uid?"You win a ":"found a ")+PRIZE.n+" 🎉",9000)}return}
 if(k==="draw"){if(d&&typeof d.w==="string"&&Array.isArray(d.pool))drawPlay({id:str(d.id,40),w:str(d.w,40),pool:d.pool.slice(0,60).map(x=>str(x,40)),ts:num(d.ts)});return}
 if(k==="wal"){const uid=str(t.split("/")[1],40);if(uid&&d&&typeof d.c==="number"){const o=S.wals[uid];if(!o||num(d.ts)>=o.ts){S.wals[uid]={c:Math.max(0,Math.round(d.c)),ts:num(d.ts)};walUI()}}return}
 if(k==="acct"){const eh=str(t.split("/")[1],40);if(eh&&d&&typeof d.h==="string"){const o=S.accts[eh];if(!o||num(d.ts)<num(o.ts)||!o.h)S.accts[eh]={h:d.h.slice(0,100),ts:num(d.ts)}}return}
 if(k==="player"){const p=cleanP(d);if(!p)return;const o=S.players[p.uid];if(o&&o.ts>=p.ts)return;S.players[p.uid]=p;dirty.people=dirty.gifts=dirty.chat=1;return}
 if(k==="pos"){const uid=str(t.split("/")[1],40);if(!uid||uid===S.uid||!d)return;const p=S.pos[uid]||(S.pos[uid]={x:num(d.x),y:num(d.y),dx:num(d.x),dy:num(d.y)});
  p.tx=Math.max(0,Math.min(WW,num(d.x)));p.ty=Math.max(0,Math.min(WH+520,num(d.y)));p.dir=num(d.d)|0;p.mv=!!d.m;p.ch=str(d.ch,10);p.ts=num(d.ts);p.seen=Date.now();p.off=!!d.off;p.r=typeof d.r==="number"?d.r:null;p.it=str(d.it,12);p.c=num(d.c,-1)|0;
  const a=str(d.a,12),at=num(d.at);if(a!==p.a||at!==p.at){p.a=a;p.at=at;p.actStart=performance.now()-Math.max(0,Math.min(3000,Date.now()-at))}return}
 if(k==="food"){const tid=str(t.split("/")[1],4);if(!(tid in CH)||!d||typeof d!=="object")return;const ts=num(d.ts),o=S.food[tid];if(o&&o.ts>=ts)return;const c={};for(const kk of TABLE_ITEMS)c[kk]=Math.max(0,Math.min(A.FOOD_MAX[kk],num(d.c?.[kk],A.FOOD_MAX[kk])|0));S.food[tid]={c,ts};A.setFood(tid,c);return}
 if(k==="music"){if(!d||typeof d!=="object")return;const ts=num(d.ts);if(ts<=musicState.ts)return;musicState={tr:num(d.tr,-1)|0,ts,by:str(d.by,40)};applyMusic();return}
 if(k==="msg"){const m=cleanM(d);if(!m||S.msgs[m.id])return;S.msgs[m.id]=m;if(!m.sys&&Date.now()-m.ts<15000)bubbles[m.from]={text:m.text,until:Date.now()+6000};
  if(m.ch===S.ch){dirty.chat=1;if(S.tab!=="chat"&&m.from!==S.uid&&!m.sys)$("dChat").hidden=false}return}
 if(k==="gift"){const g=cleanG(d);if(!g)return;const o=S.gifts[g.id];if(o){if(g.opened&&!o.opened){o.opened=true;o.openedAt=g.openedAt;dirty.gifts=1;const w=where(g.to);if(w)burst(w.x,w.y-20)}return}
  S.gifts[g.id]=g;dirty.gifts=1;if(g.to===S.uid&&!g.opened&&Date.now()-g.ts<60000)toast(`🎁 ${pname(g.from)} sent you a gift! Tap to open`,7000,()=>setTab("gift"));
  if(Date.now()-g.ts<15000){const w=where(g.from);if(w)burst(w.x,w.y-20);announceGift(g)}return}}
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
const AVS=A.AVATARS||[];let look={av:AVS.length?AVS[Math.floor(Math.random()*AVS.length)]:undefined,role:"teacher",skin:0,hair:0,hairc:0};let pvr=null;
$("avRow").innerHTML=`<button type="button" class="avpick classic" data-av="" aria-label="Classic 3D character"><span>🧸</span><small>Classic</small></button>`+AVS.map(id=>`<button type="button" class="avpick" data-av="${id}" aria-label="Character ${id}"><img src="avatars/${id}_t.jpg" alt="" loading="lazy" width="56" height="56"></button>`).join("");
function twins(id){if(!id)return[];return Object.values(S.players).filter(p=>p&&p.uid!==S.uid&&p.look&&p.look.av===id).map(p=>p.name)}
function twinLine(names){if(!names.length)return"";const who=names.length===1?names[0]:names.length===2?names[0]+" and "+names[1]:names[0]+" and "+(names.length-1)+" others";return`👯 You're twinning with ${who}! Same look, double the style ✨`}
$("avRow").onclick=e=>{const b=e.target.closest("[data-av]");if(!b)return;if(b.dataset.av)look.av=b.dataset.av;else delete look.av;syncCreator();const tw=twins(look.av);if(tw.length)toast(twinLine(tw),3500)};
$("roleGrid").innerHTML=A.ROLES.map(r=>`<button type="button" class="pick" data-r="${r.id}"><img alt="" width="48" height="48">${r.name}</button>`).join("");
$("skinRow").innerHTML=A.SKIN.map((c,i)=>`<button type="button" class="sw" data-i="${i}" style="background:${c}" aria-label="Skin tone ${i+1}"></button>`).join("");
$("hairRow").innerHTML=A.HAIRS.map(h=>`<button type="button" class="chipbtn" data-i="${h.id}">${h.name}</button>`).join("");
$("haircRow").innerHTML=A.HAIRC.map((c,i)=>`<button type="button" class="sw" data-i="${i}" style="background:${c}" aria-label="Hair colour ${i+1}"></button>`).join("");
function syncCreator(){const cl={...look};delete cl.av;for(const b of $("roleGrid").children){b.setAttribute("aria-pressed",b.dataset.r===look.role);if(has3d)try{b.querySelector("img").src=A.thumb({...cl,role:b.dataset.r})}catch(e){}}
 for(const b of $("avRow").children){const on=(b.dataset.av||undefined)===look.av;b.setAttribute("aria-pressed",on);if(on&&!syncCreator.done){syncCreator.done=1;setTimeout(()=>b.scrollIntoView({block:"nearest",inline:"center"}),50)}}
 document.getElementById("createForm").classList.toggle("hasav",!!look.av);
 for(const b of $("skinRow").children)b.setAttribute("aria-pressed",+b.dataset.i===look.skin);
 for(const b of $("hairRow").children)b.setAttribute("aria-pressed",+b.dataset.i===look.hair);
 for(const b of $("haircRow").children)b.setAttribute("aria-pressed",+b.dataset.i===look.hairc);
 if(has3d){try{if(!pvr)pvr=A.preview($("pv"));pvr.set(look)}catch(e){}}}
$("roleGrid").onclick=e=>{const b=e.target.closest("[data-r]");if(b){look.role=b.dataset.r;syncCreator()}};
$("skinRow").onclick=e=>{const b=e.target.closest("[data-i]");if(b){look.skin=+b.dataset.i;syncCreator()}};
$("hairRow").onclick=e=>{const b=e.target.closest("[data-i]");if(b){look.hair=+b.dataset.i;syncCreator()}};
$("haircRow").onclick=e=>{const b=e.target.closest("[data-i]");if(b){look.hairc=+b.dataset.i;syncCreator()}};
function closeCreator(){if(!me())return;$("createForm").hidden=true;enterGame(false)}$("createX").onclick=$("createXt").onclick=closeCreator;
function showCreator(){const p=me();$("createX").hidden=$("createXt").hidden=!p;if(p){look={...p.look};$("nm").value=p.name}document.body.classList.add("login");$("screen").style.display="";$("loginForm").hidden=true;$("createForm").hidden=false;syncCreator();$("nm").focus()}
$("createForm").onsubmit=e=>{e.preventDefault();const n=$("nm").value.trim();if(!n){$("createErr").textContent="Give yourself a name";return}
 const first=!me();const p={uid:S.uid,name:n.slice(0,12),look:cleanLook(look),ts:Date.now()};S.players[S.uid]=p;pub("player/"+S.uid,p,true);enterGame(first);const tw=twins(p.look.av);if(tw.length)setTimeout(()=>{toast(twinLine(tw),4500);const o=online().filter(x=>x.look&&x.look.av===p.look.av);if(o.length)sysMsg(S.ch,`👯 ${p.name} and ${o[0].name} are twinning tonight!`)},first?2500:600)};
$("editMe").onclick=showCreator;
function enterGame(first){if(matchMedia("(max-width:820px),(max-height:520px) and (orientation:landscape)").matches)document.body.classList.add("mini");$("screen").style.display="none";document.body.classList.remove("login");sendPos(true);dirty.chat=dirty.gifts=dirty.people=1;
 setTimeout(()=>{if(me()&&!S.signs[S.uid]&&!first)toast("Don't forget to sign the guest book ✍️ and smash your golden egg 🥚",6000,()=>openGB())},7000);if(first){toast("Welcome! Sign the guest book ✍️ and smash your golden egg 🥚 by the entrance",6000,()=>openGB());sysMsg("lobby",`${me().name} (${roleName(me().look.role)}) joined the party`)}}
const roleName=r=>(A.ROLES.find(x=>x.id===r)||{}).name||"";

// ---------- game world ----------
const cv=$("cv");cv.addEventListener("pointerdown",()=>{if(matchMedia("(max-height:520px) and (orientation:landscape)").matches)document.body.classList.add("mini")});let has3d=true;try{A.init(cv,$("ov"))}catch(e){has3d=false;console.error(e)}
const keys={};
addEventListener("keydown",e=>{if(e.target.matches("input,textarea,select"))return;const k=e.key.toLowerCase();if(["arrowup","arrowdown","arrowleft","arrowright","w","a","s","d"].includes(k)){keys[k]=1;S.tx=null;e.preventDefault()}});
addEventListener("keyup",e=>{keys[e.key.toLowerCase()]=0});
addEventListener("blur",()=>{for(const k in keys)keys[k]=0});
cv.addEventListener("pointerdown",e=>{if(!has3d||!me()||$("screen").style.display!=="none")return;const h=A.pick(e.clientX,e.clientY);if(!h)return;
 if(h.kind==="music"){openMusic();return}if(h.kind==="screen"){openScreen();return}if(h.kind==="signin"){openGB();return}if(h.kind==="egg"){openEgg();return}if(h.kind==="char"&&h.uid==="npc-waiter"){if(nearBar())openOrder();else{S.tx=36*T;S.ty=7.3*T;toast("Walking to the bar… 🛎️")}return}if(h.kind==="char"&&h.uid!==S.uid){if(cfThrowAt(h.uid))return;openCard(h.uid);return}if(h.kind==="floor"){if(S.sit>=0&&!S.inArena){toast("You're seated 🪑 Tap Sit again (or use the arrow keys) to stand up",2000);return}S.tx=h.x;S.ty=h.y;tapFx=1}});
let tapFx=0;
const ACTS={sit:{e:"🪑",l:"Sit"},cheers:{e:"🥂",l:"Cheers",d:2.8},handshake:{e:"🤝",l:"Shake",d:2.8},wave:{e:"👋",l:"Wave",d:2.4},happy:{e:"😄",l:"Happy",d:3},dance:{e:"🎵",l:"Dance",d:4.5},gift:{e:"🎁",l:"Gift",d:2.8},eat:{e:"😋",l:"Eat",d:4.2},serve:{e:"🛎️",l:"Serve",d:2.6},pick:{e:"🍰",l:"Pick",d:.7}};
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
  if(bi<0){let fd=360;A.CHAIRS.forEach((c,i)=>{const d=Math.hypot(c.x-S.x,c.y-S.y);if(d<fd&&!taken.has(i)){fd=d;bi=i}});if(bi<0){toast("No empty chair nearby 🪑");return}const c=A.CHAIRS[bi];S.tx=c.x;S.ty=c.y+c.side*14;S.wp=null;S.pendingSit=bi;toast("Walking to a chair… 🪑",1500);return}sitOn(bi);return}
 let o=faceUid?online().find(x=>x.uid===faceUid&&Math.hypot(x.x-S.x,x.y-S.y)<90):null;if(!o&&!["happy","dance","wave","eat"].includes(a))o=nearest(70);
 if(o&&S.sit<0)S.yaw=Math.atan2(o.x-S.x,o.y-S.y);
 S.act=a;S.actAt=Date.now();S.actStart=performance.now();sendPos(true)}
function sitOn(bi){S.pendingSit=null;const c=A.CHAIRS[bi];S.sit=bi;S.act=null;S.x=c.x;S.y=c.y;S.yaw=c.yaw;S.tx=null;S.wp=null;const ch=tableAt(S.x,S.y);if(ch!==S.ch){S.ch=ch;onChannel()}sendPos(true)}
function standUp(){if(S.sit<0)return;const c=A.CHAIRS[S.sit];S.sit=-1;S.y=c.y+c.side*16}
setInterval(()=>{if(S.uid&&me()&&$("screen").style.display==="none"){lastSent="";sendPos(true)}},5000);
addEventListener("pagehide",()=>{if(S.uid)pub("pos/"+S.uid,{x:Math.round(S.x),y:Math.round(S.y),off:1,ts:Date.now()},true)});
const bubbles={};
let lastT=performance.now(),yawMe=0;
function step(t){const dt=Math.min(.05,(t-lastT)/1000);lastT=t;
 const playing=me()&&$("screen").style.display==="none";
 if(playing){let dx=(keys.arrowright||keys.d?1:0)-(keys.arrowleft||keys.a?1:0),dy=(keys.arrowdown||keys.s?1:0)-(keys.arrowup||keys.w?1:0);if(joyV&&Math.hypot(joyV.x,joyV.y)>.25){dx=joyV.x;dy=joyV.y;S.tx=null;S.wp=null}
  if(!dx&&!dy&&S.tx!=null){const ddx=S.tx-S.x,ddy=S.ty-S.y,d=Math.hypot(ddx,ddy);if(d<2){if(S.wp){S.tx=S.wp.x;S.ty=S.wp.y;S.wp=null}else S.tx=null}else{dx=ddx/d;dy=ddy/d}}
  const auto=S.tx!=null&&!(keys.arrowright||keys.d||keys.arrowleft||keys.a||keys.arrowdown||keys.s||keys.arrowup||keys.w);
  S.moving=!!(dx||dy);if(!auto)S.wp=null;
  if(S.moving){if(S.sit>=0)standUp();if(S.act){S.act=null}S.yaw=Math.atan2(dx,dy);const l=Math.hypot(dx,dy),sp=(location.hash==="#fast"?280:70)*(!S.inArena&&/^F/.test((me().look||{}).av||"")?.8:1);const nx=S.x+dx/l*sp*dt,ny=S.y+dy/l*sp*dt;
   let moved=false;if(!blocked(nx,ny)){S.x=nx;S.y=ny;moved=true}else if(!blocked(nx,S.y)){S.x=nx;moved=true}else if(!blocked(S.x,ny)){S.y=ny;moved=true}
   if(!moved){if(auto&&!S.wp){const ax=[3,14.5,26.5,37.5].map(v=>v*T).sort((a,b)=>Math.abs(a-S.x)-Math.abs(b-S.x))[0];S.wp={x:S.tx,y:S.ty};
     if(Math.abs(ax-S.x)>4){S.tx=ax;S.ty=S.y}else{S.tx=S.x;S.ty=S.wp.y}}else if(auto&&S.wp){const w=S.wp;S.wp=null;S.tx=S.x;S.ty=w.y;S.wp=w}else{S.tx=null;S.wp=null}S.moving=false}}
  if(S.inArena){const b=arenaB(),cl=(v,a,z)=>Math.max(a,Math.min(z,v));S.x=cl(S.x,b.x0,b.x1);S.y=cl(S.y,b.y0,b.y1);if(S.tx!=null){S.tx=cl(S.tx,b.x0,b.x1);S.ty=cl(S.ty,b.y0,b.y1)}}else if(S.y>WH){S.x=20*T;S.y=16*T}
  if(S.pendingSit!=null){const c=A.CHAIRS[S.pendingSit];if(S.moving&&!auto)S.pendingSit=null;else if(S.tx==null){if(Math.hypot(c.x-S.x,c.y-S.y)<40&&!online().some(o=>o.chair===S.pendingSit))sitOn(S.pendingSit);else S.pendingSit=null}}
  const ch=tableAt(S.x,S.y);if(ch!==S.ch){S.ch=ch;onChannel()}
  sendPos(false)}
 for(const uid in S.pos){const p=S.pos[uid];if(p.tx==null)continue;const d=Math.hypot(p.tx-p.x,p.ty-p.y);if(d>120){p.x=p.tx;p.y=p.ty}else{const k=Math.min(1,dt*8);p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k}
  p.mv=d>.8}
 const list=online().map(o=>({...o,me:0}));const m=me();if(playing)list.push({uid:S.uid,x:S.x,y:S.y,mv:S.moving,name:m.name,look:m.look,me:1,yaw:S.yaw,sit:S.sit>=0,held:S.inArena&&cfG?cfAmmo:0,...actState(S.act,S.actStart,S.item)});
 if(soloOn()){const d=dummyPos();list.push({uid:DUMMY,x:d.x,y:d.y,mv:true,name:"Practice Santa 🎯",look:{av:"M04"},team:TEAMS[1].c})}
 list.push({uid:"npc-waiter",x:36*T,y:3.75*T,mv:false,name:"Noel · Waiter",lift:.6,look:{role:"waiter",skin:1,hair:0,hairc:1},yaw:waiterYaw(),...actState(waiter.act,waiter.start)});
 const zOn=cakeOn()&&!pgSeg().intro;for(const o of list){const tm=cfTeamOf(o.uid);if(tm!=null){o.team=TEAMS[tm].c;if(zOn&&o.y>WH&&!zoneOk(tm,o.x)){o.emo="🛡️";o.actT=Math.max(o.actT||0,1)}}const sp=cfSplat[o.uid];if(sp&&sp>Date.now()){o.emo="🎂";o.actT=1}}
 const counts={};for(const p of list){const c=tableAt(p.x,p.y);counts[c]=(counts[c]||0)+1}
 const unopened={};for(const gg of Object.values(S.gifts))if(!gg.opened)unopened[gg.to]=(unopened[gg.to]||0)+1;
 if(has3d)A.frame(t,dt,{list,follow:playing?(S.watch&&cakeOn()?A.ARENA&&{x:A.ARENA.x0+A.ARENA.w/2,y:A.ARENA.y0+A.ARENA.h/2}:{x:S.x,y:S.y}):null,counts,myCh:S.ch,bubbles,unopened});
 {const ct=`${list.length-1} here now`;if(step.ct!==ct){step.ct=ct;$("cnt").textContent=ct}}
 requestAnimationFrame(step)}
function burst(x,y){if(has3d&&!matchMedia("(prefers-reduced-motion:reduce)").matches)A.burst(x,y)}
function where(uid){if(uid===DUMMY)return dummyPos();if(uid===S.uid)return{x:S.x,y:S.y};const p=S.pos[uid];return p&&!p.off?{x:p.x,y:p.y}:null}
requestAnimationFrame(step);

// ---------- chat ----------
function onChannel(){$("where").textContent=CH[S.ch];dirty.chat=1;sendPos(true);if(S.ch!=="lobby"&&!(cfG&&cfPhase()==="fight"))toast(`You joined the ${CH[S.ch]}. Only people at this table can see your chat.`,2500)}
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
$("giftGrid").innerHTML=GIFTS.map((x,i)=>`<button type="button" class="pick gpick" data-i="${i}" aria-pressed="${i===0}">${giftIc(i)}<b>${x[1]}</b><small>🪙 ${x[2].toLocaleString("en")}</small></button>`).join("");
$("wrapRow").innerHTML=WRAP.map((w,i)=>`<button type="button" class="sw" data-i="${i}" style="background:${w[0]}" aria-label="${w[1]} wrapping" aria-pressed="${i===0}"></button>`).join("");
$("giftGrid").onclick=e=>{const b=e.target.closest(".pick");if(!b)return;selGift=+b.dataset.i;for(const x of $("giftGrid").children)x.setAttribute("aria-pressed",x===b);sendLabel()};
function sendLabel(){const c=GIFTS[selGift][2];$("giftSend").textContent=`🎁 Send the ${GIFTS[selGift][1]} · 🪙 ${c.toLocaleString("en")}`;$("giftSend").classList.toggle("poor",c>wal())}sendLabel();
$("wrapRow").onclick=e=>{const b=e.target.closest(".sw");if(!b)return;selWrap=+b.dataset.i;for(const x of $("wrapRow").children)x.setAttribute("aria-pressed",x===b)};
$("giftSend").onclick=()=>{const to=$("giftTo").value;if(!to||!me()){toast("Pick a colleague first");return}const cost=GIFTS[selGift][2];if(cost>wal()){toast(`Not enough coins 🪙 You have ${wal().toLocaleString("en")}, this costs ${cost.toLocaleString("en")}. Open treasure chests in the hall or in Gift Rush to earn more!`,4500);return}walAdd(-cost);
 const gg={id:rid(),from:S.uid,to,item:selGift,wrap:selWrap,note:$("giftMsg").value.trim().slice(0,80),ts:Date.now(),opened:false,openedAt:0};
 S.gifts[gg.id]=gg;pub("gift/"+gg.id,gg,true);doAct("gift",to);$("giftMsg").value="";toast(`🎁 Sent to ${pname(to)}! Waiting for them to open it.`);burst(S.x,S.y-20);
 sysMsg("lobby",`${me().name} sent ${pname(to)} a ${GIFTS[gg.item][1]} 🎁`);announceGift(gg);renderGifts()};
function openGift(id){const gg=S.gifts[id];if(!gg)return;
 $("rvIc").innerHTML=giftIc(gg.item,"big");$("rvTitle").textContent=GIFTS[gg.item][1];$("rvFrom").textContent=`A gift from ${pname(gg.from)}`;$("rvMsg").textContent=gg.note?`“${gg.note}”`:"";
 $("rvThanks").dataset.to=gg.from;$("reveal").classList.add("on");$("rvClose").focus();
 if(!gg.opened){gg.opened=true;gg.openedAt=Date.now();pub("gift/"+gg.id,gg,true);sysMsg(S.ch,`${me()?.name||""} opened the ${GIFTS[gg.item][1]} from ${pname(gg.from)}`);burst(S.x,S.y-20)}
 renderGifts()}
$("rvClose").onclick=()=>$("reveal").classList.remove("on");
$("rvThanks").onclick=()=>{$("reveal").classList.remove("on");giftTo($("rvThanks").dataset.to)};
function giftTo(uid){setTab("gift");$("giftTo").value=uid;$("giftGrid").scrollIntoView({block:"center"})}
function renderGifts(){const ps=Object.values(S.players).filter(p=>p.uid!==S.uid).sort((a,b)=>a.name.localeCompare(b.name,"zh"));const cur=$("giftTo").value;
 $("giftTo").innerHTML=`<option value="">— Pick a colleague —</option>`+ps.map(p=>`<option value="${esc(p.uid)}">${esc(p.name)} (${esc(roleName(p.look.role))})</option>`).join("");if(cur)$("giftTo").value=cur;
 const mine=Object.values(S.gifts).filter(x=>x.to===S.uid).sort((a,b)=>(a.opened-b.opened)||(b.ts-a.ts));
 $("inbox").innerHTML=mine.length?mine.map(x=>x.opened?`<div class="box"><div class="ic">${giftIc(x.item)}</div><div class="tx">${esc(GIFTS[x.item][1])}<small>From ${esc(pname(x.from))}${x.note?" · “"+esc(x.note)+"”":""}</small></div><button data-o="${esc(x.id)}">View</button></div>`
  :`<div class="box" style="border-color:${WRAP[x.wrap][0]}"><div class="ic">🎁</div><div class="tx">A gift in ${WRAP[x.wrap][1]} paper<small>From ${esc(pname(x.from))}</small></div><button class="gold" data-o="${esc(x.id)}">Open</button></div>`).join("")
  :`<div class="sys" style="text-align:left">No gifts yet. Send one to someone first, good things come back ✨</div>`;
 const un=mine.filter(x=>!x.opened).length;$("dGift").hidden=!un;$("dGift").textContent=un;
 const all=Object.values(S.gifts).sort((a,b)=>b.ts-a.ts);const sent=all.filter(x=>x.from===S.uid).length;
 $("feed").innerHTML=`<div class="feed">Sent <b>${sent}</b> · Received <b>${mine.length}</b> · Party total <b>${all.length}</b></div>`+all.slice(0,60).map(x=>`<div class="feed">${esc(pname(x.from))} → ${esc(pname(x.to))} ${esc(GIFTS[x.item][1])}${x.opened?" ✅":""}</div>`).join("")}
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

$("acts").innerHTML=Object.entries(ACTS).filter(([k])=>!["gift","serve","pick","eat","dance"].includes(k)).map(([k,v])=>`<button type="button" data-a="${k}" title="${v.l}"><span>${k==="eat"?"🍰":v.e}</span><em>${v.l}</em></button>`).join("")+`<button type="button" data-a="order" title="Order"><span>🛎️</span><em>Order</em></button><button type="button" data-a="throw" title="Throw cake" hidden><span>🎯</span><em>Throw</em></button>`;
$("acts").onclick=e=>{const b=e.target.closest("[data-a]");if(!b)return;if(b.dataset.a==="throw")cfThrowNearest();else if(b.dataset.a==="eat")openEat();else if(b.dataset.a==="order")openOrder();else doAct(b.dataset.a)};
addEventListener("keydown",e=>{if(e.target.matches("input,textarea,select")||$("screen").style.display!=="none")return;const m={"1":"sit","2":"cheers","3":"handshake","4":"wave","5":"happy"}[e.key];if(m)doAct(m)});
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
// ---------- Party Games: 3 quick team mini-games ----------
const TEAMS=[{n:"Red Reindeer",c:"#e8505a",e:"🦌"},{n:"Green Elves",c:"#3fa860",e:"🧝"},{n:"Gold Stars",c:"#d9a514",e:"⭐"},{n:"Blue Snowflakes",c:"#3b8fd8",e:"❄️"},{n:"Purple Plums",c:"#8e5cc8",e:"🍇"},{n:"Orange Gingers",c:"#e8823a",e:"🍪"},{n:"Pink Candy Canes",c:"#e2649e",e:"🍬"},{n:"Teal Mistletoe",c:"#22a094",e:"🌿"}];
window.PG_TEAMS=TEAMS;
const PTS=[10,10,.5];
const CFQ=location.hash==="#fast";
const TOUCH=matchMedia("(pointer:coarse)").matches;
const GAMES=[{id:"cake",n:"Cake Fight",e:"🎂",tc:["👆 Tap the floor to walk","🍰 Grab 2 cakes at your table","🎯 Tap a rival in their zone to throw","🛡️ Outside the zone = safe, no points"],kc:["⌨️ WASD / arrows to walk","🍰 Grab 2 cakes at your table","🎯 Throw from the THROW ZONE (F)","🛡️ Outside the zone = safe, no points"],d:CFQ?20000:90000,how:"Each team gets its own zone in the Cake Arena. Walk to the cake table at the side of your zone to pick up 2 cakes, step into your 🎯 THROW ZONE, and tap a rival to throw (or press F on a keyboard). Then run back for more. Only players inside a THROW ZONE can be hit, so you are safe while reloading at your table, but you can't score there either. Keep moving to dodge! 1 point per splat."},
 {id:"gift",n:"Gift Rush",e:"🎁",tc:["👆 Tap the floor to walk","🎁 Walk over glowing presents","🧰 Chests = coins 🪙"],kc:["⌨️ WASD / arrows to walk","🎁 Walk over glowing presents","🧰 Chests = coins 🪙"],d:CFQ?20000:45000,how:"Presents pop up all over the hall. Walk over them to grab them. 1 point per present! Golden 🧰 treasure chests burst into a random pile of coins 🪙 for your wallet, spend them on gifts. Every game also pays coins for how well you did."},
 {id:"bell",n:"Jingle Bell Tap",e:"🔔",tc:["👆 Tap the golden bell fast!"],kc:["🖱️ Click the bell","⌨️ or hammer Space"],d:CFQ?10000:30000,how:"Tap the big bell as fast as you can! Every ring scores for your team. FINAL ROUND: points are doubled, so any team can still come back!"}];
const CF_JOIN=CFQ?15000:30000,PG_INTRO=CFQ?5000:8000,CF_FIGHT=GAMES.reduce((a,g)=>a+g.d+PG_INTRO,0),CF_SHOW=60000,CF_RANGE=190,GIFT_MAX=120;const giftN=()=>Math.max(24,Math.min(GIFT_MAX,cfJoiners().length*3));
let cfG=null;const cfJ={},cfS={},cfSplat={},cfSeen={},pgC={};let cfPick=0,cfAmmo=3,cfLast=0,cfReload=0,cfShown=new Set(),cfAnn="",my=[0,0,0],cfTeamCache={g:"",n:0,map:null},myPubAt=0,myDirty=false,bellLast=0;
function hstr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// coins for each finished mini-game, based on your own result
// virtual joystick (touch devices, Gift Rush only)
let joyV=null;{const J=$("joy"),K=$("joyK");let pid=null;const R=46;
 const mv=e=>{const r=J.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let x=e.clientX-cx,y=e.clientY-cy;const d=Math.hypot(x,y);if(d>R){x=x/d*R;y=y/d*R}K.style.transform=`translate(${x}px,${y}px)`;joyV={x:x/R,y:y/R}};
 J.addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();pid=e.pointerId;J.setPointerCapture(pid);J.classList.add("on");mv(e)});
 J.addEventListener("pointermove",e=>{if(e.pointerId===pid)mv(e)});
 const up=e=>{if(e.pointerId!==pid)return;pid=null;joyV=null;K.style.transform="";J.classList.remove("on")};J.addEventListener("pointerup",up);J.addEventListener("pointercancel",up)}
function roundPay(){if(!cfG||!S.uid||cfTeamOf(S.uid)==null&&cfPhase()!=="done")return;if(cfTeams().map[S.uid]==null)return;let end=cfG.t0;const el=Date.now()-cfG.t0;
 for(let gi=0;gi<GAMES.length;gi++){end+=PG_INTRO+GAMES[gi].d;if(Date.now()<end+800)break;const key="xmpay:"+cfG.id+":"+gi;try{if(localStorage.getItem(key))continue;localStorage.setItem(key,"1")}catch(e){}
  const sc=playerScores(S.uid)[gi]||0,base=200,per=[300,150,10][gi],amt=base+Math.round(sc*per),lab=[`${sc} splat${sc===1?"":"s"}`,`${sc} present${sc===1?"":"s"}`,`${sc} ring${sc===1?"":"s"}`][gi];
  walAdd(amt);toast(`🪙 +${amt.toLocaleString("en")} coins · ${GAMES[gi].n} (${lab})`,3500);try{sfx("gift")}catch(e){}}}
function pgSeg(){let t=Date.now()-cfG.t0;for(let i=0;i<GAMES.length;i++){if(t<PG_INTRO)return{i,intro:true,left:PG_INTRO-t};t-=PG_INTRO;if(t<GAMES[i].d)return{i,intro:false,left:GAMES[i].d-t,el:GAMES[i].d-(GAMES[i].d-t)};t-=GAMES[i].d}return{i:GAMES.length-1,intro:false,left:0,el:0}}
function gameStart(i){let t=cfG.t0;for(let j=0;j<i;j++)t+=PG_INTRO+GAMES[j].d;return t+PG_INTRO}
function cfNet(t,d){const parts=t.split("/"),k=parts[1];if(!d||typeof d!=="object")return;
 if(k==="game"){const g={id:str(d.id,20),by:str(d.by,40),t0:num(d.t0),t1:num(d.t1),ts:num(d.ts)};if(!g.id||g.t1-g.t0>CF_FIGHT+1000||g.t1<g.t0)return;if(cfG&&cfG.ts>=g.ts)return;
  const fresh=!cfG||cfG.id!==g.id;cfG=g;if(fresh){for(const x in pgC)delete pgC[x];cfTeamCache={g:"",n:0,map:null}}if(fresh&&Date.now()<g.t0&&g.by!==S.uid&&me())toast(`🎉 ${pname(g.by)} started the Party Games! Tap here to join`,9000,cfJoin);return}
 const uid=str(parts[2],40);if(!uid)return;
 if(k==="j"){const o=cfJ[uid];if(o&&o.ts>=num(d.ts))return;cfJ[uid]={g:str(d.g,20),ts:num(d.ts)};return}
 if(k==="s"){const g=str(d.g,20),a=Array.isArray(d.a)?d.a.slice(0,3).map(v=>Math.max(0,Math.min(9999,num(v)|0))):[0,0,0];while(a.length<3)a.push(0);const o=cfS[uid];if(o&&o.g===g&&o.ts>=num(d.ts))return;cfS[uid]={g,a,ts:num(d.ts)};return}
 if(k==="c"){if(!cfG||str(d.g,20)!==cfG.id)return;const idx=num(+uid,-1)|0;if(idx<0||idx>=GIFT_MAX)return;const c={uid:str(d.uid,40),ts:num(d.ts)};const o=pgC[idx];if(!o||c.ts<o.ts||(c.ts===o.ts&&c.uid<o.uid)){if(o&&o.uid===S.uid&&c.uid!==S.uid){toast(`${pname(c.uid)} grabbed that one first!`,1500);const cv=chestOf(idx);if(cv)walAdd(-cv)}pgC[idx]=c}return}
 if(k==="t"){const id=uid;if(cfSeen[id])return;cfSeen[id]=1;const from=str(d.from,40),to=str(d.to,40);if(from===S.uid)return;if(!cfG||str(d.g,20)!==cfG.id)return;cfShow(from,to,!!d.hit)}}
function cfPhase(){if(!cfG)return"none";const n=Date.now();if(n<cfG.t0)return"join";if(n<cfG.t1)return"fight";if(n<cfG.t1+CF_SHOW)return"done";return"none"}
function cfJoiners(){if(!cfG)return[];return Object.keys(cfJ).filter(u=>cfJ[u].g===cfG.id&&cfJ[u].ts<=cfG.t0+1500&&S.players[u])}
function cfTeams(){const js=cfJoiners();if(cfTeamCache.g===cfG.id+":"+js.length)return cfTeamCache;const n=2;const ord=js.slice().sort((a,b)=>hstr(a+cfG.id)-hstr(b+cfG.id)||(a<b?-1:1));const map={};ord.forEach((u,i)=>map[u]=i%n);cfTeamCache={g:cfG.id+":"+js.length,n,map};return cfTeamCache}
function cfTeamOf(uid){const ph=cfPhase();if(ph!=="fight"&&ph!=="done")return null;const t=cfTeams().map[uid];return t==null?null:t}
function inGame(){return cfPhase()==="fight"&&cfTeamOf(S.uid)!=null}
function cakeOn(){return cfPhase()==="fight"&&pgSeg().i===0}
function arenaB(){const T_=cfTeams(),n=T_.n||2;if(A.ARENA.n!==n)A.setArena(n,TEAMS.map(t=>t.c));const AR=A.ARENA,i=T_.map[S.uid]||0,sw=AR.w/n,tb=A.arenaTable?A.arenaTable(i):null;let x0=AR.x0+i*sw+12,x1=AR.x0+(i+1)*sw-12;if(tb){if(tb.side<0)x0=tb.x+tb.w/2+9;else x1=tb.x-tb.w/2-9;if(A.throwZone){const z=A.throwZone(i);if(tb.side<0)x1=z.x1;else x0=z.x0}}return{x0,x1,y0:AR.y0+34,y1:AR.y0+AR.h-14,tb}}
function enterArena(){const b=arenaB();S.sit=-1;S.act=null;S.tx=null;S.wp=null;S.x=b.x0+(b.x1-b.x0)*(.25+Math.random()*.5);S.y=b.y0+(b.y1-b.y0)*(.45+Math.random()*.3);S.yaw=Math.PI;S.inArena=true;cfAmmo=0;cfPick=0;lastSent="";sendPos(true)}
function leaveArena(){S.inArena=false;S.tx=null;S.wp=null;S.x=20*T+(Math.random()-.5)*120;S.y=15.5*T+(Math.random()-.5)*30;lastSent="";sendPos(true)}
function playerScores(u){const giftN=Object.entries(pgC).filter(([k,c])=>c.uid===u&&!chestOf(+k)).length;const a=u===S.uid?my:(cfS[u]&&cfS[u].g===cfG.id?cfS[u].a:[0,0,0]);return[a[0],giftN,a[2]]}
function cfScores(){const T=cfTeams();const raw=GAMES.map(()=>new Array(T.n).fill(0)),size=new Array(T.n).fill(0),per={};for(const u in T.map){const p=playerScores(u);per[u]=p;size[T.map[u]]++;p.forEach((v,gi)=>raw[gi][T.map[u]]+=v*PTS[gi])}
 const sc=raw.map(row=>row.map((v,ti)=>size[ti]?Math.round(v*4/size[ti]):0));const tot=new Array(T.n).fill(0);sc.forEach(row=>row.forEach((v,ti)=>tot[ti]+=v));return{sc,tot,size,per,T,stars:tot}}
function pubMine(force){if(!cfG||!inGame())return;const n=Date.now();if(!force&&n-myPubAt<500){myDirty=true;return}myPubAt=n;myDirty=false;pub("pg/s/"+S.uid,{g:cfG.id,a:my,ts:n},true)}
setInterval(()=>{if(myDirty)pubMine(true)},600);
function cfStart(){if(!me())return;const ph=cfPhase();if(ph==="join"||ph==="fight"){cfOpen();return}if(!isHost()){toast("Only the host can start the Party Games 🎅 You'll get a notice to join!",3500);return}const now=Date.now();const g={id:rid(),by:S.uid,t0:now+CF_JOIN,t1:now+CF_JOIN+CF_FIGHT,ts:now};cfG=g;for(const x in pgC)delete pgC[x];pub("pg/game",g,true);cfJoin();sysMsg("lobby",`${me().name} started the 🎉 Party Games (Red vs Green, 3 mini-games, about 5 minutes)! Tap “Join” in the next 30 seconds`)}
function cfJoin(){if(!me()||cfPhase()!=="join")return;const j={g:cfG.id,ts:Date.now()};cfJ[S.uid]=j;pub("pg/j/"+S.uid,j,true);my=[0,0,0];cfAmmo=3;toast("You're in! Teams are picked when the games start 🎉",3000);renderCf()}
const DUMMY="npc-dummy";function soloOn(){return cfG&&cakeOn()&&!pgSeg().intro&&cfJoiners().length===1&&inGame()}
function dummyPos(){const AR=A.ARENA,n=cfTeams().n||2,sw=AR.w/n,t=performance.now()/1000,i=(cfTeams().map[S.uid]||0)===0?1:0;let cx=AR.x0+(i+.5)*sw,hw=sw*.2;if(A.throwZone){const z=A.throwZone(i);cx=(z.x0+z.x1)/2;hw=(z.x1-z.x0)*.35}return{x:cx+Math.sin(t*.8)*hw,y:AR.y0+AR.h*.62+Math.cos(t*.55)*AR.h*.18,mv:true}}
function cfEnemies(){if(soloOn()){const d=dummyPos();return[{uid:DUMMY,...d}]}const T=cfTeams(),mine=T.map[S.uid];return online().filter(o=>T.map[o.uid]!=null&&T.map[o.uid]!==mine&&o.y>WH&&zoneOk(T.map[o.uid],o.x))}
function cfThrowAt(uid){if(!inGame())return false;const sg=pgSeg();if(sg.intro||GAMES[sg.i].id!=="cake")return false;const T=cfTeams();const isD=uid===DUMMY;if(!isD&&T.map[uid]==null){toast("They're not playing",1600);return true}if(T.map[uid]===T.map[S.uid]){toast("That's your teammate! 🤝",1600);return true}
 const now=Date.now();if(now-cfLast<550)return true;if(cfAmmo<=0){toast("No cake! Run to the cake table at your side to grab more 🍰",2000);return true}
 if(!inThrowZone()){toast("Step into your ✨ THROW ZONE to throw!",1600);return true}
 const o=isD?dummyPos():online().find(x=>x.uid===uid);if(!o||o.y<WH)return true;if(!isD&&!zoneOk(T.map[uid],o.x)){toast("🛡️ They're safe outside their THROW ZONE",1600);return true}const d=Math.hypot(o.x-S.x,o.y-S.y);
 cfLast=now;cfAmmo--;const hit=Math.random()<Math.max(.2,.95-d/1100-(o.mv?.3:0));if(S.sit<0)S.yaw=Math.atan2(o.x-S.x,o.y-S.y);
 if(hit){my[0]++;pubMine(true)}const id=rid();cfSeen[id]=1;pub("pg/t/"+id,{g:cfG.id,from:S.uid,to:uid,hit,ts:now},false);cfShow(S.uid,uid,hit);renderCf();return true}
function zoneOk(i,x){if(!A.throwZone||i==null)return true;const z=A.throwZone(i);return x>=z.x0&&x<=z.x1}
function inThrowZone(){const b=arenaB();if(!b.tb)return true;return zoneOk(cfTeams().map[S.uid]||0,S.x)}
function cfThrowNearest(){let best=null,bd=1e9;for(const o of cfEnemies()){const d=Math.hypot(o.x-S.x,o.y-S.y);if(d<bd){bd=d;best=o}}if(!best){toast("No rivals in their THROW ZONE right now. Wait for one! 🎯",1600);return}cfThrowAt(best.uid)}
function sfx(n){try{if(audioOK&&window.MUSIC&&MUSIC.sfx)MUSIC.sfx(n)}catch(e){}}
function cfShow(from,to,hit){const a=where(from),b=where(to);if(!a||!b)return;if(from===S.uid)sfx("whoosh");if(has3d)try{A.throwCake(a.x,a.y,b.x,b.y,hit,from,to)}catch(e){}
 if(!hit)setTimeout(()=>sfx("miss"),550);if(hit)setTimeout(()=>{cfSplat[to]=Date.now()+2200;sfx("splat");if(has3d)try{const tb=where(to),ft=cfTeamOf(from);A.floatText(tb.x,tb.y,"SPLAT!","#fff3c4");const fa=where(from);if(fa)A.floatText(fa.x,fa.y,"+1",ft!=null?TEAMS[ft].c:"#ffd45e")}catch(e){}if(to===S.uid){const st=$("stage");st.classList.remove("shake");void st.offsetWidth;st.classList.add("shake")}if(to===S.uid)setTimeout(()=>sfx("hurt"),60);if(to===S.uid){const s=$("splat");s.classList.remove("on");void s.offsetWidth;s.classList.add("on");toast(`💥 ${pname(from)} caked you!`,1600)}else if(from===S.uid)toast(`🎯 Splat! You hit ${pname(to)}`,1300)},550)}
// gift rush
function giftList(){if(!cfG)return[];const s0=gameStart(1),now=Date.now(),d=GAMES[1].d;if(now<s0||now>=s0+d)return[];const out=[];
 const N=giftN(),B=Math.max(6,Math.ceil(N/8));for(let k=0;k<N;k++){const at=s0+Math.floor(k/B)*((d-6000)/Math.ceil(N/B));if(at>now)break;if(pgC[k])continue;const r=rng(hstr(cfG.id+"#"+k));let x=0,y=0;for(let tries=0;tries<30;tries++){x=2*T+r()*(WW-4*T);y=3.5*T+r()*(WH-5.5*T);if(!blocked(x,y))break}out.push({id:k,x,y,c:k%4,chest:chestOf(k)>0})}return out}
function chestOf(k){if(!cfG)return 0;const r=rng(hstr(cfG.id+"$"+k));if(r()>=.4)return 0;const q=r(),v=r();return q<.6?Math.round((100+v*700)/10)*10:q<.88?Math.round((1000+v*5000)/100)*100:q<.98?Math.round((8000+v*22000)/100)*100:Math.round((50000+v*70000)/1000)*1000}
function giftTick(){if(!inGame())return;const sg=pgSeg();if(sg.intro||GAMES[sg.i].id!=="gift")return;for(const g of giftList()){if(Math.hypot(g.x-S.x,g.y-S.y)<22){const c={uid:S.uid,ts:Date.now()};pgC[g.id]=c;pub("pg/c/"+g.id,{g:cfG.id,...c},true);burst(g.x,g.y-10);sfx("gift");const cv=chestOf(g.id);if(cv){walAdd(cv);toast(`🧰 Treasure! +${cv.toLocaleString("en")} 🪙`,1600);try{A.floatText&&A.floatText(g.x,g.y-30,"+"+cv.toLocaleString("en")+" 🪙","#ffd84a")}catch(e){}}else toast("+1 🎁",900)}}}
// bell tap
function bellTap(){if(!inGame())return;const sg=pgSeg();if(sg.intro||GAMES[sg.i].id!=="bell")return;const n=performance.now();if(n-bellLast<55)return;bellLast=n;my[2]++;pubMine(false);sfx("bell");const b=$("bellBtn");b.classList.remove("ring");void b.offsetWidth;b.classList.add("ring");$("bellN").textContent=my[2]}
$("throwBtn").addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();if(cfAmmo)cfThrowNearest();else toast("Run to the cake table at your side! 🍰",1400)});
$("bellBtn").addEventListener("pointerdown",e=>{e.preventDefault();bellTap()});
addEventListener("keydown",e=>{if(e.code==="Space"&&!e.target.matches("input,textarea,select")&&!$("bell").hidden){e.preventDefault();bellTap()}});
addEventListener("keydown",e=>{if(e.code==="KeyF"&&!e.repeat&&!e.target.matches("input,textarea,select")&&inGame()){const sg=pgSeg();if(!sg.intro&&GAMES[sg.i].id==="cake"){e.preventDefault();cfThrowNearest()}}});
function standLine(){const{tot}=cfScores();const o=tot.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);if(!o.length||!o[0].v)return"";const mt=cfTeams().map[S.uid];const mine=o.findIndex(x=>x.i===mt);return`<div class="stand">👑 Leading: <b style="color:${TEAMS[o[0].i].c}">${TEAMS[o[0].i].e} ${TEAMS[o[0].i].n}</b> ${o[0].v}${mine>0?` · You're #${mine+1} with ${o[mine].v}`:""}</div>`}
const HOST_H="a8c78c84f2fea9936f5aeede9d97dae56c53ae08f676a17155cd50d206d225f5";function isHost(){try{return localStorage.getItem("xmhost2")==="1"}catch(e){return false}}
function cfOpen(){renderCfModal();$("cfM").classList.add("on")}
const gameList=()=>GAMES.map((g,i)=>`<div class="pgg"><span>${g.e}</span><div><b>${i+1}. ${g.n}</b><small>${g.how}</small></div></div>`).join("");
function renderCfModal(){const ph=cfPhase();let h="";$("cfM").querySelector(".card").classList.add("pgdark");$("cfT").hidden=ph==="done";
 if(ph==="none"&&!isHost())h=`<p style="color:#1f1712;margin-bottom:8px">The host will start the Party Games soon. When it starts you'll get a notice, tap <b>Join</b> within 30 seconds!</p>${gameList()}`;
 else if(ph==="none")h=`<p style="color:#1f1712;margin-bottom:8px">Everyone who joins plays 3 quick mini-games (about 5 minutes) and is randomly split into 🦌 Red Reindeer and 🧝 Green Elves. Your team's points from all 3 games are added up, and the highest total wins! (Smaller teams are scaled up so it stays fair.)</p>${gameList()}<button class="pri" id="cfGo" style="width:100%;margin-top:12px">Start the Party Games</button>`;
 else if(ph==="join"){const js=cfJoiners(),inn=cfJ[S.uid]&&cfJ[S.uid].g===cfG.id;h=`<p>Starting in <b>${Math.ceil((cfG.t0-Date.now())/1000)}s</b> · ${js.length} joined</p><p style="color:#1f1712;font-size:14px">${js.map(u=>esc(pname(u))).join(", ")}</p>${gameList()}`+(inn?`<p style="margin-top:8px">You're in! 🎉</p>`:`<button class="pri" id="cfJn" style="width:100%;margin-top:10px">Join</button>`)}
 else if(ph==="fight"){const{stars,T}=cfScores();h=`<p>Games in progress. ${T.map[S.uid]==null?"You can join the next match.":""}</p>`+stars.map((v,i)=>`<div class="cfrow" style="background:${TEAMS[i].c}">${TEAMS[i].e} ${TEAMS[i].n}<b>${v} pts</b></div>`).join("")}
 else h=cfResultsHTML();
 const cut=ph==="done"?-1:h.lastIndexOf("<button");setParts($("cfB"),cut>=0?h.slice(0,cut):h,cut>=0?h.slice(cut):"");startPoses($("cfB"))}
const POSES=[[["party",0,260],["party",1,260],["party",0,260],["party",1,260],["party",2,500],["party",3,1400]],[["react",2,1600],["party",2,900]],[["react",3,1200],["party",1,700]]];
function startPoses(root){if(!has3d||!A.posePreview)return;root.querySelectorAll("canvas[data-av]:not([data-on])").forEach(c=>{c.dataset.on=1;A.posePreview(c,c.dataset.av,POSES[+c.dataset.k||0])})}
function avIdOf(uid){const p=S.players[uid];return p&&p.look&&p.look.av||"M01"}
const hcs={},hcc={},cardW={},HC_CARDS=1,HC_CARD_P=CFQ?.5:.05,HC_EVERY=CFQ?[3000,4000]:[40000,80000],HC_LIFE=180000,HC_MAX=3;
const PRIZE={n:"$50 Eftpos Gift Card",img:"assets/gifts/G19.webp?v=1"};
function topPlayers(per){const hu=cfG&&cfG.by;return Object.keys(per).filter(u=>u!==hu&&!cardW[u]).map(u=>({u,v:Math.round(per[u].reduce((a,x,gi)=>a+x*PTS[gi],0))})).filter(o=>o.v>0).sort((a,b)=>b.v-a.v||(a.u<b.u?-1:1)).slice(0,3)}
// prize / lucky draw overlay
function prizeShow(title,people,sub,ms){const el=$("prize");$("przT").textContent=title;$("przS").textContent=sub||"";$("przP").innerHTML=people.map(u=>{const src=avatarImg(u);return`<div class="pz-p">${src?`<img src="${src}" alt="">`:""}<b>${esc(pname(u))}</b></div>`}).join("");$("przR").hidden=true;el.hidden=false;try{confetti();sfx("win")}catch(e){}clearTimeout(prizeShow.t);prizeShow.t=setTimeout(()=>el.hidden=true,ms||9000)}
let drawSeen=new Set();const drawWon=new Set();
function drawPool(){const done=new Set([...drawWon,...Object.keys(cardW)]);try{if(cfG&&cfPhase()!=="none"||cfG){const{per}=finalOrder();topPlayers(per).forEach(o=>done.add(o.u))}}catch(e){}const ids=[...(me()?[S.uid]:[]),...online().map(o=>o.uid)];return[...new Set(ids)].filter(u=>!done.has(u)&&S.players[u])}
function luckyDraw(){if(!isHost())return;if(drawWon.size){toast("The Lucky Draw is done 🎰 (1 prize only)",2500);return}const pool=drawPool();if(!pool.length){toast("Nobody left to draw 🎰",2500);return}const w=pool[Math.floor(Math.random()*pool.length)];const d={id:rid(),w,pool:pool.slice(0,40),ts:Date.now(),by:S.uid};pub("draw/"+d.id,d,true);drawPlay(d)}
function drawPlay(d){if(drawSeen.has(d.id))return;drawSeen.add(d.id);drawWon.add(d.w);if(Date.now()-d.ts>30000)return;const el=$("prize"),R_=$("przR");$("przT").textContent="🎰 Lucky Draw";$("przS").textContent="";$("przP").innerHTML="";R_.hidden=false;el.hidden=false;clearTimeout(prizeShow.t);
 const pool=d.pool.filter(u=>S.players[u]);if(!pool.includes(d.w))pool.push(d.w);let i=0,delay=60,t0=performance.now();try{sfx("drum")}catch(e){}
 const tick=()=>{const u=pool[i++%pool.length];const src=avatarImg(u);R_.innerHTML=`${src?`<img src="${src}" alt="">`:""}<b>${esc(pname(u))}</b>`;if(performance.now()-t0<4200){delay*=1.09;setTimeout(tick,delay)}else{const src2=avatarImg(d.w);R_.innerHTML=`${src2?`<img src="${src2}" alt="">`:""}<b>${esc(pname(d.w))}</b>`;R_.classList.add("win");setTimeout(()=>{R_.classList.remove("win");prizeShow(d.w===S.uid?"🎉 You won the Lucky Draw!":"🎉 Lucky Draw winner!",[d.w],"wins a "+PRIZE.n,9000)},900)}};tick()}
$("prize").onclick=()=>{$("prize").hidden=true};
$("drawBtn").onclick=luckyDraw;
// ---- Hall treasure chests (during the party, outside the games) ----
function hcPaused(){const ph=cfPhase();return ph==="join"||ph==="fight"}
function hcList(){if(hcPaused())return[];const now=Date.now();return Object.values(hcs).filter(c=>!hcc[c.id]&&now-c.ts<HC_LIFE&&now>=c.ts-5000).map(c=>({id:"h"+c.id,hid:c.id,x:c.x,y:c.y,c:0,chest:true}))}
function hcSpawner(){const ids=[...(me()?[S.uid]:[]),...online().map(o=>o.uid)].filter(Boolean).sort();return ids[0]===S.uid}
function hcCoins(){const q=Math.random(),v=Math.random();return q<.6?Math.round((100+v*700)/10)*10:q<.88?Math.round((1000+v*5000)/100)*100:q<.98?Math.round((8000+v*22000)/100)*100:Math.round((50000+v*70000)/1000)*1000}
let hcNext=Date.now()+HC_EVERY[0]/2;if(CFQ){window.__hc=()=>hcList();window.__go=(x,y)=>{S.x=x;S.y=y;S.tx=null;S.wp=null;sendPos(true)}}
setInterval(()=>{try{if(!me()||hcPaused())return;const now=Date.now();
 // spawn
 if(now>hcNext&&hcSpawner()){hcNext=now+HC_EVERY[0]+Math.random()*(HC_EVERY[1]-HC_EVERY[0]);if(hcList().length<HC_MAX){const pendingCards=Object.values(hcs).filter(c=>c.card&&!hcc[c.id]&&now-c.ts<HC_LIFE).length;const left=HC_CARDS-Object.keys(cardW).length-pendingCards;let x=0,y=0;for(let i=0;i<40;i++){x=2*T+Math.random()*(WW-4*T);y=3.5*T+Math.random()*(WH-5.5*T);if(!blocked(x,y))break}const card=left>0&&Math.random()<HC_CARD_P;const c={id:rid(),x:Math.round(x),y:Math.round(y),cv:card?0:hcCoins(),card,ts:now};hcs[c.id]=c;pub("hc/"+c.id,c,true)}}
 // pick up
 for(const h of hcList()){if(Math.hypot(h.x-S.x,h.y-S.y)<24){const c=hcs[h.hid],cl={uid:S.uid,ts:Date.now()};hcc[c.id]=cl;pub("hcc/"+c.id,cl,true);burst(c.x,c.y-10);sfx("gift");if(c.card){toast("🧰 Opening the chest…",1500);setTimeout(()=>{const o=hcc[c.id];if(o&&o.uid===S.uid&&!cardW[S.uid]){const w={id:c.id,ts:Date.now()};pub("cardw/"+S.uid,w,true);onNet("cardw/"+S.uid,w)}},2000)}else{walAdd(c.cv);toast(`🧰 Treasure! +${c.cv.toLocaleString("en")} 🪙`,1800);try{A.floatText&&A.floatText(c.x,c.y-30,"+"+c.cv.toLocaleString("en")+" 🪙","#ffd84a")}catch(e){}}}}
}catch(e){}},400);
function finalOrder(){const{sc,tot,size,per,T}=cfScores();const order=tot.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);const win=order.filter(o=>o.v===order[0].v);return{order,win,sc,size,per,T}}
function cfResultsHTML(){const{order,win,sc,size,per,T}=finalOrder();const ids=i=>Object.keys(T.map).filter(u=>T.map[u]===i);const mem=i=>ids(i).map(u=>esc(pname(u))).join(", ");if(!Object.keys(T.map).length)return"<p>Not enough players joined.</p>";
 const me_=per[S.uid];const avs=i=>ids(i).slice(0,4).map(u=>{const src=avatarImg(u);return src?`<img src="${src}" alt="" title="${esc(pname(u))}">`:""}).join("");
 const rank=o=>1+order.filter(x=>x.v>o.v).length;const top=order.slice(0,3),pos=[1,0,2].filter(k=>top[k]);
 const col=k=>{const o=top[k],t=TEAMS[o.i];return`<div class="pcol r${k+1}"><div class="pav">${avs(o.i)}</div><div class="pname">${t.e} ${esc(t.n)}</div><div class="ppts">${o.v} pts</div><div class="pblock" style="background-color:${t.c}">${rank(o)}</div></div>`};
 return`<div class="pod-h">Party Games · Final</div><div class="trophy">🏆</div><div class="pod-win">${win.length>1?"It's a tie!":esc(TEAMS[win[0].i].n)+" win!"}</div>`+(win.length===1?`<p style="margin:0 0 4px;font-size:14px">🎁 ${mem(win[0].i)}</p>`:"")
 +(()=>{const ind=topPlayers(per);if(!ind.length)return"";const T3=[["🥇","Champion"],["🥈","Runner-up"],["🥉","Third place"]];
   const pc=k=>{const o=ind[k];if(!o)return"";const rk=ind.filter(x=>x.v>o.v).length;return`<div class="pcol ip r${k+1}"><canvas class="ipose" data-av="${esc(avIdOf(o.u))}" data-k="${rk}"></canvas><div class="pname">${T3[rk][0]} ${esc(pname(o.u))}</div><div class="ppts">${T3[rk][1]} · ${o.v} pts</div><div class="pblock" style="background-color:${TEAMS[T.map[o.u]]?.c||"#c0394f"}">${rk+1}</div></div>`};
   return`<div class="ip-h">🏅 Top players</div><div class="prize-l"><img src="${PRIZE.img}" alt="">Top 3 each win a <b>${PRIZE.n}</b>${cfG&&per[cfG.by]?" · host not ranked":""}</div><div class="podium ipod">${[1,0,2].map(pc).join("")}</div>`})()
 +`<div class="ip-h">👥 Teams</div>`+order.slice(0,3).map(o=>`<div class="prow"><span class="rk">${rank(o)}</span><span>${TEAMS[o.i].e} ${esc(TEAMS[o.i].n)}</span><span class="pav">${avs(o.i)}</span><span class="pts">${o.v}</span></div>`).join("")
 +`<div class="pgames">${top.map(o=>`<span>${TEAMS[o.i].e} ${GAMES.map((g,gi)=>`${g.e}${sc[gi][o.i]}`).join(" ")}</span>`).join("<span>·</span>")}</div>`
 +order.slice(3).map((o,k)=>`<div class="prow"><span class="rk">${rank(o)}</span><span>${TEAMS[o.i].e} ${esc(TEAMS[o.i].n)}</span><span class="pav">${avs(o.i)}</span><span class="pts">${o.v}</span></div>`).join("")
 +awards(per)+(me_?`<div class="pyou">You: 🎂 ${me_[0]} splats · 🎁 ${me_[1]} presents · 🔔 ${me_[2]} rings</div>`:"")}
function awards(per){const A_=[["🎯","Top Splatter",0,"splats"],["🎁","Gift Grabber",1,"presents"],["🔔","Bell Master",2,"rings"]];const out=A_.map(([e,t,k,u])=>{let best=null,bv=0;for(const id in per){const v=per[id][k]||0;if(v>bv){bv=v;best=id}}if(!best)return"";const src=avatarImg(best);return`<div class="award"><div class="aw-e">${e}</div>${src?`<img src="${src}" alt="">`:""}<b>${esc(pname(best))}</b><small>${t} · ${bv} ${u}</small></div>`}).join("");return out?`<div class="awards">${out}</div>`:""}
function splash(t,sub){const d=document.createElement("div");d.className="splash";d.innerHTML=`<b>${esc(t)}</b>${sub?`<small>${esc(sub)}</small>`:""}`;($("stage")||document.body).appendChild(d);setTimeout(()=>d.remove(),1700)}
function confetti(){let c=$("confetti");if(!c){c=document.createElement("canvas");c.id="confetti";document.body.appendChild(c)}const d=devicePixelRatio||1,W=c.width=innerWidth*d,H=c.height=innerHeight*d,x=c.getContext("2d");
 const cols=["#f3c95a","#ffe6a0","#e8505a","#3fa860","#3b8fd8","#ff8de0","#ffffff"];const P=Array.from({length:160},()=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.35,vx:(Math.random()-.5)*14*d,vy:(-Math.random()*16-4)*d,r:Math.random()*6,vr:(Math.random()-.5)*.3,w:(5+Math.random()*6)*d,h:(8+Math.random()*8)*d,c:cols[Math.random()*cols.length|0]}));
 const t0=performance.now();(function f(now){const k=(now-t0)/1000;x.clearRect(0,0,W,H);for(const p of P){p.vy+=.45*d;p.vx*=.985;p.vy*=.985;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.globalAlpha=Math.max(0,1-Math.max(0,k-3.2)/1.3);x.fillStyle=p.c;x.fillRect(-p.w/2,-p.h/2,p.w,p.h*Math.abs(Math.cos(p.r*2)));x.restore()}if(k<4.5)requestAnimationFrame(f);else x.clearRect(0,0,W,H)})(t0)}
$("cfB").onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.id==="cfGo"){cfStart();renderCfModal()}if(b.id==="cfJn"){cfJoin();renderCfModal()}};
$("rotX").onclick=()=>document.body.classList.add("rotX");setTimeout(()=>document.body.classList.add("rotX"),12000);
$("cfX").onclick=()=>$("cfM").classList.remove("on");$("cfBtn").onclick=cfOpen;
function setParts(el,i,a){if(!el.firstChild||el.dataset.p!=="1"){el.dataset.p="1";el.innerHTML='<span class="cfI"></span><span class="cfA"></span>'}const I=el.querySelector(".cfI"),Aa=el.querySelector(".cfA");if(I.dataset.h!==i){I.dataset.h=i;I.innerHTML=i}if(Aa.dataset.h!==a){Aa.dataset.h=a;Aa.innerHTML=a}}
function setBar(i,a=""){setParts($("cfBar"),i,a)}
function renderCf(){const ph=cfPhase(),bar=$("cfBar");const sg=ph==="fight"?pgSeg():null,gid=sg&&!sg.intro?GAMES[sg.i].id:"";const playing=inGame();
 const tb=$("acts").querySelector('[data-a="throw"]');if(tb)tb.hidden=true;{const bt=$("throwBtn");bt.hidden=true;const inZ=!(playing&&gid==="cake"&&S.inArena)||inThrowZone(),k=cfAmmo+":"+inZ;if(bt.dataset.n!==k){bt.dataset.n=k;bt.innerHTML=`<span>🎯</span><b>${!cfAmmo?"GET CAKE":inZ?"THROW":"TO ZONE"}</b><i>${"🍰".repeat(cfAmmo)||"⬆️"}</i>`;bt.classList.toggle("empty",!cfAmmo||!inZ)}}
 $("bell").hidden=!(playing&&gid==="bell");
 const intro=$("pgIntro");if(ph==="fight"&&sg.intro){const g=GAMES[sg.i];const mt=cfTeams().map[S.uid];{const sec=Math.ceil(sg.left/1000),k=sg.i+":"+sec;if(mt!=null&&sec<=3&&sec>0&&renderCf.tk!==k){renderCf.tk=k;sfx("tick")}}const h=(mt!=null?`<div class="pgt" style="background:${TEAMS[mt].c}">You're on the ${TEAMS[mt].e} ${TEAMS[mt].n}</div>`:"")+`<div class="pgn">Game ${sg.i+1} of 3${sg.i===2?` · <span class="x2">×2 POINTS</span>`:""}</div><div class="pge">${g.e}</div><h2>${g.n}</h2><p>${g.how}</p><div class="ctl">${(TOUCH?g.tc:g.kc).map(c=>`<span>${c}</span>`).join("")}</div>${sg.i>0?standLine():""}<div class="pgc">${Math.ceil(sg.left/1000)}</div>`;if(intro.dataset.h!==h){intro.dataset.h=h;intro.innerHTML=h}intro.hidden=false}else intro.hidden=true;
 if(has3d)try{A.setPickups(playing||cfTeamOf(S.uid)!=null||ph==="fight"?giftList():hcList())}catch(e){}
 if(ph==="none"||!me()){bar.hidden=true;$("cfBtn").textContent="🎉 Party Games";return}bar.hidden=false;
 if(ph==="join"){const inn=cfJ[S.uid]&&cfJ[S.uid].g===cfG.id,js=cfJoiners().length;$("cfBtn").textContent="🎉 Join";setBar(`🎉 Party Games start in <span class="tl">${Math.ceil((cfG.t0-Date.now())/1000)}s</span> · ${js} joined`,inn?`✅ You're in`:`<button class="pri" data-cf="join">Join</button>`)}
 else if(ph==="fight"){const{sc,stars,T}=cfScores(),mine=T.map[S.uid];$("cfBtn").textContent="🎉 Scores";const g=GAMES[sg.i];
  const show=(arr)=>{const idx=arr.map((v,i)=>i).sort((a,b)=>arr[b]-arr[a]);const top=idx.slice(0,4);if(mine!=null&&!top.includes(mine))top[3]=mine;return top};
  const arr=sg.intro?stars:sc[sg.i],best=Math.max(...arr);const row=show(arr).map(i=>`<span class="tm${i===mine?" me":""}" style="background:${TEAMS[i].c}">${best>0&&arr[i]===best?"👑":""}${TEAMS[i].e} ${arr[i]}</span>`).join("");
  const secs=Math.ceil(sg.left/1000);const info=sg.intro?`<span class="tl">Next: ${g.e} ${g.n} in ${secs}s</span>`:`<span><b>${sg.i+1}/3</b> ${g.e} ${g.n}</span><span class="tmr${secs<=5?" low":""}">⏱ ${secs}s</span>`;
  const extra=mine==null?"":(!sg.intro&&g.id==="cake")?(cfAmmo?`<span class="ammo">${"🍰".repeat(cfAmmo)}</span>`:`<span class="hint">No cake! Run to your table</span>`):"";
  setBar(row+info+extra,mine==null&&sg.i===0?`<button data-cf="watch">${S.watch?"Back to party":"👀 Watch"}</button>`:"")}
 else{setBar(`🏆 Party Games over!`,`<button data-cf="res">See results</button>`);$("cfBtn").textContent="🎉 Party Games"}}
$("cfBar").onclick=e=>{const b=e.target.closest("[data-cf]");if(!b)return;if(b.dataset.cf==="join")cfJoin();if(b.dataset.cf==="res")cfOpen();if(b.dataset.cf==="watch")S.watch=!S.watch};
setInterval(giftTick,150);
{let stepN=0;setInterval(()=>{if(S.moving&&S.sit<0&&me()&&document.visibilityState==="visible")sfx("step"+(stepN++%2))},290)}
setInterval(()=>{try{const ph=cfPhase();
 if(inGame()){const sg=pgSeg();if(sg.i===0&&!S.inArena)enterArena();if(sg.i>0&&S.inArena)leaveArena();
  if(!sg.intro&&sg.i===0&&S.inArena&&cfAmmo===0&&!cfPick){const b=arenaB(),tb=b.tb;const near=tb?Math.abs(S.x-tb.x)<tb.w/2+22&&S.y>tb.z0-24&&S.y<tb.z1+24:S.y<A.ARENA.y0+72;if(near){cfPick=1;S.tx=null;S.wp=null;S.act="pick";S.actAt=Date.now();S.actStart=performance.now();if(tb)S.yaw=tb.side<0?-Math.PI/2:Math.PI/2;sendPos(true);setTimeout(()=>{cfPick=0;if(!S.inArena)return;cfAmmo=2;cfReload=Date.now();sfx("cake");setTimeout(()=>sfx("cake"),120);toast("🍰🍰 Got 2 cakes! Go throw!",1000)},600)}}
  if(!cfShown.has(cfG.id+"f")){cfShown.add(cfG.id+"f");const T=cfTeams(),t=TEAMS[T.map[S.uid]];$("cfM").classList.remove("on")}
  if(!sg.intro&&!cfShown.has(cfG.id+"g"+sg.i)){cfShown.add(cfG.id+"g"+sg.i);splash("GO!",`${GAMES[sg.i].e} ${GAMES[sg.i].n}`);sfx("go")}
  if(sg.i>0&&!cfShown.has(cfG.id+"w"+(sg.i-1))){cfShown.add(cfG.id+"w"+(sg.i-1));splash("TIME'S UP!",`${GAMES[sg.i-1].e} ${GAMES[sg.i-1].n}`);const{sc}=cfScores();const row=sc[sg.i-1],b=Math.max(...row),w=row.map((v,i)=>v===b?i:-1).filter(i=>i>=0);toast(`${GAMES[sg.i-1].e} ${GAMES[sg.i-1].n}: ${w.length>1?"tie!":TEAMS[w[0]].e+" "+TEAMS[w[0]].n+" scored the most!"}`,4000)}}
 if(S.inArena&&!inGame())leaveArena();if(!cakeOn())S.watch=false;
 if(has3d&&ph==="fight")try{const T_=cfTeams();A.setArena(T_.n,TEAMS.map(t=>t.c));for(let i=0;i<T_.n;i++)A.setTableCakes(i,i===T_.map[S.uid]&&S.inArena?6-cfAmmo:6)}catch(e){}
 roundPay();
 {const sb=$("acts").querySelector('[data-a="sit"]');if(sb){const em=sb.querySelector("em"),st=S.sit>=0;if(em&&em.textContent!==(st?"Stand":"Sit"))em.textContent=st?"Stand":"Sit";sb.title=st?"Stand up":"Sit";sb.setAttribute("aria-pressed",st)}}
 {const sg2=ph==="fight"?pgSeg():null,on=TOUCH&&inGame()&&sg2&&!sg2.intro&&GAMES[sg2.i].id==="gift"&&S.sit<0;document.body.classList.toggle("joy",!!on);if(!on)joyV=null}
 if(ph==="fight"&&!cfShown.has(cfG.id+"t")){const tm=cfTeams().map[S.uid];if(tm!=null){cfShown.add(cfG.id+"t");toast(`You're on team ${TEAMS[tm].e} ${TEAMS[tm].n}!`,4000)}}
 if(soloOn()&&!cfShown.has(cfG.id+"s")){cfShown.add(cfG.id+"s");toast("Solo practice! Throw cakes at Practice Santa 🎯",3500)}
 if(ph==="fight"&&cfJoiners().length<1&&!cfShown.has(cfG.id+"x")&&Date.now()>cfG.t0+3000&&synced&&performance.now()>15000){cfShown.add(cfG.id+"x");if(cfJ[S.uid]?.g===cfG.id)toast("Not enough players joined the Party Games. Try again with a friend!",4000);cfG.t1=Date.now()-CF_SHOW-1;cfG.ts=Date.now();pub("pg/game",cfG,true)}
 if(ph==="done"&&cfAnn!==cfG.id){cfAnn=cfG.id;pubMine(true);setTimeout(()=>{try{const t3=topPlayers(finalOrder().per).filter(o=>o.v>0).map(o=>o.u);if(t3.length&&cfPhase()==="done")prizeShow("🏆 Top 3 prize winners",t3,"each wins a "+PRIZE.n,10000)}catch(e){}},9000);if(cfTeamOf(S.uid)!=null){setTimeout(()=>{cfOpen();sfx("drum");setTimeout(()=>{confetti();sfx("win")},2300);burst(S.x,S.y-20)},1500)}
  if(cfG.by===S.uid&&Object.keys(cfTeams().map).length>=2)setTimeout(()=>{const{order,win,T}=finalOrder();const mem=i=>Object.keys(T.map).filter(u=>T.map[u]===i).map(u=>pname(u)).join(", ");sysMsg("lobby",(`🏆 Party Games: ${win.length>1?"it's a tie!":TEAMS[win[0].i].n+" win! Congrats "+mem(win[0].i)} `+order.slice(0,4).map(x=>`${TEAMS[x.i].e}${x.v}`).join(" ")).slice(0,200))},3000)}
 if($("cfM").classList.contains("on")&&(ph==="join"||ph==="fight"))renderCfModal();renderCf()}catch(e){console.error('PGTICK',e.message,e.stack)}},300);


// ---------- guest book, golden egg, group photo ----------
const BLESS=["May your days be merry and your coffee always hot.","Wishing you a year full of good news and great colleagues.","May every inbox be light and every weekend be long.","Joy to you, and peace to your calendar!","May your home be warm and your heart even warmer.","Here's to big wins, small worries and lots of laughter.","May the magic of Christmas follow you all year.","Wishing you health, happiness and a little bit of snow.","May your plans go smoothly and your surprises be sweet.","Cheers to the team, and to you, the best part of it!","May your stocking be full and your stress be empty.","Wishing you cosy nights, bright mornings and kind days.","May your new year sparkle like the lights on the tree.","Good fortune is on its way to you. Keep the door open!","May every meeting be short and every lunch be delicious.","Wishing you courage for new adventures in the year ahead.","May your family be close and your friends be near.","A golden year is waiting for you. Go get it!","May your hard work pay off in the happiest ways.","Wishing you peace, love and plenty of gingerbread.","May you laugh often and worry rarely.","Your kindness makes this team shine. Merry Christmas!","May all your wishes come true, one by one.","Wishing you sweet dreams and sweeter mornings.","May luck find you in the most unexpected places.","Here's to growth, gratitude and great memories.","May your holidays be relaxing and your return be easy.","Wishing you a heart full of joy and a table full of treats.","May the year ahead bring you everything you hope for.","You are a gift to everyone around you. Merry Christmas!"];
S.signs={};S.eggs={};
function gbNet(t,d){const[k,uid]=t.split("/");if(!uid||!d||typeof d!=="object")return;
 if(k==="sign"){const sig=typeof d.sig==="string"&&d.sig.startsWith("data:image/")&&d.sig.length<60000?d.sig:"";if(sig)S.signs[uid]={sig,ts:num(d.ts)}}
 if(k==="egg"){const b=num(d.b)|0;if(b>=0&&b<BLESS.length&&!S.eggs[uid])S.eggs[uid]={b,ts:num(d.ts)}}
 if($("gbM").classList.contains("on"))renderGB()}
function myBless(){const e=S.eggs[S.uid];return e?BLESS[e.b]:""}
// signature pad
let padInk=false,padStrokes=0;
function setupPad(){const c=$("sigPad");const d=devicePixelRatio||1,r=c.getBoundingClientRect();c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);const x=c.getContext("2d");x.scale(d,d);x.lineCap=x.lineJoin="round";x.strokeStyle="#1d2a4a";x.lineWidth=3.2;padStrokes=0;
 let last=null,mid=null;const P=e=>{const b=c.getBoundingClientRect();return{x:e.clientX-b.left,y:e.clientY-b.top}};
 c.onpointerdown=e=>{e.preventDefault();c.setPointerCapture(e.pointerId);last=P(e);mid=last;padInk=true;padStrokes++;x.beginPath();x.arc(last.x,last.y,1.4,0,7);x.fillStyle="#1d2a4a";x.fill()};
 c.onpointermove=e=>{if(!padInk)return;e.preventDefault();const p=P(e),m={x:(last.x+p.x)/2,y:(last.y+p.y)/2};x.beginPath();x.moveTo(mid.x,mid.y);x.quadraticCurveTo(last.x,last.y,m.x,m.y);x.stroke();last=p;mid=m};
 c.onpointerup=c.onpointercancel=()=>{padInk=false};$("sigClear").onclick=()=>{x.clearRect(0,0,c.width,c.height);padStrokes=0}}
function sigData(){const c=$("sigPad");if(!padStrokes)return"";const o=document.createElement("canvas");o.width=320;o.height=Math.round(320*c.height/c.width);o.getContext("2d").drawImage(c,0,0,o.width,o.height);return o.toDataURL("image/png")}
function openGB(){$("gbM").classList.add("on");renderGB(true)}
function renderGB(full){const mine=S.signs[S.uid],egg=S.eggs[S.uid];
 $("gbSign").hidden=!!mine;$("gbMine").hidden=!mine;if(mine)$("gbMineImg").src=mine.sig;if(full&&!mine)requestAnimationFrame(setupPad);
 $("gbEgg").innerHTML=egg?`<div class="blessing small">“${esc(BLESS[egg.b])}”</div>`:`<button type="button" class="pri" id="gbSmash">🔨 Smash my golden egg</button>`;
 const ids=Object.keys(S.signs).filter(u=>S.players[u]).sort((a,b)=>S.signs[a].ts-S.signs[b].ts);$("gbN").textContent=ids.length;
 const h=ids.map(u=>{const src=avatarImg(u),e=S.eggs[u];return`<div class="gbc"><div class="gbh">${src?`<img src="${src}" alt="">`:""}<b>${esc(pname(u))}</b></div><img class="gbs" src="${S.signs[u].sig}" alt="Signature of ${esc(pname(u))}">${e?`<small>“${esc(BLESS[e.b])}”</small>`:`<small class="dim">Golden egg not smashed yet</small>`}</div>`}).join("")||`<p class="note">Nobody has signed yet. Be the first! ✍️</p>`;
 if($("gbList").dataset.h!==h){$("gbList").dataset.h=h;$("gbList").innerHTML=h}}
$("gbSave").onclick=()=>{if(!synced){toast("Still connecting… try again in a moment",1800);return}if(S.signs[S.uid])return;const sig=sigData();if(!sig){toast("Draw your signature first ✍️",1800);return}const d={sig,ts:Date.now()};S.signs[S.uid]=d;pub("sign/"+S.uid,d,true);sfx("gift");renderGB();toast("Thanks for signing! Now smash your golden egg 🥚",3000);sysMsg("lobby",`✍️ ${me().name} signed the guest book`)};
$("gbM").addEventListener("click",e=>{if(e.target.closest("#gbSmash")){$("gbM").classList.remove("on");openEgg()}if(e.target.closest("#gbX"))$("gbM").classList.remove("on")});
$("gbBtn").onclick=openGB;
// golden egg
let eggHits=0,eggBusy=false;
function openEgg(){const m=$("eggM");m.classList.add("on");const egg=S.eggs[S.uid];eggHits=egg?3:0;m.classList.toggle("open",!!egg);m.querySelectorAll(".crk").forEach((c,i)=>c.style.opacity=egg?1:0);$("eggMsg").textContent=egg?BLESS[egg.b]:"";$("eggHint").textContent=egg?"":"Tap the egg 3 times to crack it open!"}
$("eggArt").addEventListener("pointerdown",e=>{e.preventDefault();if(eggBusy||S.eggs[S.uid]&&eggHits>=3)return;if(!synced){$("eggHint").textContent="Connecting… tap again in a moment";return}eggHits++;const a=$("eggArt");a.classList.remove("hit");void a.offsetWidth;a.classList.add("hit");sfx("crack");
 document.querySelectorAll("#eggM .crk").forEach((c,i)=>{if(i<eggHits)c.style.opacity=1});
 if(eggHits>=3){eggBusy=true;let b=S.eggs[S.uid]?S.eggs[S.uid].b:Math.floor(Math.random()*BLESS.length);if(!S.eggs[S.uid]){const used=new Set(Object.values(S.eggs).map(x=>x.b));if(used.size<BLESS.length)for(let k=0;k<40&&used.has(b);k++)b=Math.floor(Math.random()*BLESS.length);S.eggs[S.uid]={b,ts:Date.now()};pub("egg/"+S.uid,S.eggs[S.uid],true)}
  setTimeout(()=>{sfx("shatter");$("eggM").classList.add("open");$("eggMsg").textContent=BLESS[b];$("eggHint").textContent="";confetti();eggBusy=false;if(me())sysMsg("lobby",`🥚 ${me().name} smashed a golden egg!`)},380)}
 else $("eggHint").textContent=eggHits===1?"Crack! Keep going! 🔨":"Almost there… one more!"});
$("eggX").onclick=()=>$("eggM").classList.remove("on");$("eggBook").onclick=()=>{$("eggM").classList.remove("on");openGB()};
// group photo
function loadImg(src){return new Promise(r=>{if(!src)return r(null);const im=new Image();im.onload=()=>r(im);im.onerror=()=>r(null);im.src=src})}
async function groupPhoto(){$("photoM").classList.add("on");$("photoImg").hidden=true;$("photoBusy").hidden=false;$("photoDl").hidden=true;
 let ids=Object.keys(S.signs).filter(u=>S.players[u]);if(!ids.length)ids=Object.keys(S.players);ids.sort((a,b)=>(S.signs[a]?.ts||9e15)-(S.signs[b]?.ts||9e15));
 const W=1800,n=ids.length,perRow=n<=8?n:n<=18?Math.ceil(n/2):Math.ceil(n/3),rows=Math.ceil(n/Math.max(1,perRow));
 const figH=420,rowGap=110,photoH=170+rows*rowGap+figH+90,cardW=420,cardH=250,cols=4,cardRows=Math.ceil(n/cols),H=photoH+90+cardRows*(cardH+20)+120;
 const c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
 // backdrop
 let g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,"#4a0f28");g.addColorStop(.35,"#7e1a36");g.addColorStop(1,"#1e0818");x.fillStyle=g;x.fillRect(0,0,W,H);
 for(let i=0;i<220;i++){x.fillStyle=`rgba(255,255,255,${.15+Math.random()*.5})`;x.beginPath();x.arc(Math.random()*W,Math.random()*H,1+Math.random()*2.5,0,7);x.fill()}
 // stage glow behind the group
 g=x.createRadialGradient(W/2,photoH*.62,50,W/2,photoH*.62,W*.6);g.addColorStop(0,"rgba(255,214,140,.45)");g.addColorStop(1,"rgba(255,214,140,0)");x.fillStyle=g;x.fillRect(0,0,W,photoH);
 // garland
 x.strokeStyle="#1f6b45";x.lineWidth=18;x.beginPath();for(let i=0;i<=40;i++){const px=i/40*W,py=30+Math.abs(Math.sin(i/40*Math.PI*6))*40;i?x.lineTo(px,py):x.moveTo(px,py)}x.stroke();
 for(let i=0;i<60;i++){const px=i/60*W,py=30+Math.abs(Math.sin(i/60*Math.PI*6))*40;x.fillStyle=["#ff4b5c","#ffd45e","#5ed1ff","#7dff9a"][i%4];x.beginPath();x.arc(px,py+10,7,0,7);x.fill()}
 // title
 x.textAlign="center";x.textBaseline="middle";const tg=x.createLinearGradient(0,90,0,170);tg.addColorStop(0,"#fff7d0");tg.addColorStop(.6,"#f3c95a");tg.addColorStop(1,"#d98a20");
 x.font="700 84px Fredoka, Nunito, sans-serif";x.lineWidth=10;x.strokeStyle="#3d0d24";x.strokeText("Merry Christmas! 🎄",W/2,130);x.fillStyle=tg;x.fillText("Merry Christmas! 🎄",W/2,130);
 x.font="600 30px Nunito, sans-serif";x.fillStyle="#ffe6a0";x.fillText(`Our Christmas Party · ${new Date().toLocaleDateString("en-AU",{day:"numeric",month:"long",year:"numeric"})} · ${n} friends`,W/2,190);
 // floor
 g=x.createLinearGradient(0,photoH-120,0,photoH);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(1,"rgba(0,0,0,.35)");x.fillStyle=g;x.fillRect(0,photoH-120,W,120);
 // people, back row first
 const imgs=await Promise.all(ids.map(u=>{const l=S.players[u].look;let src="";if(l.av)src="avatars/"+l.av+".webp?v=2";else if(has3d)try{src=A.thumb(l,true)}catch(e){}return loadImg(src)}));
 const order=ids.map((u,i)=>i),labels=[];
 for(const sx of[90,W-90]){for(let k=0;k<4;k++){x.fillStyle=k%2?"#17603a":"#0f4a2e";const ty=photoH-120-k*95,tw=150-k*30;x.beginPath();x.moveTo(sx,ty-120);x.lineTo(sx-tw,ty);x.lineTo(sx+tw,ty);x.fill()}x.fillStyle="#ffd45e";x.font="60px serif";x.fillText("⭐",sx,photoH-520);for(let k=0;k<14;k++){x.fillStyle=["#ff4b5c","#ffd45e","#5ed1ff","#ff8de0"][k%4];x.beginPath();x.arc(sx+(Math.sin(k*2.3)*(30+k*7)),photoH-470+k*28,6,0,7);x.fill()}}
 for(let r=rows-1;r>=0;r--){const inRow=order.slice(r*perRow,(r+1)*perRow),sc=1-r*.12,fh=figH*sc,base=photoH-70-r*rowGap,span=Math.min(W-160,inRow.length*fh*.42+60),step=inRow.length>1?span/(inRow.length-1):0;
  inRow.forEach((k,j)=>{const im=imgs[k];const cx=W/2-span/2+j*step+(r%2?step*.25:0)*(inRow.length>1?1:0)+(inRow.length===1?span/2:0);if(im){const ih=fh*(S.players[ids[k]].look.av?1:1.1),iw=ih*im.width/im.height;
    x.save();x.fillStyle="rgba(0,0,0,.3)";x.beginPath();x.ellipse(cx,base,iw*.35,14*sc,0,0,7);x.fill();x.restore();x.drawImage(im,cx-iw/2,base-ih,iw,ih)}
   labels.push([pname(ids[k]),cx,base,sc])})}
 for(const[nm,cx,base,sc]of labels){x.font=`700 ${Math.round(22*sc)}px Nunito, sans-serif`;const tw=x.measureText(nm).width+24;x.fillStyle="rgba(255,250,240,.92)";x.beginPath();x.roundRect(cx-tw/2,base+6,tw,30*sc,15*sc);x.fill();x.fillStyle="#5a1424";x.fillText(nm,cx,base+6+15*sc)}
 // signature wall
 let y0=photoH+40;x.font="700 44px Fredoka, Nunito, sans-serif";x.fillStyle="#ffe6a0";x.fillText("✍️ Signatures & Golden Egg Blessings",W/2,y0+10);y0+=60;
 const sigs=await Promise.all(ids.map(u=>loadImg(S.signs[u]?.sig)));const heads=await Promise.all(ids.map(u=>loadImg(avatarImg(u))));
 const gx=(W-cols*cardW-(cols-1)*20)/2;
 ids.forEach((u,i)=>{const cx=gx+(i%cols)*(cardW+20),cy=y0+Math.floor(i/cols)*(cardH+20);x.fillStyle="#fffaf0";x.beginPath();x.roundRect(cx,cy,cardW,cardH,22);x.fill();x.strokeStyle="#f3c95a";x.lineWidth=4;x.stroke();
  const hd=heads[i];if(hd){x.save();x.beginPath();x.arc(cx+46,cy+46,30,0,7);x.clip();x.drawImage(hd,cx+16,cy+16,60,60);x.restore()}
  x.textAlign="left";x.font="700 26px Nunito, sans-serif";x.fillStyle="#5a1424";x.fillText(pname(u),cx+88,cy+46);
  const sg=sigs[i];if(sg){const sh=86,sw=Math.min(cardW-40,sh*sg.width/sg.height);x.drawImage(sg,cx+cardW/2-sw/2,cy+78,sw,sh)}else{x.font="italic 20px Nunito, sans-serif";x.fillStyle="#b09080";x.fillText("(no signature)",cx+24,cy+120)}
  const bl=S.eggs[u]?"“"+BLESS[S.eggs[u].b]+"”":"";x.font="italic 19px Nunito, sans-serif";x.fillStyle="#7a3a2a";let line="",ly=cy+190;for(const w of bl.split(" ")){if(x.measureText(line+w).width>cardW-40){x.fillText(line,cx+20,ly);line="";ly+=24}line+=w+" "}if(line)x.fillText(line,cx+20,ly);x.textAlign="center"});
 x.font="600 24px Nunito, sans-serif";x.fillStyle="rgba(255,230,160,.8)";x.fillText("Christmas Party Town 🎁",W/2,H-50);
 const url=c.toDataURL("image/jpeg",.9);$("photoImg").src=url;$("photoImg").hidden=false;$("photoBusy").hidden=true;const a=$("photoDl");a.href=url;a.download="christmas-party-group-photo.jpg";a.hidden=false}
$("photoBtn").onclick=groupPhoto;$("photoX").onclick=()=>$("photoM").classList.remove("on");

// ---------- party screen: share your camera ----------
let scrState={by:"",on:0,ts:0},scrLast={by:"",at:0,img:""},myCam=null,camTimer=null,camFacing="user";const camCv=document.createElement("canvas");camCv.width=320;camCv.height=180;
function scrNet(t,d){const k=t.split("/")[1];if(!d||typeof d!=="object")return;
 if(k==="s"){const ts=num(d.ts);if(ts<=scrState.ts)return;scrState={by:str(d.by,40),on:d.on?1:0,ts};if(scrState.on&&scrState.by!==S.uid&&myCam)stopCam(true);if(scrState.on&&scrState.by!==S.uid&&Date.now()-ts<10000)toast(`📺 ${pname(scrState.by)} is live on the Party Screen!`,3500,openScreen);renderScr();return}
 if(k==="f"){if(str(d.by,40)===S.uid)return;const img=str(d.img,90000);if(!img.startsWith("data:image/jpeg;base64,"))return;const by=str(d.by,40);if(scrState.on&&by!==scrState.by)return;const was=scrIsLive();scrLast={by,at:Date.now(),img};if(!was)renderScr();A.setScreen&&has3d&&A.setScreen(img,pname(by));if($("scrM").classList.contains("on")&&by!==S.uid){$("scrBig").src=img;$("scrBig").hidden=false}}}
function scrIsLive(){return scrState.on&&Date.now()-scrLast.at<6000}
async function startCam(){if(!me())return;if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){toast("This browser can't share a camera. Try Safari or Chrome.",3500);return}
 try{myCam=await navigator.mediaDevices.getUserMedia({video:{facingMode:camFacing,width:{ideal:640},height:{ideal:360}},audio:false})}catch(e){toast("Camera not allowed. Check your browser's camera permission.",4000);myCam=null;return}
 const v=$("scrMe");v.srcObject=myCam;v.hidden=false;$("scrBig").hidden=true;try{await v.play()}catch(e){}
 scrState={by:S.uid,on:1,ts:Date.now()};pub("scr/s",scrState,true);sysMsg("lobby",`${me().name} is live on the 📺 Party Screen`);
 clearInterval(camTimer);camTimer=setInterval(sendFrame,320);renderScr()}
function sendFrame(){const v=$("scrMe");if(!myCam||!v.videoWidth)return;const g=camCv.getContext("2d");const r=Math.max(320/v.videoWidth,180/v.videoHeight),w=v.videoWidth*r,h=v.videoHeight*r;
 g.save();if(camFacing==="user"){g.translate(320,0);g.scale(-1,1)}g.drawImage(v,(320-w)/2,(180-h)/2,w,h);g.restore();const img=camCv.toDataURL("image/jpeg",.55);
 pub("scr/f",{by:S.uid,ts:Date.now(),img},false);scrLast={by:S.uid,at:Date.now(),img};if(has3d)A.setScreen(img,pname(S.uid)+" (you)")}
function stopCam(silent){clearInterval(camTimer);camTimer=null;if(myCam){for(const t of myCam.getTracks())t.stop();myCam=null}$("scrMe").hidden=true;$("scrMe").srcObject=null;
 if(!silent&&scrState.by===S.uid){scrState={by:S.uid,on:0,ts:Date.now()};pub("scr/s",scrState,true);if(has3d)A.setScreen(null)}renderScr()}
function openScreen(){renderScr();if(scrIsLive()&&scrLast.by!==S.uid){$("scrBig").src=scrLast.img;$("scrBig").hidden=false}$("scrM").classList.add("on")}
function renderScr(){const mine=!!myCam,live=scrIsLive();$("scrS").textContent=mine?"You're live! Everyone can see your camera.":live?`${pname(scrState.by)} is sharing their camera right now.`:"Nobody is on the screen. Share your camera with the whole party!";
 $("scrGo").hidden=mine;$("scrGo").textContent=live&&!mine?"Take over the screen":"Share my camera";$("scrStop").hidden=!mine;$("scrFlip").hidden=!mine;if(!mine&&!live)$("scrBig").hidden=true}
$("scrGo").onclick=startCam;$("scrStop").onclick=()=>stopCam(false);$("scrX").onclick=()=>$("scrM").classList.remove("on");
$("scrFlip").onclick=async()=>{camFacing=camFacing==="user"?"environment":"user";$("scrMe").style.transform=camFacing==="user"?"scaleX(-1)":"none";if(myCam){for(const t of myCam.getTracks())t.stop();try{myCam=await navigator.mediaDevices.getUserMedia({video:{facingMode:camFacing,width:{ideal:640},height:{ideal:360}},audio:false});$("scrMe").srcObject=myCam;await $("scrMe").play()}catch(e){stopCam(false)}}};
setInterval(()=>{if(!scrIsLive()&&scrLast.at&&Date.now()-scrLast.at>6000&&!myCam){scrLast.at=0;if(has3d)A.setScreen(null);$("scrBig").hidden=true;if($("scrM").classList.contains("on"))renderScr()}},1000);
addEventListener("pagehide",()=>{if(myCam)stopCam(false)});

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

// ---------- full-screen gift announcements (skipped while Party Games are running) ----------
const galaQ=[];let galaOn=false,galaT=0;const galaSeen=new Set();
const GMOVES={drive:['translateX(-105vw)','translateX(5vw)','translateX(0)','translateX(0)','translateX(105vw)'],sail:['translateX(-90vw)','rotate(-3deg)','translateY(-3%) rotate(2deg)','rotate(-2deg)','translateX(100vw)'],fly:['translate(-95vw,40vh)','translate(-8vw,5vh)','scale(1.07)','translate(6vw,-3vh)','translate(100vw,-52vh)'],rise:['translateY(85vh) scale(.35)','scale(.9)','scale(1)','scale(1.06)','scale(.85)'],crown:['translateY(-90vh)','scale(1.1)','scale(.95)','scale(1.06)','scale(1)'],snow:['scale(.1) rotate(-30deg)','rotate(12deg)','rotate(-9deg)','rotate(5deg)','rotate(0)'],simple:['scale(.2)','scale(1.12)','scale(1)','scale(1.04)','scale(.9)']};
function announceGift(g){if(!g||galaSeen.has(g.id))return;galaSeen.add(g.id);if(!me()||$("screen").style.display!=="none")return;
 if(cfPhase()==="fight"){return}galaQ.push(g);galaNext()}
function galaNext(){if(galaOn||!galaQ.length)return;if(cfPhase()==="fight"){galaQ.length=0;return}const g=galaQ.shift(),G=GIFTS[g.item],big=G[3]!=="simple",ms=big?4200:2800;galaOn=true;clearTimeout(galaT);galaT=setTimeout(galaDone,ms);
 const el=$("gala");$("galaT").textContent="✦ "+G[1]+" ✦";$("galaL").textContent=`${pname(g.from)} → ${pname(g.to)}`;$("galaC").textContent="🪙 "+G[2].toLocaleString("en");const h=$("galaH");h.src=giftSrc(g.item);el.hidden=false;el.classList.toggle("big",big);
 try{h.animate(GMOVES[G[3]].map((transform,i)=>({transform,opacity:i===0||i===4?0:1,offset:[0,.22,.5,.8,1][i]})),{duration:ms,easing:"ease-in-out",fill:"both"})}catch(e){}
 const n=big?60:26;for(let k=0;k<n;k++){const st=document.createElement("i");st.textContent=G[3]==="snow"||G[3]==="rise"?"❄":"✦";st.style.left=Math.random()*100+"%";st.style.fontSize=10+Math.random()*20+"px";el.appendChild(st);try{st.animate([{transform:"translateY(0)"},{transform:"translateY(115vh) rotate(260deg)"}],{duration:1800+Math.random()*2000,delay:Math.random()*1400})}catch(e){}}
 try{sfx("win")}catch(e){}}
function galaDone(){clearTimeout(galaT);const el=$("gala");el.hidden=true;$("galaH").getAnimations&&$("galaH").getAnimations().forEach(a=>a.cancel());el.querySelectorAll("i").forEach(i=>i.remove());galaOn=false;setTimeout(galaNext,300)}
$("gala").onclick=galaDone;

(async()=>{try{const u=new URL(location.href),c=u.searchParams.get("host");if(!c)return;const d=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(c));const hx=[...new Uint8Array(d)].map(b=>b.toString(16).padStart(2,"0")).join("");if(hx===HOST_H){localStorage.setItem("xmhost2","1");toast("🎅 Host mode on: you can start the Party Games",4000)}u.searchParams.delete("host");history.replaceState(null,"",u)}catch(e){}})();
setInterval(()=>{walUI();$("drawBtn").hidden=!isHost()||drawWon.size>0},1500);
})();
