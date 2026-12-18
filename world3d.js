// Cozy 3D party hall and chunky original characters (three.js r149).
(function(){
const T3=THREE;
const ROLES=[
 {id:"santa",name:"Santa"},{id:"teacher",name:"Teacher"},{id:"doctor",name:"Doctor"},{id:"nurse",name:"Nurse"},
 {id:"manager",name:"Manager"},{id:"chef",name:"Chef"},{id:"engineer",name:"Engineer"},{id:"elf",name:"Elf"}];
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
for(const[px,py]of[[1.2,6.2],[38.8,6.2],[1.2,24.6],[38.8,24.6]])SOLID.push({x:(px-.7)*PX,y:(py-.7)*PX,w:1.4*PX,h:1.4*PX});

// ---------- helpers ----------
const matCache={};
function M(color,o={}){const k=color+JSON.stringify(o);if(!matCache[k])matCache[k]=new T3.MeshStandardMaterial({color,roughness:o.r??.75,metalness:o.m??0,emissive:o.e||"#000",emissiveIntensity:o.ei??1,transparent:!!o.op,opacity:o.op??1});return matCache[k]}
const geoCache={};
function G(key,fn){return geoCache[key]||(geoCache[key]=fn())}
const sph=(r,ws=20,hs=14)=>G("s"+r+ws,()=>new T3.SphereGeometry(r,ws,hs));
const cyl=(a,b,h,s=20)=>G("c"+a+b+h+s,()=>new T3.CylinderGeometry(a,b,h,s));
const box=(w,h,d)=>G("b"+w+h+d,()=>new T3.BoxGeometry(w,h,d));
function mesh(geo,mat,x=0,y=0,z=0,parent){const m=new T3.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;if(parent)parent.add(m);return m}
function rbox(w,h,d,r){return G("rb"+w+h+d+r,()=>{const s=new T3.Shape();const x=-w/2,y=-d/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
 const g=new T3.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:Math.min(r,.06),bevelSize:Math.min(r,.06),bevelSegments:3,curveSegments:6});g.rotateX(-Math.PI/2);g.translate(0,-h/2,0);return g})}

// ---------- characters ----------
const OUT={santa:{top:"#d8333a",pants:"#d8333a",shoe:"#3a2a22"},teacher:{top:"#5f9e6e",pants:"#5a5f80",shoe:"#7a4a2a"},
 doctor:{top:"#f7f7f4",pants:"#4c7fc0",shoe:"#4a4a4a"},nurse:{top:"#9fd3ec",pants:"#9fd3ec",shoe:"#f4f4f4"},
 manager:{top:"#34426a",pants:"#34426a",shoe:"#26262a"},chef:{top:"#fbfbf8",pants:"#45454f",shoe:"#26262a"},
 engineer:{top:"#ee9a3c",pants:"#4b5d78",shoe:"#e8e8e8"},waiter:{top:"#fbfbf8",pants:"#26262a",shoe:"#1d1d1d"},elf:{top:"#3fae66",pants:"#d8333a",shoe:"#8a4a22"}};
