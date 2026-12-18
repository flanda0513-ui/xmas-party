// 2D party hall (Canvas 2D, no engine needed). Same API as the old 3D world (window.W3).
(function(){
const ROLES=[
 {id:"santa",name:"Santa"},{id:"teacher",name:"Teacher"},{id:"doctor",name:"Doctor"},{id:"nurse",name:"Nurse"},
 {id:"manager",name:"Manager"},{id:"chef",name:"Chef"},{id:"engineer",name:"Engineer"},{id:"elf",name:"Elf"}];
const ROLE_E={santa:"🎅",teacher:"📚",doctor:"🩺",nurse:"💉",manager:"💼",chef:"👨‍🍳",engineer:"🛠️",elf:"🧝",waiter:"🛎️"};
const SKIN=["#ffe0c8","#f6c9a2","#dba477","#a8714b"];
const HAIRC=["#3a2a22","#7a4a2a","#d0954a","#f0d890","#b8b8c0","#c0583a"];
const HAIRS=[{id:0,name:"Short"},{id:1,name:"Long"},{id:2,name:"Bun"},{id:3,name:"Ponytail"},{id:4,name:"Curly"}];
const PX=16,WW=640,WH=416;
const TABLES=[
 {id:"t1",name:"Reindeer Table",x:5*PX,y:11*PX},{id:"t2",name:"Snowman Table",x:17*PX,y:11*PX},{id:"t3",name:"Jingle Bell Table",x:29*PX,y:11*PX},
 {id:"t4",name:"Gingerbread Table",x:5*PX,y:19*PX},{id:"t5",name:"Star Table",x:17*PX,y:19*PX},{id:"t6",name:"Stocking Table",x:29*PX,y:19*PX}];
TABLES.forEach(t=>{t.w=6*PX;t.h=2*PX;t.cx=t.x+t.w/2;t.cy=t.y+t.h/2});
const SOLID=[{x:0,y:0,w:WW,h:4.6*PX}];
TABLES.forEach(t=>SOLID.push({x:t.x-4,y:t.y-6,w:t.w+8,h:t.h+12}));
SOLID.push({x:2*PX,y:12.4*PX,w:1.4*PX,h:3*PX},{x:1.8*PX,y:17.2*PX,w:1.4*PX,h:1.4*PX},{x:23.4*PX,y:5.5*PX,w:1.8*PX,h:1.6*PX},{x:17.6*PX,y:3*PX,w:4.8*PX,h:4.6*PX},{x:33*PX,y:3*PX,w:6*PX,h:3.2*PX},{x:0,y:0,w:10,h:WH},{x:WW-10,y:0,w:10,h:WH},{x:0,y:WH-8,w:WW,h:8});
const AVR={"M01":0.297,"M02":0.304,"M03":0.311,"M04":0.332,"M05":0.308,"M06":0.31,"M07":0.324,"M08":0.311,"M09":0.317,"M10":0.289,"F01":0.447,"F02":0.257,"F03":0.406,"F04":0.26,"F05":0.443,"F06":0.335,"F07":0.264,"F08":0.293,"F09":0.274,"F10":0.443,"F11":0.263,"F12":0.412,"F13":0.256,"F14":0.562,"F15":0.335,"F16":0.279,"F17":0.321,"F18":0.422,"F19":0.425,"F20":0.436};
const AVATARS=Object.keys(AVR);
const CHAIRS=[];TABLES.forEach(t=>{for(const side of[-1,1])for(let i=0;i<3;i++)CHAIRS.push({x:t.cx+(-2+i*2)*PX,y:t.cy+side*1.75*PX,yaw:side<0?0:Math.PI,side})});
const FOOD_MAX={cake:8,cupcake:3,cookie:6,roast:4,juice:4,wine:6};
const ARENA={x0:208,y0:544,w:224,h:288,n:2};const SW=136,ZGAP=30;

// ---------- projection ----------
const S=40,K=.6,WALL=7*S,AVH=3.8*S;           // bg px per unit, depth squash, wall height, avatar height
const HALL_W=40*S,HALL_H=WALL+23*S*K+S;
const hallP=(x,y)=>[x/PX*S,WALL+(y/PX-3)*S*K];
let arenaInfo=null; // {u0,w,h}
const arenaP=(x,y)=>[(x/PX-arenaInfo.u0)*S,arenaInfo.wall+(y/PX-ARENA.y0/PX)*S*K];

// ---------- helpers ----------
const mk=(w,h)=>{const c=document.createElement("canvas");c.width=Math.ceil(w);c.height=Math.ceil(h);return c};
function shade(hex,k){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(k<0?v*(1+k):v+(255-v)*k)));return`rgb(${f(r)},${f(g)},${f(b)})`}
function rr(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
const imgs={};function img(src){if(imgs[src])return imgs[src];const i=new Image();i.src=src;imgs[src]=i;return i}
const ok=i=>i&&i.complete&&i.naturalWidth>0;
function hash(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)}
function avOf(look,uid){if(look&&look.av&&AVR[look.av])return look.av;if(look&&look.role==="waiter")return"M03";return AVATARS[hash((look&&JSON.stringify(look))||uid||"x")%AVATARS.length]}
const avImg=id=>img("avatars/"+id+".webp?v=2");
const glowC={};function glow(g,x,y,r,col,a){if(!(a>0)||!(r>0))return;let c=glowC[col];if(!c){c=document.createElement("canvas");c.width=c.height=64;const q=c.getContext("2d"),gr=q.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,col.replace("A",1));gr.addColorStop(1,col.replace("A",0));q.fillStyle=gr;q.fillRect(0,0,64,64);glowC[col]=c}const o=g.globalAlpha;g.globalAlpha=o*Math.min(1,a);g.drawImage(c,x-r,y-r,r*2,r*2);g.globalAlpha=o}
// perf: phones render at lower resolution and use pre-scaled sprites
const LOW=matchMedia("(pointer:coarse)").matches;let dprCap=LOW?1.5:2,ema=0,slowN=0;
const scC=new Map();function scaled(im,sx,sy,sw,sh,dw,dh){const s=view.z*DPR;const ph=Math.max(12,Math.round(dh*s/12)*12);if(ph>=sh*.85)return null;const key=im.src+"|"+sx+","+sy+"|"+ph;let c=scC.get(key);if(!c){if(scC.size>500)scC.clear();const pw=Math.max(1,Math.round(ph*sw/sh));c=mk(pw,ph);const q=c.getContext("2d");q.imageSmoothingQuality="high";q.drawImage(im,sx,sy,sw,sh,0,0,pw,ph);scC.set(key,c)}return c}

// ---------- cake drawing ----------
const CAKEF=[["#ffd6de","#ffffff","#e8505a"],["#7a4a2a","#fff4e0","#e8505a"],["#fff4e0","#ffd6de","#3fa860"],["#ffe9a8","#ffffff","#e8505a"]];
function cakeCanvas(v,sz){const c=mk(sz,sz),g=c.getContext("2d"),f=CAKEF[v%4],w=sz,cx=w/2;
 // plate
 g.fillStyle="#e7b84a";g.beginPath();g.ellipse(cx,w*.9,w*.46,w*.08,0,0,7);g.fill();g.fillStyle="#fff7e0";g.beginPath();g.ellipse(cx,w*.88,w*.42,w*.065,0,0,7);g.fill();
 const tier=(y,tw,th,col,ic)=>{const gr=g.createLinearGradient(cx-tw/2,0,cx+tw/2,0);gr.addColorStop(0,shade(col,-.12));gr.addColorStop(.45,shade(col,.18));gr.addColorStop(1,shade(col,-.18));g.fillStyle=gr;g.fillRect(cx-tw/2,y-th,tw,th);
  g.beginPath();g.ellipse(cx,y,tw/2,tw*.12,0,0,Math.PI);g.fill();g.fillStyle=ic;g.beginPath();g.ellipse(cx,y-th,tw/2,tw*.12,0,0,7);g.fill();
  // drips
  for(let k=0;k<7;k++){const dx=cx-tw/2+tw*(k+.5)/7;g.beginPath();g.ellipse(dx,y-th+tw*.1,tw*.05,tw*.07+(k%3)*tw*.02,0,0,7);g.fill()}};
 tier(w*.86,w*.74,w*.26,f[0],f[1]);tier(w*.56,w*.5,w*.2,f[0],f[1]);
 for(let k=0;k<5;k++){const a=k/5*Math.PI*2;g.fillStyle=f[2];g.beginPath();g.arc(cx+Math.cos(a)*w*.16,w*.36+Math.sin(a)*w*.04,w*.035,0,7);g.fill()}
 g.fillStyle="#d81e32";g.beginPath();g.arc(cx,w*.31,w*.05,0,7);g.fill();g.fillStyle="rgba(255,255,255,.7)";g.beginPath();g.arc(cx-w*.015,w*.295,w*.015,0,7);g.fill();
 g.fillStyle="#3fa860";g.beginPath();g.ellipse(cx+w*.05,w*.29,w*.035,w*.015,-.5,0,7);g.fill();return c}
const CAKES=[0,1,2,3].map(v=>cakeCanvas(v,96));

// ---------- static scenery canvases ----------
let hallBg=null;
function buildHall(){const c=mk(HALL_W,HALL_H),g=c.getContext("2d");
 // floor (herringbone) drawn flat then squashed
 const fl=mk(HALL_W,23*S+S/K),f=fl.getContext("2d");f.fillStyle="#6b4227";f.fillRect(0,0,fl.width,fl.height);
 const bw=S*.9,bh=S*.3;for(let y=-bw;y<fl.height+bw;y+=bh*2)for(let x=-bw;x<fl.width+bw;x+=bw){const alt=((x/bw)|0)%2;f.save();f.translate(x,y);f.rotate(alt?Math.PI/4:-Math.PI/4);const tone=88+((x*7+y*13)%28);f.fillStyle=`rgb(${tone+40},${tone-6},${tone-44})`;f.fillRect(0,0,bw*.98,bh*.94);f.restore()}
 const sh=f.createLinearGradient(0,0,0,fl.height);sh.addColorStop(0,"rgba(30,10,5,.45)");sh.addColorStop(.3,"rgba(0,0,0,0)");sh.addColorStop(1,"rgba(30,10,5,.25)");f.fillStyle=sh;f.fillRect(0,0,fl.width,fl.height);
 // rug
 const rx=13*S,ry=(8.45-3)*S,rw=14*S,rh=15.5*S;f.fillStyle="#7d1424";f.fillRect(rx,ry,rw,rh);f.strokeStyle="#e0b04a";f.lineWidth=S*.35;f.strokeRect(rx+S*.5,ry+S*.5,rw-S,rh-S);f.lineWidth=S*.1;f.strokeRect(rx+S*1.1,ry+S*1.1,rw-S*2.2,rh-S*2.2);
 f.fillStyle="rgba(224,176,74,.9)";for(let k=0;k<26;k++){const t=k/26;for(const[px,py]of[[rx+S*.8+t*(rw-S*1.6),ry+S*.8],[rx+S*.8+t*(rw-S*1.6),ry+rh-S*.8]]){f.beginPath();f.arc(px,py,S*.09,0,7);f.fill()}}
 f.strokeStyle="rgba(224,176,74,.55)";f.lineWidth=S*.08;for(let k=0;k<4;k++){f.beginPath();f.ellipse(rx+rw/2,ry+rh/2,S*(1.5+k*.9),S*(2+k*1.1),0,0,7);f.stroke()}
 const vg=f.createRadialGradient(rx+rw/2,ry+rh/2,S,rx+rw/2,ry+rh/2,rw*.75);vg.addColorStop(0,"rgba(255,200,150,.12)");vg.addColorStop(1,"rgba(0,0,0,.18)");f.fillStyle=vg;f.fillRect(rx,ry,rw,rh);
 g.drawImage(fl,0,WALL,HALL_W,fl.height*K);
 // back wall painting
 const wi=img("assets/hallwall.jpg?v=1");const tw=WALL*1672/898;for(let x=0;x<HALL_W;x+=tw)g.drawImage(wi,x,0,tw,WALL);
 g.fillStyle="#d9b050";g.fillRect(0,WALL-6,HALL_W,6);const ws=g.createLinearGradient(0,WALL,0,WALL+S*.8);ws.addColorStop(0,"rgba(0,0,0,.35)");ws.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=ws;g.fillRect(0,WALL,HALL_W,S*.8);
 // side vignettes (side walls)
 for(const s of[0,1]){const gr=g.createLinearGradient(s?HALL_W:0,0,s?HALL_W-S*2:S*2,0);gr.addColorStop(0,"rgba(20,8,10,.6)");gr.addColorStop(1,"rgba(20,8,10,0)");g.fillStyle=gr;g.fillRect(s?HALL_W-S*2:0,0,S*2,HALL_H)}
 hallBg=c}

