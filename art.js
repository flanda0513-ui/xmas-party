// Pixel art: characters and the party hall, all drawn in code.
(function(){
const ROLES=[
 {id:"santa",name:"圣诞老人"},{id:"teacher",name:"老师"},{id:"doctor",name:"医生"},{id:"nurse",name:"护士"},
 {id:"manager",name:"管理人员"},{id:"chef",name:"厨师"},{id:"engineer",name:"工程师"},{id:"elf",name:"小精灵"}
];
const SKIN=["#ffdcc0","#f3c39a","#d9a06f","#9c6a45"];
const HAIRC=["#2b1d16","#6b3e1f","#c98a3a","#e8d27a","#9aa0a6","#b5472f"];
const HAIRS=[{id:0,name:"短发"},{id:1,name:"长发"},{id:2,name:"丸子头"},{id:3,name:"马尾"},{id:4,name:"卷发"}];
const SW=16,SH=24;

function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
 if(f<0){r*=1+f;g*=1+f;b*=1+f}else{r+=(255-r)*f;g+=(255-g)*f;b+=(255-b)*f}
 return"#"+[r,g,b].map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,"0")).join("")}

// draw a character into ctx at 0,0 (16x24), dir: 0 down,1 up,2 left,3 right; frame 0..3
function drawChar(g,look,dir,frame){
 const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const role=look.role||"teacher",skin=SKIN[look.skin|0]||SKIN[0],hc=HAIRC[look.hairc|0]||HAIRC[0],hs=look.hair|0;
 const side=dir>=2,back=dir===1;
 const step=frame%2===1?(frame===1?1:-1):0;
 // outfit palette
 const O={santa:{top:"#d22b2b",pants:"#d22b2b",shoe:"#2a1a14"},teacher:{top:"#4f8a5b",pants:"#4b4f6b",shoe:"#5a3a22"},
  doctor:{top:"#f4f4f4",pants:"#3e6fa8",shoe:"#3a3a3a"},nurse:{top:"#8fc9e8",pants:"#8fc9e8",shoe:"#f4f4f4"},
  manager:{top:"#2d3a5c",pants:"#2d3a5c",shoe:"#1d1d1d"},chef:{top:"#fafafa",pants:"#38383f",shoe:"#1d1d1d"},
  engineer:{top:"#e08a2e",pants:"#3e4d63",shoe:"#e8e8e8"},elf:{top:"#2f9e55",pants:"#d22b2b",shoe:"#7a3e1d"}}[role]||{top:"#888",pants:"#555",shoe:"#333"};
 // legs
 const lx1=5,lx2=9;
 R(lx1,19+(step>0?-1:0),3,4+(step>0?1:0)-(step>0?1:0),O.pants);R(lx2,19+(step<0?-1:0),3,4,O.pants);
 R(lx1,22+(step>0?-1:0),3,2,O.shoe);R(lx2,22+(step<0?-1:0),3,2,O.shoe);
 // body
 R(4,11,8,9,O.top);R(4,18,8,1,shade(O.top,-.25));
 // arms
 const aswing=step*1;
 if(!side){R(2,12+aswing,2,6,O.top);R(12,12-aswing,2,6,O.top);R(2,18+aswing,2,1,skin);R(12,18-aswing,2,1,skin)}
 else{R(dir===2?6:7,12+aswing,3,6,shade(O.top,-.12));R(dir===2?6:7,18+aswing,3,1,skin)}
 // role details on body (front only mostly)
 if(role==="santa"){R(4,17,8,1,"#1d1d1d");if(!back){R(7,17,2,1,"#f2c94c");R(7,11,2,6,"#fff")}R(4,19,8,1,"#fff");R(2,17,2,1,"#fff");R(12,17,2,1,"#fff")}
 if(role==="doctor"&&!back){R(7,11,2,8,"#7fb0e0");if(!side){R(5,12,1,4,"#555");R(10,12,1,4,"#555");R(6,16,1,1,"#999")}}
 if(role==="nurse"&&!back&&!side){R(7,12,2,1,"#fff");R(6,14,4,2,"#6fb3d8")}
 if(role==="manager"&&!back){if(!side){R(6,11,4,3,"#fff");R(7,11,2,6,"#c62f3a")}else R(dir===2?4:10,11,2,2,"#fff")}
 if(role==="chef"&&!back&&!side){R(6,12,1,1,"#bbb");R(9,12,1,1,"#bbb");R(6,15,1,1,"#bbb");R(9,15,1,1,"#bbb");R(5,11,6,1,"#c62f3a")}
 if(role==="engineer"&&!back&&!side){R(6,15,4,2,shade(O.top,-.2));R(6,11,1,3,"#ddd");R(9,11,1,3,"#ddd")}
 if(role==="teacher"&&!back&&!side){R(7,11,2,2,"#f4f0e0");R(11,14,3,4,"#a8322d");R(11,14,3,1,"#e9d9a8")}
 if(role==="elf"){R(4,17,8,1,"#1d1d1d");R(7,17,2,1,"#f2c94c");if(!back){R(6,11,4,1,"#d22b2b")}}
 // head
 R(4,2,8,9,skin);R(4,10,8,1,shade(skin,-.15));
 // face
 if(!back){
  if(!side){R(6,6,1,2,"#2a1a14");R(9,6,1,2,"#2a1a14");R(5,8,1,1,"#f4a0a0");R(10,8,1,1,"#f4a0a0")}
  else{const ex=dir===2?5:10;R(ex,6,1,2,"#2a1a14");R(dir===2?4:11,7,1,1,shade(skin,-.1))}
 }
 // hair
 if(role!=="santa"||true){
  const H=hc,Hd=shade(hc,-.25);
  if(back){R(4,1,8,8,H);if(hs===1)R(4,9,8,4,H);if(hs===3)R(7,9,2,5,H);if(hs===2)R(6,-1,4,3,H);if(hs===4){R(3,2,10,7,H)}}
  else{
   R(4,1,8,3,H);R(4,1,8,1,Hd);
   if(side){if(dir===2)R(9,2,3,5,H);else R(4,2,3,5,H)}else{R(4,2,1,3,H);R(11,2,1,3,H)}
   if(hs===1){R(3,3,1,8,H);R(12,3,1,8,H)}
   if(hs===2)R(6,-1,4,3,H);
   if(hs===3){if(side)R(dir===2?12:3,4,1,6,H);else R(12,4,1,5,H)}
   if(hs===4){R(3,1,1,6,H);R(12,1,1,6,H);R(5,0,6,1,H)}
  }
 }
 // headwear
 if(role==="santa"){R(3,0,10,2,"#fff");R(4,-3,8,3,"#d22b2b");R(8,-5,4,2,"#d22b2b");R(11,-6,2,2,"#fff");
  if(!back){R(4,8,8,3,"#fff");R(5,11,6,2,"#fff");R(6,8,4,1,shade(skin,-.05));R(6,9,4,1,"#fff")}}
 if(role==="nurse"){R(5,-1,6,2,"#fff");R(7,-1,2,2,"#e04848")}
 if(role==="chef"){R(4,-1,8,2,"#fff");R(4,-5,8,4,"#fff");R(3,-4,10,2,"#fff");R(4,0,8,1,"#ddd")}
 if(role==="elf"){R(4,-1,8,2,"#2f9e55");R(5,-4,6,3,"#2f9e55");R(8,-6,4,2,"#2f9e55");R(12,-6,2,2,"#f2c94c");if(!back&&!side){R(3,5,1,2,skin);R(12,5,1,2,skin)}}
 if(role==="teacher"&&!back){if(!side){R(5,6,3,1,"#333");R(8,6,3,1,"#333");R(5,6,1,2,"#333");R(10,6,1,2,"#333")}else R(dir===2?4:9,6,3,1,"#333")}
 if(role==="doctor"&&!back&&!side){}
 if(role==="manager"&&!back&&!side){}
}