// ---------- AI avatar characters (billboard cut-outs) ----------
const AVR={"M01":0.297,"M02":0.304,"M03":0.311,"M04":0.332,"M05":0.308,"M06":0.31,"M07":0.324,"M08":0.311,"M09":0.317,"M10":0.289,"F01":0.447,"F02":0.257,"F03":0.406,"F04":0.26,"F05":0.443,"F06":0.335,"F07":0.264,"F08":0.293,"F09":0.274,"F10":0.443,"F11":0.263,"F12":0.412,"F13":0.256,"F14":0.562,"F15":0.335,"F16":0.279,"F17":0.321,"F18":0.422,"F19":0.425,"F20":0.436};
const AVATARS=Object.keys(AVR);const avTex={};let texLoader=null;
function avTexture(id){if(avTex[id])return avTex[id];texLoader=texLoader||new T3.TextureLoader();const t=texLoader.load("avatars/"+id+".webp?v=2");t.encoding=T3.sRGBEncoding;t.anisotropy=4;return avTex[id]=t}
let shadowTex=null;function blobTex(){if(shadowTex)return shadowTex;const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");const gr=g.createRadialGradient(32,32,2,32,32,31);gr.addColorStop(0,"rgba(40,20,10,.55)");gr.addColorStop(1,"rgba(40,20,10,0)");g.fillStyle=gr;g.fillRect(0,0,64,64);return shadowTex=new T3.CanvasTexture(c)}
const AV_H=3.0;
function makeAvatar(id){const r=AVR[id],h=AV_H,w=h*r;const root=new T3.Group(),tilt=new T3.Group(),body=new T3.Group();root.add(tilt);tilt.add(body);
 const geo=new T3.PlaneGeometry(w,h);geo.translate(0,h/2,0);
 const mat=new T3.MeshBasicMaterial({map:avTexture(id),color:"#fff6ea",transparent:true,alphaTest:.06,side:T3.DoubleSide,toneMapped:false});
 const pl=new T3.Mesh(geo,mat);body.add(pl);
 const sh=new T3.Mesh(new T3.PlaneGeometry(Math.max(.9,w*.95),.55),new T3.MeshBasicMaterial({map:blobTex(),transparent:true,depthWrite:false}));sh.rotation.x=-Math.PI/2;sh.position.y=.025;root.add(sh);
 root.userData={av:id,body,tilt,pl,shadow:sh,phase:Math.random()*6,lean:0};return root}
function animAvatar(c,moving,dt,t,st){const u=c.userData;st=st||{};const act=st.act,at=st.actT||0,sit=st.sit&&!moving;
 u.phase+=dt*(moving?12:2);let y=0,rz=0,sx=1,sy=1;
 if(moving){y=Math.abs(Math.sin(u.phase))*.12;rz=Math.sin(u.phase)*.045;sy=1-Math.abs(Math.cos(u.phase))*.025}
 else{sy=1+Math.sin(u.phase)*.008}
 if(sit){y=.55;sy*=.97}
 if(act==="happy"){y+=Math.abs(Math.sin(at*7))*.45;sy=1+Math.sin(at*14)*.03}
 if(act==="dance"){rz=Math.sin(at*8)*.13;y+=Math.abs(Math.sin(at*8))*.14}
 if(act==="wave"||act==="cheers"||act==="handshake"){rz=Math.sin(at*9)*.05;y+=Math.abs(Math.sin(at*9))*.05}
 if(act==="eat"){sy=1+Math.sin(at*9)*.02}
 if(act==="pick"){const q=Math.min(1,at/.6),b=Math.sin(q*Math.PI);sy*=1-.16*b;rz+=(st.side||1)*.22*b;y=Math.max(y,0)}
 const k=Math.min(1,dt*12);u.lean+=((st.lean||0)-u.lean)*k;
 u.body.position.y+=(y-u.body.position.y)*(moving||act==="happy"||act==="dance"?1:k);u.body.rotation.z=rz-u.lean*.06;u.body.scale.set(sx,sy,1);
 u.shadow.scale.setScalar(1-Math.min(.4,u.body.position.y*.6))}
function makeChar(look){if(look&&look.av&&AVR[look.av])return makeAvatar(look.av);
 const role=look.role||"teacher",O=OUT[role]||OUT.teacher,skin=SKIN[look.skin|0]||SKIN[0],hc=HAIRC[look.hairc|0]||HAIRC[0],hs=look.hair|0;
 const root=new T3.Group(),body=new T3.Group();root.add(body);
 const mSkin=M(skin,{r:.6}),mTop=M(O.top),mPants=M(O.pants),mShoe=M(O.shoe,{r:.5}),mHair=M(hc,{r:.55}),mWhite=M("#ffffff"),mBlack=M("#2a1e1a",{r:.3});
 // legs
 const legL=new T3.Group(),legR=new T3.Group();legL.position.set(-.15,.42,0);legR.position.set(.15,.42,0);body.add(legL,legR);
 for(const L of[legL,legR]){mesh(cyl(.1,.1,.3,12),mPants,0,-.17,0,L);const sh=mesh(sph(.13,14,10),mShoe,0,-.34,.04,L);sh.scale.set(1,.65,1.35)}
 // torso
 const torso=mesh(sph(.38,24,18),mTop,0,.72,0,body);torso.scale.set(1,1.02,.86);
 // arms
 const armL=new T3.Group(),armR=new T3.Group();armL.position.set(-.36,.92,0);armR.position.set(.36,.92,0);body.add(armL,armR);
 for(const[A,s]of[[armL,-1],[armR,1]]){const a=mesh(cyl(.085,.08,.34,12),mTop,0,-.15,0,A);A.rotation.z=s*.35;mesh(sph(.09,12,10),mSkin,0,-.34,0,A)}
 // head
 const head=new T3.Group();head.position.set(0,1.42,0);body.add(head);
 const hd=mesh(sph(.5,28,20),mSkin,0,0,0,head);hd.scale.set(1,.94,.95);
 const eyes=[],heyes=[];
 for(const s of[-1,1]){const e=mesh(sph(.065,12,10),mBlack,s*.17,.02,.44,head);e.scale.set(1,1.35,.6);eyes.push(e,mesh(sph(.022,8,6),mWhite,s*.17+.02,.06,.48,head));
  const he=mesh(G("heye",()=>new T3.TorusGeometry(.06,.02,6,12,Math.PI)),mBlack,s*.17,0,.455,head);he.visible=false;heyes.push(he);
  const ch=mesh(sph(.075,12,8),M("#ff9aa2",{r:.9}),s*.29,-.12,.38,head);ch.scale.set(1,.6,.4)}
 const mo=mesh(G("mouth",()=>new T3.TorusGeometry(.05,.014,6,12,Math.PI)),mBlack,0,-.12,.465,head);mo.rotation.z=Math.PI;
 const hm=mesh(G("hmouth",()=>new T3.CircleGeometry(.09,14,Math.PI,Math.PI)),M("#b83040",{r:.6}),0,-.1,.468,head);hm.visible=false;
 // props
 const glass=new T3.Group();glass.position.set(0,-.4,0);glass.rotation.x=2.2;glass.visible=false;armR.add(glass);
 mesh(cyl(.09,.035,.16,12),M("#dfeef7",{r:.1,op:.5}),0,.2,0,glass);mesh(cyl(.075,.035,.09,12),M("#9a1830",{r:.2}),0,.17,0,glass);mesh(cyl(.014,.014,.14,6),M("#dfeef7",{op:.5}),0,.06,0,glass);
 const held=new T3.Group();held.position.set(0,-.42,.07);armR.add(held);
 const tray=new T3.Group();tray.position.set(0,-.4,.15);tray.visible=false;armL.add(tray);mesh(cyl(.32,.32,.025,24),M("#d8dde3",{m:.7,r:.25}),0,0,0,tray);
 mesh(cyl(.07,.06,.16,12),M("#fffaf0",{r:.4}),-.1,.09,0,tray);mesh(cyl(.06,.06,.01,12),M("#6b3a1e"),-.1,.17,0,tray);mesh(cyl(.06,.03,.12,10),M("#f2d27a",{op:.8}),.12,.1,.05,tray);
 const gift=new T3.Group();gift.position.set(0,.92,.5);gift.visible=false;body.add(gift);
 mesh(rbox(.42,.36,.36,.05),M("#d8333a",{r:.5}),0,0,0,gift);mesh(box(.44,.38,.08),M("#ffd45e"),0,0,0,gift);mesh(box(.08,.38,.38),M("#ffd45e"),0,0,0,gift);mesh(G("bow2",()=>new T3.TorusGeometry(.08,.035,6,12)),M("#ffd45e"),0,.24,0,gift);
 // hair
 const cap=mesh(G("cap",()=>new T3.SphereGeometry(.53,28,16,0,Math.PI*2,0,Math.PI*.42)),mHair,0,.02,-.02,head);cap.rotation.x=-.32;
 const back=mesh(G("hb",()=>new T3.SphereGeometry(.52,24,16,Math.PI*.15,Math.PI*.7,Math.PI*.2,Math.PI*.45)),mHair,0,0,-.03,head);back.rotation.y=Math.PI;
 if(hs===1){const l=mesh(rbox(.9,.55,.35,.12),mHair,0,-.42,-.18,head);for(const s of[-1,1]){mesh(cyl(.1,.12,.5,10),mHair,s*.44,-.25,.05,head)}}
 if(hs===2){mesh(sph(.2,16,12),mHair,0,.52,-.1,head)}
 if(hs===3){const p=mesh(sph(.16,14,10),mHair,0,-.12,-.55,head);p.scale.set(1,1.8,1);mesh(sph(.07,10,8),M("#e85a6a"),0,.1,-.5,head)}
 if(hs===4){for(let i=0;i<9;i++){const a=i/9*Math.PI*2;mesh(sph(.16,12,10),mHair,Math.cos(a)*.42,.18+Math.sin(i*1.7)*.05,Math.sin(a)*.38-.06,head)}}
 // role accessories
 if(role==="santa"){const hat=mesh(G("santahat",()=>new T3.ConeGeometry(.42,.7,20)),M("#d8333a"),0,.62,-.08,head);hat.rotation.set(-.35,0,.15);
  const brim=mesh(G("brim",()=>new T3.TorusGeometry(.42,.1,10,24)),mWhite,0,.35,-.02,head);brim.rotation.x=Math.PI/2+.32;
  mesh(sph(.12,12,10),mWhite,.12,.95,-.25,head);
  const beard=mesh(sph(.36,20,14),mWhite,0,-.28,.22,head);beard.scale.set(1.05,.85,.6);
  const mus=mesh(sph(.12,12,8),mWhite,0,-.08,.45,head);mus.scale.set(1.6,.6,.6);
  const belt=mesh(cyl(.35,.37,.08,24),mBlack,0,.6,0,body);belt.scale.z=.86;mesh(box(.12,.1,.05),M("#f2c94c",{m:.4,r:.3}),0,.6,.33,body);
  const trim=mesh(cyl(.37,.36,.06,24),mWhite,0,.38,0,body);trim.scale.z=.88}
 if(role==="teacher"){for(const s of[-1,1]){const g=mesh(G("glass",()=>new T3.TorusGeometry(.1,.018,8,16)),mBlack,s*.17,.02,.47,head)}mesh(box(.1,.018,.02),mBlack,0,.03,.48,head);
  const bk=mesh(box(.24,.3,.07),M("#b8323a"),0,-.38,.08,armR);bk.rotation.z=-.35}
 if(role==="doctor"){mesh(box(.12,.42,.05),M("#7aaee0"),0,.76,.32,body);const st=mesh(G("steth",()=>new T3.TorusGeometry(.2,.022,8,20,Math.PI)),M("#555",{m:.5,r:.3}),0,.95,.2,body);st.rotation.set(-.5,0,Math.PI);mesh(sph(.05,10,8),M("#999",{m:.6,r:.3}),.1,.72,.33,body)}
 if(role==="nurse"){const c=mesh(rbox(.42,.14,.26,.05),mWhite,0,.5,.0,head);c.rotation.x=-.3;mesh(box(.1,.03,.03),M("#e04848"),0,.53,.13,head);mesh(box(.03,.1,.03),M("#e04848"),0,.53,.13,head)}
 if(role==="manager"){mesh(box(.16,.18,.05),mWhite,0,.98,.28,body);const tie=mesh(box(.07,.32,.04),M("#c8323a"),0,.8,.33,body);mesh(box(.1,.06,.04),M("#c8323a"),0,.95,.31,body)}
 if(role==="chef"){mesh(cyl(.33,.3,.32,20),mWhite,0,.62,-.05,head);mesh(sph(.38,18,12),mWhite,0,.85,-.05,head).scale.set(1,.7,1);
  for(const y of[.85,.7]){mesh(sph(.035,8,6),M("#bbb"),-.1,y,.32,body);mesh(sph(.035,8,6),M("#bbb"),.1,y,.32,body)}const sc=mesh(cyl(.3,.3,.08,20),M("#d8333a"),0,1.05,0,body);sc.scale.z=.8}
 if(role==="engineer"){const hh=mesh(G("hard",()=>new T3.SphereGeometry(.55,24,12,0,Math.PI*2,0,Math.PI*.45)),M("#f5c842",{r:.4}),0,.06,0,head);hh.rotation.x=-.15;
  const bb=mesh(cyl(.62,.62,.04,24),M("#f5c842",{r:.4}),0,.2,.05,head);bb.scale.z=.8;mesh(box(.3,.18,.05),M("#c8792a"),0,.6,.32,body)}
 if(role==="waiter"){const v=mesh(sph(.385,24,18),M("#2a2a33"),0,.7,0,body);v.scale.set(1.01,.9,.87);mesh(box(.14,.5,.06),M("#fbfbf8"),0,.78,.34,body);
  mesh(box(.08,.06,.05),M("#c8323a"),-.06,1.0,.33,body);mesh(box(.08,.06,.05),M("#c8323a"),.06,1.0,.33,body);mesh(sph(.03,8,6),M("#c8323a"),0,1.0,.35,body);
  for(const y of[.82,.68])mesh(sph(.025,8,6),M("#f2c94c",{m:.5,r:.3}),0,y,.37,body);const tw=mesh(box(.06,.36,.02),M("#ffffff"),-.08,-.18,.08,armL)}
 if(role==="elf"){const hat=mesh(G("elfhat",()=>new T3.ConeGeometry(.45,.8,20)),M("#3fae66"),0,.66,-.1,head);hat.rotation.set(-.5,0,-.25);
  mesh(sph(.1,12,10),M("#f2c94c",{e:"#a07010",ei:.3}),-.2,1.0,-.42,head);for(const s of[-1,1]){const ear=mesh(G("ear",()=>new T3.ConeGeometry(.08,.25,10)),mSkin,s*.5,.05,0,head);ear.rotation.z=-s*1.2}
  const belt=mesh(cyl(.35,.37,.07,24),mBlack,0,.6,0,body);belt.scale.z=.86;mesh(box(.12,.1,.05),M("#f2c94c",{m:.4,r:.3}),0,.6,.33,body)}
 root.userData={held,heldKey:"",tray,body,head,legL,legR,armL,armR,eyes,heyes,mo,hm,glass,gift,phase:Math.random()*6,yaw:0};
 root.traverse(o=>{if(o.isMesh)o.castShadow=true});
 return root}
const HAPPY={cheers:1,wave:1,happy:1,dance:1,gift:1,eat:1};
function makeProp(k){const g=new T3.Group();const glass=M("#e8f4ff",{r:.1,op:.5});
 if(k==="cake"){mesh(cyl(.12,.12,.015,16),M("#ffffff"),0,0,0,g);const w=mesh(box(.16,.12,.12),M("#ffd6de"),0,.07,0,g);mesh(box(.16,.03,.12),M("#ffffff"),0,.14,0,g);mesh(sph(.03,8,6),M("#e03040"),0,.17,0,g)}
 else if(k==="cupcake"){mesh(cyl(.07,.055,.1,12),M("#f6a6b8"),0,.05,0,g);mesh(sph(.08,12,8),M("#fffaf0"),0,.12,0,g);mesh(sph(.025,8,6),M("#e03040"),0,.19,0,g)}
 else if(k==="cookie"||k==="gingerbread"){if(k==="cookie"){const c=mesh(cyl(.09,.09,.025,14),M("#c98a4a"),0,.05,0,g);c.rotation.x=Math.PI/2}else{mesh(box(.12,.14,.03),M("#b8743a"),0,.06,0,g);mesh(sph(.06,10,8),M("#b8743a"),0,.17,0,g).scale.z=.4;mesh(box(.12,.015,.035),M("#ffffff"),0,.08,0,g)}}
 else if(k==="roast"){const d=mesh(cyl(.06,.035,.18,10),M("#c0702e"),0,.08,0,g);mesh(sph(.075,10,8),M("#c0702e"),0,.15,0,g);mesh(cyl(.015,.015,.08,6),M("#fffaf0"),0,-.03,0,g);mesh(sph(.025,6,6),M("#fffaf0"),0,-.08,0,g)}
 else if(k==="juice"||k==="eggnog"){mesh(cyl(.07,.06,.2,14),glass,0,.1,0,g);mesh(cyl(.062,.056,.15,14),M(k==="juice"?"#ff9a2a":"#f6e6b0"),0,.08,0,g)}
 else if(k==="wine"||k==="champagne"){const c=k==="wine"?"#9a1830":"#f2d27a";if(k==="wine"){mesh(cyl(.08,.035,.14,12),glass,0,.2,0,g);mesh(cyl(.07,.035,.08,12),M(c),0,.17,0,g)}else{mesh(cyl(.04,.03,.2,10),glass,0,.2,0,g);mesh(cyl(.036,.028,.14,10),M(c),0,.18,0,g)}mesh(cyl(.012,.012,.12,6),glass,0,.06,0,g);mesh(cyl(.05,.05,.015,10),glass,0,0,0,g)}
 else if(k==="cocoa"||k==="coffee"||k==="mulled"){const col={cocoa:"#fffaf0",coffee:"#3b7dc4",mulled:"#c8323a"}[k];mesh(cyl(.08,.07,.17,14),M(col,{r:.4}),0,.085,0,g);mesh(cyl(.072,.072,.01,14),M(k==="cocoa"?"#7a4a2a":k==="coffee"?"#3a2418":"#7a1020"),0,.165,0,g);
  mesh(G("handle2",()=>new T3.TorusGeometry(.05,.016,6,10)),M(col),.1,.09,0,g);if(k==="cocoa"){mesh(sph(.025,6,6),M("#ffffff"),.02,.18,0,g);mesh(sph(.022,6,6),M("#ffe0e8"),-.02,.18,.02,g)}if(k==="mulled")mesh(cyl(.04,.04,.01,10),M("#ff9030"),.03,.18,0,g).rotation.z=.6}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function animChar(c,moving,dt,t,st){const u=c.userData;if(u.av)return animAvatar(c,moving,dt,t,st);st=st||{};const act=st.act,at=st.actT||0,sit=st.sit&&!moving;
 u.phase+=dt*(moving?11:2.2);const s=Math.sin(u.phase);
 const L=(o,k,v)=>{o[k]+=(v-o[k])*Math.min(1,dt*14)};
 let lL=0,lR=0,aL=0,aR=0,azL=-.35,azR=.35,by=s*.015,bz=0,bry=0;
 if(moving){lL=s*.6;lR=-s*.6;aL=-s*.55;aR=s*.55;by=Math.abs(Math.cos(u.phase))*.08;bz=s*.06}
 if(sit){lL=lR=-1.45;by=.2;aL=aR=-.5}
 if(act==="cheers"){aR=-2.1+Math.sin(at*9)*.15;azR=.1}
 if(act==="handshake"){aR=-1.4+Math.sin(at*16)*.2;azR=.05}
 if(act==="wave"){aR=-2.9;azR=.35+Math.sin(at*11)*.45}
 if(act==="happy"){aL=aR=-2.7;azL=-.5;azR=.5;if(!sit)by=Math.abs(Math.sin(at*7))*.35}
 if(act==="dance"){aL=-2.6+Math.sin(at*8)*.6;aR=-.6-Math.sin(at*8)*.6;bry=at*5;if(!sit){by=Math.abs(Math.sin(at*8))*.12;lL=Math.sin(at*8)*.4;lR=-lL}bz=Math.sin(at*4)*.12}
 if(act==="gift"){aL=aR=-1.25;azL=-.15;azR=.15}
 if(act==="eat"){const cyc=(at*1.4)%1;aR=cyc<.5?-2.35-Math.sin(cyc*Math.PI*2)*.25:-1.3;azR=.05;u.head.rotation.x=cyc<.5?Math.sin(cyc*Math.PI*4)*.08:0}else u.head.rotation.x*=.8;
 if(act==="serve"){aL=-1.45;azL=-.1}
 L(u.legL.rotation,"x",lL);L(u.legR.rotation,"x",lR);L(u.armL.rotation,"x",aL);L(u.armR.rotation,"x",aR);L(u.armL.rotation,"z",azL);L(u.armR.rotation,"z",azR);
 u.body.position.y=moving||act==="happy"||act==="dance"?by:u.body.position.y+(by-u.body.position.y)*Math.min(1,dt*10);u.body.rotation.z=bz;u.body.rotation.y=act==="dance"?bry:0;
 u.head.rotation.z=moving?0:Math.sin(u.phase*.5)*.04;
 const hap=!!HAPPY[act];for(const e of u.eyes)e.visible=!hap;for(const e of u.heyes)e.visible=hap;u.mo.visible=!hap;u.hm.visible=hap;
 u.glass.visible=act==="cheers";u.gift.visible=act==="gift";u.tray.visible=act==="serve";
 const want=act==="eat"&&st.item?st.item:"";if(want!==u.heldKey){u.held.clear();if(want)u.held.add(makeProp(want));u.heldKey=want}
 u.held.rotation.x=-u.armR.rotation.x;u.tray.rotation.x=-u.armL.rotation.x}

// ---------- textures ----------
function canvasTex(w,h,draw){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new T3.CanvasTexture(c);t.encoding=T3.sRGBEncoding;t.anisotropy=4;return t}
const floorTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle="#6b4126";g.fillRect(0,0,w,h);const cols=["#7a4a2b","#6e4227","#83512f","#663c22","#76472a","#8a5733"];const L=128,Wd=32;
 for(let y=-L;y<h+L;y+=Wd*2)for(let x=-L;x<w+L;x+=Wd*2){for(const flip of[0,1]){g.save();g.translate(x+(flip?Wd:0),y+(flip?Wd:0));g.rotate(flip?-Math.PI/4:Math.PI/4);g.fillStyle=cols[(Math.abs(x*7+y*3+flip*5)/32|0)%6];g.fillRect(0,0,L*.7,Wd-2);g.fillStyle="rgba(255,230,200,.06)";g.fillRect(4,4,L*.6,3);g.fillStyle="rgba(30,15,5,.35)";g.fillRect(0,Wd-3,L*.7,2);g.restore()}}
 const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,"rgba(255,220,170,.05)");gr.addColorStop(1,"rgba(0,0,0,.08)");g.fillStyle=gr;g.fillRect(0,0,w,h)});
floorTex.wrapS=floorTex.wrapT=T3.RepeatWrapping;floorTex.repeat.set(8,5.2);
const wallTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle="#1f4a3a";g.fillRect(0,0,w,h);g.fillStyle="rgba(232,200,120,.16)";for(let y=0;y<h;y+=64)for(let x=(y/64%2)*32;x<w;x+=64){g.beginPath();g.ellipse(x+16,y+32,9,20,0,0,7);g.fill();g.beginPath();g.ellipse(x+16,y+14,4,6,0,0,7);g.fill();g.beginPath();g.ellipse(x+16,y+50,4,6,0,0,7);g.fill()}g.fillStyle="rgba(232,200,120,.25)";for(let x=0;x<w;x+=64)g.fillRect(x,0,1.5,h)});
wallTex.wrapS=wallTex.wrapT=T3.RepeatWrapping;wallTex.repeat.set(8,1.4);
const rugTex=canvasTex(512,512,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,40,w/2,h/2,w*.7);gr.addColorStop(0,"#9c2232");gr.addColorStop(1,"#5e0f1e");g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.strokeStyle="#d9b050";g.lineWidth=12;g.strokeRect(20,20,w-40,h-40);g.lineWidth=3;g.strokeRect(42,42,w-84,h-84);g.strokeRect(54,54,w-108,h-108);
 g.fillStyle="#d9b050";for(let i=0;i<18;i++){const t=i/17;for(const[x,y]of[[48+t*(w-96),31],[48+t*(w-96),h-31],[31,48+t*(h-96)],[w-31,48+t*(h-96)]]){g.beginPath();g.arc(x,y,4,0,7);g.fill()}}
 g.save();g.translate(w/2,h/2);g.strokeStyle="rgba(217,176,80,.55)";g.lineWidth=3;for(let k=0;k<8;k++){g.rotate(Math.PI/4);g.beginPath();g.ellipse(0,-70,26,60,0,0,7);g.stroke()}g.beginPath();g.arc(0,0,34,0,7);g.stroke();g.restore();
 g.fillStyle="rgba(255,255,255,.04)";for(let i=0;i<5000;i++)g.fillRect(Math.random()*w,Math.random()*h,1,1)});