// table sprite (static parts)
function tableCanvas(t){const w=6*S+S*.4,top=2*S*K,hgt=1.15*S,c=mk(w,top+hgt+S*.4),g=c.getContext("2d"),x0=S*.2;
 g.fillStyle="rgba(0,0,0,.28)";g.beginPath();g.ellipse(w/2,top+hgt+S*.08,w*.52,S*.28,0,0,7);g.fill();
 // skirt
 const sk=g.createLinearGradient(0,top,0,top+hgt);sk.addColorStop(0,"#fffaf0");sk.addColorStop(1,"#e9dcc4");g.fillStyle=sk;g.fillRect(x0,top,6*S,hgt);
 for(let k=0;k<6*S;k+=S*.32){const fg=g.createLinearGradient(x0+k,0,x0+k+S*.32,0);fg.addColorStop(0,"rgba(120,90,50,.12)");fg.addColorStop(.5,"rgba(255,255,255,.12)");fg.addColorStop(1,"rgba(120,90,50,.12)");g.fillStyle=fg;g.fillRect(x0+k,top,S*.32,hgt)}
 // runner hanging down front
 g.fillStyle="#7d1424";g.fillRect(x0+3*S-S*.45,top,S*.9,hgt*.55);g.fillStyle="#e0b04a";g.fillRect(x0+3*S-S*.45,top+hgt*.55-3,S*.9,3);
 g.beginPath();g.moveTo(x0+3*S-S*.45,top+hgt*.55);g.lineTo(x0+3*S,top+hgt*.75);g.lineTo(x0+3*S+S*.45,top+hgt*.55);g.fill();
 // top
 const tp=g.createLinearGradient(0,0,0,top);tp.addColorStop(0,"#f3ead8");tp.addColorStop(1,"#fffdf6");g.fillStyle=tp;rr(g,x0-3,0,6*S+6,top+4,6);g.fill();
 g.fillStyle="#7d1424";g.fillRect(x0+3*S-S*.45,0,S*.9,top+2);g.fillStyle="#e0b04a";g.fillRect(x0+3*S-S*.45,0,2,top+2);g.fillRect(x0+3*S+S*.45-2,0,2,top+2);
 g.strokeStyle="rgba(150,120,80,.35)";g.lineWidth=1.5;rr(g,x0-3,0,6*S+6,top+4,6);g.stroke();
 // plates
 for(const side of[0,1])for(let i=0;i<3;i++){const px=x0+(1+i*2)*S,py=side?top*.78:top*.22;g.fillStyle="#ffffff";g.beginPath();g.ellipse(px,py,S*.34,S*.34*K,0,0,7);g.fill();g.strokeStyle="#e0b04a";g.lineWidth=1.2;g.stroke()}
 return{c,w,top,hgt}}

function chairCanvas(){const w=S*.95,h=S*1.75,c=mk(w,h),g=c.getContext("2d"),gold="#d9a83c";
 g.fillStyle="rgba(0,0,0,.22)";g.beginPath();g.ellipse(w/2,h-5,w*.45,6,0,0,7);g.fill();
 g.strokeStyle=gold;g.lineWidth=4;g.lineCap="round";
 for(const x of[w*.18,w*.82]){g.beginPath();g.moveTo(x,h*.08);g.lineTo(x,h-6);g.stroke()}
 g.lineWidth=2.5;for(const y of[h*.1,h*.3,h*.82]){g.beginPath();g.moveTo(w*.18,y);g.lineTo(w*.82,y);g.stroke()}
 for(let k=1;k<4;k++){const x=w*.18+(w*.64)*k/4;g.beginPath();g.moveTo(x,h*.1);g.lineTo(x,h*.3);g.stroke()}
 const cu=g.createLinearGradient(0,h*.5,0,h*.62);cu.addColorStop(0,"#c0394f");cu.addColorStop(1,"#7d1424");g.fillStyle=cu;rr(g,w*.08,h*.52,w*.84,h*.1,6);g.fill();
 return c}
// near-side chair seen from behind: padded backrest faces the viewer, seat tucked behind it
function chairBackCanvas(){const w=S*.95,h=S*1.75,c=mk(w,h),g=c.getContext("2d"),gold="#d9a83c";
 g.fillStyle="rgba(0,0,0,.22)";g.beginPath();g.ellipse(w/2,h-5,w*.45,6,0,0,7);g.fill();
 g.strokeStyle="#b88a2c";g.lineWidth=3;g.lineCap="round";for(const x of[w*.26,w*.74]){g.beginPath();g.moveTo(x,h*.5);g.lineTo(x,h*.88);g.stroke()}
 const cu=g.createLinearGradient(0,h*.4,0,h*.5);cu.addColorStop(0,"#c0394f");cu.addColorStop(1,"#7d1424");g.fillStyle=cu;rr(g,w*.1,h*.4,w*.8,h*.1,6);g.fill();
 g.strokeStyle=gold;g.lineWidth=4;for(const x of[w*.14,w*.86]){g.beginPath();g.moveTo(x,h*.05);g.lineTo(x,h-6);g.stroke()}
 const bk=g.createLinearGradient(0,h*.08,0,h*.5);bk.addColorStop(0,"#b02a40");bk.addColorStop(1,"#6e1020");g.fillStyle=bk;rr(g,w*.17,h*.08,w*.66,h*.42,8);g.fill();
 g.strokeStyle=gold;g.lineWidth=2.5;rr(g,w*.17,h*.08,w*.66,h*.42,8);g.stroke();
 g.fillStyle="rgba(255,220,150,.55)";for(const[x,y]of[[.35,.2],[.65,.2],[.5,.3],[.35,.4],[.65,.4]]){g.beginPath();g.arc(w*x,h*y,2,0,7);g.fill()}
 g.lineWidth=2.5;g.beginPath();g.moveTo(w*.14,h*.82);g.lineTo(w*.86,h*.82);g.stroke();
 return c}
let CHAIR=null,CHAIRB=null;

function treeCanvas(){const w=7*S,h=7.4*S,c=mk(w,h),g=c.getContext("2d"),cx=w/2,lights=[];
 g.fillStyle="rgba(0,0,0,.3)";g.beginPath();g.ellipse(cx,h-12,w*.38,S*.4,0,0,7);g.fill();
 g.fillStyle="#6b3a1e";g.fillRect(cx-S*.3,h-S*1.3,S*.6,S*.9);g.fillStyle="#b02a36";rr(g,cx-S*.75,h-S*.85,S*1.5,S*.75,6);g.fill();g.fillStyle="#e0b04a";g.fillRect(cx-S*.75,h-S*.6,S*1.5,4);
 const tiers=[[h-S*1.1,w*.46,S*2.2],[h-S*2.6,w*.38,S*2.1],[h-S*4.0,w*.3,S*1.9],[h-S*5.3,w*.21,S*1.7]];
 for(const[by,hw,th]of tiers){const gr=g.createLinearGradient(cx-hw,0,cx+hw,0);gr.addColorStop(0,"#0b3a22");gr.addColorStop(.45,"#1f6b3e");gr.addColorStop(1,"#0a321e");g.fillStyle=gr;
  g.beginPath();g.moveTo(cx,by-th-S*.5);for(let k=0;k<=10;k++){const t=k/10,x=cx-hw+t*hw*2;g.lineTo(x,by-(k%2?0:S*.18))}g.closePath();g.fill();
  g.fillStyle="rgba(255,255,255,.88)";for(let k=0;k<=5;k++){const t=k/5,x=cx-hw*.95+t*hw*1.9;g.beginPath();g.ellipse(x,by-S*.12,S*.22,S*.08,0,0,7);g.fill()}
  g.strokeStyle="#e9c15a";g.lineWidth=3;g.beginPath();g.moveTo(cx-hw*.8,by-th*.55);g.quadraticCurveTo(cx,by-th*.3,cx+hw*.8,by-th*.62);g.stroke();
  for(let k=0;k<5;k++){const t=(k+.5)/5,x=cx-hw*.8+t*hw*1.6,y=by-th*(.2+((k*37)%5)/12);g.fillStyle=["#d8283a","#e9c15a","#d8283a","#c0c8d8","#e9c15a"][k];g.beginPath();g.arc(x,y,S*.14,0,7);g.fill();g.fillStyle="rgba(255,255,255,.6)";g.beginPath();g.arc(x-3,y-3,S*.04,0,7);g.fill()}
  for(let k=0;k<9;k++){const t=(k+.5)/9;lights.push({x:cx-hw*.85+t*hw*1.7,y:by-th*(.1+.75*((k*53)%9)/9)*(1-Math.abs(t-.5)),i:lights.length})}}
 // gifts at base
 const gift=(x,y,gw,gh,col)=>{g.fillStyle=col;g.fillRect(x,y-gh,gw,gh);g.fillStyle="#fff3c4";g.fillRect(x+gw/2-3,y-gh,6,gh);g.fillRect(x,y-gh*.55,gw,5);g.beginPath();g.ellipse(x+gw/2-7,y-gh-4,8,5,-.4,0,7);g.ellipse(x+gw/2+7,y-gh-4,8,5,.4,0,7);g.fill()};
 gift(cx-w*.42,h-8,S*1.1,S*.9,"#3b8fd8");gift(cx-w*.26,h-4,S*.9,S*.7,"#3fa860");gift(cx+w*.18,h-6,S*1.2,S*.8,"#e8505a");gift(cx+w*.32,h-2,S*.8,S*.6,"#d9a514");
 return{c,w,h,lights,star:[cx,h-S*7.1]}}
let TREE=null;