const cache=new Map();
// returns canvas (SW+2)x(SH+8) with outline; origin offset: feet at (9, SH+7)
function sprite(look,dir,frame){
 const key=[look.role,look.skin,look.hair,look.hairc,dir,frame].join(",");let c=cache.get(key);if(c)return c;
 const W=SW+2,H=SH+8;const raw=document.createElement("canvas");raw.width=W;raw.height=H;const g=raw.getContext("2d");
 g.save();g.translate(1,7);
 if(dir===2){g.translate(SW,0);g.scale(-1,1);drawChar(g,look,3,frame)}else drawChar(g,look,dir,frame);
 g.restore();
 // outline
 const id=g.getImageData(0,0,W,H),d=id.data,out=g.createImageData(W,H),o=out.data;
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(d[i+3]>0){o[i]=d[i];o[i+1]=d[i+1];o[i+2]=d[i+2];o[i+3]=255;continue}
  let n=0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<W&&yy<H&&d[((yy*W+xx)*4)+3]>0)n=1}
  if(n){o[i]=42;o[i+1]=26;o[i+2]=20;o[i+3]=255}}
 g.putImageData(out,0,0);cache.set(key,raw);return raw}

// ---------- world ----------
const T=16,WT=40,HT=26,WW=WT*T,WH=HT*T;
const TABLES=[
 {id:"t1",name:"驯鹿桌",x:5*T,y:11*T},{id:"t2",name:"雪人桌",x:17*T,y:11*T},{id:"t3",name:"铃铛桌",x:29*T,y:11*T},
 {id:"t4",name:"姜饼桌",x:5*T,y:19*T},{id:"t5",name:"星星桌",x:17*T,y:19*T},{id:"t6",name:"袜子桌",x:29*T,y:19*T}
];
TABLES.forEach(t=>{t.w=6*T;t.h=2*T;t.cx=t.x+t.w/2;t.cy=t.y+t.h/2});
const SOLID=[];// rects
SOLID.push({x:0,y:0,w:WW,h:5*T-6});
TABLES.forEach(t=>SOLID.push({x:t.x,y:t.y-4,w:t.w,h:t.h+4}));
SOLID.push({x:18*T,y:3*T,w:4*T,h:4*T});// tree
SOLID.push({x:33*T,y:4*T,w:6*T,h:2*T});// bar
SOLID.push({x:0,y:0,w:8,h:WH},{x:WW-8,y:0,w:8,h:WH},{x:0,y:WH-6,w:WW,h:6});