const winCanvas=document.createElement("canvas");winCanvas.width=128;winCanvas.height=128;const winTex=new T3.CanvasTexture(winCanvas);winTex.encoding=T3.sRGBEncoding;
const flakes=Array.from({length:50},()=>({x:Math.random()*128,y:Math.random()*128,v:6+Math.random()*12,s:1+Math.random()*2}));
function drawWin(dt){const g=winCanvas.getContext("2d");const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,"#25386a");gr.addColorStop(1,"#4e6aa0");g.fillStyle=gr;g.fillRect(0,0,128,128);
 g.fillStyle="#1f3a2c";for(let i=0;i<5;i++){g.beginPath();g.moveTo(i*30,110);g.lineTo(i*30+14,70);g.lineTo(i*30+28,110);g.fill()}g.fillStyle="#f2f6ff";g.fillRect(0,108,128,20);
 g.fillStyle="#fff";for(const f of flakes){f.y+=f.v*dt;if(f.y>128){f.y=-3;f.x=Math.random()*128}g.beginPath();g.arc(f.x,f.y,f.s,0,7);g.fill()}winTex.needsUpdate=true}

// ---------- scene ----------
const N3=7,allSigns=[],treeBulbs=[];let treeGroup,treeLights=[],recordPlayer,rpDisc,musicOn=false;let renderer,scene,camera,overlay,og,fireLight,twinkles=[],flames=[],chars=new Map(),floor,sparks=[],signs=[];
const camTarget=new T3.Vector3(20,0,15);
function init(canvas,ov){overlay=ov;og=ov.getContext("2d");
 renderer=new T3.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T3.PCFSoftShadowMap;renderer.outputEncoding=T3.sRGBEncoding;renderer.toneMapping=T3.NoToneMapping;
 scene=new T3.Scene();scene.background=new T3.Color("#1a0f12");scene.fog=new T3.Fog("#1a0f12",32,62);
 camera=new T3.PerspectiveCamera(36,1,.5,200);
 scene.add(new T3.HemisphereLight("#ffe9cc","#4a2a1a",.5));
 const sun=new T3.DirectionalLight("#ffd9a8",.68);sun.position.set(14,26,30);sun.target.position.set(20,0,13);scene.add(sun,sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-26,right:26,top:20,bottom:-20,near:1,far:80});sun.shadow.bias=-.0008;sun.shadow.normalBias=.03;sun.shadow.radius=4;
 fireLight=new T3.PointLight("#ff9a4a",1.4,14,1.6);fireLight.position.set(3.5,1.4,4.8);scene.add(fireLight);
 const treeLight=new T3.PointLight("#ffd890",.9,12,1.8);treeLight.position.set(20,3,7);scene.add(treeLight);
 buildRoom();buildScreen();buildEntrance();resize();if(document.fonts)document.fonts.ready.then(()=>{for(const s of allSigns){if(s.userData.table)s.userData.label=null;else{s.userData.label=null;updateSign(s,s.userData.text,false)}}});new ResizeObserver(resize).observe(canvas)}
function resize(){const c=renderer.domElement,r=c.getBoundingClientRect();if(!r.width)return;renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();
 const d=devicePixelRatio||1;overlay.width=r.width*d;overlay.height=r.height*d}
let _cg=null;const candleGlows=[];function candleGlow(){if(_cg)return _cg;_cg=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.25,"rgba(255,255,255,.6)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,w,h)});return _cg}
const bulbCols=["#ffd34d","#ff5a5a","#7ad0ff","#ffffff","#8dff9a"];
function imgTex(u){texLoader=texLoader||new T3.TextureLoader();const t=texLoader.load(u);t.encoding=T3.sRGBEncoding;t.anisotropy=4;return t}
function buildRoom(){
 floor=mesh(new T3.PlaneGeometry(40,26),new T3.MeshStandardMaterial({map:floorTex,roughness:.45,metalness:.08}),20,0,13,scene);floor.rotation.x=-Math.PI/2;floor.castShadow=false;
 const rug=mesh(new T3.PlaneGeometry(14,15.5),new T3.MeshStandardMaterial({map:rugTex,roughness:.95}),20,.01,16.2,scene);rug.rotation.x=-Math.PI/2;rug.castShadow=false;
 // walls
 const wm=new T3.MeshStandardMaterial({map:wallTex,roughness:.9});
 const back=mesh(box(40,7,.4),wm,20,3.5,3,scene);back.castShadow=false;
 {const ht=imgTex('assets/hallwall.jpg?v=1');ht.wrapS=T3.RepeatWrapping;ht.repeat.set(3,1);const pw=mesh(new T3.PlaneGeometry(40,7.02),new T3.MeshBasicMaterial({map:ht,color:'#d9cfc4',toneMapped:false}),20,3.51,3.21,scene);pw.castShadow=pw.receiveShadow=false}
 for(const x of[0,40]){const s=mesh(box(.4,3,23),wm,x,1.5,14.5,scene);s.castShadow=false}

 mesh(box(40,.12,.3),M("#d9b050",{r:.3,m:.6}),20,7.0,3.3,scene);
 for(const x of[0,40]){mesh(box(.5,1,23),M("#3a2216",{r:.5}),x,.5,14.5,scene);mesh(box(.55,.08,23),M("#d9b050",{r:.3,m:.6}),x,1.04,14.5,scene)}
 // fireplace
 const fp=new T3.Group();fp.position.set(3.6,0,3.6);scene.add(fp);
 mesh(rbox(4,2.6,1.4,.12),M("#b5a49a",{r:.95}),0,1.3,0,fp);mesh(box(4.6,.3,1.7),M("#8a5a35"),0,2.7,0,fp);mesh(box(2.4,1.6,.2),M("#2a1a14"),0,.85,.62,fp);
 for(let i=0;i<5;i++){const f=mesh(G("flame",()=>new T3.ConeGeometry(.22,.7,10)),new T3.MeshStandardMaterial({color:i%2?"#ffb43a":"#ff6a2a",emissive:i%2?"#ffb43a":"#ff6a2a",emissiveIntensity:1.6}),-.7+i*.35,.45,.6,fp);f.castShadow=false;flames.push(f)}
 mesh(cyl(.12,.12,1.6,10),M("#6b4226"),0,.15,.6,fp).rotation.z=Math.PI/2;
 for(const sx of[-1.4,0,1.4]){const st=new T3.Group();st.position.set(sx,2.2,.8);fp.add(st);mesh(rbox(.35,.15,.5,.08),M("#d8333a"),0,0,0,st).rotation.x=Math.PI/2;mesh(rbox(.45,.12,.3,.08),M("#d8333a"),.08,-.35,0,st).rotation.x=Math.PI/2;mesh(box(.4,.14,.16),M("#ffffff"),0,.25,0,st)}
 mesh(sph(.12,8,6),M("#f2c94c",{e:"#a07010",ei:.4}),-1.6,3,.2,fp);mesh(cyl(.08,.08,.4,8),M("#fff4e0",{e:"#ffd080",ei:.3}),1.5,3.05,0,fp);
 // tree
 const tr=new T3.Group();tr.position.set(20,0,5.4);scene.add(tr);
 mesh(cyl(.3,.35,1,10),M("#7a4a2a"),0,.5,0,tr);mesh(cyl(.9,.75,.7,16),M("#c8323a"),0,.35,0,tr);
 const tg=[[2.4,1.8,1.6],[2,1.7,2.7],[1.55,1.6,3.7],[1.05,1.4,4.6]];
 for(const[r,h,y]of tg){mesh(G("cone"+r,()=>new T3.ConeGeometry(r,h,18)),M("#0f4228",{r:.85}),0,y,0,tr);mesh(G("cone2"+r,()=>new T3.ConeGeometry(r*.92,h*.9,18)),M("#16532f",{r:.85}),0,y+.12,0,tr)}
 const star=mesh(G("star",()=>new T3.OctahedronGeometry(.45)),new T3.MeshStandardMaterial({color:"#ffd34d",emissive:"#ffc020",emissiveIntensity:1.2,metalness:.3,roughness:.3}),0,5.6,0,tr);tr.userData.star=star;
 for(let i=0;i<42;i++){const lv=i%4,[r,h,y]=tg[lv];const f=.25+((i*.37)%1)*.6,a=i*2.4;const rr=r*(1-f)*.95+.05,yy=y-h/2+f*h*.95;const c=bulbCols[i%5];
  const o=mesh(sph(i%3?.1:.16,10,8),new T3.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:i%3?1:.25,roughness:.3,metalness:.2}),Math.cos(a)*rr,yy,Math.sin(a)*rr,tr);if(i%3)twinkles.push(o)}
 // spiral light string with glow halos
 const glowTex=candleGlow()||canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.25,"rgba(255,255,255,.6)");gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,w,h)});
 const N=70;for(let i=0;i<N;i++){const f=i/N,yy=.9+f*4.4,rr=2.25*(1-f)+.18,a=f*Math.PI*2*5.5;const c=bulbCols[i%5];
  const bm=new T3.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1});const b=mesh(sph(.075,8,6),bm,Math.cos(a)*rr,yy,Math.sin(a)*rr,tr);b.castShadow=false;
  const sp=new T3.Sprite(new T3.SpriteMaterial({map:glowTex,color:c,transparent:true,depthWrite:false,blending:T3.AdditiveBlending,opacity:.55}));sp.scale.set(.45,.45,1);sp.position.copy(b.position);tr.add(sp);treeBulbs.push({b,sp,i,f})}
 const starGlow=new T3.Sprite(new T3.SpriteMaterial({map:glowTex,color:"#ffd34d",transparent:true,depthWrite:false,blending:T3.AdditiveBlending,opacity:.9}));starGlow.scale.set(2.2,2.2,1);starGlow.position.set(0,5.6,0);tr.add(starGlow);tr.userData.starGlow=starGlow;treeGroup=tr;
 treeLights=[new T3.PointLight("#ff6a6a",0,7,2),new T3.PointLight("#6ab8ff",0,7,2)];treeLights[0].position.set(-1.5,2.5,1.8);treeLights[1].position.set(1.5,3.2,1.8);treeLights.forEach(l=>tr.add(l));
 // record player (gramophone) beside the tree
 const rp=new T3.Group();rp.position.set(24.3,0,6.3);rp.rotation.y=-.5;scene.add(rp);recordPlayer=rp;
 mesh(rbox(1.5,.9,1.1,.08),M("#8a4f2c",{r:.6}),0,.45,0,rp);mesh(rbox(1.6,.12,1.2,.06),M("#6b3a1e",{r:.5}),0,.95,0,rp);
 for(const x of[-.6,.6])for(const z of[-.4,.4])mesh(cyl(.06,.05,.12,8),M("#3a2418"),x,.04,z,rp);
 mesh(box(1.2,.5,.04),M("#a8683a"),0,.48,.56,rp);mesh(cyl(.09,.09,.04,12),M("#f2c94c",{m:.6,r:.3}),-.4,.48,.58,rp).rotation.x=Math.PI/2;mesh(cyl(.09,.09,.04,12),M("#f2c94c",{m:.6,r:.3}),.4,.48,.58,rp).rotation.x=Math.PI/2;
 const disc=new T3.Group();disc.position.set(-.1,1.04,.05);rp.add(disc);rpDisc=disc;mesh(cyl(.5,.5,.03,32),M("#1e1a1a",{r:.35}),0,0,0,disc);mesh(cyl(.17,.17,.035,20),M("#d8333a"),0,.002,0,disc);mesh(box(.06,.04,.3),M("#f6ecd8"),0,.004,.08,disc);
 mesh(cyl(.04,.04,.12,8),M("#c9a24a",{m:.6,r:.3}),.55,1.08,-.35,rp);const arm=mesh(box(.05,.04,.65),M("#c9a24a",{m:.6,r:.3}),.4,1.14,-.05,rp);arm.rotation.y=.5;
 const horn=new T3.Group();horn.position.set(.45,1.1,-.35);rp.add(horn);mesh(cyl(.06,.06,.7,10),M("#c9a24a",{m:.7,r:.3}),0,.35,0,horn);
 const bell=mesh(G("horn",()=>new T3.CylinderGeometry(.75,.05,1.1,28,1,true)),new T3.MeshStandardMaterial({color:"#e0b050",metalness:.7,roughness:.3,side:T3.DoubleSide}),0,.95,.45,horn);bell.rotation.x=-1.0;
 const notes=[];for(let i=0;i<3;i++){const c=document.createElement("canvas");c.width=c.height=64;const g=c.getContext("2d");g.fillStyle="#7a3a1a";g.font="52px serif";g.textAlign="center";g.textBaseline="middle";g.fillText(i%2?"♪":"♫",32,34);
  const tx=new T3.CanvasTexture(c);const sp=new T3.Sprite(new T3.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));sp.scale.set(.5,.5,1);sp.visible=false;rp.add(sp);notes.push(sp)}rp.userData.notes=notes;
 makeSign("Jukebox · click me",24.3,3.1,6.3);
 // presents
 const pc=["#d8333a","#3b7dc4","#f2c94c","#3fae66","#a06ae0","#ff8fb0"];
 for(let i=0;i<9;i++){const a=i/9*Math.PI*2+.3,r=1.9+(i%2)*.5;const s=.45+(i%3)*.15;const gb=new T3.Group();gb.position.set(Math.cos(a)*r,s/2,Math.sin(a)*r);gb.rotation.y=a;tr.add(gb);
  mesh(rbox(s,s,s,.05),M(pc[i%6],{r:.5}),0,0,0,gb);mesh(box(s+.02,s+.02,.1),M("#fff6d0"),0,0,0,gb);mesh(box(.1,s+.02,s+.02),M("#fff6d0"),0,0,0,gb);const bw=mesh(G("bow",()=>new T3.TorusGeometry(.1,.04,6,12)),M("#fff6d0"),0,s/2+.06,0,gb)}
 // bar
 const bar=new T3.Group();bar.position.set(36,0,4.6);scene.add(bar);
 mesh(rbox(6,1.2,1.4,.1),M("#9a6238"),0,.6,0,bar);mesh(rbox(6.3,.15,1.6,.06),M("#e9d2a8"),0,1.25,0,bar);
 for(let i=0;i<5;i++){const x=-2.4+i*1.2;if(i%2){mesh(cyl(.13,.13,.55,12),M("#2f6b45",{r:.3}),x,1.6,0,bar);mesh(cyl(.05,.07,.25,8),M("#2f6b45",{r:.3}),x,2,0,bar);mesh(cyl(.135,.135,.18,12),M("#f2e0b0"),x,1.6,0,bar)}
  else{mesh(cyl(.14,.12,.28,14),M("#fffaf0",{r:.4}),x,1.47,0,bar);mesh(cyl(.12,.12,.02,14),M("#7a3a2a"),x,1.6,0,bar);mesh(G("handle",()=>new T3.TorusGeometry(.08,.025,6,10)),M("#fffaf0"),x+.17,1.48,0,bar)}}
 mesh(box(6,.1,.5),M("#8a5a35"),0,2.6,-.9,bar);mesh(box(6,.1,.5),M("#8a5a35"),0,3.5,-.9,bar);
 for(let i=0;i<9;i++){const c=["#7a1f2a","#2f6b45","#c98a3a"][i%3];mesh(cyl(.1,.1,.5,10),M(c,{r:.3}),-2.6+i*.65,2.9,-.9,bar);mesh(cyl(.1,.1,.4,10),M(["#c98a3a","#7a1f2a","#2f6b45"][i%3],{r:.3}),-2.5+i*.65,3.75,-.9,bar)}
 makeSign("Mulled Wine Bar",36,3.9,4.2);
 // plants
 for(const[x,z]of[[1.2,6.2],[38.8,6.2],[1.2,24.6],[38.8,24.6]]){mesh(cyl(.45,.35,.8,14),M("#c8703a"),x,.4,z,scene);for(let i=0;i<5;i++){const a=i/5*Math.PI*2;mesh(sph(.42,10,8),M("#3f8f55"),x+Math.cos(a)*.3,1.1+(i%2)*.25,z+Math.sin(a)*.3,scene)}mesh(sph(.12,8,6),M("#d8333a"),x,1.6,z+.3,scene)}
 // tables
 for(const t of TABLES)buildTable(t)}