function gramoCanvas(){const w=S*2.4,h=S*3.6,c=mk(w,h),g=c.getContext("2d");
 g.fillStyle="rgba(0,0,0,.28)";g.beginPath();g.ellipse(w*.5,h-6,w*.42,8,0,0,7);g.fill();
 const bx=g.createLinearGradient(0,h*.6,0,h);bx.addColorStop(0,"#9a5a32");bx.addColorStop(1,"#5e3218");g.fillStyle=bx;rr(g,w*.12,h*.62,w*.76,h*.34,6);g.fill();g.fillStyle="#e0b04a";g.fillRect(w*.12,h*.66,w*.76,3);
 g.fillStyle="#222";g.beginPath();g.ellipse(w*.5,h*.62,w*.3,S*.12,0,0,7);g.fill();
 g.strokeStyle="#c9a04a";g.lineWidth=5;g.beginPath();g.moveTo(w*.55,h*.6);g.quadraticCurveTo(w*.62,h*.3,w*.5,h*.22);g.stroke();
 const hg=g.createLinearGradient(w*.1,0,w*.95,0);hg.addColorStop(0,"#8a6418");hg.addColorStop(.5,"#ffe08a");hg.addColorStop(1,"#a8781e");g.fillStyle=hg;
 g.beginPath();g.moveTo(w*.48,h*.26);g.quadraticCurveTo(w*.3,h*.15,w*.08,h*.06);g.quadraticCurveTo(w*.25,h*.0,w*.5,h*.04);g.quadraticCurveTo(w*.85,h*.02,w*.96,h*.12);g.quadraticCurveTo(w*.7,h*.16,w*.56,h*.26);g.closePath();g.fill();
 g.fillStyle="rgba(60,30,0,.45)";g.beginPath();g.ellipse(w*.52,h*.06,w*.4,h*.04,-.05,0,7);g.fill();return c}
let GRAMO=null;

function barCanvas(){const w=6.4*S,h=4.2*S,c=mk(w,h),g=c.getContext("2d");
 // back shelves on wall
 g.fillStyle="#5e3218";g.fillRect(S*.2,0,w-S*.4,S*.18);g.fillRect(S*.2,S*1.1,w-S*.4,S*.18);
 for(let i=0;i<14;i++){const x=S*.5+i*(w-S)/14,col=["#7a1f2a","#2f6b45","#c98a3a","#3a2a5a"][i%4];for(const y of[0,S*1.1]){g.fillStyle=col;rr(g,x,y-S*.7,S*.24,S*.7,4);g.fill();g.fillRect(x+S*.08,y-S*.95,S*.08,S*.3);g.fillStyle="rgba(255,255,255,.35)";g.fillRect(x+3,y-S*.6,3,S*.4)}}
 // counter
 const top=h-S*1.6;const cg=g.createLinearGradient(0,top,0,h);cg.addColorStop(0,"#a8693c");cg.addColorStop(1,"#5e3218");g.fillStyle=cg;rr(g,0,top+S*.3,w,S*1.3,8);g.fill();
 g.fillStyle="#efd8ae";rr(g,-S*.1,top,w+S*.2,S*.38,6);g.fill();g.fillStyle="#e0b04a";g.fillRect(0,top+S*.75,w,4);
 for(let k=1;k<6;k++){g.strokeStyle="rgba(0,0,0,.18)";g.lineWidth=2;g.beginPath();g.moveTo(k*w/6,top+S*.4);g.lineTo(k*w/6,h-4);g.stroke()}
 // cups
 for(let i=0;i<5;i++){const x=S*.8+i*S*1.2;if(i%2){g.fillStyle="#2f6b45";rr(g,x-S*.13,top-S*.55,S*.26,S*.55,4);g.fill();g.fillRect(x-S*.05,top-S*.8,S*.1,S*.3)}else{g.fillStyle="#fffaf0";rr(g,x-S*.15,top-S*.3,S*.3,S*.3,4);g.fill();g.strokeStyle="#fffaf0";g.lineWidth=3;g.beginPath();g.arc(x+S*.17,top-S*.15,S*.08,0,7);g.stroke()}}
 return c}
let BAR=null;

function fireCanvas(){const w=4.4*S,h=3.2*S,c=mk(w,h),g=c.getContext("2d");
 g.fillStyle="#b5a49a";rr(g,S*.2,S*.4,w-S*.4,h-S*.4,8);g.fill();
 g.fillStyle="rgba(0,0,0,.12)";for(let y=S*.5;y<h;y+=S*.4)for(let x=S*.3+((y/(S*.4))%2)*S*.3;x<w-S*.3;x+=S*.6)g.fillRect(x,y,S*.56,S*.36);
 g.fillStyle="#7a4a2a";rr(g,0,S*.1,w,S*.4,6);g.fill();g.fillStyle="#2a1a14";rr(g,w*.24,h*.38,w*.52,h*.6,10);g.fill();
 for(let i=0;i<3;i++){const x=w*.2+i*w*.28;g.fillStyle=["#d8283a","#2f7d46","#d8283a"][i];rr(g,x,S*.5,S*.36,S*.7,5);g.fill();g.fillStyle="#fff";g.fillRect(x,S*.5,S*.36,S*.14)}
 return c}
let FIRE=null;

