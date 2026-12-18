// Public-domain carols synthesized live with Web Audio (no audio files).
(function(){
const TRACKS=[
 {name:"Jingle Bells",bpm:168,bells:1,m:"E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4"},
 {name:"We Wish You a Merry Christmas",bpm:150,m:"D4:1 G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 E4:1 E4:1 E4:1 A4:1 A4:.5 B4:.5 A4:.5 G4:.5 F#4:1 D4:1 D4:1 B4:1 B4:.5 C5:.5 B4:.5 A4:.5 G4:1 E4:1 D4:.5 D4:.5 E4:1 A4:1 F#4:1 G4:2 R:1"},
 {name:"Deck the Halls",bpm:132,m:"G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 R:2 G4:1.5 F4:.5 E4:1 D4:1 C4:1 D4:1 E4:1 C4:1 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4:1 B3:1 C4:2 R:2 D4:1.5 E4:.5 F4:1 D4:1 E4:1.5 F4:.5 G4:1 D4:1 E4:.5 F#4:.5 G4:1 A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:2 R:2"},
 {name:"Silent Night",bpm:96,m:"G4:1.5 A4:.5 G4:1 E4:3 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 B4:3 C5:2 C5:1 G4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 A4:2 A4:1 C5:1.5 B4:.5 A4:1 G4:1.5 A4:.5 G4:1 E4:3 D5:2 D5:1 F5:1.5 D5:.5 B4:1 C5:3 E5:3 C5:1.5 G4:.5 E4:1 G4:1.5 F4:.5 D4:1 C4:6"},
 {name:"Joy to the World",bpm:120,m:"C5:1 B4:.75 A4:.25 G4:1.5 F4:.5 E4:1 D4:1 C4:1.5 G4:.5 A4:1.5 A4:.5 B4:1.5 B4:.5 C5:3 C5:.5 C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 C5:.5 C5:.5 B4:.5 A4:.5 G4:.5 G4:.75 F4:.25 E4:.5 E4:.5 E4:.5 E4:.5 E4:.5 E4:.25 F4:.25 G4:1.5 F4:.25 E4:.25 D4:.5 D4:.5 D4:.5 D4:.25 E4:.25 F4:1.5 E4:.25 D4:.25 C4:.5 C5:1 A4:.5 G4:.75 F4:.25 E4:.5 F4:.5 E4:1 D4:1 C4:2 R:2"},
 {name:"O Christmas Tree",bpm:108,m:"C4:1 F4:.75 F4:.25 F4:1.5 G4:.5 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 A#4:1 E4:1 G4:1 F4:2 R:1 C5:.5 C5:.5 A4:.5 D5:1.5 C5:.5 C5:.5 A#4:.5 A#4:1.5 A#4:.5 A#4:.5 G4:.5 C5:1.5 A#4:.5 A#4:.5 A4:.5 A4:2 C4:1 F4:.75 F4:.25 F4:1.5 G4:.5 A4:.75 A4:.25 A4:1.5 A4:.5 G4:.5 A4:.5 A#4:1 E4:1 G4:1 F4:2 R:2"}
];
const NI={C:0,"C#":1,D:2,"D#":3,E:4,F:5,"F#":6,G:7,"G#":8,A:9,"A#":10,B:11};
function freq(n){const m=/^([A-G]#?)(\d)$/.exec(n);if(!m)return 0;const midi=12*(+m[2]+1)+NI[m[1]];return 440*Math.pow(2,(midi-69)/12)}
for(const t of TRACKS){let at=0;t.notes=t.m.split(" ").map(x=>{const[n,d]=x.split(":");const o={f:n==="R"?0:freq(n),at,d:+d};at+=+d;return o});t.beats=at;t.dur=at*60/t.bpm}
let ctx=null,master=null,vol=.6,cur=-1,startEpoch=0,timer=null,nextIdx=0,loopStart=0;
function ensure(){if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;ctx=new AC();master=ctx.createGain();master.gain.value=vol*.5;
 const comp=ctx.createDynamicsCompressor();master.connect(comp);comp.connect(ctx.destination)}if(ctx.state==="suspended")ctx.resume().catch(()=>{});return ctx}
function bell(f,t,d){const g=ctx.createGain(),o1=ctx.createOscillator(),o2=ctx.createOscillator(),g2=ctx.createGain();o1.type="sine";o2.type="sine";o1.frequency.value=f;o2.frequency.value=f*3.01;g2.gain.value=.18;
 o1.connect(g);o2.connect(g2);g2.connect(g);g.connect(master);const len=Math.min(2.2,.5+d*1.2);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.5,t+.008);g.gain.exponentialRampToValueAtTime(.001,t+len);
 o1.start(t);o2.start(t);o1.stop(t+len+.05);o2.stop(t+len+.05)}
function bass(f,t,d){const g=ctx.createGain(),o=ctx.createOscillator();o.type="triangle";o.frequency.value=f;o.connect(g);g.connect(master);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.28,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+Math.min(1.6,d));o.start(t);o.stop(t+d+.05)}
let noiseBuf=null;function shaker(t){if(!noiseBuf){noiseBuf=ctx.createBuffer(1,ctx.sampleRate*.2,ctx.sampleRate);const a=noiseBuf.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=(Math.random()*2-1)*Math.pow(1-i/a.length,3)}
 const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;f.type="highpass";f.frequency.value=6000;g.gain.value=.22;s.connect(f);f.connect(g);g.connect(master);s.start(t)}
function tick(){if(cur<0||!ctx)return;const tr=TRACKS[cur],spb=60/tr.bpm;const ahead=ctx.currentTime+.6;
 while(true){const n=tr.notes[nextIdx];const t=loopStart+n.at*spb;if(t>ahead)break;
  if(t>=ctx.currentTime-.05){if(n.f){bell(n.f,t,n.d*spb);if(n.at%2===0)bass(n.f/4,t,spb*2)}}
  if(tr.bells){const b0=Math.ceil(n.at),b1=n.at+n.d;for(let b=b0;b<b1;b++){const tb=loopStart+b*spb;if(tb>=ctx.currentTime-.05)shaker(tb)}}
  nextIdx++;if(nextIdx>=tr.notes.length){nextIdx=0;loopStart+=tr.dur+spb}}}
function play(i,epoch){if(!ensure())return;stop();if(i<0||i>=TRACKS.length)return;cur=i;startEpoch=epoch||Date.now();const tr=TRACKS[i],spb=60/tr.bpm,L=tr.dur+spb;
 const el=((Date.now()-startEpoch)/1000)%L;loopStart=ctx.currentTime-el+.05;nextIdx=0;while(nextIdx<tr.notes.length&&loopStart+tr.notes[nextIdx].at*spb<ctx.currentTime)nextIdx++;if(nextIdx>=tr.notes.length){nextIdx=0;loopStart+=L}
 timer=setInterval(tick,120);tick()}
function stop(){cur=-1;if(timer){clearInterval(timer);timer=null}}
function setVol(v){vol=v;if(master)master.gain.value=v*.5}
// ---- sound effects (synthesised, no files) ----
let sfxBus=null,sfxNoise=null,sfxVol=.8;
function bus(){if(!ensure())return null;if(!sfxBus){sfxBus=ctx.createGain();sfxBus.gain.value=sfxVol;sfxBus.connect(ctx.destination);const n=ctx.sampleRate;sfxNoise=ctx.createBuffer(1,n,n);const d=sfxNoise.getChannelData(0);for(let i=0;i<n;i++)d[i]=Math.random()*2-1}return sfxBus}
function tone(t,f0,f1,dur,type,g,dest){const o=ctx.createOscillator(),a=ctx.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur);a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.008);a.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(a);a.connect(dest||sfxBus);o.start(t);o.stop(t+dur+.05)}
function noise(t,dur,fType,f0,f1,g,q){const s=ctx.createBufferSource();s.buffer=sfxNoise;const f=ctx.createBiquadFilter();f.type=fType;f.frequency.setValueAtTime(f0,t);if(f1)f.frequency.exponentialRampToValueAtTime(f1,t+dur);f.Q.value=q||1;const a=ctx.createGain();a.gain.setValueAtTime(g,t);a.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(a);a.connect(sfxBus);s.start(t,Math.random()*.5);s.stop(t+dur+.05)}
const SFX={
 splat(){const t=ctx.currentTime;noise(t,.32,"lowpass",2600,240,1.1,.8);noise(t+.015,.18,"bandpass",900,300,.7,2.5);tone(t,190,55,.28,"sine",.9);tone(t+.03,520,120,.12,"triangle",.25);
  for(let i=0;i<4;i++)noise(t+.08+i*.045,.06,"bandpass",1600+Math.random()*1800,700,.22,6)},
 whoosh(){const t=ctx.currentTime;noise(t,.3,"bandpass",500,2600,.35,1.4)},
 miss(){const t=ctx.currentTime;noise(t,.14,"lowpass",1400,300,.4,.7);tone(t,140,90,.1,"sine",.3)},
 gift(){const t=ctx.currentTime;[1318.5,1661.2,1975.5,2637].forEach((f,i)=>{tone(t+i*.055,f,0,.35,"triangle",.22);tone(t+i*.055,f*2,0,.18,"sine",.06)})},
 bell(){const t=ctx.currentTime,b=1760+Math.random()*80;tone(t,b,0,.5,"sine",.32);tone(t,b*2.76,0,.25,"sine",.1);tone(t,b*5.4,0,.12,"sine",.05)},
 tick(){const t=ctx.currentTime;tone(t,880,0,.09,"square",.08)},
 go(){const t=ctx.currentTime;tone(t,523,0,.12,"square",.12);tone(t+.12,784,0,.12,"square",.12);tone(t+.24,1046,0,.35,"square",.14)},
 cake(){const t=ctx.currentTime;tone(t,660,990,.12,"triangle",.18)},
 win(){const t=ctx.currentTime;const n=[523.3,659.3,784,1046.5,784,1046.5];const d=[.12,.12,.12,.3,.12,.6];let k=t;n.forEach((f,i)=>{tone(k,f,0,d[i]+.25,"square",.1);tone(k,f/2,0,d[i]+.25,"triangle",.14);k+=d[i]});for(let i=0;i<8;i++)tone(k+i*.07,2000+i*180,0,.3,"sine",.05)},
 drum(){const t=ctx.currentTime;for(let i=0;i<34;i++){const k=t+i*.062;noise(k,.07,"bandpass",180+i*6,120,.18+i*.012,1.2);tone(k,95,60,.07,"sine",.12+i*.006)}noise(t+2.15,.5,"lowpass",3000,400,.7,.7);tone(t+2.15,70,40,.5,"sine",.6)},
 crack(){const t=ctx.currentTime;noise(t,.09,"highpass",2500,1200,.8,1.5);tone(t,320,120,.08,"square",.15);noise(t+.02,.12,"bandpass",900,500,.4,4)},
 shatter(){const t=ctx.currentTime;noise(t,.4,"highpass",3000,800,.9,1);for(let i=0;i<10;i++)tone(t+.05+i*.04,1800+Math.random()*2400,0,.3,"sine",.07);[784,988,1175,1568].forEach((f,i)=>tone(t+.3+i*.09,f,0,.6,"triangle",.14))},
 hurt(){const t=ctx.currentTime;tone(t,420,160,.35,"sawtooth",.12);noise(t,.3,"lowpass",1800,200,.6,.8);tone(t+.05,900,300,.28,"square",.07);tone(t+.3,330,220,.18,"triangle",.14)},
 step0(){const t=ctx.currentTime;noise(t,.07,"lowpass",520,160,.16,.9);tone(t,105,62,.06,"sine",.1)},
 step1(){const t=ctx.currentTime;noise(t,.07,"lowpass",460,140,.14,.9);tone(t,95,58,.06,"sine",.09)}};
function sfx(name){try{if(!bus())return;if(ctx.state==="suspended")ctx.resume();SFX[name]&&SFX[name]()}catch(e){console.log("SFXERR",name,e.message)}}
window.MUSIC={TRACKS,play,stop,setVol,sfx,unlock:ensure,get playing(){return cur}};
})();