function makeSign(text,x,y,z,big){const c=document.createElement("canvas");c.width=512;c.height=128;const g=c.getContext("2d");
 g.fillStyle="#fff7e6";g.strokeStyle="#8a5a35";g.lineWidth=10;g.beginPath();g.roundRect(8,8,496,112,56);g.fill();g.stroke();
 g.fillStyle="#7a3a1a";g.font="54px 'Fredoka','PingFang SC',sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(text,256,68);
 const tex=new T3.CanvasTexture(c);tex.encoding=T3.sRGBEncoding;const s=new T3.Sprite(new T3.SpriteMaterial({map:tex,depthWrite:false}));s.scale.set(2.6,.65,1);s.position.set(x,y,z);scene.add(s);
 s.userData={c,g,text};allSigns.push(s);return s}
const FOOD={};
function buildTable(t){const g=new T3.Group();g.position.set(t.cx/PX,0,t.cy/PX);scene.add(g);const F=FOOD[t.id]={cake:[],cupcake:[],cookie:[],roast:[],juice:[],wine:[]};
 const linen=canvasTex(256,128,(x,w,h)=>{x.fillStyle="#fbf7ef";x.fillRect(0,0,w,h);for(let k=0;k<w;k+=12){const gr=x.createLinearGradient(k,0,k+12,0);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(.5,"rgba(120,100,80,.12)");gr.addColorStop(1,"rgba(0,0,0,0)");x.fillStyle=gr;x.fillRect(k,h*.12,12,h)}x.fillStyle="#d9b050";x.fillRect(0,h-6,w,3)});linen.wrapS=T3.RepeatWrapping;linen.repeat.set(4,1);
 mesh(box(6.3,1.18,2.4),new T3.MeshStandardMaterial({map:linen,roughness:.85}),0,.59,0,g);mesh(rbox(6.5,.06,2.6,.1),M("#fffaf2",{r:.8}),0,1.2,0,g);
 const runner=canvasTex(256,64,(x,w,h)=>{x.fillStyle="#8e1a2c";x.fillRect(0,0,w,h);x.fillStyle="#d9b050";x.fillRect(0,5,w,3);x.fillRect(0,h-8,w,3);for(let k=8;k<w;k+=24){x.beginPath();x.moveTo(k,h/2);x.lineTo(k+6,h/2-7);x.lineTo(k+12,h/2);x.lineTo(k+6,h/2+7);x.fill()}});
 runner.wrapS=T3.RepeatWrapping;runner.repeat.set(3,1);const rn=mesh(box(6.0,.02,.75),new T3.MeshStandardMaterial({map:runner,roughness:.7}),0,1.24,0,g);rn.castShadow=false;
 // chiavari chairs (gold)
 const goldC=M("#d9b050",{r:.3,m:.65}),cush=M("#8e1a2c",{r:.85});
 for(const side of[-1,1])for(let i=0;i<3;i++){const ch=new T3.Group();ch.position.set(-2+i*2,0,side*1.75);ch.rotation.y=side<0?0:Math.PI;g.add(ch);
  for(const x of[-.3,.3]){mesh(cyl(.035,.035,1.75,8),goldC,x,.875,-.3,ch);mesh(cyl(.035,.035,.8,8),goldC,x,.4,.3,ch)}
  mesh(rbox(.72,.06,.7,.05),goldC,0,.78,0,ch);mesh(rbox(.66,.09,.62,.06),cush,0,.85,.02,ch);
  for(const y of[1.15,1.4,1.65])mesh(box(.62,.04,.04),goldC,0,y,-.3,ch);for(const x of[-.15,0,.15])mesh(cyl(.02,.02,.55,6),goldC,x,1.4,-.3,ch)}
 // candelabras + floral centrepieces
 const candles=[];for(const cx of[-1.9,1.9]){const cd=new T3.Group();cd.position.set(cx,1.24,0);g.add(cd);mesh(cyl(.16,.2,.05,14),goldC,0,.03,0,cd);mesh(cyl(.035,.05,.7,8),goldC,0,.38,0,cd);
  for(const ax of[-.28,0,.28]){if(ax){const arm=mesh(box(.3,.03,.03),goldC,ax/2,.62,0,cd)}mesh(cyl(.06,.05,.05,10),goldC,ax,.68,0,cd);mesh(cyl(.035,.035,.28,8),M("#fffaf0",{r:.6}),ax,.85,0,cd);
   const fl=mesh(sph(.035,8,6),new T3.MeshStandardMaterial({color:"#ffcf6a",emissive:"#ffb030",emissiveIntensity:2.2}),ax,1.03,0,cd);fl.scale.y=1.7;fl.castShadow=false;flames.push(fl);
   const gl=new T3.Sprite(new T3.SpriteMaterial({map:candleGlow(),color:"#ffb050",transparent:true,depthWrite:false,blending:T3.AdditiveBlending,opacity:.5}));gl.scale.setScalar(.42);gl.position.set(ax,1.03,0);cd.add(gl);candleGlows.push(gl)}}
 for(const cx of[-.95,.95]){const fw=new T3.Group();fw.position.set(cx,1.24,0);g.add(fw);for(let k=0;k<7;k++){const a=k/7*Math.PI*2;mesh(sph(.09,8,6),M("#2f6b45",{r:.8}),Math.cos(a)*.16,.06,Math.sin(a)*.12,fw)}
  for(let k=0;k<5;k++){const a=k/5*Math.PI*2+.3;mesh(sph(.075,10,8),M(k%2?"#c8102e":"#fff4f0",{r:.6}),Math.cos(a)*.1,.14+(k%2)*.04,Math.sin(a)*.08,fw)}mesh(sph(.05,8,6),M("#d9b050",{m:.6,r:.3}),0,.2,0,fw)}
 const top=1.24;
 // cake
 mesh(cyl(.5,.5,.04,24),M("#ffffff",{r:.3}),0,top+.02,0,g);const cake=new T3.Group();cake.position.set(0,top,0);g.add(cake);F.cake.push(cake);mesh(cyl(.38,.38,.28,24),M("#ffd6de"),0,.18,0,cake);
 mesh(cyl(.39,.39,.05,24),M("#ffffff"),0,.32,0,cake);mesh(cyl(.26,.26,.22,24),M("#fff4f0"),0,.44,0,cake);
 for(let i=0;i<8;i++){const a=i/8*Math.PI*2;mesh(sph(.05,10,8),M("#e03040",{r:.4}),Math.cos(a)*.3,.36,Math.sin(a)*.3,cake)}
 for(let i=0;i<5;i++){const a=i/5*Math.PI*2;mesh(sph(.045,10,8),M("#e03040",{r:.4}),Math.cos(a)*.17,.57,Math.sin(a)*.17,cake)}
 mesh(cyl(.025,.025,.2,8),M("#fff0a0"),0,.65,0,cake);const fl=mesh(sph(.04,8,6),new T3.MeshStandardMaterial({color:"#ffb040",emissive:"#ffa020",emissiveIntensity:2}),0,.78,0,cake);fl.scale.y=1.6;flames.push(fl);
 // wine bottles
 for(const x of[-2.3,2.3]){mesh(cyl(.12,.12,.5,14),M("#2a5a3c",{r:.25,m:.1}),x,top+.25,-.35,g);mesh(cyl(.05,.11,.15,12),M("#2a5a3c",{r:.25}),x,top+.57,-.35,g);mesh(cyl(.05,.05,.12,10),M("#2a5a3c",{r:.25}),x,top+.7,-.35,g);mesh(cyl(.055,.055,.05,10),M("#8a1f2a"),x,top+.77,-.35,g);mesh(cyl(.125,.125,.18,14),M("#f2e0b0"),x,top+.25,-.35,g)}
 // wine glasses
 const gm=M("#dfeef7",{r:.1,op:.45}),wm=M("#9a1830",{r:.2});
 for(const[x,z]of[[-1.7,-.6],[-1.2,.6],[1.2,-.6],[1.7,.6],[-2.6,.55],[2.6,-.0]]){const w=new T3.Group();w.position.set(x,top,z);g.add(w);F.wine.push(w);mesh(cyl(.1,.04,.18,12),gm,0,.3,0,w);mesh(cyl(.085,.04,.1,12),wm,0,.27,0,w);mesh(cyl(.015,.015,.18,6),gm,0,.1,0,w);mesh(cyl(.07,.07,.02,12),gm,0,.01,0,w)}
 // juice
 for(const[x,z]of[[-.9,-.7],[.9,.7],[2.1,.6],[-2.1,-.75]]){const j=new T3.Group();j.position.set(x,top,z);g.add(j);F.juice.push(j);mesh(cyl(.1,.09,.26,14),M("#fff6e8",{r:.1,op:.5}),0,.13,0,j);mesh(cyl(.088,.08,.2,14),M("#ff9a2a",{r:.3}),0,.11,0,j);mesh(cyl(.01,.01,.3,6),M("#ff5a8a"),.04,.25,0,j)}
 // cookies plate
 const pl=new T3.Group();pl.position.set(-1.3,top,0);g.add(pl);mesh(cyl(.32,.26,.04,20),M("#ffffff",{r:.3}),0,.02,0,pl);
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const ck=mesh(cyl(.09,.09,.03,14),M("#c98a4a"),Math.cos(a)*.16,.06+i*.004,Math.sin(a)*.16,pl);ck.rotation.x=.15;F.cookie.push(ck)}
 // cupcakes
 for(let i=0;i<3;i++){const cc=new T3.Group();cc.position.set(1.15+i*.28,top,.08*(i%2?1:-1));g.add(cc);F.cupcake.push(cc);mesh(cyl(.09,.07,.12,12),M(["#f6a6b8","#a6d8f6","#b6e6a0"][i]),0,.06,0,cc);mesh(sph(.1,12,8),M("#fffaf0"),0,.15,0,cc).scale.y=.8;mesh(sph(.03,8,6),M("#e03040"),0,.23,0,cc)}
 // roast
 mesh(cyl(.32,.28,.03,20),M("#ffffff",{r:.3}),-.6,top+.02,.65,g);const rs=new T3.Group();rs.position.set(-.6,top,.65);g.add(rs);F.roast.push(rs);mesh(sph(.22,16,12),M("#c0702e",{r:.45}),0,.15,0,rs).scale.set(1.2,.75,.9);
 for(const s of[-1,1]){mesh(cyl(.035,.05,.18,8),M("#c0702e"),s*.24,.2,.1,rs).rotation.z=s*1.1;mesh(sph(.04,8,6),M("#fffaf0"),s*.33,.25,.1,rs)}
 for(let i=0;i<4;i++)mesh(sph(.04,8,6),M("#3fae66"),Math.cos(i*1.6)*.27,.05,Math.sin(i*1.6)*.25,rs);
 // punch bowl
 const pb=new T3.Group();pb.position.set(.6,top,-.6);g.add(pb);mesh(G("bowl",()=>new T3.SphereGeometry(.26,20,12,0,Math.PI*2,Math.PI/2,Math.PI/2)),M("#e8f4ff",{r:.1,op:.6}),0,.27,0,pb);
 mesh(cyl(.24,.24,.02,20),M("#e0455e",{r:.2}),0,.22,0,pb);mesh(cyl(.08,.1,.06,12),M("#e8f4ff",{op:.6}),0,.03,0,pb);for(let i=0;i<3;i++)mesh(sph(.035,8,6),M("#ff8030"),Math.cos(i*2)*.12,.24,Math.sin(i*2)*.12,pb);
 // napkins / plates at seats
 for(const side of[-1,1])for(let i=0;i<3;i++){mesh(cyl(.2,.17,.02,18),M("#ffffff",{r:.3}),-2+i*2,top+.01,side*.85,g);mesh(box(.04,.01,.3),M("#c0c0c8",{m:.6,r:.3}),-2+i*2+.26,top+.01,side*.85,g)}
 g.traverse(o=>{if(o.isMesh&&o.position.y>.85)o.castShadow=false});
 const sign=makeSign(t.name,t.cx/PX,3.2,t.cy/PX-1.4);sign.userData.table=t;signs.push(sign)}
function updateSign(s,label,mine){if(s.userData.label===label+mine)return;s.userData.label=label+mine;const{c,g}=s.userData;g.clearRect(0,0,512,128);
 if(mine){const gr=g.createLinearGradient(0,8,0,120);gr.addColorStop(0,"#fff1b8");gr.addColorStop(1,"#e9b949");g.fillStyle=gr}else g.fillStyle="rgba(58,14,28,.92)";g.strokeStyle="#e9c15a";g.lineWidth=7;g.beginPath();g.roundRect(8,8,496,112,56);g.fill();g.stroke();
 g.fillStyle=mine?"#4a1408":"#ffe9b0";g.font="48px 'Fredoka','PingFang SC',sans-serif";g.textAlign="center";g.textBaseline="middle";g.fillText(label,256,68);s.material.map.needsUpdate=true}