function deskCanvas(){const w=2.2*S,h=2.6*S,c=mk(w,h),g=c.getContext("2d");
 g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(w/2,h-6,w*.48,8,0,0,7);g.fill();
 const sk=g.createLinearGradient(0,h*.5,0,h);sk.addColorStop(0,"#a01e30");sk.addColorStop(1,"#5e0c1a");g.fillStyle=sk;g.fillRect(S*.1,h*.48,w-S*.2,h*.48);g.fillStyle="#e0b04a";g.fillRect(S*.1,h*.5,w-S*.2,4);
 g.fillStyle="#fffaf0";rr(g,0,h*.36,w,h*.15,5);g.fill();
 g.fillStyle="#f5ecd8";g.save();g.translate(w*.5,h*.4);g.rotate(-.06);g.fillRect(-S*.55,-S*.18,S*1.1,S*.32);g.strokeStyle="#7a4a2a";g.lineWidth=2;g.beginPath();g.moveTo(0,-S*.18);g.lineTo(0,S*.14);g.stroke();g.restore();
 g.strokeStyle="#fffaf0";g.lineWidth=3;g.beginPath();g.moveTo(w*.8,h*.42);g.quadraticCurveTo(w*.9,h*.2,w*.98,h*.1);g.stroke();
 // sign
 g.fillStyle="#3a0e1c";rr(g,w*.05,0,w*.9,S*.62,10);g.fill();g.strokeStyle="#e9c15a";g.lineWidth=2;g.stroke();g.fillStyle="#ffe9b0";g.font=`700 ${S*.32}px Fredoka, Nunito, sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillText("✍️ SIGN IN",w/2,S*.32);
 return c}
let DESKC=null;
function eggCanvas(){const w=2*S,h=3.3*S,c=mk(w,h),g=c.getContext("2d");
 g.fillStyle="rgba(0,0,0,.25)";g.beginPath();g.ellipse(w/2,h-6,w*.4,8,0,0,7);g.fill();
 const pd=g.createLinearGradient(0,h*.6,0,h);pd.addColorStop(0,"#b0203a");pd.addColorStop(1,"#5e0c1a");g.fillStyle=pd;rr(g,w*.2,h*.62,w*.6,h*.34,8);g.fill();g.fillStyle="#e0b04a";g.fillRect(w*.18,h*.6,w*.64,6);g.fillRect(w*.2,h*.92,w*.6,4);
 const eg=g.createRadialGradient(w*.42,h*.35,4,w*.5,h*.45,S*.9);eg.addColorStop(0,"#fff6c0");eg.addColorStop(.45,"#ffd055");eg.addColorStop(1,"#b07812");g.fillStyle=eg;g.beginPath();g.ellipse(w/2,h*.45,S*.6,S*.78,0,0,7);g.fill();
 g.fillStyle="rgba(255,255,255,.7)";g.beginPath();g.ellipse(w*.4,h*.33,S*.12,S*.22,-.3,0,7);g.fill();
 g.fillStyle="#3a0e1c";rr(g,0,0,w,S*.55,10);g.fill();g.strokeStyle="#e9c15a";g.lineWidth=2;g.stroke();g.fillStyle="#ffe9b0";g.font=`700 ${S*.28}px Fredoka, Nunito, sans-serif`;g.textAlign="center";g.textBaseline="middle";g.fillText("🥚 SMASH ME",w/2,S*.28);
 return c}
let EGGC=null;

// screen
const scrCanvas=mk(640,360);let scrLive=false;
function drawIdle(){const g=scrCanvas.getContext("2d"),w=640,h=360;const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,"#1f2a44");gr.addColorStop(1,"#3a1f3a");g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.fillStyle="rgba(255,255,255,.06)";for(let i=0;i<40;i++){g.beginPath();g.arc((i*97)%w,(i*53)%h,2+i%3,0,7);g.fill()}
 g.textAlign="center";g.fillStyle="#ffd45e";g.font="700 46px Fredoka, Nunito, sans-serif";g.fillText("📺 Party Screen",w/2,h/2-24);
 g.fillStyle="#fff6e0";g.font="600 26px Nunito, sans-serif";g.fillText("Click the screen to share your camera",w/2,h/2+30)}
drawIdle();let scrPending=null;
function setScreen(src,label){if(!src){scrLive=false;drawIdle();return}
 if(scrPending)return;scrPending=1;const im=new Image();im.onload=()=>{scrPending=null;const g=scrCanvas.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,640,360);
  const r=Math.min(640/im.width,360/im.height),w=im.width*r,h=im.height*r;g.drawImage(im,(640-w)/2,(360-h)/2,w,h);
  g.fillStyle="#e8303f";g.beginPath();g.roundRect(14,14,74,30,8);g.fill();g.fillStyle="#fff";g.font="700 18px Nunito, sans-serif";g.textAlign="left";g.fillText("● LIVE",22,35);
  if(label){g.font="700 20px Nunito, sans-serif";const tw=g.measureText(label).width;g.fillStyle="rgba(0,0,0,.55)";g.beginPath();g.roundRect(14,318,tw+24,30,8);g.fill();g.fillStyle="#fff";g.fillText(label,26,340)}
  scrLive=true};im.onerror=()=>{scrPending=null};im.src=src}

// ---------- food ----------
const FOOD={};TABLES.forEach(t=>FOOD[t.id]={...FOOD_MAX});
function setFood(tid,c){if(!FOOD[tid])return;for(const k in FOOD_MAX)FOOD[tid][k]=Math.max(0,Math.min(FOOD_MAX[k],c[k]??FOOD_MAX[k]))}

// ---------- arena ----------
let arenaBg=null,arenaN=0;const arenaCakes=[];
function arenaTable(i){const n=ARENA.n,side=(i+.5)<n/2?-1:1,zx0=ARENA.x0+i*SW,w=1.45*PX,x=side<0?zx0+4+w/2:zx0+SW-4-w/2,z0=ARENA.y0+ARENA.h*.16,z1=ARENA.y0+ARENA.h*.84;return{side,x,w,z0,z1}}
function throwZone(i){const tb=arenaTable(i),zx0=ARENA.x0+i*SW,zx1=zx0+SW;return tb.side<0?{x0:zx0+SW*.42,x1:zx1-ZGAP}:{x0:zx0+ZGAP,x1:zx1-SW*.42}}
function setArena(n,cols){n=Math.max(2,n|0);ARENA.n=n;ARENA.w=n*SW;ARENA.x0=320-ARENA.w/2;if(n===arenaN&&arenaBg)return;arenaN=n;arenaCols=cols;buildArena(n,cols)}
let arenaCols=null;
function buildArena(n,cols){const W=ARENA.w/PX,H=ARENA.h/PX,u0=ARENA.x0/PX-5,bw=(W+10)*S,wall=6.5*S,bh=wall+H*S*K+S*1.6;arenaInfo={u0,wall,w:bw,h:bh};
 const c=mk(bw,bh),g=c.getContext("2d");
 // snow ground
 const sg=g.createLinearGradient(0,wall,0,bh);sg.addColorStop(0,"#dfe7f3");sg.addColorStop(1,"#f6f9ff");g.fillStyle=sg;g.fillRect(0,wall,bw,bh-wall);
 g.fillStyle="rgba(255,255,255,.8)";for(let i=0;i<900;i++){g.beginPath();g.arc(Math.random()*bw,wall+Math.random()*(bh-wall),Math.random()*1.8,0,7);g.fill()}
 // stage backdrop
 g.fillStyle="#6e0f1c";g.fillRect(0,0,bw,wall);for(let x=0;x<bw;x+=S*.5){const v=.5+.5*Math.sin(x/(S*.5)*Math.PI);g.fillStyle=`rgba(${120+v*60},${16+v*10},${30+v*12},.9)`;g.fillRect(x,0,S*.5,wall)}
 const si=img("assets/stage.jpg?v=1");if(ok(si)){const sh=si.naturalHeight*.74,sw2=wall*si.naturalWidth/sh;const dx=(bw-sw2)/2;g.drawImage(si,0,0,si.naturalWidth,sh,dx,0,sw2,wall);
  for(const s of[0,1]){const gr=g.createLinearGradient(s?dx+sw2:dx,0,s?dx+sw2-S*1.5:dx+S*1.5,0);gr.addColorStop(0,"rgba(110,15,28,1)");gr.addColorStop(1,"rgba(110,15,28,0)");g.fillStyle=gr;g.fillRect(s?dx+sw2-S*1.5:dx,0,S*1.5,wall)}}
 const fs=g.createLinearGradient(0,wall,0,wall+S);fs.addColorStop(0,"rgba(0,0,0,.35)");fs.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=fs;g.fillRect(0,wall,bw,S);
 // stage platform
 const sx0=5*S,sw=W*S,sz0=wall,sh2=H*S*K;g.fillStyle="#5a1424";g.fillRect(sx0-S*.6,sz0,sw+S*1.2,sh2+S*.6);g.fillStyle="#3a0c18";g.fillRect(sx0-S*.6,sz0+sh2+S*.6,sw+S*1.2,S*.5);
 g.fillStyle="#e7b84a";g.fillRect(sx0-S*.6,sz0+sh2+S*.55,sw+S*1.2,6);
 // team carpets
 const T=window.PG_TEAMS||[];
 for(let i=0;i<n;i++){const x=sx0+i*(SW/PX)*S,w=(SW/PX)*S,col=cols[i]||"#c0394f",tm=T[i]||{};
  const gr=g.createRadialGradient(x+w/2,sz0+sh2*.55,10,x+w/2,sz0+sh2*.55,sh2);gr.addColorStop(0,shade(col,-.02));gr.addColorStop(1,shade(col,-.5));g.fillStyle=gr;g.fillRect(x+3,sz0+3,w-6,sh2-6);
  g.save();g.beginPath();g.rect(x+3,sz0+3,w-6,sh2-6);g.clip();g.strokeStyle="rgba(255,255,255,.08)";g.lineWidth=2;for(let k=-sh2;k<w+sh2;k+=S*.6){g.beginPath();g.moveTo(x+k,sz0);g.lineTo(x+k+sh2,sz0+sh2);g.stroke();g.beginPath();g.moveTo(x+k+sh2,sz0);g.lineTo(x+k,sz0+sh2);g.stroke()}g.restore();
  g.strokeStyle="#e0b04a";g.lineWidth=5;rr(g,x+12,sz0+10,w-24,sh2-20,14);g.stroke();
  const nx=x+w/2-arenaTable(i).side*S*.8;g.globalAlpha=.16;g.font=`${S*3}px serif`;g.textAlign="center";g.textBaseline="middle";g.fillText(tm.e||"⭐",nx,sz0+sh2*.58);g.globalAlpha=1;
  g.font=`700 ${S*.52}px Fredoka, Nunito, sans-serif`;g.fillStyle="rgba(255,246,220,.95)";g.fillText((tm.n||"").toUpperCase(),nx,sz0+S*1.1);
  {const tz=throwZone(i),zx=sx0+(tz.x0-ARENA.x0)/PX*S,zw=(tz.x1-tz.x0)/PX*S;const gx0=tz.x0-ARENA.x0<=i*SW+ZGAP+1?i*SW:tz.x1-ARENA.x0,gxs=sx0+gx0/PX*S,gw=ZGAP/PX*S;g.fillStyle="rgba(25,6,14,.42)";g.fillRect(gxs,sz0+S*1.2,gw,sh2-S*1.2);g.strokeStyle="rgba(255,255,255,.12)";g.lineWidth=2;for(let yy=sz0+S*1.2;yy<sz0+sh2;yy+=S*.5){g.beginPath();g.moveTo(gxs,yy);g.lineTo(gxs+gw,yy+S*.5);g.stroke()}
   g.fillStyle="rgba(255,236,170,.13)";g.fillRect(zx+4,sz0+S*1.7,zw-8,sh2-S*2.1);g.setLineDash([10,8]);g.strokeStyle="rgba(255,226,140,.95)";g.lineWidth=3;g.strokeRect(zx+4,sz0+S*1.7,zw-8,sh2-S*2.1);g.setLineDash([]);
   g.fillStyle="rgba(58,14,28,.85)";const lw=S*2.2;rr(g,zx+zw/2-lw/2,sz0+S*1.5,lw,S*.5,S*.25);g.fill();g.fillStyle="#ffe9b0";g.font=`800 ${S*.3}px Fredoka, Nunito, sans-serif`;g.fillText("🎯 THROW ZONE",zx+zw/2,sz0+S*1.76)}
  if(i>0){g.fillStyle="#fff2c8";g.fillRect(x-2,sz0,4,sh2)}}
 // lamps & pines outside stage
 for(const s of[-1,1]){for(let k=0;k<3;k++){const lx=s<0?sx0-S*1.6:sx0+sw+S*1.6,ly=sz0+sh2*(.2+k*.35);g.fillStyle="#2a2a30";g.fillRect(lx-3,ly-S*2.4,6,S*2.4);g.fillStyle="#fff3c0";g.beginPath();g.arc(lx,ly-S*2.5,S*.22,0,7);g.fill();glow(g,lx,ly-S*2.5,S,"rgba(255,220,140,A)",.55)}
  for(let k=0;k<3;k++){const px=s<0?sx0-S*(3.3+(k%2)*1.1):sx0+sw+S*(3.3+(k%2)*1.1),py=sz0+S*.6+k*sh2*.36;pine(g,px,py,S*(1.5+(k%2)*.4))}}
 arenaBg=c;for(let i=0;i<n;i++)if(arenaCakes[i]==null)arenaCakes[i]=6}
function pine(g,x,y,s){g.fillStyle="#6b3a1e";g.fillRect(x-s*.08,y-s*.3,s*.16,s*.3);for(let k=0;k<3;k++){const by=y-s*.25-k*s*.42,hw=s*(.55-k*.14);g.fillStyle=k%2?"#1f6b3e":"#17573a";g.beginPath();g.moveTo(x-hw,by);g.lineTo(x,by-s*.7);g.lineTo(x+hw,by);g.fill();g.fillStyle="rgba(255,255,255,.9)";g.beginPath();g.ellipse(x,by-s*.05,hw*.8,s*.06,0,0,7);g.fill()}}
function setTableCakes(team,n){arenaCakes[team]=n}

// ---------- dynamic things ----------
const flying=[],decals=[],parts=[],floats=[],pickups=new Map();
function throwCake(x0,y0,x1,y1,hit,from,to){const u=from&&chars.get(from);if(u){u.throwT=performance.now()/1000;u.throwD=x1<x0?-1:1}flying.push({x0,y0,x1:hit?x1:x1+(Math.random()-.5)*40,y1:hit?y1:y1+(Math.random()-.5)*40,hit,to,k:0,dur:.55,v:(Math.random()*4)|0})}
function splatAt(x,y){decals.push({x,y,born:performance.now(),r:Math.random()*6});const cols=["#ffffff","#fff4f0","#ffd6de","#ff8fa3","#e03040"];for(let i=0;i<26;i++){const a=Math.random()*Math.PI*2,sp=60+Math.random()*160;parts.push({x,y,h:AVH*.55,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.5,vh:80+Math.random()*220,c:cols[i%5],s:3+Math.random()*4,life:1})}}
function puff(x,y){decals.push({x,y,born:performance.now(),r:Math.random()*6,small:1})}
function burst(x,y){const cols=["#ffd34d","#ff5a6a","#7ad0ff","#8dff9a","#ffffff"];for(let i=0;i<30;i++){const a=Math.random()*Math.PI*2,sp=40+Math.random()*140;parts.push({x,y,h:S*1.2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp*.5,vh:150+Math.random()*250,c:cols[i%5],s:4+Math.random()*4,life:1.4,conf:1,rot:Math.random()*6})}}
function floatText(x,y,text,color){floats.push({x,y,text,color,born:performance.now()})}
function setPickups(list){const seen=new Set();for(const p of list){seen.add(p.id);if(!pickups.has(p.id))pickups.set(p.id,{...p,born:performance.now()})}for(const id of[...pickups.keys()])if(!seen.has(id))pickups.delete(id)}
let musicOn=false;
const SPLAT=(()=>{const c=mk(128,128),x=c.getContext("2d");x.translate(64,64);const blob=(r,col)=>{x.fillStyle=col;x.beginPath();for(let a=0;a<=24;a++){const t=a/24*Math.PI*2,rr=r*(.75+.35*Math.abs(Math.sin(t*3.3+1)));x.lineTo(Math.cos(t)*rr,Math.sin(t)*rr)}x.fill()};
 blob(44,"#ffd6de");blob(34,"#fffaf4");for(let i=0;i<9;i++){const a=i*.7,r=46+((i*13)%14);x.fillStyle=i%2?"#fffaf4":"#ffb3c2";x.beginPath();x.arc(Math.cos(a)*r,Math.sin(a)*r,4+(i%3)*2,0,7);x.fill()}x.fillStyle="#e8505a";x.beginPath();x.arc(6,-4,6,0,7);x.fill();return c})();
function drawChest(g,x,y,t){const b=Math.sin(t/240+x)*3,w=S*1.25,h=S*.95,top=y-h+b,mid=top+h*.42;glow(g,x,mid,S*1.6,"rgba(255,215,90,A)",.6+.2*Math.sin(t/180));
 g.fillStyle="rgba(0,0,0,.3)";g.beginPath();g.ellipse(x,y,w*.6,7,0,0,7);g.fill();
 g.lineWidth=3;g.strokeStyle="#3a1a08";
 const bd=g.createLinearGradient(0,mid,0,y+b);bd.addColorStop(0,"#c47a34");bd.addColorStop(1,"#7a4018");g.fillStyle=bd;rr(g,x-w/2,mid,w,y+b-mid,5);g.fill();g.stroke();
 const ld=g.createLinearGradient(0,top,0,mid);ld.addColorStop(0,"#d98c40");ld.addColorStop(1,"#9a5424");g.fillStyle=ld;g.beginPath();g.moveTo(x-w/2,mid);g.lineTo(x-w/2,top+h*.18);g.quadraticCurveTo(x,top-h*.22,x+w/2,top+h*.18);g.lineTo(x+w/2,mid);g.closePath();g.fill();g.stroke();
 g.fillStyle="#f3c94a";g.strokeStyle="#8a6010";g.lineWidth=1.5;for(const dx of[-.33,.33]){g.fillRect(x+dx*w-4,top+h*.02,8,y+b-top-h*.02);g.strokeRect(x+dx*w-4,top+h*.02,8,y+b-top-h*.02)}
 g.fillRect(x-w/2,mid-3,w,6);g.strokeRect(x-w/2,mid-3,w,6);g.fillStyle="#ffe58a";rr(g,x-8,mid-6,16,16,3);g.fill();g.stroke();g.fillStyle="#3a1a08";g.fillRect(x-2,mid,4,6);
 for(let i=0;i<4;i++){const a=t/300+i*1.6;const cx=x+Math.cos(a)*w*.5,cy=top-6-Math.abs(Math.sin(a*1.3))*14;g.fillStyle="#ffd84a";g.strokeStyle="#a07010";g.beginPath();g.arc(cx,cy,5,0,7);g.fill();g.stroke()}}
function drawGift(g,x,y,c,t){const cols=["#e8505a","#3fa860","#d9a514","#3b8fd8"],col=cols[c%4],b=Math.sin(t/260+x)*4,w=S*.8,h=S*.7;glow(g,x,y-h*.6+b,S*1.1,"rgba(255,240,170,A)",.55);
 g.fillStyle="rgba(0,0,0,.22)";g.beginPath();g.ellipse(x,y,w*.55,6,0,0,7);g.fill();g.fillStyle=col;g.fillRect(x-w/2,y-h+b,w,h);g.fillStyle=shade(col,-.25);g.fillRect(x-w/2,y-h+b,w,h*.2);
 g.fillStyle="#fff6d8";g.fillRect(x-4,y-h+b,8,h);g.beginPath();g.ellipse(x-9,y-h-5+b,10,6,-.4,0,7);g.ellipse(x+9,y-h-5+b,10,6,.4,0,7);g.fill()}


// ---------- action kits (per-character animation sheets: avatars/kits/<ID>_<sheet>.webp) ----------
// Add a character by adding its atlas here (same sheet names and frame order) and dropping its webp files in avatars/kits/.
const KIT_ATLAS={"M01":{"idle":[[277,17,448,1494]],"side":[[123,10,403,605],[844,11,184,603],[123,638,418,604],[865,638,176,604]],"front":[[219,8,190,597],[845,7,188,597],[217,636,193,602],[846,636,191,603]],"back":[[214,8,189,595],[846,8,185,595],[219,636,187,594],[852,636,186,592]],"sit":[[260,13,115,603],[853,44,148,572],[208,705,207,538],[834,738,251,505]],"cake":[[192,118,303,494],[854,14,168,597],[158,643,316,591],[736,653,477,581]],"react":[[215,4,196,602],[844,5,191,603],[235,633,180,611],[795,629,240,616]],"party":[[231,9,165,573],[856,9,171,573],[217,628,193,620],[779,629,319,619]]},"F01":{"idle":[[163,21,670,1494]],"side":[[149,8,321,571],[808,8,236,571],[147,637,321,569],[816,637,222,569]],"front":[[158,7,286,600],[805,7,257,588],[178,635,279,597],[806,635,271,596]],"back":[[175,9,229,601],[826,9,205,593],[224,635,218,593],[838,635,211,593]],"sit":[[202,8,192,608],[819,37,193,580],[197,701,208,543],[824,743,227,502]],"cake":[[150,88,298,514],[794,7,253,594],[139,634,330,595],[737,644,464,584]],"react":[[167,9,277,597],[788,9,284,597],[168,639,286,606],[799,635,270,609]],"party":[[190,11,239,578],[816,11,244,578],[189,633,251,608],[811,628,257,613]]}};
const KIT_AX={M01:{side:[.48,.55,.48,.55],front:[.5,.5,.5,.5],cake:[.36,.4,.55,.25],cakeZ:[.83,1,.99,.97],react3:.59},
 F01:{side:[.53,.58,.53,.57],front:[.53,.51,.47,.51],cake:[.46,.49,.51,.34],cakeZ:[.86,1,.99,.97],react3:.55}};
const SIT_Z=[1,.95,.89,.826],SIT_AX=[.62,.66,.70,.74];
function kitImg(id,sheet){return img("avatars/kits/"+id+"_"+sheet+".webp?v=1")}
const KM=window.KIT_META||{};function hasKit(id){return!!(KIT_ATLAS[id]||KM[id])}
function kitRect(id,sh,j){return KIT_ATLAS[id]?KIT_ATLAS[id][sh][j]:KM[id].atlas[sh][j]}
function walkMul(id){return KM[id]?KM[id].spd||1:/^F/.test(id)?.8:1}

// ---------- characters ----------
const chars=new Map();
function charState(uid){let u=chars.get(uid);if(!u){u={phase:Math.random()*6,fx:1,face:1,px:null,py:null,lean:0,dust:0};chars.set(uid,u)}return u}
function sitFull(row){return row<0?S*1.55:S*1.38}
function sitRow(x,y){let bd=1e9,r=1;for(const tb of TABLES){const d=Math.abs(tb.cx-x)+Math.abs(tb.cy-y);if(d<bd){bd=d;r=y<tb.cy?-1:1}}return r}
function kitPose(p,u,id,dt){const K2=KIT_AX[id]||{side:[.5,.5,.5,.5],front:[.5,.5,.5,.5],cake:[.4,.45,.5,.35],cakeZ:[.85,1,1,1],react3:.55},now=performance.now()/1000,act=p.act,at=p.actT||0;
 if(u.throwT!=null){const tt=now-u.throwT;if(tt<1.1){const j=tt<.12?1:tt<.47?2:3;return{sheet:"cake",j,z:K2.cakeZ[j],ax:K2.cake[j],d:u.throwD||1,cake:1}}u.throwT=null}
 if(u.hitT!=null){const tt=now-u.hitT;if(tt<2.05){const j=tt<.5?0:tt<1.18?1:2;return{sheet:"react",j,z:1,ax:.5,d:1}}u.hitT=null}
 // sit facing the table: far row faces the camera (front), near row shows the back; lower smoothly onto the seat
 const ease=k=>k<0?0:k>1?1:k*k*(3-2*k);
 const sitPose=(row,k)=>({sheet:row<0?"idle":"back",j:0,z:1,ax:.5,d:1,drop:sitFull(row)*ease(k),sitK:ease(k),row});
 if(p.sit){const row=sitRow(p.x,p.y);if(u.sitT==null){u.sitT=now;u.sitRow=row}u.standT=null;return sitPose(row,(now-u.sitT)/.55)}
 if(u.sitT!=null){if(!p.mv&&!act)u.standT=now;u.sitT=null}
 if(u.standT!=null){const k=1-(now-u.standT)/.4;if(k>0&&!p.mv)return sitPose(u.sitRow,k);u.standT=null}
 if(p.mv){u.walkT=(u.walkT||0)+dt;const side=Math.abs(u.mvx)>Math.abs(u.mvy)*1.3,dir=side?"side":u.mvy>0?"front":"back";const j=Math.floor(u.walkT*(side?7.5:6.5)*(.15+.85*walkMul(id)))%4;
  return{sheet:dir,j,z:1,ax:side?K2.side[j]:dir==="front"?K2.front[j]:.5,d:side?(u.mvx<0?-1:1):1,walk:1}}u.walkT=0;
 if(act==="pick")return{sheet:"cake",j:at<.32?0:1,z:at<.32?K2.cakeZ[0]:1,ax:at<.32?K2.cake[0]:K2.cake[1],d:-(p._side||1),cake:1};
 if((p.held|0)>0)return{sheet:"cake",j:1,z:1,ax:K2.cake[1],d:1,cake:1};
 if(act==="wave"||act==="handshake")return{sheet:"react",j:3,z:1,ax:K2.react3,d:1};
 if(act==="happy")return{sheet:"react",j:2,z:1,ax:.5,d:1};
 if(act==="cheers"||act==="dance"){const j=at<1.15?Math.floor(at*6)%2:at<1.6?2:3;return{sheet:"party",j,z:j>=2?1.095:1,ax:.5,d:1}}
 return{sheet:"idle",j:0,z:1,ax:.5,d:1}}
function drawChar(g,P,p,u,dt,t){const id=avOf(p.look,p.uid),im=avImg(id),r=AVR[id]||.3;const[sx,sy0]=P(p.x,p.y);let sy=sy0-(p.lift||0)*S;
 const mv=p.mv;u.phase+=dt*(mv?11:2.2);
 if(u.px!=null){const dx=p.x-u.px,dy=p.y-u.py;if(Math.abs(dx)>.15)u.face=dx<0?-1:1;u.mvx=(u.mvx||0)*.75+dx*.25;u.mvy=(u.mvy||0)*.75+dy*.25}u.px=p.x;u.py=p.y;
 u.fx+=(u.face-u.fx)*Math.min(1,dt*10);
 let y=0,rot=0,sxk=1,syk=1;
 if(mv){y=-Math.abs(Math.sin(u.phase))*S*.16;rot=Math.sin(u.phase)*.06;syk=1-Math.abs(Math.cos(u.phase))*.03}else{syk=1+Math.sin(u.phase)*.008}
 const act=p.act,at=p.actT||0;
 if(act==="happy")y-=Math.abs(Math.sin(at*7))*S*.55;
 if(act==="dance"){rot=Math.sin(at*8)*.14;y-=Math.abs(Math.sin(at*8))*S*.16}
 if(act==="wave"||act==="cheers"||act==="handshake"){rot=Math.sin(at*9)*.05;y-=Math.abs(Math.sin(at*9))*S*.05}
 if(act==="pick"){const q=Math.min(1,at/.6),b=Math.sin(q*Math.PI);syk*=1-.16*b;rot+=(p._side||1)*-.22*b}
 if(p.sit&&!hasKit(id)){sy+=sitFull(sitRow(p.x,p.y));syk*=.97}
 // shadow
 const ws=AVH*r*.75*(1+y/(S*2));g.fillStyle="rgba(20,8,6,.32)";g.beginPath();g.ellipse(sx,sy,Math.max(12,ws*.55),S*.16,0,0,7);g.fill();
 if(p.team){g.strokeStyle=p.team;g.lineWidth=4;g.globalAlpha=.85;g.beginPath();g.ellipse(sx,sy,S*.62*(1+.06*Math.sin(t/200)),S*.62*K*.8,0,0,7);g.stroke();g.globalAlpha=1}
 if(mv&&Math.sin(u.phase)*Math.sin(u.phase-dt*11)<0&&Math.random()<.7)parts.push({x:p.x,y:p.y,h:2,vx:(Math.random()-.5)*20,vy:(Math.random()-.5)*6,vh:20,c:"rgba(230,215,190,.8)",s:3+Math.random()*3,life:.45,dust:1});
 const h=AVH,w=h*r;let kp=null;
 if(hasKit(id)){kp=kitPose(p,u,id,dt);const ki=kitImg(id,kp.sheet);if(!ok(ki))kp=null;else{const m=KM[id];if(m&&!KIT_ATLAS[id]){kp.z=m.z[kp.sheet][kp.j];kp.ax=m.ax[kp.sheet][kp.j]}const b=kitRect(id,kp.sheet,kp.j),H=AVH*kp.z,W=H*b[2]/b[3];
  const yy=kp.walk||kp.sheet!=="idle"?0:y;g.save();if(kp.row>0&&kp.drop>0){g.beginPath();g.rect(sx-S*4,sy0-S*12,S*8,S*12-S*.82*kp.sitK);g.clip()}g.translate(sx,sy+yy+(kp.drop||0));if(kp.sheet==="idle")g.scale(1,syk);g.scale(kp.d,1);{const sc=scaled(ki,b[0],b[1],b[2],b[3],W,H);if(sc)g.drawImage(sc,-kp.ax*W,-H,W,H);else g.drawImage(ki,b[0],b[1],b[2],b[3],-kp.ax*W,-H,W,H)}g.restore()}}
 if(!kp){g.save();g.translate(sx,sy+y);g.rotate(rot);g.scale(Math.max(.15,Math.abs(u.fx))*Math.sign(u.fx||1)*sxk,syk);
 if(ok(im)){const sc=scaled(im,0,0,im.naturalWidth,im.naturalHeight,w,h);g.drawImage(sc||im,-w/2,-h,w,h)}else{g.fillStyle="#e7d6c0";rr(g,-w*.3,-h,w*.6,h,w*.3);g.fill()}
 g.restore()}
 // held cakes
 const hn=kp&&kp.cake?0:p.held|0;for(let k=0;k<Math.min(2,hn);k++){const cx=sx+(k?-1:1)*w*.42,cy=sy+y-h*.38+Math.sin(t/220+k)*3;g.drawImage(CAKES[(k+hash(p.uid))%4],cx-S*.45,cy-S*.7,S*.9,S*.9)}
 return{x:sx,top:sy+y-h*syk+(kp&&kp.drop||0),w,h}}

// ---------- canvas / camera ----------
let cv,cx2,ov,og,DPR=1,view={z:1,ox:0,oy:0,mode:"hall"},hitboxes=[];
function init(canvas,overlay){cv=canvas;cx2=cv.getContext("2d");ov=overlay;og=ov.getContext("2d");CHAIR=chairCanvas();CHAIRB=chairBackCanvas();TREE=treeCanvas();GRAMO=gramoCanvas();BAR=barCanvas();FIRE=fireCanvas();DESKC=deskCanvas();EGGC=eggCanvas();
 TABLES.forEach(t=>t._spr=tableCanvas(t));
 const wi=img("assets/hallwall.jpg?v=1");buildHall();wi.onload=()=>buildHall();img("assets/arch.webp?v=1");const si=img("assets/stage.jpg?v=1");si.onload=()=>{if(arenaCols)buildArena(ARENA.n,arenaCols)};
 AVATARS.forEach(a=>avImg(a));setArena(2,["#d8283a","#2f9a55"]);
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{DESKC=deskCanvas();EGGC=eggCanvas();if(arenaCols)buildArena(ARENA.n,arenaCols)})}
function resize(){const r=cv.getBoundingClientRect();DPR=Math.min(dprCap,devicePixelRatio||1);const W=Math.round(r.width*DPR),H=Math.round(r.height*DPR);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}if(ov.width!==1||ov.height!==1){ov.width=1;ov.height=1}return[r.width,r.height]}
let camX=null,camY=null;
function frame(t,dt,st){if(!cv)return;const t0p=performance.now();frame2(t,dt,st);const ms=performance.now()-t0p;ema=ema*.95+ms*.05;if(ema>14&&dprCap>1){if(++slowN>90){dprCap=Math.max(1,dprCap-.25);slowN=0;ema=8}}else slowN=0}
function frame2(t,dt,st){const[cw,ch]=resize();const g=cx2;dt=Math.min(.05,dt||.016);
 const f=st.follow;const inA=!!(f&&f.y>ARENA.y0-24&&arenaBg);const P=inA?arenaP:hallP;const bg=inA?arenaBg:hallBg;
 let z,tx,ty;
 if(inA){const fit=Math.min(cw/bg.width,ch/(bg.height-S*.4))*1.02;if(fit>=.7||!f){z=fit;tx=bg.width/2;ty=bg.height/2}else{z=Math.min(cw/((ARENA.w/PX+3)*S),ch/(10*S));const[a,b]=arenaP(f.x,f.y);tx=bg.width/2;ty=b-S*1.8}}
 else{z=Math.max(ch/HALL_H,Math.min(cw/(19*S),ch/(7.5*S)));if(f){const[a,b]=hallP(f.x,f.y);tx=a;ty=b-S*2.2}else{const k=t/9000;tx=HALL_W/2+Math.sin(k)*S*6;ty=HALL_H*.45}}
 const vw=cw/z,vh=ch/z;
 const clamp=(v,lo,hi)=>lo>hi?(lo+hi)/2:Math.max(lo,Math.min(hi,v));
 tx=clamp(tx,vw/2,bg.width-vw/2);ty=clamp(ty,vh/2-(inA?0:S*.5),bg.height-vh/2);
 if(view.mode!==(inA?"a":"h")||camX==null){camX=tx;camY=ty;view.mode=inA?"a":"h"}else{const k=Math.min(1,dt*5);camX+=(tx-camX)*k;camY+=(ty-camY)*k}
 const ox=cw/2-camX*z,oy=ch/2-camY*z;view={z,ox,oy,mode:view.mode,inA,P};
 g.setTransform(1,0,0,1,0,0);g.fillStyle=inA?"#6e0f1c":"#1a0f12";g.fillRect(0,0,cv.width,cv.height);
 g.setTransform(DPR*z,0,0,DPR*z,DPR*ox,DPR*oy);g.imageSmoothingQuality=LOW?"medium":"high";
 g.drawImage(bg,0,0);
 // floor decals
 for(let i=decals.length-1;i>=0;i--){const d=decals[i],k=(performance.now()-d.born)/1000;if(k>6){decals.splice(i,1);continue}const[x,y]=P(d.x,d.y);g.globalAlpha=Math.max(0,Math.min(1,(6-k)/1.5));const s=(d.small?.6:1)*S*1.6*Math.min(1,k*6);g.save();g.translate(x,y);g.rotate(d.r);g.scale(1,K);g.drawImage(SPLAT,-s/2,-s/2,s,s);g.restore();g.globalAlpha=1}
 const items=[];hitboxes=[];
 const meP=st.list.find(q=>q.me);
 const behind=(x0,x1,y0,y1)=>st.list.some(q=>!q.sit&&q.x>x0&&q.x<x1&&q.y>y0&&q.y<y1);
 const fade=(on,fn)=>{if(on)g.globalAlpha=.38;fn();g.globalAlpha=1};
 if(!inA){
  // scenery sprites
  items.push({k:3.6*PX,d:()=>{const[x,y]=hallP(3.6*PX,4.6*PX);g.drawImage(FIRE,x-FIRE.width/2,y-FIRE.height);for(let i=0;i<5;i++){const fx=x-S*.8+i*S*.4,fy=y-S*.35,fh=S*(.5+.25*Math.sin(t/80+i*2));const gr=g.createLinearGradient(0,fy-fh,0,fy);gr.addColorStop(0,"rgba(255,220,80,0)");gr.addColorStop(1,i%2?"#ffb43a":"#ff6a2a");g.fillStyle=gr;g.beginPath();g.moveTo(fx-S*.18,fy);g.quadraticCurveTo(fx,fy-fh*1.4,fx+S*.18,fy);g.fill()}glow(g,x,y-S*.6,S*2,"rgba(255,150,60,A)",.35+.08*Math.sin(t/90))}});
  items.push({k:3.6*PX,d:()=>{const[x,y]=hallP(14.9*PX,3.7*PX);const w=4.9*S,h=2.9*S,top=y-h-S*.9;g.fillStyle="#2a2a30";g.fillRect(x-S*.15,top+h,S*.3,S*.9);g.fillRect(x-S*.8,y-S*.1,S*1.6,S*.12);g.fillStyle="#141418";rr(g,x-w/2,top,w,h,8);g.fill();g.drawImage(scrCanvas,x-w/2+S*.15,top+S*.15,w-S*.3,h-S*.3);g.fillStyle="#d8b25a";g.fillRect(x-w/2,top-4,w,4);
   if(scrLive)glow(g,x,top+h/2,w*.7,"rgba(150,180,255,A)",.18);hitboxes.push({kind:"screen",x:x-w/2,y:top,w,h})}});
  items.push({k:5.4*PX,d:()=>{const[x,y]=hallP(20*PX,5.4*PX);g.drawImage(TREE.c,x-TREE.w/2,y-TREE.h+S*.3);const mode=Math.floor(t/5000)%3;for(const L of TREE.lights){let k;if(mode===0)k=.5+.5*Math.sin(t/140-L.i*.6);else if(mode===1)k=Math.floor(t/350)%2===L.i%2?1:.15;else k=.35+.65*Math.abs(Math.sin(t/500+L.i*1.3));const lx=x-TREE.w/2+L.x,ly=y-TREE.h+S*.3+L.y,col=["255,90,90","255,210,90","120,200,255","140,255,160"][L.i%4];glow(g,lx,ly,S*.35*(.6+k*.6),`rgba(${col},A)`,k*.9);g.fillStyle=`rgba(${col},${.5+k*.5})`;g.beginPath();g.arc(lx,ly,3.5,0,7);g.fill()}
   const[sx,sy]=TREE.star;const pul=.5+.5*Math.sin(t/260);glow(g,x-TREE.w/2+sx,y-TREE.h+S*.3+sy,S*(1+pul*.6),"rgba(255,230,140,A)",.7);star(g,x-TREE.w/2+sx,y-TREE.h+S*.3+sy,S*.45,t/1200)}});
  items.push({k:6.3*PX,d:()=>{const[x,y]=hallP(24.3*PX,6.3*PX);g.drawImage(GRAMO,x-GRAMO.width/2,y-GRAMO.height);hitboxes.push({kind:"music",x:x-GRAMO.width/2,y:y-GRAMO.height,w:GRAMO.width,h:GRAMO.height});
   if(musicOn)for(let i=0;i<3;i++){const ph=((t/1400)+i/3)%1;g.globalAlpha=1-ph;g.fillStyle="#ffe08a";g.font=`${S*.5}px serif`;g.textAlign="center";g.fillText(i%2?"♪":"♫",x-S*.4+Math.sin(ph*6+i)*S*.4,y-GRAMO.height-ph*S*1.6);g.globalAlpha=1}}});
  items.push({k:5.2*PX,d:()=>{const[x,y]=hallP(36*PX,5.3*PX);g.drawImage(BAR,x-BAR.width/2,y-BAR.height)}});
  items.push({k:13.9*PX,d:()=>{const[x,y]=hallP(2.7*PX,13.9*PX);fade(behind(1.6*PX,3.8*PX,11.5*PX,13.9*PX),()=>g.drawImage(DESKC,x-DESKC.width/2,y-DESKC.height));hitboxes.push({kind:"signin",x:x-DESKC.width/2,y:y-DESKC.height,w:DESKC.width,h:DESKC.height})}});
  items.push({k:17.9*PX,d:()=>{const[x,y]=hallP(2.5*PX,17.9*PX);glow(g,x,y-EGGC.height*.55,S*1.5,"rgba(255,210,90,A)",.35+.15*Math.sin(t/300));fade(behind(1.6*PX,3.4*PX,15.5*PX,17.9*PX),()=>g.drawImage(EGGC,x-EGGC.width/2,y-EGGC.height));hitboxes.push({kind:"egg",x:x-EGGC.width/2,y:y-EGGC.height,w:EGGC.width,h:EGGC.height})}});
  items.push({k:16*PX,d:()=>{const ai=img("assets/arch.webp?v=1");if(!ok(ai))return;const[x,y]=hallP(.95*PX,16*PX);const h=4.4*S,w=h*ai.naturalWidth/ai.naturalHeight;fade(behind(-1*PX,3*PX,12.5*PX,16*PX),()=>g.drawImage(ai,x-w/2,y-h,w,h))}});
  for(const c of CHAIRS)items.push({k:c.y,d:()=>{const[x,y]=hallP(c.x,c.y);{const CI=c.side>0?CHAIRB:CHAIR;fade(behind(c.x-14,c.x+14,c.y-2.6*PX,c.y),()=>g.drawImage(CI,x-CI.width/2,y-CI.height+S*.1))}}});
  for(const tb of TABLES)items.push({k:tb.y+tb.h,d:()=>fade(behind(tb.x-12,tb.x+tb.w+12,tb.y-2.6*PX,tb.y+tb.h),()=>drawTable(g,tb,t))});
 }else{
  for(let i=0;i<ARENA.n;i++)items.push({k:-1,d:()=>drawArenaTable(g,i,t)});
 }
 for(const[id,p]of pickups)items.push({k:p.y,d:()=>{const[x,y]=P(p.x,p.y);if(p.chest)drawChest(g,x,y,t);else drawGift(g,x,y,p.c,t)}});
 const seen=new Set(),drawn=new Map();
 for(const p of st.list){seen.add(p.uid);const u=charState(p.uid);if(p.act==="pick"&&inA){let bd=1e9;for(let k=0;k<ARENA.n;k++){const tb=arenaTable(k),d=Math.abs(tb.x-p.x);if(d<bd){bd=d;p._side=tb.x<p.x?1:-1}}}
  items.push({k:p.y+(p.sit?(sitRow(p.x,p.y)<0?.1:-.1):0),d:()=>{drawn.set(p.uid,drawChar(g,P,p,u,dt,t))}})}
 for(const id of[...chars.keys()])if(!seen.has(id))chars.delete(id);
 items.sort((a,b)=>a.k-b.k);for(const it of items)it.d();
 // flying cakes
 for(let i=flying.length-1;i>=0;i--){const f2=flying[i];f2.k+=dt/f2.dur;if(f2.k>=1){flying.splice(i,1);if(f2.hit){splatAt(f2.x1,f2.y1);const v=f2.to&&chars.get(f2.to);if(v)v.hitT=performance.now()/1000}else puff(f2.x1,f2.y1);continue}
  const x=f2.x0+(f2.x1-f2.x0)*f2.k,y=f2.y0+(f2.y1-f2.y0)*f2.k;const[px,py]=P(x,y);const hgt=S*1.6+Math.sin(f2.k*Math.PI)*S*2.2-f2.k*S*(f2.hit?.2:1.6);
  g.fillStyle="rgba(0,0,0,.18)";g.beginPath();g.ellipse(px,py,S*.3,S*.1,0,0,7);g.fill();g.save();g.translate(px,py-hgt);g.rotate(f2.k*7);g.drawImage(CAKES[f2.v],-S*.5,-S*.5,S,S);g.restore()}
 // particles
 for(let i=parts.length-1;i>=0;i--){const q=parts[i];q.life-=dt;if(q.life<=0){parts.splice(i,1);continue}q.x+=q.vx*dt/S*PX*.6;q.y+=q.vy*dt/S*PX*.6;q.vh-=(q.conf?260:520)*dt;q.h=Math.max(0,q.h+q.vh*dt);if(q.h===0&&!q.dust){q.vx*=.8;q.vy*=.8}
  const[x,y]=P(q.x,q.y);g.globalAlpha=Math.min(1,q.life*2);g.fillStyle=q.c;if(q.conf){g.save();g.translate(x,y-q.h);g.rotate(q.rot+=dt*8);g.fillRect(-q.s/2,-q.s/4,q.s,q.s/2);g.restore()}else{g.beginPath();g.arc(x,y-q.h-(q.dust?q.s:0),q.s*(q.dust?1+(.45-q.life)*3:1),0,7);g.fill()}g.globalAlpha=1}
 // snow in arena
 if(inA){g.fillStyle="rgba(255,255,255,.85)";for(let i=0;i<70;i++){const sx=((i*137.5+t*.02*(1+i%3))%arenaBg.width),sy=((i*91.3+t*.05*(1+i%2))%arenaBg.height);g.beginPath();g.arc(sx,sy,1.5+(i%3),0,7);g.fill()}}
 // ---- screen-space labels ----
 g.setTransform(DPR,0,0,DPR,0,0);const W2S=(x,y)=>[ox+x*z,oy+y*z];
 const fs=Math.round(12.5);g.textAlign="center";g.textBaseline="middle";const font=`700 ${fs}px "Nunito",system-ui,"PingFang SC",sans-serif`;g.font=font;
 if(!inA){for(const tb of TABLES){const[x,y]=hallP(tb.cx,tb.y);const[a,b]=W2S(x,y-S*2.9);let near=false;if(meP){near=Math.abs(meP.x-tb.cx)<3.4*PX&&meP.y<tb.y+tb.h&&meP.y>tb.y-3.2*PX}
  const n=st.counts[tb.id]||0,lab=tb.name+(n?` · ${n}`:""),mine=st.myCh===tb.id;const w=g.measureText(lab).width+fs*1.6;g.globalAlpha=near?.35:.95;
  if(mine){const gg=g.createLinearGradient(0,b-fs,0,b+fs);gg.addColorStop(0,"#fff1b8");gg.addColorStop(1,"#e9b949");g.fillStyle=gg}else g.fillStyle="rgba(58,14,28,.9)";rr(g,a-w/2,b-fs*.9,w,fs*1.8,fs*.9);g.fill();g.strokeStyle="#e9c15a";g.lineWidth=1.5;g.stroke();g.fillStyle=mine?"#4a1408":"#ffe9b0";g.fillText(lab,a,b+1);g.globalAlpha=1}
  {const[x,y]=hallP(24.3*PX,6.3*PX);const[a,b]=W2S(x,y-GRAMO.height-S*.3);pill(g,"Jukebox · click me",a,b,fs*.9)}}
 const lab=[];for(const p of st.list){const d=drawn.get(p.uid);if(!d)continue;const[a,b]=W2S(d.x,d.top);lab.push({p,x:a,y:b-fs*1.1,z:p.y})}
 lab.sort((a,b)=>(a.p.me?1:0)-(b.p.me?1:0)||a.z-b.z);
 for(const{p,x,y}of lab){const nm=p.me?p.name+" (me)":p.name;g.font=font;const w=g.measureText(nm).width+fs*1.1;
  if(p.me){const gg=g.createLinearGradient(0,y-fs*.75,0,y+fs*.75);gg.addColorStop(0,"#fff1b8");gg.addColorStop(1,"#e9b949");g.fillStyle=gg}else g.fillStyle="rgba(34,12,20,.8)";rr(g,x-w/2,y-fs*.75,w,fs*1.5,fs*.75);g.fill();g.strokeStyle=p.team||(p.me?"rgba(120,70,10,.6)":"rgba(243,201,90,.55)");g.lineWidth=p.team?3:1.2;g.stroke();g.fillStyle=p.me?"#4a1408":"#fff3dc";g.fillText(nm,x,y+1);
  if(p.emo){const k=Math.min(1,(p.actT||0)*4),bob=Math.sin(t/160)*3;g.font=`${fs*2.2*k}px serif`;g.fillText(p.emo,x,y-fs*(st.bubbles[p.uid]&&st.bubbles[p.uid].until>Date.now()?4.2:2.4)+bob);g.font=font}
  if(st.unopened&&st.unopened[p.uid]){g.font=`${fs*1.2}px serif`;g.fillText("🎁",x+w/2+fs*.6,y-fs*.2+Math.sin(t/200)*2);g.font=font}
  const bb=st.bubbles[p.uid];if(bb&&bb.until>Date.now()){let tx2=bb.text;const max=fs*13;if(g.measureText(tx2).width>max){while(tx2.length&&g.measureText(tx2+"…").width>max)tx2=tx2.slice(0,-1);tx2+="…"}
   const bw=g.measureText(tx2).width+fs*1.4,by=y-fs*2.3;g.fillStyle="#ffffff";g.shadowColor="rgba(0,0,0,.18)";g.shadowBlur=8;rr(g,x-bw/2,by-fs*.9,bw,fs*1.8,fs*.9);g.fill();g.shadowBlur=0;
   g.beginPath();g.moveTo(x-6,by+fs*.85);g.lineTo(x+6,by+fs*.85);g.lineTo(x,by+fs*1.4);g.fill();g.fillStyle="#1a1210";g.fillText(tx2,x,by+1)}
  hitboxes.push({kind:"char",uid:p.uid,sx:true})}
 for(const[uid,d]of drawn)hitboxes.push({kind:"char",uid,x:d.x-d.w*.32,y:d.top,w:d.w*.64,h:d.h,z:0});
 for(let i=floats.length-1;i>=0;i--){const f2=floats[i],k=(performance.now()-f2.born)/1000;if(k>1.1){floats.splice(i,1);continue}const[x0,y0]=P(f2.x,f2.y);const[fx,fy]=W2S(x0,y0-AVH-S*.6-k*S*1.3);const sc=k<.15?.6+k/.15*.6:1.2-Math.min(.2,(k-.15));
  g.save();g.globalAlpha=k>.75?Math.max(0,1-(k-.75)/.35):1;g.font=`800 ${Math.round(fs*2.1*sc)}px Fredoka, Nunito, sans-serif`;g.lineWidth=5;g.strokeStyle="#4a0f22";g.strokeText(f2.text,fx,fy);g.fillStyle=f2.color;g.fillText(f2.text,fx,fy);g.restore()}
 og.clearRect(0,0,ov.width,ov.height)}
function pill(g,text,x,y,fs){g.font=`700 ${fs}px "Nunito",system-ui,sans-serif`;const w=g.measureText(text).width+fs*1.4;g.fillStyle="rgba(58,14,28,.9)";rr(g,x-w/2,y-fs*.9,w,fs*1.8,fs*.9);g.fill();g.strokeStyle="#e9c15a";g.lineWidth=1.2;g.stroke();g.fillStyle="#ffe9b0";g.fillText(text,x,y+1)}
function star(g,x,y,r,rot){g.save();g.translate(x,y);g.rotate(rot*.2);g.fillStyle="#ffd84a";g.strokeStyle="#fff3b0";g.lineWidth=2;g.beginPath();for(let i=0;i<10;i++){const a=i/10*Math.PI*2-Math.PI/2,rr2=i%2?r*.45:r;g.lineTo(Math.cos(a)*rr2,Math.sin(a)*rr2)}g.closePath();g.fill();g.stroke();g.restore()}
function drawTable(g,tb,t){const spr=tb._spr;const[x0,y0]=hallP(tb.x,tb.y);const sx=x0-S*.2,sy=y0-spr.hgt;g.drawImage(spr.c,sx,sy);
 const F=FOOD[tb.id],top=sy,dep=spr.top,cx=x0+3*S;
 const put=(e,x,y,sz)=>{g.font=`${sz}px serif`;g.textAlign="center";g.textBaseline="alphabetic";g.fillText(e,x,y)};
 // candelabras
 for(const s of[-1,1]){const bx=cx+s*1.9*S,by=top+dep*.5;g.fillStyle="#d9a83c";g.fillRect(bx-2,by-S*1.05,4,S*1.05);g.fillRect(bx-S*.35,by-S*.75,S*.7,3);for(const k of[-1,0,1]){const lx=bx+k*S*.32,ly=by-S*(k?0.78:1.05);g.fillStyle="#fff4e0";g.fillRect(lx-3,ly-S*.4,6,S*.4);const fh=S*.16*(.85+.3*Math.sin(t/70+k*2+s));g.fillStyle="#ffcf5a";g.beginPath();g.ellipse(lx,ly-S*.4-fh/2,3,fh/2,0,0,7);g.fill();glow(g,lx,ly-S*.45,S*.45,"rgba(255,200,110,A)",.35)}}
 // food (back row then front row)
 const n=F||FOOD_MAX;
 for(let i=0;i<n.wine;i++){const px=cx+(-2.6+i*1.04)*S,py=top+dep*(i%2?.15:.85);put("🍷",px,py,S*.36)}
 if(n.cake>0){put("🎂",cx,top+dep*.7,S*(.5+.35*n.cake/FOOD_MAX.cake))}
 for(let i=0;i<n.cupcake;i++)put("🧁",cx+S*(1.0+i*.3),top+dep*.6+(i%2)*5,S*.34);
 for(let i=0;i<Math.ceil(n.cookie/2);i++)put("🍪",cx-S*(1.0+i*.3),top+dep*.55+(i%2)*5,S*.3);
 if(n.roast>0)put("🍗",cx-S*2.4,top+dep*.75,S*(.3+.05*n.roast));
 for(let i=0;i<n.juice;i++)put("🥂",cx+S*(2.2+(i%2)*.3),top+dep*(.5+(i>>1)*.3),S*.28)}
function drawArenaTable(g,i,t){const tb=arenaTable(i),L=(tb.z1-tb.z0)/PX;const[x,y0]=arenaP(tb.x,tb.z0),[,y1]=arenaP(tb.x,tb.z1);const tw=tb.w/PX*S,th=S*.95,col=(arenaCols&&arenaCols[i])||"#c0394f";
 g.fillStyle="rgba(0,0,0,.22)";g.fillRect(x-tw/2+6,y0+6,tw,y1-y0+4);
 // inner side face (faux 3D)
 const inner=-tb.side;const fx=inner<0?x-tw/2:x+tw/2;const sk=g.createLinearGradient(0,y0-th,0,y1);sk.addColorStop(0,shade(col,.1));sk.addColorStop(1,shade(col,-.35));g.fillStyle=sk;
 g.beginPath();g.moveTo(fx,y0-th);g.lineTo(fx,y1-th);g.lineTo(fx+inner*S*.3,y1);g.lineTo(fx+inner*S*.3,y0);g.closePath();g.fill();
 // front face
 const ff=g.createLinearGradient(0,y1-th,0,y1);ff.addColorStop(0,shade(col,0));ff.addColorStop(1,shade(col,-.4));g.fillStyle=ff;g.fillRect(x-tw/2,y1-th,tw,th);g.fillStyle="#f3c95a";g.fillRect(x-tw/2,y1-th+4,tw,4);g.fillRect(x-tw/2,y1-6,tw,4);
 for(let k=0;k<tw;k+=12){g.fillStyle="#fffaf0";g.beginPath();g.arc(x-tw/2+k+6,y1-th,6,0,Math.PI);g.fill()}
 // top
 const tp=g.createLinearGradient(x-tw/2,0,x+tw/2,0);tp.addColorStop(0,"#f3ead8");tp.addColorStop(.5,"#fffdf6");tp.addColorStop(1,"#efe4cc");g.fillStyle=tp;rr(g,x-tw/2-4,y0-th,tw+8,y1-y0,6);g.fill();g.strokeStyle="#e0b04a";g.lineWidth=3;g.stroke();
 // garland along inner edge
 for(let k=0;k<=L*3;k++){const yy=y0-th+(y1-y0)*k/(L*3);g.fillStyle=k%2?"#2f7d46":"#1f6b3e";g.beginPath();g.arc(fx+inner*4,yy+4,6,0,7);g.fill();if(k%2===0){const c2=["#ff4b5c","#ffd45e","#5ed1ff","#7dff9a"][(k/2)%4];const on=(Math.floor(t/300)+k)%3!==0;glow(g,fx+inner*7,yy+8,10,c2==="#ff4b5c"?"rgba(255,75,92,A)":c2==="#ffd45e"?"rgba(255,212,94,A)":c2==="#5ed1ff"?"rgba(94,209,255,A)":"rgba(125,255,154,A)",on?.7:.15);g.fillStyle=c2;g.beginPath();g.arc(fx+inner*7,yy+8,3,0,7);g.fill()}}
 // cakes on gold stands
 const nC=arenaCakes[i]??6;for(let j=0;j<6;j++){if(j>=nC)continue;const yy=y0-th+(y1-y0)*(j+.6)/6.2;g.fillStyle="#d9a83c";g.fillRect(x-3,yy-S*.28,6,S*.28);g.beginPath();g.ellipse(x,yy-S*.28,S*.42,S*.08,0,0,7);g.fill();g.drawImage(CAKES[(j+i)%4],x-S*.5,yy-S*1.2,S,S)}
 // candles at ends
 for(const yy of[y0-th+8,y1-th-8]){g.fillStyle="#fff4e0";g.fillRect(x-tw/2+6,yy-S*.4,6,S*.4);glow(g,x-tw/2+9,yy-S*.5,S*.5,"rgba(255,200,110,A)",.5);g.fillStyle="#ffcf5a";g.beginPath();g.ellipse(x-tw/2+9,yy-S*.5,3,6,0,0,7);g.fill()}}

// ---------- picking ----------
function pick(cx,cy){if(!cv)return null;const r=cv.getBoundingClientRect();const sx=cx-r.left,sy=cy-r.top;const wx=(sx-view.ox)/view.z,wy=(sy-view.oy)/view.z;
 let best=null,bk=-1e9;for(const h of hitboxes){if(h.sx)continue;if(wx>=h.x&&wx<=h.x+h.w&&wy>=h.y&&wy<=h.y+h.h){const k=h.kind==="char"?h.y+h.h:0;if(h.kind==="char"&&k>bk){bk=k;best=h}else if(!best)best=h}}
 if(best)return best.kind==="char"?{kind:"char",uid:best.uid}:{kind:best.kind};
 if(view.inA){const x=(wx/S+arenaInfo.u0)*PX,y=((wy-arenaInfo.wall)/(S*K))*PX+ARENA.y0;return{kind:"floor",x,y}}
 const x=wx/S*PX,y=((wy-WALL)/(S*K)+3)*PX;return{kind:"floor",x,y}}

// ---------- thumbnails / preview ----------
const thumbCache={};
function thumb(look,full){const id=look&&look.av&&AVR[look.av]?look.av:null;if(id)return"avatars/"+id+(full?".webp?v=2":"_t.jpg");
 if(full)return"avatars/"+avOf(look)+".webp?v=2";const key=(look&&look.role)||"x";if(thumbCache[key])return thumbCache[key];const c=mk(96,96),g=c.getContext("2d");const gr=g.createRadialGradient(48,40,6,48,48,48);gr.addColorStop(0,"#fff6dc");gr.addColorStop(1,"#f0d9a6");g.fillStyle=gr;g.beginPath();g.arc(48,48,46,0,7);g.fill();g.font="52px serif";g.textAlign="center";g.textBaseline="middle";g.fillText(ROLE_E[key]||"🎄",48,52);return thumbCache[key]=c.toDataURL()}
function preview(canvas){let look=null;const g=canvas.getContext("2d");let last=performance.now();
 function loop(now){requestAnimationFrame(loop);if(!canvas.isConnected||canvas.offsetParent===null)return;const r=canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1);if(canvas.width!==Math.round(r.width*d)){canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d)}
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);if(!look)return;const id=avOf(look),im=avImg(id);if(!ok(im))return;const h=canvas.height*.92,w=h*AVR[id],t=now/1000;
  g.fillStyle="rgba(0,0,0,.18)";g.beginPath();g.ellipse(canvas.width/2,canvas.height*.965,w*.5,canvas.height*.025,0,0,7);g.fill();
  g.save();g.translate(canvas.width/2,canvas.height*.96);g.scale(1,1+Math.sin(t*2.2)*.008);g.rotate(Math.sin(t*1.3)*.015);g.drawImage(im,-w/2,-h,w,h);g.restore()}
 requestAnimationFrame(loop);return{set(l){look=l}}}

// animated pose card (podium): seq = [[sheet,frame,ms],...]
function posePreview(canvas,id,seq){let t0=performance.now();const g=canvas.getContext("2d");
 function loop(now){if(!canvas.isConnected)return;requestAnimationFrame(loop);const r=canvas.getBoundingClientRect();if(!r.width)return;const d=Math.min(2,devicePixelRatio||1),W=Math.round(r.width*d),H=Math.round(r.height*d);if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  g.clearRect(0,0,W,H);const tot=seq.reduce((a,q)=>a+q[2],0);let tt=(now-t0)%tot,q=seq[0];for(const x of seq){if(tt<x[2]){q=x;break}tt-=x[2]}
  const bob=Math.sin(now/260)*H*.008;
  if(hasKit(id)){const ki=kitImg(id,q[0]);if(ok(ki)){const b=kitRect(id,q[0],q[1]),m=KM[id],z=m&&!KIT_ATLAS[id]?m.z[q[0]][q[1]]:1,ax=m&&!KIT_ATLAS[id]?m.ax[q[0]][q[1]]:.5;const h=H*.95*z,w=h*b[2]/b[3];g.drawImage(ki,b[0],b[1],b[2],b[3],W/2-ax*w,H-h+bob,w,h);return}}
  const im=avImg(id);if(ok(im)){const h=H*.95,w=h*im.naturalWidth/im.naturalHeight;g.drawImage(im,W/2-w/2,H-h+bob,w,h)}}
 requestAnimationFrame(loop)}
window.W3={posePreview,DESK:{x:2.7*PX,y:13.9*PX},EGG:{x:2.5*PX,y:17.9*PX},AVATARS,floatText,setTableCakes,arenaTick(){},setScreen,setMusic(on){musicOn=on},setFood,FOOD_MAX,CHAIRS,ROLES,SKIN,HAIRC,HAIRS,TABLES,SOLID,WW,WH,PX,init,frame,pick,burst,thumb,preview,throwCake,splatAt,setPickups,setArena,arenaTable,throwZone,ARENA,is2D:true};
})();