function drawStatic(){
 const c=document.createElement("canvas");c.width=WW;c.height=WH;const g=c.getContext("2d");
 const R=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(x,y,w,h)};
 // floor planks
 for(let y=5*T;y<WH;y+=8){const row=(y/8)|0;for(let x=-((row%3)*16);x<WW;x+=48){const v=((x*7+y*13)%5);R(x,y,48,8,["#c08a55","#b98250","#c69260","#bd8753","#c48d58"][v]);R(x,y+7,48,1,"#9a6a3c");R(x+47,y,1,8,"#9a6a3c")}}
 // rug
 R(13*T,8*T,14*T,16*T,"#a8323a");R(13*T+4,8*T+4,14*T-8,16*T-8,"#b8424a");
 for(let x=13*T+8;x<27*T-8;x+=8){R(x,8*T+6,4,2,"#f2c94c");R(x,24*T-8,4,2,"#f2c94c")}
 // wall
 R(0,0,WW,5*T,"#7a2e2e");for(let x=0;x<WW;x+=12)R(x,0,6,4*T,"#843434");
 R(0,4*T,WW,T,"#5b3a26");R(0,4*T,WW,2,"#7b5236");R(0,5*T-3,WW,3,"#3e2618");
 // windows
 for(const wx of[7*T,26*T]){R(wx,T-4,5*T,3*T-4,"#3e2618");R(wx+3,T-1,5*T-6,3*T-10,"#1d2f55");
  for(let i=0;i<20;i++)R(wx+4+((i*37)%(5*T-10)),T+((i*23)%(3*T-14)),1,1,"#fff");
  R(wx+3,3*T-14,5*T-6,4,"#eef4ff");R(wx+5*T/2-1,T-1,2,3*T-10,"#3e2618");R(wx,T*2-2,5*T,2,"#3e2618");
  // wreath
 }
 // wreaths on wall
 for(const wx of[3*T,14*T,24*T,37*T]){g.fillStyle="#2f7d46";g.beginPath();g.arc(wx,2*T,10,0,7);g.fill();g.fillStyle="#7a2e2e";g.beginPath();g.arc(wx,2*T,5,0,7);g.fill();R(wx-3,2*T+7,6,4,"#d22b2b");R(wx-6,2*T-6,2,2,"#d22b2b");R(wx+5,2*T-3,2,2,"#f2c94c")}
 // fireplace
 R(1*T,T,5*T,4*T,"#8c8c94");for(let y=T;y<5*T;y+=6)for(let x=T+((y/6|0)%2)*6;x<6*T;x+=12)R(x,y,11,5,"#9d9da6");
 R(T-4,T-6,5*T+8,6,"#5b3a26");R(2*T,2*T+4,3*T,3*T-4,"#1d1210");
 R(2*T+6,5*T-12,3*T-12,4,"#5b3a26");
 // stockings
 for(const sx of[1*T+6,3*T+4,5*T-2]){R(sx,T+2,6,10,"#d22b2b");R(sx,T+2,6,3,"#fff");R(sx-3,T+9,5,4,"#d22b2b")}
 // bar / drinks station
 R(33*T,4*T-4,6*T,2*T+6,"#6b4428");R(33*T,4*T-4,6*T,4,"#8a5a35");R(33*T,6*T,6*T,2,"#3e2618");
 for(let i=0;i<6;i++){const x=33*T+6+i*15;if(i%2){R(x,4*T-16,4,12,"#2f5d3a");R(x+1,4*T-20,2,4,"#2f5d3a");R(x,4*T-11,4,4,"#e6d7a0")}else{R(x,4*T-10,6,6,"#f4f0e0");R(x+6,4*T-8,2,3,"#f4f0e0");R(x+1,4*T-9,4,2,"#7a4a2a")}}
 // shelves behind bar
 R(33*T,1*T,6*T,2,"#5b3a26");R(33*T,2*T+6,6*T,2,"#5b3a26");
 for(let i=0;i<10;i++){const x=33*T+4+i*9;R(x,T-10,4,10,["#7a1f2a","#2f5d3a","#c98a3a"][i%3]);R(x+1,T-13,2,3,"#333");R(x,2*T-4,5,10,["#c98a3a","#7a1f2a","#2f5d3a"][i%3])}
 // potted plants
 for(const[px,py]of[[1*T,6*T],[38*T,6*T],[1*T,23*T],[38*T,23*T]]){R(px,py+6,12,10,"#b5602f");R(px,py+6,12,2,"#d07a40");g.fillStyle="#2f7d46";g.beginPath();g.arc(px+6,py+2,8,0,7);g.fill();R(px+2,py-2,3,3,"#d22b2b")}
 // tables
 for(const t of TABLES){
  // chairs
  for(let i=0;i<3;i++){const cx=t.x+8+i*32;R(cx,t.y-14,14,10,"#7b4a2a");R(cx,t.y-14,14,3,"#94603a");R(cx,t.y+t.h+6,14,10,"#7b4a2a");R(cx,t.y+t.h+13,14,3,"#5b3a26")}
  R(t.x-2,t.y+t.h-2,t.w+4,10,"#5b3a26");// table body
  R(t.x-4,t.y-4,t.w+8,t.h+6,"#f8f3e6");R(t.x-4,t.y+t.h,t.w+8,3,"#e2d8c0");
  R(t.x-4,t.y+t.h+2,t.w+8,2,"#d22b2b");// runner edge
  R(t.x+8,t.y+t.h/2-3,t.w-16,6,"#c43b3b");
  drawFood(g,t)}
 return c}