// ---------- per frame ----------
const tmpV=new T3.Vector3();let orbit=0,camPos=new T3.Vector3(20,14,30);
function frame(t,dt,st){
 drawWin(dt);
 for(let i=0;i<twinkles.length;i++){const m=twinkles[i];m.material.emissiveIntensity=.35+.9*(.5+.5*Math.sin(t/380+i*1.7))}
 for(let i=0;i<flames.length;i++){const f=flames[i];f.scale.y=(i===flames.length-1?1.6:1)*(.85+.3*Math.sin(t/70+i*2.1));}
 {const mode=Math.floor(t/5000)%4;for(const o of treeBulbs){let k;if(mode===0)k=.5+.5*Math.sin(t/120-o.i*.6);else if(mode===1)k=Math.floor(t/350)%2===o.i%2?1:.08;else if(mode===2)k=(Math.floor(t/90)%N3===o.i%N3)?1:.15+.2*Math.sin(t/300+o.i);else k=.35+.65*Math.abs(Math.sin(t/500+o.i*1.3));
  o.b.material.emissiveIntensity=.2+k*1.8;o.sp.material.opacity=k*.95;o.sp.scale.setScalar(.35+k*.4)}
  const st=treeGroup.userData.star,sg=treeGroup.userData.starGlow;const pul=.5+.5*Math.sin(t/260);st.material.emissiveIntensity=1+pul*1.5;sg.scale.setScalar(1.8+pul*1.4);st.rotation.y=t/1200;
  treeLights[0].intensity=.6+.6*Math.max(0,Math.sin(t/300));treeLights[1].intensity=.6+.6*Math.max(0,Math.sin(t/300+Math.PI));
  if(musicOn){rpDisc.rotation.y-=dt*3.5;recordPlayer.userData.notes.forEach((n,i)=>{const ph=((t/1400)+i/3)%1;n.visible=true;n.position.set(.5+Math.sin(ph*6+i)*.3,1.9+ph*1.6,.2);n.material.opacity=1-ph})}
  else recordPlayer.userData.notes.forEach(n=>n.visible=false)}
 fireLight.intensity=1.25+.25*Math.sin(t/90)+.15*Math.sin(t/37);
 // characters
 const seen=new Set();
 for(const p of st.list){seen.add(p.uid);let c=chars.get(p.uid);const key=JSON.stringify(p.look);
  if(!c||c.userData.key!==key){if(c)scene.remove(c);c=makeChar(p.look);c.userData.key=key;c.userData.px=p.x;c.userData.py=p.y;scene.add(c);chars.set(p.uid,c)}
  const u=c.userData;const dx=p.x-u.px,dy=p.y-u.py;const sp=Math.hypot(dx,dy);
  if(p.yaw!=null)u.yaw=p.yaw;else if(sp>.3)u.yaw=Math.atan2(dx,dy);
  u.px=p.x;u.py=p.y;c.position.set(p.x/PX,p.lift||0,p.y/PX);
  let lean=0;if(u.av){const fy=Math.atan2(camera.position.x-c.position.x,camera.position.z-c.position.z);c.rotation.y=fy;const ex=camera.position.y-c.position.y-1.2,ez=Math.hypot(camera.position.x-c.position.x,camera.position.z-c.position.z);u.tilt.rotation.x=-Math.atan2(ex,ez)*.45;
   if(p.mv&&sp>.05){const rx=Math.cos(fy),rz=-Math.sin(fy);lean=Math.max(-1,Math.min(1,(dx*rx+dy*rz)/Math.max(sp,.01)))}}
  else{let dyaw=u.yaw-c.rotation.y;dyaw=Math.atan2(Math.sin(dyaw),Math.cos(dyaw));c.rotation.y+=dyaw*Math.min(1,dt*12)}
  let pside=1;if(p.act==="pick"){let bd=1e9;for(let k=0;k<ARENA.n;k++){const tb=arenaTable(k),d=Math.abs(tb.x-p.x);if(d<bd){bd=d;pside=tb.x<p.x?1:-1}}}
  animChar(c,p.mv,dt,t,{sit:p.sit,act:p.act,actT:p.actT,item:p.item,lean,side:pside});
  if(u.av){const hn=p.held|0;if(hn!==u.heldN){u.heldN=hn;if(!u.hc){u.hc=[];for(let k=0;k<2;k++){const ck=makeWholeCake(k+1);ck.scale.setScalar(.55);ck.position.set(k?-.42:.42,1.15,.25);u.body.add(ck);u.hc.push(ck)}}u.hc.forEach((ck,k)=>ck.visible=k<hn)}
   if(u.hc)u.hc.forEach((ck,k)=>{ck.rotation.y=t/600+k;ck.position.y=1.15+Math.sin(t/220+k)*.04})}
  if(p.team){if(!u.ring){u.ring=new T3.Mesh(new T3.RingGeometry(.42,.6,28),new T3.MeshBasicMaterial({color:p.team,transparent:true,opacity:.85,side:T3.DoubleSide}));u.ring.rotation.x=-Math.PI/2;u.ring.position.y=.03;c.add(u.ring)}if(u.ringC!==p.team){u.ring.material.color.set(p.team);u.ringC=p.team}u.ring.visible=true;u.ring.scale.setScalar(1+.08*Math.sin(t/200))}else if(u.ring)u.ring.visible=false}
 for(const[uid,c]of chars)if(!seen.has(uid)){scene.remove(c);chars.delete(uid)}
 arenaTick(dt,t);entranceTick(t);
 // signs
 const meP=st.list.find(q=>q.me);for(const s of signs){const tb=s.userData.table;const n=st.counts[tb.id]||0;updateSign(s,tb.name+(n?` · ${n}`:""),st.myCh===tb.id);let near=false;if(meP){const mx=meP.x/PX,mz=meP.y/PX;near=Math.abs(mx-s.position.x)<3.4&&mz<s.position.z+.6&&mz>s.position.z-3.2}const to=near?.28:1;s.material.opacity+=(to-s.material.opacity)*Math.min(1,dt*6)}
 // sparks
 for(let i=sparks.length-1;i>=0;i--){const s=sparks[i];s.life-=dt;if(s.life<=0){scene.remove(s.m);s.m.material.dispose();sparks.splice(i,1);continue}s.v.y-=6*dt;s.m.position.addScaledVector(s.v,dt);s.m.rotation.x+=dt*5;s.m.scale.setScalar(Math.min(1,s.life))}
 for(const[id,m]of pickups){const age=(t-m.userData.born)/1000;m.rotation.y=t/700+id;m.position.y=.15+Math.abs(Math.sin(t/300+id))*.25;m.scale.setScalar(Math.min(1,age*3))}
 for(let i=flying.length-1;i>=0;i--){const f=flying[i];f.k+=dt/f.dur;if(f.k>=1){scene.remove(f.m);flying.splice(i,1);if(f.hit)splatAt(f.x1,f.y1);else puff(f.x1,f.y1);continue}
  const k=f.k;f.m.position.set((f.x0+(f.x1-f.x0)*k)/PX,1.5+Math.sin(k*Math.PI)*2.2-(f.hit?0:k*1.2),(f.y0+(f.y1-f.y0)*k)/PX);f.m.rotation.x+=dt*9;f.m.rotation.z+=dt*5}
 // camera
 const inA=st.follow&&st.follow.y>ARENA.y0-40;
 if(st.follow){if(inA)tmpV.set((ARENA.x0+ARENA.w/2)/PX,0,(ARENA.y0+ARENA.h*.36)/PX);else tmpV.set(Math.max(4.5,Math.min(35.5,st.follow.x/PX)),0,Math.max(9,Math.min(21,st.follow.y/PX)));
  const snap=camTarget.distanceTo(tmpV)>12;if(snap)camTarget.copy(tmpV);else camTarget.lerp(tmpV,Math.min(1,dt*4));
  const a=camera.aspect;let dist=(a<.8?19:a<1.3?17:15.5)*(inA?1:.84);if(inA){const hf=Math.atan(Math.tan(18*Math.PI/180)*a);dist=Math.max(dist*.9,(ARENA.w/PX/2+2.5)/Math.tan(hf)/1.23,(ARENA.h/PX)*1.05)}scene.fog.near=inA?dist*1.3:30;scene.fog.far=inA?dist*1.3+50:60;const want=tmpV.set(camTarget.x,camTarget.y+dist*(inA?.78:.56),camTarget.z+dist*(inA?.95:1.08));if(snap)camPos.copy(want);else camPos.lerp(want,Math.min(1,dt*3));camera.position.copy(camPos);camera.lookAt(camTarget.x,inA?.6:1.5,camTarget.z-.5)}
 else{orbit+=dt*.07;camPos.set(20+Math.sin(orbit)*7,17,31+Math.cos(orbit)*2);camera.position.copy(camPos);camera.lookAt(20,0,11)}
 renderer.render(scene,camera);
 // overlay labels
 const W=overlay.width,H=overlay.height,d=devicePixelRatio||1;og.clearRect(0,0,W,H);if(!st.follow)return;
 const fs=Math.round(11.5*d);og.textAlign="center";og.textBaseline="middle";og.font=`700 ${fs}px "Nunito",system-ui,"PingFang SC",sans-serif`;
 const items=[];for(const p of st.list){const c=chars.get(p.uid);if(!c)continue;if(c.userData.av){const u=c.userData;u.tilt.updateWorldMatrix(true,false);tmpV.set(u.body.position.x,AV_H*u.body.scale.y+.04+u.body.position.y,u.body.position.z);u.tilt.localToWorld(tmpV)}else tmpV.set(c.position.x,2.35,c.position.z);tmpV.project(camera);if(tmpV.z>1)continue;items.push({p,x:(tmpV.x+1)/2*W,y:(1-tmpV.y)/2*H-(c.userData.av?fs*.95:0),z:tmpV.z})}
 items.sort((a,b)=>b.z-a.z);
 for(const{p,x,y}of items){const nm=p.me?p.name+" (me)":p.name;const w=og.measureText(nm).width+fs*1.1;
  if(p.me){const gg=og.createLinearGradient(0,y-fs*.75,0,y+fs*.75);gg.addColorStop(0,"#fff1b8");gg.addColorStop(1,"#e9b949");og.fillStyle=gg}else og.fillStyle="rgba(34,12,20,.74)";og.beginPath();og.roundRect(x-w/2,y-fs*.75,w,fs*1.5,fs*.75);og.fill();og.strokeStyle=p.team||(p.me?"rgba(120,70,10,.6)":"rgba(243,201,90,.55)");og.lineWidth=(p.team?3:1.2)*d;og.stroke();og.fillStyle=p.me?"#4a1408":"#fff3dc";og.fillText(nm,x,y+1);
  if(p.emo){const k=Math.min(1,(p.actT||0)*4),bob=Math.sin(t/160)*3*d;og.font=`${fs*2.2*k}px serif`;og.fillText(p.emo,x,y-fs*(st.bubbles[p.uid]&&st.bubbles[p.uid].until>Date.now()?4.2:2.4)+bob);og.font=`700 ${fs}px "Nunito",system-ui,"PingFang SC",sans-serif`}
  if(st.unopened[p.uid]){og.font=`${fs*1.2}px serif`;og.fillText("🎁",x+w/2+fs*.6,y-fs*.2+Math.sin(t/200)*2*d);og.font=`700 ${fs}px "Nunito",system-ui,"PingFang SC",sans-serif`}
  const b=st.bubbles[p.uid];if(b&&b.until>Date.now()){let tx=b.text;const max=fs*13;if(og.measureText(tx).width>max){while(tx.length&&og.measureText(tx+"…").width>max)tx=tx.slice(0,-1);tx+="…"}
   const bw=og.measureText(tx).width+fs*1.4,by=y-fs*2.3;og.fillStyle="#ffffff";og.shadowColor="rgba(0,0,0,.18)";og.shadowBlur=8*d;og.beginPath();og.roundRect(x-bw/2,by-fs*.9,bw,fs*1.8,fs*.9);og.fill();og.shadowBlur=0;
   og.beginPath();og.moveTo(x-6*d,by+fs*.85);og.lineTo(x+6*d,by+fs*.85);og.lineTo(x,by+fs*1.4);og.fill();og.fillStyle="#3b2a1e";og.fillText(tx,x,by+1)}}
 for(let i=floats.length-1;i>=0;i--){const f=floats[i],k=(performance.now()-f.born)/1000;if(k>1.1){floats.splice(i,1);continue}tmpV.set(f.x,3.4+k*1.3,f.z).project(camera);if(tmpV.z>1)continue;const fx=(tmpV.x+1)/2*W,fy=(1-tmpV.y)/2*H,sc=k<.15?.6+k/.15*.6:1.2-Math.min(.2,(k-.15));og.save();og.globalAlpha=k>.75?Math.max(0,1-(k-.75)/.35):1;og.font=`800 ${Math.round(fs*2.1*sc)}px Fredoka, Nunito, sans-serif`;og.lineWidth=5*d;og.strokeStyle="#4a0f22";og.strokeText(f.text,fx,fy);og.fillStyle=f.color;og.fillText(f.text,fx,fy);og.restore()}}

