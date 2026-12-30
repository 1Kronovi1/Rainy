import { load } from './armazenamento.js';

//=== [AUDIO] === (tudo sintetizado)
let ac, master, rainGain, rainBus, petBus, fxBus;
const vol = { vGeral:80, vChuva:70, vPets:90, vFx:90, mute:false, ...load('som', {}) };
function applyVolume(){
  if (!ac) return;
  master.gain.value = vol.mute ? 0 : vol.vGeral/100;
  rainBus.gain.value = vol.vChuva/100; petBus.gain.value = vol.vPets/100; fxBus.gain.value = vol.vFx/100;
}
function noiseBuffer(sec){
  const b = ac.createBuffer(1, ac.sampleRate*sec, ac.sampleRate), d = b.getChannelData(0);
  for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
  return b;
}
function initAudio(){
  ac = new (window.AudioContext||window.webkitAudioContext)();
  master = ac.createGain(); master.connect(ac.destination);
  [rainBus, petBus, fxBus] = [0,1,2].map(() => { const g = ac.createGain(); g.connect(master); return g; }); applyVolume();
  const s = ac.createBufferSource(); s.buffer = noiseBuffer(3); s.loop = true;
  const f = ac.createBiquadFilter(); f.type='lowpass'; f.frequency.value = 1800;
  rainGain = ac.createGain(); rainGain.gain.value = .05;
  s.connect(f).connect(rainGain).connect(rainBus); s.start();
}
// nota que desliza por uma lista de frequências; vib = tremido (choro)
function voice(freqs, dur, {type='sawtooth', vol=.2, at=0, band=0, vib=0, out=null}={}){
  if (!ac) return;
  const t = ac.currentTime+at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freqs[0], t);
  freqs.slice(1).forEach((f,i) => o.frequency.exponentialRampToValueAtTime(f, t+dur*(i+1)/(freqs.length-1)));
  g.gain.setValueAtTime(.001, t); g.gain.exponentialRampToValueAtTime(vol, t+Math.min(.04,dur/4));
  g.gain.exponentialRampToValueAtTime(.001, t+dur);
  let node = o;
  if (band){ const f = ac.createBiquadFilter(); f.type='bandpass'; f.frequency.value=band; f.Q.value=1.2; o.connect(f); node=f; }
  if (vib){ const l=ac.createOscillator(), a=ac.createGain(); l.frequency.value=9; a.gain.value=vib; l.connect(a).connect(o.frequency); l.start(t); l.stop(t+dur); }
  node.connect(g).connect(out||fxBus); o.start(t); o.stop(t+dur+.05);
}
function hiss(dur, freq, vol, at=0, pulse=0, out=null){
  if (!ac) return;
  const t = ac.currentTime+at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuffer(dur); f.type='bandpass'; f.frequency.value=freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t+dur);
  if (pulse){ const l=ac.createOscillator(), a=ac.createGain(); l.frequency.value=pulse; a.gain.value=vol; l.connect(a).connect(g.gain); l.start(t); l.stop(t+dur); }
  s.connect(f).connect(g).connect(out||fxBus); s.start(t);
}
const SFX = {
  knock(){ for (let i=0;i<3;i++){ voice([150,60], .18, {type:'sine', vol:.7, at:i*.32}); hiss(.07, 600, .5, i*.32); } },
  chirp(p, n=3, vol=.16){ for (let i=0;i<n;i++) voice([1900*p,2900*p,2200*p], .1, {type:'sine', vol, at:i*.14, out:petBus}); },
  happy(a){ const p=a.pitch;
    if (a.sp==='ave') return SFX.chirp(p);
    if (a.sp==='gato') voice([520*p,880*p,600*p], .5, {band:1400*p, vol:.3, out:petBus});
    else for (let i=0;i<2;i++){ voice([420*p,620*p,200*p], .14, {band:900*p, vol:.45, at:i*.2, out:petBus}); hiss(.08, 900*p, .2, i*.2, 0, petBus); } },
  cry(a){ const p=a.pitch;
    if (a.sp==='ave') return SFX.chirp(p*.7, 2, .12);
    if (a.sp==='gato') voice([700*p,820*p,430*p], 1.1, {band:1500*p, vol:.22, vib:30, out:petBus});
    else for (let i=0;i<2;i++) voice([650*p,900*p,500*p], .5, {type:'triangle', vol:.2, at:i*.6, vib:35, out:petBus}); },
  purr(a){ if (a.sp==='ave') SFX.chirp(a.pitch, 2, .08); else if (a.sp==='gato') hiss(1.8, 160, .5, 0, 26, petBus); else SFX.happy(a); },
  rub(){ hiss(.16, 2500, .12); },
  pour(water){ if (water) for (let i=0;i<9;i++) voice([500+Math.random()*500,1100], .08, {type:'sine', vol:.12, at:.45+i*.07});
    else for (let i=0;i<14;i++) hiss(.04, 2000+Math.random()*2000, .35, .45+i*.045); },
  crunch(){ hiss(.07, 1300+Math.random()*900, .4); },
  lap(){ voice([380,800], .09, {type:'sine', vol:.16}); hiss(.05, 900, .15); },
  printer(){ for (let i=0;i<30;i++){ const at = i*.15; hiss(.09, i%5<3 ? 2600 : 1100, .2, at); voice([i%2?180:240, i%2?200:215], .11, {type:'square', vol:.05, at}); } },
  unlock(){ voice([120,950], 1.6, {type:'sawtooth', vol:.12}); voice([130,40], .7, {type:'sine', vol:.8, at:1.6}); hiss(.4, 900, .5, 1.6); },
  ding(){ voice([880,880],.25,{type:'sine',vol:.2}); voice([1320,1320],.4,{type:'sine',vol:.2,at:.12}); },
};

export { SFX, ac, applyVolume, initAudio, rainGain, vol };