function drawFood(g,t){const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
 const y0=t.y-2,x0=t.x;
 // cake center
 const cx=t.cx-8,cy=t.cy-8;R(cx-2,cy+12,20,3,"#e8e8f0");R(cx,cy+2,16,11,"#f7c6d0");R(cx,cy+2,16,3,"#fff");R(cx,cy+7,16,1,"#e88aa0");
 R(cx+3,cy,2,2,"#d22b2b");R(cx+8,cy-1,2,3,"#d22b2b");R(cx+12,cy,2,2,"#d22b2b");R(cx+7,cy-5,1,4,"#f2c94c");R(cx+7,cy-7,1,2,"#ff8a2a");
 // wine bottles
 for(const bx of[x0+8,x0+t.w-14]){R(bx,y0-4,5,13,"#2f5d3a");R(bx+1,y0-8,3,4,"#2f5d3a");R(bx+1,y0-9,3,1,"#7a1f2a");R(bx,y0+1,5,4,"#e6d7a0");R(bx+1,y0-3,1,6,"#4f8a5b")}
 // wine glasses
 for(const gx of[x0+18,x0+26,x0+t.w-30,x0+t.w-22]){R(gx,y0+1,4,4,"#a8323a");R(gx,y0,4,1,"#dfe8f0");R(gx+1,y0+5,2,3,"#dfe8f0");R(gx,y0+8,4,1,"#dfe8f0")}
 // juice / drinks
 for(const jx of[x0+14,x0+t.w-20]){R(jx,y0+t.h-6,5,6,"#ff9f2e");R(jx,y0+t.h-6,5,1,"#ffd27a");R(jx+3,y0+t.h-9,1,3,"#f4f0e0")}
 // cookies plate
 const px=x0+t.w/2-34,py=y0+t.h-8;g.fillStyle="#fff";g.beginPath();g.ellipse(px+8,py+4,9,4,0,0,7);g.fill();
 for(const[dx,dy]of[[3,2],[8,1],[12,3],[6,4]]){R(px+dx,py+dy,4,3,"#b9783e");R(px+dx+1,py+dy,1,1,"#5b3a26")}
 // cupcakes
 const qx=x0+t.w/2+22,qy=y0+t.h-9;for(let i=0;i<3;i++){R(qx+i*6,qy+4,5,4,"#c98a3a");R(qx+i*6,qy,5,4,["#f7c6d0","#fff","#a8e0f0"][i]);R(qx+i*6+2,qy-1,1,1,"#d22b2b")}
 // turkey / roast at some tables
 const tx=x0+t.w/2-30,ty=y0;g.fillStyle="#fff";g.beginPath();g.ellipse(tx+6,ty+4,9,4,0,0,7);g.fill();R(tx,ty,12,6,"#b8642a");R(tx+2,ty,8,2,"#d08040");R(tx-2,ty+2,3,2,"#f4f0e0");R(tx+11,ty+2,3,2,"#f4f0e0");
 // punch bowl
 const bx=x0+t.w/2+22,by=y0;R(bx,by+1,12,6,"#dfe8f0");R(bx+1,by+1,10,3,"#d84060");R(bx+3,by+7,6,2,"#dfe8f0");
}

window.ART={ROLES,SKIN,HAIRC,HAIRS,sprite,drawStatic,TABLES,SOLID,T,WT,HT,WW,WH,shade};
})();