// ---------- cake arena (south of the hall; sized per team count) ----------
const ARENA={x0:208,y0:544,w:224,h:288,n:2};let arenaFloor=null,arenaDyn=null,arenaN=0,arenaLights=null;
const SW=112;const arenaCakes=[];let arenaSnow=null,arenaBulbs=[],arenaCones=[];
function softDot(){const c=document.createElement("canvas");c.width=c.height=32;const x=c.getContext("2d");const g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,"rgba(255,255,255,1)");g.addColorStop(.5,"rgba(255,255,255,.6)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,32,32);return new T3.CanvasTexture(c)}
function shade(hex,f){const c=new T3.Color(hex);if(f<0)c.lerp(new T3.Color("#000"),-f);else c.lerp(new T3.Color("#fff"),f);return"#"+c.getHexString()}
function pine(g,x,z,s){const gm=M("#0f4a2e",{r:.8}),gm2=M("#17603a",{r:.8});mesh(cyl(.12*s,.16*s,.6*s,8),M("#6b4026"),x,.3*s,z,g);
 for(let i=0;i<3;i++){const c=mesh(new T3.ConeGeometry((1.15-i*.28)*s,1.3*s,10),i%2?gm2:gm,x,(.95+i*.62)*s,z,g);c.castShadow=true}
 const snowM=M("#f6faff",{r:.9});for(let i=0;i<3;i++){const c=mesh(new T3.ConeGeometry((.55-i*.12)*s,.35*s,10),snowM,x,(1.45+i*.62)*s,z,g);c.castShadow=false}
 const cols=["#ff4b5c","#ffd45e","#5ed1ff","#ff8de0"];for(let i=0;i<10;i++){const a=i*2.4,h=.7+(i/10)*1.6,r=(1.05-(i/10)*.75)*s;const b=mesh(sph(.07*s,6,5),new T3.MeshBasicMaterial({color:cols[i%4]}),x+Math.cos(a)*r,h*s,z+Math.sin(a)*r,g);b.castShadow=false;arenaBulbs.push(b)}
 const st=mesh(new T3.OctahedronGeometry(.22*s),new T3.MeshBasicMaterial({color:"#ffe27a"}),x,2.75*s,z,g);st.castShadow=false}
function giftPile(g,x,z){const cols=["#e8505a","#3fa860","#d9a514","#3b8fd8","#b45ad8"];for(let i=0;i<4;i++){const s=.45+((i*37)%5)/10,bx=x+(i%2?.55:-.45)+(i>2?.2:0),bz=z+(i>1?.5:0),y=i===3?.9:s/2;
 const c=cols[(i+Math.round(x))%5];const b=mesh(box(s,s,s),M(c,{r:.45}),bx,i===3?.75+s/2:s/2,bz,g);b.rotation.y=i*.5;const r1=mesh(box(s+.02,s+.02,.08),M("#ffe9a8",{r:.4,m:.3}),0,0,0,b);const r2=mesh(box(.08,s+.02,s+.02),M("#ffe9a8",{r:.4,m:.3}),0,0,0,b)}}
function lamp(g,x,z){mesh(cyl(.06,.09,2.6,8),M("#2a2a30",{m:.6,r:.35}),x,1.3,z,g);const gl=mesh(sph(.24,12,10),new T3.MeshBasicMaterial({color:"#fff1c4"}),x,2.75,z,g);gl.castShadow=false;
 const sp=new T3.Sprite(new T3.SpriteMaterial({map:giftGlow(),color:"#ffcf7a",transparent:true,blending:T3.AdditiveBlending,depthWrite:false,opacity:.5}));sp.scale.setScalar(1.6);sp.position.set(x,2.75,z);g.add(sp);
 mesh(cyl(.28,.2,.16,10),M("#2a2a30",{m:.6,r:.35}),x,2.98,z,g)}
function makeWholeCake(v){const g=new T3.Group();const flav=[["#ffd6de","#ffffff","#e8505a"],["#7a4a2a","#fff4e0","#e8505a"],["#fff4e0","#ffd6de","#3fa860"],["#ffe9a8","#ffffff","#e8505a"]][v%4];
 mesh(cyl(.5,.5,.04,24),M("#f4f4f8",{r:.25,m:.35}),0,.02,0,g);mesh(cyl(.42,.42,.3,24),M(flav[0],{r:.6}),0,.19,0,g);mesh(cyl(.43,.43,.06,24),M(flav[1],{r:.4}),0,.35,0,g);
 mesh(cyl(.28,.28,.22,22),M(flav[0],{r:.6}),0,.49,0,g);mesh(cyl(.29,.29,.05,22),M(flav[1],{r:.4}),0,.61,0,g);
 for(let k=0;k<8;k++){const a=k/8*Math.PI*2;mesh(sph(.06,8,6),M(flav[1],{r:.4}),Math.cos(a)*.38,.38,Math.sin(a)*.38,g)}
 for(let k=0;k<5;k++){const a=k/5*Math.PI*2;mesh(sph(.055,8,6),M(flav[2],{r:.3}),Math.cos(a)*.18,.68,Math.sin(a)*.18,g)}
 mesh(sph(.07,10,8),M("#d81e32",{r:.25}),0,.72,0,g);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function setTableCakes(team,n){const a=arenaCakes[team];if(!a)return;a.forEach((c,k)=>{const want=k<n;if(c.visible!==want){c.visible=want;if(want){c.scale.setScalar(.2*(c.userData.bs||1));c.userData.pop=performance.now()}}})}
function arenaTable(i){const n=ARENA.n,side=(i+.5)<n/2?-1:1,zx0=ARENA.x0+i*SW,w=1.45*PX,x=side<0?zx0+4+w/2:zx0+SW-4-w/2,z0=ARENA.y0+ARENA.h*.16,z1=ARENA.y0+ARENA.h*.84;return{side,x,w,z0,z1}}
function setArena(n,cols){n=Math.max(2,n|0);ARENA.n=n;ARENA.w=n*SW;ARENA.x0=320-ARENA.w/2;if(!scene)return;if(n===arenaN&&arenaDyn)return;arenaN=n;arenaCakes.length=0;if(arenaDyn)scene.remove(arenaDyn);const g=arenaDyn=new T3.Group();scene.add(g);arenaBulbs=[];arenaCones=[];
 const cx=(ARENA.x0+ARENA.w/2)/PX,cz=(ARENA.y0+ARENA.h/2)/PX,W=ARENA.w/PX,H=ARENA.h/PX,z0=ARENA.y0/PX,x0=ARENA.x0/PX,sw=SW/PX;
 // snowy ground all around
 const st=canvasTex(512,512,(x,w,h)=>{x.fillStyle="#e9f0fa";x.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const a=Math.random();x.fillStyle=a<.5?"rgba(200,214,236,.35)":"rgba(255,255,255,.9)";const r=Math.random()*2.2;x.beginPath();x.arc(Math.random()*w,Math.random()*h,r,0,7);x.fill()}});
 st.wrapS=st.wrapT=T3.RepeatWrapping;st.repeat.set(10,8);const snow=mesh(new T3.PlaneGeometry(W+80,H+60),new T3.MeshStandardMaterial({map:st,roughness:.95,color:"#b9c7de"}),cx,-.03,cz+8,g);snow.rotation.x=-Math.PI/2;snow.castShadow=false;
 // stage base + gold rim
 const gold=M("#e7b84a",{r:.3,m:.55}),deep=M("#5a1424",{r:.6});
 mesh(box(W+1.2,.28,H+1.2),deep,cx,-.165,cz,g).castShadow=false;
 for(const[bx,bz,bw,bd]of[[cx,z0+H+.6,W+1.4,.22],[x0-.6,cz,.22,H+1.4],[x0+W+.6,cz,.22,H+1.4]])mesh(box(bw,.36,bd),gold,bx,.04,bz,g);
 // pickable floor (invisible)
 arenaFloor=mesh(new T3.PlaneGeometry(W,H),new T3.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),cx,.02,cz,g);arenaFloor.rotation.x=-Math.PI/2;arenaFloor.castShadow=arenaFloor.receiveShadow=false;
 // team zones: velvet carpets with gold borders and emblem
 for(let i=0;i<n;i++){const sx=x0+i*sw,scx=sx+sw/2,c=cols[i],T=(window.PG_TEAMS||[])[i]||{};
  const zt=canvasTex(280,720,(x,w,h)=>{const gr=x.createRadialGradient(w/2,h*.55,20,w/2,h*.55,h*.7);gr.addColorStop(0,shade(c,-.08));gr.addColorStop(1,shade(c,-.58));x.fillStyle=gr;x.fillRect(0,0,w,h);
   x.strokeStyle="rgba(255,255,255,.07)";x.lineWidth=2;for(let k=-h;k<w+h;k+=28){x.beginPath();x.moveTo(k,0);x.lineTo(k+h,h);x.stroke();x.beginPath();x.moveTo(k+h,0);x.lineTo(k,h);x.stroke()}
   x.strokeStyle="#d9a840";x.lineWidth=6;x.beginPath();x.roundRect(14,14,w-28,h-28,22);x.stroke();x.lineWidth=2;x.strokeStyle="rgba(255,232,160,.55)";x.beginPath();x.roundRect(28,28,w-56,h-56,16);x.stroke();
   x.globalAlpha=.13;x.font="150px serif";x.textAlign="center";x.textBaseline="middle";x.fillText(T.e||"⭐",w/2,h*.55);x.globalAlpha=1;
   x.font="700 30px Fredoka, Nunito, sans-serif";x.fillStyle="rgba(255,246,220,.92)";x.fillText((T.n||"").toUpperCase(),w/2,150)});
  const zm=mesh(new T3.PlaneGeometry(sw-.12,H-.1),new T3.MeshStandardMaterial({map:zt,roughness:.85}),scx,.015,cz,g);zm.rotation.x=-Math.PI/2;zm.castShadow=false;
  // side dessert table (outer side of the zone) with cakes on gold stands
  {const tb=arenaTable(i),side=tb.side,L=(tb.z1-tb.z0)/PX,td=tb.w/PX,tx=tb.x/PX,tz=(tb.z0+tb.z1)/2/PX,th=.95;
   const tg=new T3.Group();tg.position.set(tx,0,tz);g.add(tg);
   const skirt=canvasTex(512,128,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,shade(c,.12));gr.addColorStop(1,shade(c,-.4));x.fillStyle=gr;x.fillRect(0,0,w,h);
    for(let k=0;k<w;k+=22){const sg=x.createLinearGradient(k,0,k+22,0);sg.addColorStop(0,"rgba(0,0,0,.18)");sg.addColorStop(.5,"rgba(255,255,255,.08)");sg.addColorStop(1,"rgba(0,0,0,.18)");x.fillStyle=sg;x.fillRect(k,0,22,h)}
    x.fillStyle="#fffaf0";for(let k=0;k<w;k+=32){x.beginPath();x.arc(k+16,0,16,0,Math.PI);x.fill()}x.fillStyle="#f3c95a";x.fillRect(0,18,w,5);x.fillRect(0,h-10,w,6);
    x.fillStyle="#f3c95a";for(let k=48;k<w;k+=128){x.beginPath();x.moveTo(k,48);x.lineTo(k+10,64);x.lineTo(k,80);x.lineTo(k-10,64);x.fill()}});
   skirt.wrapS=T3.RepeatWrapping;skirt.repeat.set(Math.max(1,Math.round(L/2.6)),1);
   const sm=new T3.MeshStandardMaterial({map:skirt,roughness:.75});
   mesh(box(td,th,L),sm,0,th/2,0,tg);
   mesh(rbox(td+.14,.09,L+.14,.04),M("#fffaf0",{r:.5}),0,th+.03,0,tg);
   mesh(box(td+.16,.04,L+.16),M("#e7b84a",{r:.3,m:.6}),0,th-.02,0,tg);
   // garland + bulbs along the inner (player) edge
   const ie=-side*(td/2+.1);const gm=M("#2f7d46",{r:.9});
   for(let k=0;k<=Math.round(L/.3);k++){const zz=-L/2+k*.3;const sag=Math.abs(Math.sin(k*Math.PI/4))*.18;mesh(sph(.11,7,5),gm,ie,th-.12-sag,zz,tg).castShadow=false;
    if(k%2===0){const b=mesh(sph(.055,6,5),new T3.MeshBasicMaterial({color:["#ff4b5c","#ffd45e","#5ed1ff","#7dff9a"][k/2%4]}),ie-side*.06,th-.2-sag,zz,tg);b.castShadow=false;arenaBulbs.push(b)}}
   // candles in glass at both ends
   for(const e of[-1,1]){mesh(cyl(.09,.09,.24,10),M("#fff4e0",{r:.4}),0,th+.2,e*(L/2-.3),tg);const fl=mesh(G("flame",()=>new T3.ConeGeometry(.05,.13,8)),new T3.MeshStandardMaterial({color:"#ffcf5a",emissive:"#ffb43a",emissiveIntensity:1.6}),0,th+.39,e*(L/2-.3),tg);fl.castShadow=false;
    const gl=new T3.Sprite(new T3.SpriteMaterial({map:giftGlow(),color:"#ffcf7a",transparent:true,blending:T3.AdditiveBlending,depthWrite:false,opacity:.55}));gl.scale.setScalar(.7);gl.position.set(0,th+.4,e*(L/2-.3));tg.add(gl)}
   var cakes=[];const nCk=6,span=L-1.1;for(let j=0;j<nCk;j++){const zz=-span/2+span*j/(nCk-1);
    const st=new T3.Group();st.position.set(0,th+.07,zz);tg.add(st);
    mesh(cyl(.14,.2,.05,14),M("#e7b84a",{r:.3,m:.6}),0,.03,0,st);mesh(cyl(.05,.07,.22,10),M("#e7b84a",{r:.3,m:.6}),0,.16,0,st);mesh(cyl(.42,.4,.04,22),M("#e7b84a",{r:.3,m:.6}),0,.28,0,st);
    const ck=makeWholeCake(j+i);ck.scale.setScalar(.78);ck.userData.bs=.78;ck.position.set(tx,th+.07+.3,tz+zz);g.add(ck);cakes.push(ck)}}
  arenaCakes[i]=cakes;
  // soft light pool on the carpet
  const pool=mesh(new T3.PlaneGeometry(sw*.95,sw*.95),new T3.MeshBasicMaterial({map:giftGlow(),color:"#fff2d0",transparent:true,opacity:.22,blending:T3.AdditiveBlending,depthWrite:false}),scx,.03,cz+1,g);pool.rotation.x=-Math.PI/2;pool.castShadow=pool.receiveShadow=false;arenaCones.push(pool);
  // dividers: candy-cane posts with a string of bulbs
  if(i>0){const cc=canvasTex(32,128,(x,w,h)=>{x.fillStyle="#fff";x.fillRect(0,0,w,h);x.fillStyle="#d8283a";for(let k=-h;k<h;k+=24){x.beginPath();x.moveTo(0,k);x.lineTo(w,k+16);x.lineTo(w,k+28);x.lineTo(0,k+12);x.fill()}});
   const ccm=new T3.MeshStandardMaterial({map:cc,roughness:.4});const np=Math.round(H/2.2);
   const sl=mesh(box(.12,.03,H),M("#fff2c8",{e:"#ffdf8a",ei:.6}),sx,.04,cz,g);sl.castShadow=false;
   for(let k=0;k<=np;k++){const pz=z0+2.6+k*(H-3)/np;if(pz>z0+H)break;mesh(cyl(.08,.08,1,10),ccm,sx,.5,pz,g);mesh(sph(.11,10,8),M("#ffffff",{r:.4}),sx,1.02,pz,g)}
   const bc=["#ff4b5c","#ffd45e","#5ed1ff","#7dff9a"];for(let k=0;k<26;k++){const pz=z0+2.6+k*(H-3)/26;const b=mesh(sph(.06,6,5),new T3.MeshBasicMaterial({color:bc[k%4]}),sx,.95-Math.abs(Math.sin(k*Math.PI*np/26))*.18,pz,g);b.castShadow=false;arenaBulbs.push(b)}}}
 // backdrop: velvet curtain + valance + marquee
 const ct=canvasTex(1024,512,(x,w,h)=>{for(let k=0;k<w;k++){const v=.5+.5*Math.sin(k/w*Math.PI*36);x.fillStyle=`rgb(${Math.round(90+v*70)},${Math.round(12+v*14)},${Math.round(28+v*18)})`;x.fillRect(k,0,1,h)}const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,"rgba(0,0,0,.35)");gr.addColorStop(.6,"rgba(0,0,0,0)");gr.addColorStop(1,"rgba(0,0,0,.25)");x.fillStyle=gr;x.fillRect(0,0,w,h)});
 const stT=imgTex('assets/stage.jpg?v=1');stT.offset.set(0,.25);stT.repeat.set(1,.75);const cw=W+10,chh=cw/2.37;const cur=mesh(new T3.PlaneGeometry(cw,chh),new T3.MeshBasicMaterial({map:stT,color:'#e2dad2',toneMapped:false}),cx,chh/2-.2,z0-.75,g);cur.castShadow=false;void ct;
 const vt=canvasTex(1024,128,(x,w,h)=>{x.fillStyle="#7a1424";x.fillRect(0,0,w,h*.45);for(let k=0;k<w;k+=64){x.fillStyle="#8e1a2c";x.beginPath();x.ellipse(k+32,h*.45,34,h*.4,0,0,Math.PI);x.fill();x.strokeStyle="#f3c95a";x.lineWidth=5;x.beginPath();x.ellipse(k+32,h*.45,32,h*.38,0,0,Math.PI);x.stroke()}x.fillStyle="#f3c95a";x.fillRect(0,0,w,10)});
 void vt;
 const mw=Math.min(W*.8,11),mt=canvasTex(1024,256,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,"#3a0d18");gr.addColorStop(1,"#1d0710");x.fillStyle=gr;x.beginPath();x.roundRect(6,6,w-12,h-12,40);x.fill();x.strokeStyle="#f3c95a";x.lineWidth=10;x.stroke();
  for(let k=0;k<30;k++){const t=k/30;const bx=30+t*(w-60);for(const by of[26,h-26]){x.fillStyle=k%2?"#fff3c0":"#ffd45e";x.beginPath();x.arc(bx,by,8,0,7);x.fill()}}
  for(const by of[70,128,186]){for(const bx of[26,w-26]){x.fillStyle="#fff3c0";x.beginPath();x.arc(bx,by,8,0,7);x.fill()}}
  const tg=x.createLinearGradient(0,60,0,200);tg.addColorStop(0,"#fff6c8");tg.addColorStop(.5,"#ffd45e");tg.addColorStop(1,"#e0952a");x.font="700 120px Fredoka, Nunito, sans-serif";x.textAlign="center";x.textBaseline="middle";x.lineWidth=12;x.strokeStyle="#5a1020";x.strokeText("CAKE FIGHT!",w/2,134);x.fillStyle=tg;x.fillText("CAKE FIGHT!",w/2,134)});
 const mq=mesh(new T3.PlaneGeometry(mw,mw/4),new T3.MeshBasicMaterial({map:mt,transparent:true,toneMapped:false}),cx,3.45,z0-.5,g);mq.castShadow=false;
 const mg=new T3.Sprite(new T3.SpriteMaterial({map:giftGlow(),color:"#ffb54a",transparent:true,opacity:.45,blending:T3.AdditiveBlending,depthWrite:false}));mg.scale.set(mw*1.5,mw*.6,1);mg.position.set(cx,3.45,z0-.6);g.add(mg);
 // garland with bulbs across the top edge of curtain
 for(let k=0;k<0;k++){const t=k/59,bx=cx-(W+8)/2+t*(W+8),by=6.3-Math.abs(Math.sin(t*Math.PI*6))*.5;const b=mesh(sph(.09,6,5),new T3.MeshBasicMaterial({color:["#ff4b5c","#ffd45e","#5ed1ff","#7dff9a"][k%4]}),bx,by,z0-.4,g);b.castShadow=false;arenaBulbs.push(b)}
 // trees, gifts, lamps, snowmen around the stage
 pine(g,x0-2.6,z0+.6,1.9);pine(g,x0+W+2.6,z0+.6,1.9);giftPile(g,x0-1.6,z0+2.2);giftPile(g,x0+W+1.0,z0+2.2);
 for(let k=0;k<3;k++){const pz=z0+6+k*5;lamp(g,x0-1.4,pz);lamp(g,x0+W+1.4,pz)}
 for(const s of[-1,1])for(let k=0;k<5;k++)pine(g,cx+s*(W/2+4.5+(k%2)*2.2),z0+2+k*4.2,1.1+(k%3)*.25);
 // fairy fence along front edge
 const fp=Math.max(4,Math.round(W/1.6));for(let k=0;k<=fp;k++){const fx=x0-.6+k*(W+1.2)/fp;mesh(cyl(.07,.07,.8,8),gold,fx,.4,z0+H+.6,g);const b=mesh(sph(.1,8,6),new T3.MeshBasicMaterial({color:k%2?"#fff3c0":"#ffd45e"}),fx,.86,z0+H+.6,g);b.castShadow=false;arenaBulbs.push(b)}
 // lights
 const l1=new T3.PointLight("#ffe2b8",.45,34,1.3);l1.position.set(cx-W/4,9,cz+2);const l2=new T3.PointLight("#ffe2b8",.45,34,1.3);l2.position.set(cx+W/4,9,cz+2);const l3=new T3.PointLight("#ff9a6a",.9,16,1.5);l3.position.set(cx,5,z0+2);g.add(l1,l2,l3);
 // falling snow
 const N=700,pos=new Float32Array(N*3);for(let k=0;k<N;k++){pos[k*3]=cx+(Math.random()-.5)*(W+24);pos[k*3+1]=Math.random()*12;pos[k*3+2]=cz+(Math.random()-.5)*(H+16)}
 const sg=new T3.BufferGeometry();sg.setAttribute("position",new T3.BufferAttribute(pos,3));arenaSnow=new T3.Points(sg,new T3.PointsMaterial({map:softDot(),size:.22,transparent:true,depthWrite:false,color:"#ffffff",opacity:.9}));arenaSnow.userData={cx,cz,W,H};g.add(arenaSnow)}
