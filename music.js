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
window.MUSIC={TRACKS,play,stop,setVol,unlock:ensure,get playing(){return cur}};
})();