function arenaTick(dt,t){for(let i=decals.length-1;i>=0;i--){const d=decals[i],k=(performance.now()-d.born)/1000;d.m.scale.setScalar(Math.min(1,k*6));if(k>3){d.m.material.opacity=Math.max(0,1-(k-3)/1.5);if(k>4.5){scene.remove(d.m);d.m.material.dispose();decals.splice(i,1)}}}if(!arenaDyn)return;if(arenaSnow){const p=arenaSnow.geometry.attributes.position,a=p.array,{cz,H}=arenaSnow.userData;for(let k=0;k<a.length;k+=3){a[k+1]-=dt*(.8+(k%7)*.08);a[k]+=Math.sin(t/900+k)*dt*.25;if(a[k+1]<0)a[k+1]=12}p.needsUpdate=true}
 for(let k=0;k<arenaBulbs.length;k++){const b=arenaBulbs[k];const on=Math.sin(t/260+k*1.7)>-.3;b.scale.setScalar(on?1:.55)}
 for(const a of arenaCakes)if(a)for(const c of a)if(c.userData.pop){const k=(performance.now()-c.userData.pop)/350,B=c.userData.bs||1;c.scale.setScalar(B*(k>=1?1:.2+.8*Math.sin(k*Math.PI/2)*1.1));if(k>=1){c.scale.setScalar(B);c.userData.pop=0}}
 for(let k=0;k<arenaCones.length;k++)arenaCones[k].material.opacity=.18+.06*Math.sin(t/700+k)}
function arenaView(){return{x:(ARENA.x0+ARENA.w/2),y:ARENA.y0+ARENA.h/2}}

// ---------- entrance: sign-in desk + golden egg ----------
let deskGrp=null,eggGrp=null,eggMesh=null;
function signTex(t1,t2,bg){return canvasTex(512,256,(x,w,h)=>{x.fillStyle=bg||"#7a1424";x.beginPath();x.roundRect(8,8,w-16,h-16,36);x.fill();x.strokeStyle="#f3c95a";x.lineWidth=10;x.stroke();x.textAlign="center";x.textBaseline="middle";x.fillStyle="#ffe6a0";x.font="700 78px Fredoka, Nunito, sans-serif";x.fillText(t1,w/2,h*.42);x.fillStyle="#fff3dc";x.font="600 36px Nunito, sans-serif";x.fillText(t2,w/2,h*.76)})}
function buildEntrance(){
 // decorated doorway on the west wall
 const door=new T3.Group();door.position.set(.25,0,15.6);scene.add(door);const gold=M("#e7b84a",{r:.3,m:.55});
 const dt=canvasTex(256,512,(x,w,h)=>{x.fillStyle="#5a3220";x.fillRect(0,0,w,h);x.strokeStyle="#3e2114";x.lineWidth=8;for(const[a,b,c,d]of[[20,30,w/2-30,h*.45],[w/2+10,30,w/2-30,h*.45],[20,h*.52,w/2-30,h*.42],[w/2+10,h*.52,w/2-30,h*.42]])x.strokeRect(a,b,c,d);x.fillStyle="#f3c95a";x.fillRect(w/2-18,h*.5,10,40);x.fillRect(w/2+8,h*.5,10,40);x.fillStyle="#2d2d2d";x.fillRect(w/2-2,0,4,h)});
 const dp=mesh(new T3.PlaneGeometry(2.0,3.3),new T3.MeshStandardMaterial({map:dt,roughness:.7}),.02,1.65,0,door);dp.rotation.y=Math.PI/2;dp.castShadow=false;
 {const ar=mesh(new T3.PlaneGeometry(3.1,4.6),new T3.MeshBasicMaterial({map:imgTex('assets/arch.webp?v=1'),transparent:true,alphaTest:.04,toneMapped:false,color:'#eee6dc'}),1.15,2.3,.1,door);ar.rotation.y=Math.PI/2-.75;ar.castShadow=false}
 const wl=mesh(new T3.PlaneGeometry(2.2,1.1),new T3.MeshBasicMaterial({map:signTex("WELCOME","Christmas Party 🎄"),transparent:true,toneMapped:false}),.4,5.15,0,door);wl.rotation.y=Math.PI/2;wl.castShadow=false;
 // sign-in desk
 deskGrp=new T3.Group();deskGrp.position.set(2.7,0,13.9);scene.add(deskGrp);
 const cloth=canvasTex(128,64,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,"#b02a3a");g.addColorStop(1,"#6e1630");x.fillStyle=g;x.fillRect(0,0,w,h);for(let k=0;k<w;k+=10){x.fillStyle="rgba(0,0,0,.12)";x.fillRect(k,0,2,h)}x.fillStyle="#f3c95a";x.fillRect(0,4,w,4);x.fillRect(0,h-6,w,3)});
 mesh(box(1.2,.95,2.8),new T3.MeshStandardMaterial({map:cloth,roughness:.8}),0,.475,0,deskGrp);mesh(box(1.32,.08,2.92),M("#fffaf0",{r:.5}),0,.99,0,deskGrp);
 const pg=canvasTex(256,128,(x,w,h)=>{x.fillStyle="#fffdf6";x.fillRect(0,0,w,h);x.strokeStyle="rgba(60,40,30,.35)";x.lineWidth=2;for(let y=24;y<h;y+=16){x.beginPath();x.moveTo(12,y);x.lineTo(w/2-10,y);x.moveTo(w/2+10,y);x.lineTo(w-12,y);x.stroke()}x.strokeStyle="#1d2a4a";x.lineWidth=3;x.beginPath();x.moveTo(20,40);x.bezierCurveTo(40,20,60,60,90,34);x.moveTo(150,72);x.bezierCurveTo(170,50,200,92,230,64);x.stroke();x.fillStyle="#c8a46a";x.fillRect(w/2-3,0,6,h)});
 const bk=mesh(box(.9,.05,1.3),new T3.MeshStandardMaterial({map:pg,roughness:.7}),0,1.06,.2,deskGrp);bk.rotation.y=Math.PI/2;mesh(box(.95,.03,1.36),M("#7a1424"),0,1.03,.2,deskGrp).rotation.y=Math.PI/2;
 const ql=new T3.Group();ql.position.set(.25,1.2,-.6);ql.rotation.z=-.5;deskGrp.add(ql);mesh(cyl(.015,.005,.6,6),M("#3a2a20"),0,0,0,ql);const fe=mesh(sph(.12,8,6),M("#fff6e6",{r:.8}),0,.18,0,ql);fe.scale.set(.35,1.6,.12);
 mesh(cyl(.08,.1,.14,12),M("#2a2a30",{m:.5,r:.3}),.25,1.1,-.6,deskGrp);
 const ds=mesh(new T3.PlaneGeometry(1.5,.75),new T3.MeshBasicMaterial({map:signTex("✍️ SIGN IN","Guest Book"),transparent:true,toneMapped:false}),0,1.75,1.25,deskGrp);ds.castShadow=false;mesh(cyl(.03,.03,.7,6),gold,0,1.35,1.2,deskGrp);
 // golden egg on a velvet pedestal
 eggGrp=new T3.Group();eggGrp.position.set(2.5,0,17.9);scene.add(eggGrp);
 mesh(cyl(.55,.65,.9,20),M("#7a1424",{r:.6}),0,.45,0,eggGrp);mesh(cyl(.6,.6,.08,20),gold,0,.92,0,eggGrp);mesh(cyl(.68,.68,.08,20),gold,0,.04,0,eggGrp);
 mesh(cyl(.35,.42,.12,18),M("#d81e32",{r:.5}),0,1.02,0,eggGrp);
 eggMesh=mesh(sph(.42,28,20),new T3.MeshStandardMaterial({color:"#ffd055",metalness:.35,roughness:.28,emissive:"#b07812",emissiveIntensity:.6}),0,1.55,0,eggGrp);eggMesh.scale.set(1,1.3,1);
 const gl=new T3.Sprite(new T3.SpriteMaterial({map:giftGlow(),color:"#ffd56a",transparent:true,opacity:.55,blending:T3.AdditiveBlending,depthWrite:false}));gl.scale.setScalar(2.4);gl.position.y=1.55;eggGrp.add(gl);eggGrp.userData.glow=gl;
 const es=mesh(new T3.PlaneGeometry(1.4,.7),new T3.MeshBasicMaterial({map:signTex("🥚 SMASH ME","Golden Egg Blessing"),transparent:true,toneMapped:false}),0,2.6,.0,eggGrp);es.castShadow=false;eggGrp.userData.sign=es}
function entranceTick(t){if(!eggGrp)return;eggMesh.rotation.y=t/900;eggMesh.position.y=1.55+Math.sin(t/500)*.05;eggGrp.userData.glow.material.opacity=.45+.2*Math.sin(t/300);
 const sg=eggGrp.userData.sign;sg.lookAt(camera.position.x,sg.getWorldPosition(tmpV).y,camera.position.z);sg.rotation.x=0}
// ---------- party screen (left of the tree) ----------
const scrCanvas=document.createElement("canvas");scrCanvas.width=640;scrCanvas.height=360;let scrTex=null,screenMesh=null,scrLight=null,scrLive=false;
function drawIdle(){const g=scrCanvas.getContext("2d"),w=640,h=360;const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,"#1f2a44");gr.addColorStop(1,"#3a1f3a");g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.fillStyle="rgba(255,255,255,.06)";for(let i=0;i<40;i++){g.beginPath();g.arc((i*97)%w,(i*53)%h,2+i%3,0,7);g.fill()}
 g.textAlign="center";g.fillStyle="#ffd45e";g.font="700 46px Fredoka, Nunito, sans-serif";g.fillText("📺 Party Screen",w/2,h/2-24);
 g.fillStyle="#fff6e0";g.font="600 26px Nunito, sans-serif";g.fillText("Click the screen to share your camera",w/2,h/2+30);if(scrTex)scrTex.needsUpdate=true}
function buildScreen(){const g=new T3.Group();g.position.set(14.9,0,3.5);scene.add(g);
 mesh(box(4.9,2.9,.16),M("#1a1a1f",{r:.35,m:.3}),0,2.45,0,g);mesh(box(5.0,.08,.2),M("#d8b25a",{m:.7,r:.3}),0,3.92,0,g);
 scrTex=new T3.CanvasTexture(scrCanvas);scrTex.encoding=T3.sRGBEncoding;drawIdle();
 screenMesh=mesh(new T3.PlaneGeometry(4.6,2.6),new T3.MeshBasicMaterial({map:scrTex,toneMapped:false}),0,2.45,.1,g);screenMesh.receiveShadow=false;screenMesh.castShadow=false;
 mesh(box(.3,1.0,.2),M("#2a2a30",{m:.4,r:.3}),0,.55,-.02,g);mesh(rbox(1.6,.12,.7,.05),M("#2a2a30",{m:.4,r:.3}),0,.06,.15,g);
 for(const s of[-1,1]){const lt=mesh(sph(.06,8,6),M("#ff3040",{e:"#ff2030",ei:1.5}),s*2.2,3.82,.12,g);lt.userData.blink=1}
 scrLight=new T3.PointLight("#9ab8ff",0,7,1.6);scrLight.position.set(14.9,2.4,4.8);scene.add(scrLight)}
const scrImg=new Image();let scrPending=null;
function setScreen(src,label){if(!scrTex)return;if(!src){scrLive=false;drawIdle();if(scrLight)scrLight.intensity=0;return}
 if(scrPending)return;scrPending=1;const im=new Image();im.onload=()=>{scrPending=null;const g=scrCanvas.getContext("2d");g.fillStyle="#000";g.fillRect(0,0,640,360);
  const r=Math.min(640/im.width,360/im.height),w=im.width*r,h=im.height*r;g.drawImage(im,(640-w)/2,(360-h)/2,w,h);
  g.fillStyle="#e8303f";g.beginPath();g.roundRect(14,14,74,30,8);g.fill();g.fillStyle="#fff";g.font="700 18px Nunito, sans-serif";g.textAlign="left";g.fillText("● LIVE",22,35);
  if(label){g.font="700 20px Nunito, sans-serif";const tw=g.measureText(label).width;g.fillStyle="rgba(0,0,0,.55)";g.beginPath();g.roundRect(14,318,tw+24,30,8);g.fill();g.fillStyle="#fff";g.fillText(label,26,340)}
  scrTex.needsUpdate=true;scrLive=true;if(scrLight)scrLight.intensity=.9};im.onerror=()=>{scrPending=null};im.src=src}
const flying=[];const pickups=new Map();
function makeGift(c){const g=new T3.Group();const cols=["#e8505a","#3fa860","#d9a514","#3b8fd8"];const b=mesh(box(.7,.6,.7),M(cols[c%4],{r:.5}),0,.3,0,g);mesh(box(.74,.62,.16),M("#fff6d8"),0,.3,0,g);mesh(box(.16,.62,.74),M("#fff6d8"),0,.3,0,g);
 const bw=mesh(sph(.14,10,8),M("#fff6d8"),-.12,.66,0,g);bw.scale.set(1,.6,.6);const bw2=mesh(sph(.14,10,8),M("#fff6d8"),.12,.66,0,g);bw2.scale.set(1,.6,.6);
 const gl=new T3.Sprite(new T3.SpriteMaterial({map:giftGlow(),color:"#fff3b0",transparent:true,blending:T3.AdditiveBlending,depthWrite:false}));gl.scale.setScalar(1.8);gl.position.y=.4;g.add(gl);return g}
let _glow=null;function giftGlow(){if(_glow)return _glow;const c=document.createElement("canvas");c.width=c.height=64;const x=c.getContext("2d");const gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,"rgba(255,255,255,.9)");gr.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=gr;x.fillRect(0,0,64,64);_glow=new T3.CanvasTexture(c);return _glow}
function setPickups(list){const seen=new Set();for(const p of list){seen.add(p.id);if(!pickups.has(p.id)){const m=makeGift(p.c);m.position.set(p.x/PX,0,p.y/PX);m.userData.born=performance.now();scene.add(m);pickups.set(p.id,m)}}
 for(const[id,m]of pickups)if(!seen.has(id)){scene.remove(m);pickups.delete(id)}}
function throwCake(x0,y0,x1,y1,hit){const m=makeProp("cake");m.scale.setScalar(2.4);scene.add(m);flying.push({m,x0,y0,x1:hit?x1:x1+(Math.random()-.5)*40,y1:hit?y1:y1+(Math.random()-.5)*40,hit,k:0,dur:.55})}
let _splatTex=null;function splatTex(){if(_splatTex)return _splatTex;_splatTex=canvasTex(128,128,(x,w,h)=>{x.translate(64,64);const blob=(r,c)=>{x.fillStyle=c;x.beginPath();for(let a=0;a<=24;a++){const t=a/24*Math.PI*2,rr=r*(.75+.35*Math.abs(Math.sin(t*3.3+1)));x.lineTo(Math.cos(t)*rr,Math.sin(t)*rr)}x.fill()};
 blob(44,"#ffd6de");blob(34,"#fffaf4");for(let i=0;i<9;i++){const a=i*.7,r=46+((i*13)%14);x.fillStyle=i%2?"#fffaf4":"#ffb3c2";x.beginPath();x.arc(Math.cos(a)*r,Math.sin(a)*r,4+(i%3)*2,0,7);x.fill()}x.fillStyle="#e8505a";x.beginPath();x.arc(6,-4,6,0,7);x.fill()});return _splatTex}
const decals=[],floats=[];function floatText(x,y,text,color){floats.push({x:x/PX,z:y/PX,text,color,born:performance.now()})}

function floorSplat(x,y){const m=new T3.Mesh(new T3.PlaneGeometry(1.6,1.6),new T3.MeshBasicMaterial({map:splatTex(),transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.rotation.z=Math.random()*6;m.position.set(x/PX,.04,y/PX);scene.add(m);decals.push({m,born:performance.now()})}
function splatAt(x,y){floorSplat(x,y);const cols=["#ffffff","#fff4f0","#ffd6de","#ff8fa3","#e03040"];for(let i=0;i<30;i++){const m=new T3.Mesh(sph(.09,6,5),new T3.MeshBasicMaterial({color:cols[i%5]}));m.scale.setScalar(.7+Math.random()*.7);m.position.set(x/PX,1.7,y/PX);scene.add(m);
 sparks.push({m,life:.7+Math.random()*.6,v:new T3.Vector3((Math.random()-.5)*5,1+Math.random()*3.5,(Math.random()-.5)*5)})}}
function puff(x,y){for(let i=0;i<10;i++){const m=new T3.Mesh(sph(.06,6,5),new T3.MeshBasicMaterial({color:"#fff4f0"}));m.position.set(x/PX,.2,y/PX);scene.add(m);sparks.push({m,life:.5+Math.random()*.4,v:new T3.Vector3((Math.random()-.5)*3,1+Math.random()*1.5,(Math.random()-.5)*3)})}}
function burst(x,y){const cols=["#ffd34d","#ff5a6a","#7ad0ff","#8dff9a","#ffffff"];for(let i=0;i<26;i++){const m=new T3.Mesh(box(.1,.1,.03),new T3.MeshBasicMaterial({color:cols[i%5]}));m.position.set(x/PX,1.8,y/PX);scene.add(m);
 sparks.push({m,life:1+Math.random()*.8,v:new T3.Vector3((Math.random()-.5)*4,2+Math.random()*3,(Math.random()-.5)*4)})}}
const ray=new T3.Raycaster(),ndc=new T3.Vector2();
function pick(cx,cy,list){const r=renderer.domElement.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height)*2+1);ray.setFromCamera(ndc,camera);
 if(recordPlayer&&ray.intersectObject(recordPlayer,true).length)return{kind:"music"};if(screenMesh&&ray.intersectObject(screenMesh).length)return{kind:"screen"};if(deskGrp&&ray.intersectObject(deskGrp,true).length)return{kind:"signin"};if(eggGrp&&ray.intersectObject(eggGrp,true).length)return{kind:"egg"};let best=null,bd=1e9;for(const[uid,c]of chars){const hits=ray.intersectObject(c,true);if(hits.length&&hits[0].distance<bd){bd=hits[0].distance;best=uid}}
 if(best)return{kind:"char",uid:best};const h=ray.intersectObjects(arenaFloor?[floor,arenaFloor]:[floor]);if(h.length){return{kind:"floor",x:h[0].point.x*PX,y:h[0].point.z*PX}}return null}

// ---------- thumbnails / preview ----------
let tr=null,ts,tc;
function thumbRenderer(){if(tr)return;tr=new T3.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});tr.setSize(192,192);tr.outputEncoding=T3.sRGBEncoding;
 ts=new T3.Scene();ts.add(new T3.HemisphereLight("#fff6e8","#b08060",.75));const dl=new T3.DirectionalLight("#fff",.55);dl.position.set(2,4,5);ts.add(dl);tc=new T3.PerspectiveCamera(30,1,.1,50)}
const thumbCache={};
function thumb(look,full){if(look&&look.av&&AVR[look.av])return "avatars/"+look.av+(full?".webp?v=2":"_t.jpg");const key=JSON.stringify(look)+(full?1:0);if(thumbCache[key])return thumbCache[key];thumbRenderer();const c=makeChar(look);c.rotation.y=-.35;ts.add(c);
 if(full){tc.position.set(0,1.2,5.2);tc.lookAt(0,.95,0)}else{tc.position.set(0,1.5,2.6);tc.lookAt(0,1.35,0)}
 tr.render(ts,tc);const url=tr.domElement.toDataURL();ts.remove(c);thumbCache[key]=url;return url}
function preview(canvas){const r=new T3.WebGLRenderer({canvas,antialias:true,alpha:true});r.outputEncoding=T3.sRGBEncoding;r.setPixelRatio(Math.min(2,devicePixelRatio||1));
 const s=new T3.Scene();s.add(new T3.HemisphereLight("#fff6e8","#b08060",.75));const dl=new T3.DirectionalLight("#fff",.55);dl.position.set(2,4,5);s.add(dl);
 const base=mesh(cyl(.9,.95,.15,32),M("#9ad0a0"),0,-.08,0,s);const cam=new T3.PerspectiveCamera(30,1,.1,50);cam.position.set(0,1.6,5.4);cam.lookAt(0,.9,0);
 let ch=null,key="",yaw=0,last=performance.now();
 function loop(now){if(!canvas.isConnected||canvas.offsetParent===null){last=now;requestAnimationFrame(loop);return}const dt=Math.min(.05,(now-last)/1000);last=now;
  const rr=canvas.getBoundingClientRect();if(canvas.width!==Math.round(rr.width*r.getPixelRatio()))r.setSize(rr.width,rr.height,false);
  if(ch){yaw+=dt*.8;if(ch.userData.av){ch.rotation.y=0;base.visible=false}else{base.visible=true;ch.rotation.y=Math.sin(yaw)*.7}animChar(ch,false,dt,now,{})}r.render(s,cam);requestAnimationFrame(loop)}
 requestAnimationFrame(loop);
 return{set(look){const k=JSON.stringify(look);if(k===key)return;key=k;if(ch)s.remove(ch);ch=makeChar(look);s.add(ch);if(ch.userData.av){cam.position.set(0,1.7,7.4);cam.lookAt(0,1.5,0)}else{cam.position.set(0,1.6,5.4);cam.lookAt(0,.9,0)}}}}

const CHAIRS=[];TABLES.forEach(t=>{for(const side of[-1,1])for(let i=0;i<3;i++)CHAIRS.push({x:t.cx+(-2+i*2)*PX,y:t.cy+side*1.75*PX,yaw:side<0?0:Math.PI,side})});
const FOOD_MAX={cake:8,cupcake:3,cookie:6,roast:4,juice:4,wine:6};
function setFood(tid,c){const F=FOOD[tid];if(!F)return;for(const k in FOOD_MAX){const n=Math.max(0,Math.min(FOOD_MAX[k],c[k]??FOOD_MAX[k]));const arr=F[k];
 if(k==="cake"||k==="roast"){const sc=n?(.45+.55*n/FOOD_MAX[k]):0;arr[0].visible=n>0;arr[0].scale.set(sc||1,n?(k==="cake"?.6+.4*n/FOOD_MAX[k]:sc):1,sc||1)}
 else arr.forEach((m,i)=>m.visible=i<n)}}
window.W3={DESK:{x:2.7*PX,y:13.9*PX},EGG:{x:2.5*PX,y:17.9*PX},AVATARS,floatText,setTableCakes,arenaTick,setScreen,setMusic(on){musicOn=on},setFood,FOOD_MAX,CHAIRS,ROLES,SKIN,HAIRC,HAIRS,TABLES,SOLID,WW,WH,PX,init,frame,pick,burst,thumb,preview,throwCake,splatAt,setPickups,setArena,arenaTable,ARENA};
})();
