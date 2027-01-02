import { criarVisibilidade } from './visibilidade.js';
import * as fotos from './miniaturas.js';
import * as perf from './desempenho.js';
import * as THREE from 'three';
import { ALL, BICHO, BREEDS, CONFIG, EMO, RAR, RARITY, rarOf } from './dados.js';
import { load, store } from './armazenamento.js';
import { SFX, ac, applyVolume, initAudio, rainGain, vol } from './audio.js';
import { TEX, V, ball, box, camera, cyl, group, hemi, luzPrevia, mat, moveTo, recorte, renderer, scene, sun, textured, tween, tweens } from './base.js';
import { BASIN, BATH, BED_POS, HOME, SLOT_Z, apr, basin, bath, bedView, beds, board, bone, cap, desk3d, door, faucet, foodBowl, hinge, inside, lamp, lid, monitor, outDoor, outHinge, outside, paper, paperMesh, postBall, printer, rainStep, screenMat, slots, table, tools, toyBall, washItems, water, waterBowl } from './cenario.js';
import { ICON_D, drawIcon } from './icones.js';
import { liberarGeometrias } from './formas.js';
import { eyeForm, hatForm, setAccessories, suitMotion } from './acessorios.js';
import { estiloPessoa, makePerson, passoPessoa, piscarPessoa } from './pessoas.js';
import { makeAnimal } from './animais.js';
import { above, animateAnimal, atualizarParticulas, burst, emoji, go, particles, path, turnTo } from './animacoes.js';
import { iniciarMissoes } from './missoes.js';
import { iniciarLoja } from './loja.js';
import { iniciarGrupos } from './grupos.js';
import { iniciarSalvamento } from './salvamento.js';
import { iniciarDebug } from './debug.js';

const areaNova = () => exp.acol;
const rarOpen = r => r<4 || (r<6 && shop.l>=2 && areaNova());
const withBonus = (n, v) => v>0 ? v + RAR[rarOf(n.a)].bonus : v;
function rollPet(list=ALL){   // sorteia a raridade pelo peso (normalizado) e depois o animal
  const g = RAR.map((x,r) => ({ peso:x.peso, pets:rarOpen(r) ? list.filter(a => rarOf(a)===r) : [] })).filter(x => x.pets.length && x.peso);
  let k = Math.random()*g.reduce((t,x) => t+x.peso, 0);
  const x = g.find(x => (k -= x.peso)<0) || g.at(-1);
  return x.pets[Math.random()*x.pets.length|0];
}

const BATH_COST = 10, CALM = 60;
const BATH_HINT = ['Clique na torneira para ligar a água', 'Segure o sabão e esfregue no bichinho', 'Agora enxugue com a toalha', 'Arraste o sachê de ração até ele', 'Arraste a garrafinha de água até ele'];
const BATH_LOW = 65;               // abaixo disso a barra não está verde
function bathBlock(n){             // motivo de não poder dar banho ('' = pode)
  if (shop.l<2) return 'Função desbloqueada no nível 2 de petshop';
  if (care) return care.n===n ? 'Ele já está sendo cuidado' : care.bath!=null ? 'Já tem um bichinho no banho' : 'Termine o cuidado no tapete primeiro';
  if (n.play) return 'Ele está brincando';
  if (n.busy) return 'Ele está ocupado agora';
  if (!beds.some(b => b.animal===n)) return 'Ele precisa estar numa almofada';
  if (Object.values(n.st).filter(v => v<BATH_LOW).length<2) return 'Ele ainda não precisa de banho';
  if (guest && guest.state!=='out') return 'Atenda a visita primeiro';
  if (coins<BATH_COST) return `O banho custa ${BATH_COST} moedas`;
  return '';
}
let bathIcon;
function bathButton(n){            // sempre visível: apagado, com o motivo, quando não dá
  const el = $('stBath'), why = bathBlock(n), locked = shop.l<2;
  bathIcon ||= el.innerHTML;
  if (el.dataset.locked!==String(locked)){
    el.dataset.locked = locked;
    el.innerHTML = locked ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3"/></svg>' : bathIcon;
  }
  if(!el.hidden&&el.dataset.tip===(why||`Dar banho (${BATH_COST} moedas)`)&&el.classList.contains('locked')===locked)return;
  el.classList.toggle('off', !!why); el.classList.toggle('locked', locked);
  el.hidden = false; el.dataset.tip = why || `Dar banho (${BATH_COST} moedas)`;
  el.setAttribute('aria-label', el.dataset.tip); el.setAttribute('aria-disabled', !!why);
}
function startBath(){
  const n = shown, i = beds.findIndex(b => b.animal===n); if (i<0) return;
  const why = bathBlock(n); if (why) return toast(why);      // no toque não há “passar o mouse”
  coins -= BATH_COST;
  care = { n, visit:i, bath:0, t:0, dry:true, ready:false, going:false, rub:0, oil:0 };
  n.mood = 'calm'; n.fear = 0; if (n.clock) n.clock.visible = false; if (n.need) n.need.visible = false;
  closeStatus(); setView('room'); save();
  const bed = BED_POS[i];
  path(n, [[apr(bed),true], [V(0,0,.4),false], [V(4.95,0,-2.3),false], [V(6.3,0,-2.65),false], [V(BATH.x,0,-2.5),false], [V(BATH.x,.75,BATH.z),true]],
    () => turnTo(n, 0, () => {
      care.ready = true; if (n.tag) n.tag.visible = false; SFX.cry(n.a);
      if (view==='room' && !holding && !(guest && guest.state!=='out')) setView('wash'); else updateUI();   // só aproxima se ele está olhando o petshop
    }));
}
let wash = null;
function nextWash(){
  washItems[care.bath]?.scale.setScalar(1); care.bath++; care.t = 0; SFX.ding();
  if (care.bath<5) return updateUI();
  const n = care.n, i = care.visit, bed = BED_POS[i];
  care.going = true; water.visible = false; if (n.tag) n.tag.visible = true; for (const g of washItems) g?.scale.setScalar(1); for (const k in n.st) n.st[k] = 100;
  n.prog.fed = n.prog.drank = 1; levelUp(n); setView('room');
  path(n, [[V(BATH.x,0,-2.5),true], [V(6.3,0,-2.65),false], [V(4.95,0,-2.3),false], [V(0,0,.4),false], [apr(bed),false], [V(bed.x,.2,bed.z),true]],
    () => turnTo(n, 0, () => { n.mood = 'sleep'; n.calm = CALM; care = null; save(); updateUI(); }));
}
function washDown(o, e){
  if (!care.ready || care.going || view!=='wash') return;
  const g = care.bath ? washItems[care.bath] : faucet;   // só o objeto da vez: os vizinhos não podem tampar
  if (!ray.intersectObject(g, true).length) return toast(BATH_HINT[care.bath]);
  if (care.bath===0){ water.visible = true; return nextWash(); }
  wash = { g, over:false }; renderer.domElement.setPointerCapture(e.pointerId);
}
renderer.domElement.addEventListener('pointermove', e => {
  if (!wash) return; aim(e);
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()), V(BATH.x, 1.2, BATH.z+.5));
  const p = ray.ray.intersectPlane(plane, V()); if (p) wash.g.position.copy(bath.worldToLocal(p));
  wash.over = ray.intersectObject(care.n.root, true).length>0;
});
function washUp(){
  if (!wash) return; const { g, over } = wash; wash = null; moveTo(g, g.userData.home, .35, .5);
  if (over && care.bath>=3){ burst(above(care.n), '♥', '#ff5c85', 5); nextWash(); }
}
addEventListener('pointerup', washUp); addEventListener('pointercancel', washUp);
function washTick(dt){          // sabão e toalha: 3 s em cima do bichinho
  if (!wash?.over || care.bath>2) return;
  const was = Math.floor(care.t*3); care.t += dt;
  if (Math.floor(care.t*3)>was) burst(above(care.n,.8), '●', care.bath===1 ? '#ffffff' : '#ffb3c6', 3, .5);
  $('hint').textContent = `${care.bath===1?'Ensaboando':'Enxugando'}… ${Math.min(100, Math.round(care.t/3*100))}%`;
  if (care.t>=3){ const g = wash.g; wash = null; moveTo(g, g.userData.home, .35, .5); nextWash(); }
}
function calmBar(n){            // sorriso + barrinha do efeito do banho
  if (!n.calmS){
    const t = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width:256, height:64 }));
    n.calmS = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, depthTest:false })); n.calmS.scale.set(1.4,.35,1); n.calmS.position.y = 2.4; n.root.add(n.calmS);
  }
  n.calmS.visible = n.calm>0;
  // A barra tem 178 pixels. Só reenviar a textura quando a largura mudar.
  const largura = Math.round(178*Math.max(0,n.calm)/CALM);
  if (!n.calmS.visible || n.larguraCalma===largura) return;
  n.larguraCalma=largura;
  const g = n.calmS.material.map.image.getContext('2d');
  g.clearRect(0,0,256,64); g.font = '46px sans-serif'; g.textBaseline = 'middle'; g.fillText('😊',4,34);
  g.fillStyle = '#fff6ee'; g.fillRect(66,20,186,26); g.fillStyle = '#7fd0a8'; g.fillRect(70,24,largura,18);
  n.calmS.material.map.needsUpdate = true;
}

const { CARDS, LEGEND, RARE, SHOP_REQ, atualizarObjetivos, bindCards, drawMissions, flipCard, flipped, ready, shopCard } = iniciarMissoes({
  buyAcol, save, toast, drawHud, drawPC,
  get fmt(){return fmt},
  get shop(){return shop},
  get coins(){return coins},
  set coins(value){coins=value},
  get econ(){return econ},
  get exp(){return exp},
  get acolGoals(){return acolGoals},
  get ACOL(){return ACOL},
  get ITEM(){return ITEM},
  get $(){return $},
  get rescued(){return rescued},
  get adopted(){return adopted},
  get lost(){return lost},
  get found(){return found}
});
//=== [FECHADO] === plaquinha na porta e relógio digital lá dentro
function textPlane(parent, w, h, x, y, z){
  const c = Object.assign(document.createElement('canvas'), { width:256, height:Math.round(256*h/w) });
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({ map })); m.position.set(x,y,z); parent.add(m);
  m.userData.draw = (text, bg, fg) => { const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0,0,c.width,c.height);
    g.fillStyle = fg; g.font = `bold ${Math.round(c.height*.55)}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width/2, c.height/2); map.needsUpdate = true; };
  return m;
}
const doorSign = group(outHinge, .8, 1.75, .15, 'sign');
box(doorSign, 0x8a5a48, 1.16,.54,.06, 0,0,0);
textPlane(doorSign, 1.06,.44, 0,0,.035).userData.draw('ABERTO', '#fff6ee', '#2f8f5b');
const signBack = textPlane(doorSign, 1.06,.44, 0,0,-.035); signBack.rotation.y = Math.PI; signBack.userData.draw('FECHADO', '#fff6ee', '#c4455c');
const digital = textPlane(inside, 1.4,.66, 5.12,2.55,-4.44);
digital.material.transparent = true;
function drawClock(text){          // cartão redondo e translúcido, como os avisos do jogo
  const map = digital.material.map, c = map.image, g = c.getContext('2d');
  g.clearRect(0,0,c.width,c.height);
  g.beginPath(); g.roundRect(5,5,c.width-10,c.height-10,38); g.fillStyle = 'rgba(255,246,238,.72)'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#f2849e'; g.stroke();
  g.fillStyle = text ? '#4a2f45' : '#4a2f4540'; g.font = `800 ${Math.round(c.height*.48)}px ${getComputedStyle(document.body).fontFamily}`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text || '--:--', c.width/2, c.height/2+3); map.needsUpdate = true;
}
let signTurn = 0, shownTime = null;
const mmss = sec => [Math.floor(sec/60), sec%60].map(v => String(v).padStart(2,'0')).join(':');
function shutTick(dt){
  if (shutUntil && Date.now()>=shutUntil) openShop();
  doorSign.rotation.y += (signTurn - doorSign.rotation.y)*Math.min(1, dt*9);
  const txt = shutUntil ? mmss(Math.ceil((shutUntil-Date.now())/1000)) : '';
  if (txt!==shownTime){ shownTime = txt; drawClock(txt); }
}
function openShop(){
  shutUntil = 0; signTurn = 0; $('shut').hidden = true; schedule(); save(); toast('Petshop aberto! 🐾'); updateUI();
}
const pick2 = [0,0];   // minutos, segundos
const drawPick = () => pick2.forEach((v,i) => $('shutV'+i).innerHTML = [...String(v).padStart(2,'0')].map(d => `<i>${d}</i>`).join(''));
function tapSign(){
  if (!shutUntil && (visitor || guest)) return toast('Atenda quem está na porta primeiro 🚪');
  const closing = !shutUntil;
  if (closing){ signTurn = Math.PI; pick2.fill(0); drawPick(); }
  $('shut').hidden = false; $('shutPick').hidden = !closing; $('shutTitle').textContent = closing ? 'Fechar por quanto tempo?' : 'Abrir petshop?';
  $('shutOk').textContent = closing ? 'Confirmar' : 'Sim';
}
function cancelShut(){ if (!shutUntil) signTurn = 0; $('shut').hidden = true; }
function okShut(){
  if (!shutUntil){
    const sec = pick2[0]*60 + pick2[1];
    if (!sec) return toast('Escolha um tempo maior que zero ⏱️');
    if (visitor || guest){ cancelShut(); return toast('Atenda quem está na porta primeiro 🚪'); }
    shutUntil = Date.now() + sec*1000; $('shut').hidden = true; save(); toast('Petshop fechado 💤'); updateUI();
  } else openShop();
}
let holdT = null;
const stopHold = () => clearTimeout(holdT);
function holdStep(i, d){
  let wait = 400;
  const step = () => { pick2[i] = Math.max(0, Math.min(i ? 59 : 99, pick2[i]+d)); drawPick(); };
  const loop = () => { step(); wait = Math.max(30, wait*.82); holdT = setTimeout(loop, wait); };
  stopHold(); step(); holdT = setTimeout(loop, wait);
}

//=== [UI] ===
const $ = id => document.getElementById(id);

const notices = [], avisosLivres=[];
function toast(msg, ms=3600, group=false){
  if (notices.some(x=>x.msg===msg)) return;
  notices.push({msg,ms,group});
  showNotices();
}
function showNotices(){
  const box = $('toast');
  for (const item of notices){
    if (item.el) continue;
    if (box.childElementCount>=3) break;
    const e = item.el = avisosLivres.pop() || document.createElement('div');
    e.className = item.group ? 'notice group' : 'notice';
    e.textContent = item.msg;
    box.append(e);
    setTimeout(()=>{
      e.classList.add('out');
      setTimeout(()=>{
        e.remove(); e.replaceChildren();
        if(avisosLivres.length<3) avisosLivres.push(e);
        notices.splice(notices.indexOf(item),1);
        showNotices();
      },340);
    },Math.max(item.ms,3600,item.msg.length*65));
  }
}
// Dica fora de qualquer painel com rolagem. Também acompanha alvos que se movem.
let tipX=-1, tipY=-1, tipText='';
function updateTip(){
  const box=$('tip'), target=document.elementFromPoint(tipX,tipY)?.closest('[data-tip],.tip');
  const text=target?.dataset.tip || target?.querySelector('span')?.textContent || '';
  if (!text){ if(tipText) box.classList.remove('on'); tipText=''; return; }
  if (text!==tipText){ box.textContent=tipText=text; box.classList.add('on'); }
  const w=box.offsetWidth,h=box.offsetHeight;
  const panel=target.closest('.gbox'), side=panel?.getBoundingClientRect().left-w-10;
  box.style.left=Math.max(8,Math.min(innerWidth-w-8,side>=8 ? side : tipX+14))+'px';
  box.style.top=Math.max(8,tipY+h+24<innerHeight ? tipY+16 : tipY-h-12)+'px';
}
document.addEventListener('pointermove',e=>{tipX=e.clientX;tipY=e.clientY;updateTip()},true);
function clearTip(){tipX=tipY=-1;updateTip()}
document.documentElement.addEventListener('pointerleave',clearTip);
window.addEventListener('blur',clearTip);
setInterval(()=>{if(tipX>=0) updateTip()},120);
function updateUI(){
  doorMark.visible = atDoor() && view!=='out';
  let h = (shutUntil ? 'Petshop fechado. Clique na plaquinha lá fora para abrir.' : 'O petshop está quentinho. Espere alguém bater na porta…');
  if (frozen()) h = 'A porta volta a bater quando metade dos bichinhos chegar ao nível 2';
  if (visitor && !visitor.coming) h = view==='out' ? 'Um bichinho precisa de você!' : '🚪 Toc, toc, toc! Clique na porta.';
  if (care) h = !care.ready ? 'Entrando…' : {
    toalha:'Segure a toalha com o botão esquerdo e esfregue no bichinho',
    escova:'Agora escove: segure a escova com o botão esquerdo e esfregue',
    racao: sel==='racao' ? 'Clique no pote rosa (ração)' : 'Clique na caixa de ração',
    agua:  sel==='agua' ? 'Clique no pote azul (água)' : 'Clique na garrafa de água',
    comendo: waterBowl.level ? 'Glub, glub… matando a sede 💧' : 'Nham, nham… que fome! 🍖',
    visita:'Dê ração, água, escova, óleo ou carinho. Depois, “Voltar para a almofada”',
    fim:   'Tudo pronto! Escolha uma almofada', indo:'Bons sonhos…', banho:BATH_HINT[care.bath] }[step()];
  if (care?.bath!=null && !care.going) h = care.ready ? 'Banho em andamento 🛁 Clique na pia para continuar' : 'Indo para o banho… 🐾';
  $('hint').textContent = h;
  const outCard = view==='out' && atDoor(), choosing = guest?.state==='choose' && view!=='out';
  $('card').hidden = !(outCard || choosing);
  $('yes').textContent = choosing ? `Apresentar (${guest.picked.size})` : guest ? 'Convidar para entrar' : 'Levar para dentro';
  $('no').textContent = guest ? 'Agora não' : 'Ignorar';
  $('posterBtn').hidden = !(choosing && lost.posters.some((p,i) => p && !searching(i)));
  const full = !guest && !!visitor && taken()>=vagas();
  $('yes').disabled = full; if (full) $('yes').textContent = 'Petshop cheio';
  if (guest && !guest.find && !guest.coming){
    const kind = BICHO[guest.sp];
    $('hint').textContent = guest.state==='out' ? (view==='out' ? `Alguém quer adotar um ${kind}!` : '🚪 Toc, toc, toc! Clique na porta.')
      : choosing ? `Clique ${ {gato:'nos gatos',cachorro:'nos cachorros',ave:'nas aves'}[guest.sp] } que quer apresentar (1 ou mais)` : 'Que visita boa… 💕';
    $('cardName').textContent = `🧑 Quer adotar um ${kind}`;
    if (guest.state==='poster') $('hint').textContent = 'Clique no cartaz que quer mostrar';
  }
  if (guest?.call && !guest.coming){
    $('hint').textContent = guest.state==='out' ? (view==='out' ? `Vieram buscar ${guest.call.name}!` : '🚪 Toc, toc, toc! Clique na porta.') : 'Uma família de volta… 💕';
    $('cardName').textContent = `📸 Chegou pelo Petgram · ${guest.call.name}`;
  }
  if (guest?.find && !guest.coming){           // quem achou um bichinho perdido
    const f = guest.find, cost = rewardOf(f.key);
    $('hint').textContent = guest.state==='out' ? (view==='out' ? `Encontraram ${f.name}!` : '🚪 Toc, toc, toc! Clique na porta.') : 'Um reencontro… 💕';
    $('cardName').textContent = `🧑 “Eu encontrei ele!” · ${f.name}`;
    const full = taken()>=vagas(), poor = coins<cost;
    $('yes').disabled = full || poor;
    $('yes').textContent = full ? 'Petshop cheio' : poor ? `Faltam ${cost-coins} 🪙` : `Recompensar (${cost} 🪙)`;
  }
  if (holding) $('hint').textContent = 'Escolha um espaço na parede para colar o cartaz';
  else if (view==='printer') $('hint').textContent = 'Clique no papel para pegar o cartaz';
  else if (view==='desk') $('hint').textContent = 'Clique no monitor para usar o computador';
  else if (view==='board') $('hint').textContent = 'Quadro de avisos 📋';
  if (visitor) $('cardName').textContent = `${EMO[visitor.a.sp]} ${visitor.a.breed} · ${visitor.a.mut}`;
  if (care && view!=='out' && atDoor()) $('hint').textContent = '🚪 Alguém na porta! ' + $('hint').textContent;
  $('status').hidden = !shown || view==='out';
  $('back').hidden = view==='room' || !!holding;
  slots.forEach((q,i) => q.glow.visible = holding ? !lost.posters[i] : guest?.state==='poster' && !!lost.posters[i] && !searching(i));
  const w = guest && !guest.find && guest.state!=='out' && guest.want;
  $('want').hidden = !w || view==='out';
  if (w){ $('wantText').textContent = `${EMO[w.sp]} ${w.breed} · ${w.mut}`; if (guest.state==='choose') meterWant(startInterest(w)); }
  if (guest?.state==='visit') $('hint').textContent = 'Vamos ver se combinam… 💕';
  drawHud(); if (shown) drawStatus();
  const washing = care?.bath!=null && !care.going && view==='wash';
  if (washing) $('hint').textContent = care.ready ? `🛁 ${care.bath+1}/5 · ${BATH_HINT[care.bath]}` : 'Indo para o banho… 🐾';
  document.body.classList.toggle('washing', washing);
  tutorialHint();
  beds.forEach((b,i) => b.glow.visible = (i<vagas() && !!care && step()==='fim' && !b.animal) || !!guest?.picked.has(i));
}

//--- balões sobre o bichinho
const says = new Map(), falasLivres=[], posicaoFala=V();
function retirarFala(n){
  const e=says.get(n);
  if(!e) return;
  says.delete(n);
  clearTimeout(e.fade);
  clearTimeout(e.end);
  e.fade=e.end=null;
  e.remove();
  e.replaceChildren();
  e.removeAttribute('style');
  delete e.dataset.last;
  if(falasLivres.length<10) falasLivres.push(e);
}
function say(n, msg, ms=2600){
  const prev=says.get(n);
  if (prev?.isConnected && !prev.classList.contains('out')){
    if (prev.dataset.last===msg) return;
    const line=document.createElement('div'); line.textContent=msg;
    line.style.animation='popIn .3s ease both'; prev.append(line);
    prev.dataset.last=msg; clearTimeout(prev.fade); clearTimeout(prev.end);
    expireSay(n,prev,Math.max(ms,3800)); return;
  }
  retirarFala(n);
  const e = falasLivres.pop() || document.createElement('div'); e.className = 'say'; e.textContent = msg; e.style.left = '-999px';
  document.body.append(e); says.set(n, e);
  e.dataset.last=msg; expireSay(n,e,Math.max(ms,3200));
}
function expireSay(n,e,ms){
  e.fade=setTimeout(() => { if(says.get(n)===e) e.classList.add('out'); }, ms);
  e.end=setTimeout(() => { if(says.get(n)===e) retirarFala(n); }, ms+500);
}
//--- dicas visuais (só na primeira partida)
const firstRun = () => rescued<=1 && !adopted && beds.every(b => !b.animal) && !lost.ignored.length;
let lastHint = '', noteClosed = false;
$('upNote').querySelector('.dot').onclick = () => $('upNote').classList.toggle('open');      // toque em tela
$('upNote').querySelector('.x').onclick = e => { e.stopPropagation(); e.currentTarget.blur(); noteClosed = true; $('upNote').hidden = true; };
function tutorialHint(){
  const on = firstRun(), e = $('hint'); document.body.classList.toggle('tut', on);
  if (on && e.textContent!==lastHint){ e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); }
  lastHint = e.textContent;
}
const arrow = new THREE.Mesh(new THREE.ConeGeometry(.16,.34,16), new THREE.MeshBasicMaterial({ color:0xffd84a, depthTest:false, transparent:true }));
arrow.rotation.x = Math.PI; arrow.renderOrder = 9; arrow.visible = false; scene.add(arrow);
// Eventos de uma mesma ação (por exemplo, uma refeição em grupo) são
// consumidos juntos. Nada aqui controla a passagem do tempo do jogo.
let reverTreino=true, reverMissoes=true, reverEstoque=false, reverGrupo=true;
function tutorialFx(t){
  if(reverTreino){
    reverTreino=false;
    for (const {animal:n} of beds) if (n?.prog && canUp(n)!==n.canUp) label(n);
  }
  const spoken=[];
  for (const [n,e] of says){
    const p = above(n,n.sayY||1.5,posicaoFala).project(camera);
    e.style.display = (n.root.position.x<-20) === (view==='out') ? '' : 'none';
    if (e.style.display==='none') continue;
    const w=e.offsetWidth,h=e.offsetHeight,x=Math.max(w/2+6,Math.min(innerWidth-w/2-6,(p.x+1)/2*innerWidth));
    let y=(1-p.y)/2*innerHeight;
    for (const r of spoken.sort((a,b)=>b.y-a.y))
      if(Math.abs(r.x-x)<(r.w+w)/2+6 && y>r.y-r.h-12 && y-h<r.y+12) y=r.y-r.h-12;
    spoken.push({x,y,w,h});
    e.style.left=x+'px'; e.style.top=y+'px';
  }
  const s = firstRun() && care?.ready && !care.going && view!=='out' ? step() : null;
  const target = s==='toalha'||s==='escova' ? tools[s] : s==='racao'||s==='agua' ? (sel===s ? (s==='agua'?waterBowl:foodBowl) : tools[s]) : null;
  arrow.visible = false;
  for (const g of Object.values(tools)){
    const h = g.userData.home, atHome = Math.abs(g.position.x-h.x)<.01 && Math.abs(g.position.z-h.z)<.01 && g.position.y-h.y<.4;
    if (!atHome) continue;
    if (g===target){ g.position.y = h.y+.18+Math.sin(t*4)*.08; g.scale.setScalar(g.userData.size*(1.15+Math.sin(t*8)*.06)); g.userData.lit = true; }
    else if (g.userData.lit){ g.position.y = h.y; g.scale.setScalar(g.userData.size); g.userData.lit = false; }
  }
  const obj = target?.isObject3D ? target : target?.g || target?.group;
  if (obj){ obj.getWorldPosition(arrow.position); arrow.position.y += 1.25+Math.sin(t*5)*.12; arrow.visible = true; }
  if (care?.bath!=null && care.ready && !care.going && view==='wash' && !wash){
    const g = care.bath ? washItems[care.bath] : faucet;
    if (care.bath) g.scale.setScalar(1.15+Math.sin(t*8)*.08);
    g.getWorldPosition(arrow.position); arrow.position.y += (care.bath ? .8 : 1.35)+Math.sin(t*5)*.07; arrow.visible = true;
  }
}

//=== [JOGO] ===
// câmeras: direção (p - t), alvo e a caixa [min, max] que precisa caber na tela
const VIEWS = {
  room: { p:V(2.6,8,14.5),    t:V(1.3,1,0),      box:[[-6.2,0,-4.7],[8.8,4,4.5]] },
  bath: { p:V(7.22,3.8,2.57),  t:V(7.22,1,-3.63),  box:[[5.87,0,-4.43],[8.47,3,-3.03]] },
  wash: { p:V(7.22,2.9,1.57),  t:V(7.22,1.2,-3.63), box:[[6.02,.7,-4.03],[8.42,2.7,-3.03]], min:1.5 },
  care: { p:V(6.1,4.7,9.6),   t:V(6.2,.7,.6),    box:[[4.25,0,-2.2],[8.55,2.1,3.2]] },
  desk:    { p:V(3.2,6,6.5),     t:V(2,1,-2.9),   box:[[0,0,-4.4],[4.3,2.6,-1.9]] },
  printer: { p:V(1.6,4.6,.2),    t:V(.55,1.4,-3.5), box:[[-.1,1,-4],[1.2,2,-3]], min:1.5 },
  screen:  { p:V(2.3,1.8,3),     t:V(2.3,1.8,-2.5), box:[[1.7,1.45,-2.5],[2.9,2.15,-2.5]], min:.8 },
  board:   { p:V(-1,3,-2),  t:V(-6,2.7,-2),  box:[[-6,1.3,-4.05],[-6,4.3,.05]], min:1.5 },
  place:   { p:V(5,8,9),         t:V(-3,1.4,-1),  box:[[-6,0,-4.3],[-3,3.4,2.6]] },
  beds: { p:V(-3.1,5.5,5),    t:V(-3.1,.4,-2.4), box:[[-5.7,0,-4.3],[-.3,2.7,-.6]] },
  pad:  { p:V(-3.1,6,10), t:V(-3.1,.3,3),  box:[[-5.6,0,2.6],[0,2,4.3]] },
  out:  { p:V(-40,3.6,10),    t:V(-40,1.7,0),    box:[[-42.6,-1.4,-1],[-36.2,5,1.8]] },
};
let view = 'room', visitor = null, guest = null, leaving = null, care = null, sel = null, busy = false, travel = false;
let knockIn = CONFIG.firstKnock, remind = 0, rescued = 0, adopted = 0, bedOrder = 0, running = false;
const camT = VIEWS.room.t.clone();
const doorMark = new THREE.Sprite(new THREE.SpriteMaterial({ map:emoji('❗','#ff3b6b'), depthTest:false }));
doorMark.position.set(-5.6, 3.9, 1.6); doorMark.visible = false; inside.add(doorMark);

// calcula a distância para a cena ocupar o máximo da tela sem cortar
const goals = {}, probe = new THREE.PerspectiveCamera(42, 1, .1, 200);
function camGoal(name){
  const key = name+camera.aspect.toFixed(3)+'x'+innerHeight, top = 1-2*Math.max(.12, 75/innerHeight);   // folga p/ o aviso
  if (goals[key]) return goals[key];
  const v = VIEWS[name], [lo,hi] = v.box, dir = v.p.clone().sub(v.t).normalize(), t = v.t.clone();
  const corners = [...Array(8)].map((_,i) => V((i&1?hi:lo)[0], (i&2?hi:lo)[1], (i&4?hi:lo)[2]));
  probe.aspect = camera.aspect; probe.updateProjectionMatrix();
  const project = d => { probe.position.copy(t).addScaledVector(dir, d); probe.lookAt(t); probe.updateMatrixWorld(); return corners.map(c => c.clone().project(probe)); };
  let d = 20;
  for (let pass=0; pass<4; pass++){
    let a = v.min||3, b = 90;
    for (let i=0;i<22;i++){ d = (a+b)/2; project(d).every(q => Math.abs(q.x)<.97 && q.y<top && q.y>-.88) ? b = d : a = d; }
    d = b;
    const ys = project(d).map(q => q.y), off = (Math.max(...ys)+Math.min(...ys))/2 + .06;
    t.addScaledVector(V(0,1,0).applyQuaternion(probe.quaternion), off*d*Math.tan(probe.fov*Math.PI/360));
  }
  return goals[key] = { p: t.clone().addScaledVector(dir, d), t };
}
function environment(isOut){
  // Sem cenário visível, não há matrizes de móveis ou efeitos a atualizar.
  // A raiz da cena é fixa. Cada cenário retoma as matrizes ao reaparecer.
  scene.matrixAutoUpdate=false;
  inside.matrixWorldAutoUpdate=inside.visible=!isOut;
  outside.matrixWorldAutoUpdate=outside.visible=isOut;
  scene.background = new THREE.Color(isOut ? 0x141a30 : 0x232a48);
  hemi.color.set(isOut?0xc6d5ff:0xfff4ee);
  hemi.groundColor.set(isOut?0xa17f86:0xb193a1);
  hemi.intensity=isOut?1.18:1.73;
  sun.color.set(isOut?0xc1d6ff:0xffe2bf);
  sun.intensity=isOut?.87:1.52;
  const x=isOut?-40:1.3;
  sun.target.position.set(x,0,0);
  sun.position.set(x+(isOut?-6:4),isOut?9:12,isOut?5:7);
  recorte.color.set(isOut?0xffbd83:0xffe3ef);
  recorte.intensity=isOut?.72:.57;
  lamp.visible = isOut;
  if (rainGain) rainGain.gain.setTargetAtTime(isOut ? .22 : .05, ac.currentTime, .4);
}
function setView(name){ if(perf.medindo && name!==view) perf.alvoZoom(name); view = name; if (name!=='wash' && wash){ moveTo(wash.g, wash.g.userData.home, .35, .5); wash = null; } environment(name==='out'); if (name==='out' && guest?.find && guest.state==='out' && !guest.coming) say(guest, 'Eu encontrei ele!', 4000); if (name!=='beds' && care?.visit==null && !shown?.play) closeStatus(); updateUI(); }

//--- catálogo (salvo no navegador)
const keyOf = a => `${a.sp}|${a.breed}|${a.mut}`, found = new Set(load('catalogo', []));
function discover(a){
  if (found.has(keyOf(a))) return;
  found.add(keyOf(a)); store('catalogo', [...found]); toast(`📖 Novo no catálogo: ${a.breed} · ${a.mut}`);
}
let thumbR;
const thumb=(i,hat,eyes,suit)=>fotos.chave('pet',i,hat,eyes,suit);
function residentPhoto(n){
  const w=n.prog?.wear;
  return thumb(petOf(keyOf(n.a)),w?.hat,w?.eyes,w?.suit);
}
fotos.registrar('pet',(i,hat,eyes,suit)=>{
  const sc=wearScene(), cam=new THREE.PerspectiveCamera(32,1,.1,20);
  const n = makeAnimal(ALL[i]); sc.add(n.root); n.mood = 'calm'; n.phase = 0; animateAnimal(n, 3, 1);
  n.root.scale.setScalar(1); n.root.rotation.y = -.35; cam.position.set(0,1.4,4.6); cam.lookAt(0,.95,0);
  if(hat||eyes||suit){setAccessories(n,{hat,eyes,suit});cam.position.set(0,1.63,4.75);cam.lookAt(0,1.11,0);}
  perf.medirExtra('miniaturas',thumbR,sc,cam);
  releaseFitting(n);
  return thumbR.domElement;
});

//--- menu
let paused = true;
// Índice pesquisável. Manter os textos do guia em um único lugar.
const guideTopics = Array.from($('guideTopics').content.querySelectorAll('details'), el=>{
  const title=el.querySelector('summary').textContent;
  return {title, text:el.textContent.slice(title.length)};
});
const guideOrder=[5,6,7,8,1,0,3,16,4,2,13,15,9,10,11,12,14];
const searchKey = s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function drawGuide(){
  const term=searchKey($('guideSearch').value);
  const nav=$('guideList'), article=$('guideText');
  nav.replaceChildren(); nav.scrollTop=0;
  for (const i of guideOrder){
    const {title,text}=guideTopics[i];
    if (!searchKey(title+' '+text).includes(term)) continue;
    const b=document.createElement('button'); b.textContent=title; nav.append(b);
    b.onclick=()=>{
      for(const row of nav.children) row.classList.toggle('on',row===b);
      const h=document.createElement('h3'); h.textContent=title; article.replaceChildren(h);
      for(const line of text.split(/(?<=\.) (?=[A-ZÁÉÍÓÚ])/)){
        const p=document.createElement('p');p.textContent=line;article.append(p);
      }
      article.scrollTop=0;
    };
  }
  if(nav.firstChild) nav.firstChild.click();
  else article.textContent='Nenhum tópico encontrado. Tente outra palavra.';
}
$('guideSearch').oninput=drawGuide;
function showPanel(id){
  if(id==='mInfo'){ $('guideSearch').value=''; drawGuide(); }
  for (const p of ['mHome','mSound','mCat','mShop','mSave','mInfo']) $(p).hidden = p!==id;
  $('menu').classList.toggle('home', id==='mHome');
  if (id==='mShop') drawShop();
  if (id!=='mCat') return;
  $('catCount').textContent = `${found.size}/${ALL.length}`;
  const assinatura=JSON.stringify([[...found],names]);
  if(assinatura===showPanel.catalogo) return;
  showPanel.catalogo=assinatura;
  $('grid').innerHTML = ALL.map((a,i) => {
    const ok = found.has(keyOf(a));
    return `<figure class="rar r${rarOf(a)}${ok?'':' locked'}"><img is="foto-rainy" data-mini="${thumb(i)}" alt=""><figcaption>${ok ? `<b>${EMO[a.sp]} ${a.breed}</b><br>${a.mut}<br><i>${RAR[rarOf(a)].nome}</i><br><small>${a.txt}</small>${a.fixo || names[keyOf(a)] ? `<br>🏷️ ${(a.fixo ? [a.fixo] : names[keyOf(a)]).map(esc).join(', ')}` : ''}` : `<b>❓ ${ {gato:'Miado',cachorro:'Latido',ave:'Piado'}[a.sp] } Misterioso</b><br>nº ${String(i+1).padStart(2,'0')}`}</figcaption></figure>`;
  }).join('');
}
let menuTimer;
function openMenu(){
  endDrag(); clearTimeout(menuTimer); paused = true; document.body.classList.add('menu');
  $('menu').classList.remove('closing'); $('menu').hidden = false; $('shopBtn').hidden = true; showPanel('mHome');
  $('mHome').offsetWidth;                 // aplica o estado inicial antes de animar
  $('mHome').classList.add('open');
}
function closeMenu(){
  paused = false; document.body.classList.remove('menu'); $('shopBtn').hidden = false;
  if ($('mHome').hidden){ $('menu').hidden = true; $('mHome').classList.remove('open'); return; }
  $('menu').classList.add('closing'); $('mHome').classList.remove('open');   // voltam para a esquerda
  menuTimer = setTimeout(() => $('menu').hidden = true, 750);
}


function fly(p, t, dur, fn, done){
  const p0 = camera.position.clone(), t0 = camT.clone();
  tween(dur, k => { const e = k*k*(3-2*k); camera.position.lerpVectors(p0,p,e); camT.lerpVectors(t0,t,e); fn && fn(k); }, done);
}
// vai até a porta, ela abre, atravessa e a câmera se afasta do outro lado
function goView(name, done){
  const isOut = name==='out';
  if (isOut === (view==='out')){ setView(name); done && done(); return; }
  travel = true; const fade = $('fade'); fade.style.pointerEvents = 'auto';
  const swing = k => { if (isOut) hinge.rotation.y = -1.9*k; else outHinge.rotation.y = -1.9*k; };
  const near = isOut ? [V(-2.4,2.3,1.6), V(-6,1.5,1.6)] : [V(-40,2.2,3.2), V(-40,1.5,-1)];
  const start = isOut ? [V(-40,2.5,3.4), V(-40,1.3,-.6)] : [V(-2.4,2.6,1.6), V(-6,1.3,1.6)];
  fly(near[0], near[1], 1, k => { swing(Math.min(1,k*1.6)); fade.style.opacity = Math.max(0,(k-.65)/.35); }, () => {
    hinge.rotation.y = outHinge.rotation.y = 0; setView(name);
    camera.position.copy(start[0]); camT.copy(start[1]);
    const g = camGoal(name);
    fly(g.p, g.t, 1.1, k => fade.style.opacity = Math.max(0,1-k*2.5), () => { travel = false; fade.style.pointerEvents = 'none'; done && done(); });
  });
}

function step(){
  if (!care) return null;
  if (care.going) return 'indo';
  if (care.bath!=null) return 'banho';
  if (care.busyEating) return 'comendo';
  if (care.visit!=null) return 'visita';
  if (!care.dry) return 'toalha';
  if (care.n.a.sp==='cachorro' && !care.brushed) return 'escova';
  if (foodBowl.level < CONFIG.pours) return 'racao';
  if (waterBowl.level < CONFIG.pours) return 'agua';
  return 'fim';
}

//--- visitas chegam andando do começo da rua (lado direito) e, se recusadas, voltam por lá
const STREET = -30, leavers = new Set();     // leavers = recusados que ainda estão indo embora
const atDoor = () => (!!visitor && !visitor.coming) || (guest?.state==='out' && !guest.coming);
const stroll = (m, to, done) => m.a ? go(m, to, false, done) : walk(m, to, done);   // bichinho tem .a; pessoa não
function arrive(){           // chamar com a visita já no lugar dela na porta; só bate quando chega
  const who = visitor || guest; who.coming = true;
  [who, who.pet].filter(Boolean).forEach((m,i) => {
    const spot = m.root.position.clone(); m.root.position.set(STREET+i*.9, 0, 1.25);
    stroll(m, V(spot.x, 0, 1.25), () => stroll(m, spot, () => {
      if (m.a) turnTo(m, 0); else m.root.rotation.y = 0;
      if (i) return;
      who.coming = false;
      if (who!==visitor && who!==guest) return;
      SFX.knock(); remind = 14; toast('Toc, toc, toc! 🚪');
      if (view==='out' && who.find) say(who, 'Eu encontrei ele!', 4000);
      updateUI();
    }));
  });
  updateUI();
}
function sendAway(who){      // já não é mais visitor/guest: só anda até sumir na rua
  for (const m of [who, who.pet].filter(Boolean)){
    leavers.add(m); retirarFala(m);
    stroll(m, V(m.root.position.x, 0, 1.25), () => stroll(m, V(STREET, 0, 1.25), () => { if(m.a) liberarAnimal(m); else liberarVisita(m); leavers.delete(m); }));
  }
}
function knock(force, noPeople){
  if (visitor || guest) return;
  if (force==null && finderTurn()) return;
  if (force==null && !noPeople && beds.some(b => b.animal) && Math.random()<.10+.30*pop/100) return personKnock();   // popularidade traz gente
  const free = ALL.filter(x => !lost.posters.some(p => p?.key===keyOf(x)) && lost.paper?.key!==keyOf(x));   // perdido com cartaz não bate sozinho
  const a = force!=null ? ALL[force] : rollPet(free);
  visitor = makeAnimal(a);
  visitor.root.position.set(-40, 0, .4);
  arrive();
}
// com anúncio: 80% adotantes, 20% rua e reencontros
const adKnock = () => Math.random()<.8 ? personKnock() : knock(undefined, true);
const knockRange = () => CONFIG.knock.find(k => Math.ceil(taken()*5/vagas())<=k[0]) || CONFIG.knock.at(-1);
function schedule(){ const [,a,b] = knockRange(); knockIn = a + Math.random()*(b-a); }
function ignore(){
  if (!visitor) return;
  const key = keyOf(visitor.a);
  if (!lost.ignored.some(x => x.key===key)){
    const used = lost.ignored.map(x => x.name), free = PET_NAMES.filter(x => !used.includes(x));
    lost.ignored.push({ key, name:visitor.a.fixo || (free.length ? free : PET_NAMES)[Math.random()*(free.length||PET_NAMES.length)|0] });
    if (lost.ignored.length===1) toast('Ele foi para “Bichinhos ignorados”, no computador da recepção 🐾', 5000);
  }
  const who = visitor; visitor = null; sendAway(who); schedule(); save(); updateUI();   // o jogador continua lá fora
}
// fila: resgatados que entraram com o tapete ocupado esperam sentados
const queue = [], SLOT = i => V(-1-(i%5)*.9, 0, i<5 ? .25 : .95);
// porta congelada enquanto mais da metade dos bichinhos for nível 1
const frozen = () => { const up = beds.filter(b => b.animal?.prog?.lvl>=2).length; return !!care && up*2<taken(); };   // só com bichinho no tapete
const taken = () => beds.filter(b => b.animal).length + queue.length + (arriving ? 1 : 0) + (care && care.visit==null && !care.going ? 1 : 0);
const newCare = n => ({ n, dry:false, brushed:false, ready:false, going:false, rub:0, oil:0 });
function clearBowls(){ for (const b of [foodBowl, waterBowl]){ b.level = 0; b.content.visible = false; b.content.scale.y = 1; } }
function moveQueue(){            // anda para o lugar e, com o tapete livre, chama o primeiro
  queue.forEach((n,i) => {
    const to = SLOT(i); if (n.moving || n.root.position.distanceTo(to)<.05) return;
    n.moving = true; go(n, to, false, () => turnTo(n, 0, () => n.moving = false));
  });
  const n = queue[0]; if (care || !n || n.moving) return;
  queue.shift(); care = newCare(n); clearBowls();
  toast('Próximo da fila indo para o tapete 🛁'); updateUI();
  path(n, [[V(.1,0,.9),false], [HOME.clone(),false]], () => turnTo(n, 0, () => { care.ready = true; SFX.cry(n.a); updateUI(); }));
}
function accept(){
  if (!visitor || travel) return;
  if (taken()>=vagas()) return toast('O petshop está cheio 💤');
  const n = visitor; visitor = null; rescued++;
  countPet(n.a); discover(n.a); const w = rewardOf(keyOf(n.a)); if (w===RARE) shop.rare++; if (w===LEGEND) shop.leg++; forget(keyOf(n.a));
  admit(n); schedule();   // depois do admit, para contar o recém-chegado
}
function admit(n, stay){     // tapete ou fila; stay = já está dentro, não mexe na câmera
  if (care || queue.length){          // tapete ocupado: entra na fila
    queue.push(n); if (!stay){ n.root.position.set(-5.1, 0, 1.6); n.root.rotation.y = Math.PI/2; } save();
    toast('Ele vai esperar a vez 🐾'); if (!stay) goView('room'); return updateUI();
  }
  save();
  care = newCare(n); clearBowls();
  const walkIn = () => path(n, [[V(.1,0,1.3),false], [V(1.2,0,1.15),false], [HOME,false]],
    () => turnTo(n, 0, () => { care.ready = true; SFX.cry(n.a); updateUI(); }));
  if (stay) walkIn(); else { n.root.position.set(-5.1, 0, 1.6); n.root.rotation.y = Math.PI/2; goView('care', walkIn); }
  updateUI();
}

// toalha, escova e óleo: tempo de esfregar acumulado
function rub(id, dt){
  const n = care.n;
  const need = id==='oleo' ? 2.5 : CONFIG.rubTime;
  const key = id==='oleo' ? 'oil' : 'rub';
  care[key] += dt;
  care.sfx = (care.sfx||0) - dt;
  if (care.sfx<=0){ care.sfx=.22; SFX.rub(); burst(above(n,1.1), id==='toalha'?'💧':'✨', '#9fd8ff', 1, .5); }
  $('bar').hidden = false; $('bar').firstChild.style.width = Math.min(100, care[key]/need*100)+'%';
  if (care[key] < need) return;
  care[key] = 0; $('bar').hidden = true;
  if (id==='toalha'){ care.dry = true; n.wet = false; n.mood = 'calm'; say(n, 'Sequinho e quentinho! 🧡'); }
  if (id==='escova'){ care.brushed = true; say(n, 'Pelo macio! ✨'); }
  if (id==='oleo'){ care.oiled = true; say(n, 'Pelo brilhando! 🌟'); burst(above(n), '★', '#ffd84a', 8); }
  if (care.visit!=null) heal(n, id==='escova' ? { feliz:25, saude:10 } : { feliz:20, saude:20 });
  else award(n, ...byLevel(PER_CARE, n));
  celebrate(n); endDrag(); updateUI();
}
function celebrate(n){ n.joy = 2.5; SFX.happy(n.a); burst(above(n), '♥', '#ff5c85', 5); }

// o bichinho vai até o pote, come ou bebe, e volta
function feed(id){
  const water = id==='agua', b = water?waterBowl:foodBowl, n = care.n;
  const pos = b.g.getWorldPosition(V()), dir = pos.clone().sub(HOME).setY(0).normalize();
  const reach = n.root.scale.x*(.25*n.L+.72);
  const spot = pos.clone().addScaledVector(dir, -reach).setY(HOME.y);
  care.busyEating = true; n.joy = 0; updateUI();
  go(n, spot, false, () => turnTo(n, Math.atan2(dir.x, dir.z), () => {
    n.eating = water?'water':'food';
    let next = 0;
    tween(3.2, k => {
      if (k<next) return; next = k+.09;
      water ? SFX.lap() : SFX.crunch();
      burst(pos.clone().add(V(0,.3,0)), '●', water?'#8fd4ff':'#9a6232', 1, .4);
      b.content.scale.y = 1-k*.8;
    }, () => {
      n.eating = null; celebrate(n);
      if (care.visit!=null) heal(n, water ? { sede:100, saude:15, feliz:8 } : { fome:100, saude:15, feliz:8 });
      else award(n, ...byLevel(PER_CARE, n));
      go(n, HOME.clone(), false, () => turnTo(n, 0, () => {
        care.busyEating = false;
        if (water){ n.mood = 'happy'; SFX.purr(n.a); say(n, 'Hmm, barriguinha cheia! 💕'); }
        updateUI();
      }));
    });
    updateUI();
  }));
}
function canUse(id){
  if (!care || !care.ready || care.going) { toast('Ainda não há um bichinho para cuidar.'); return false; }
  if (care.bath!=null){ toast('Ele está no banho 🛁'); return false; }
  const s = step();
  if (s==='comendo'){ toast('Espere ele terminar 🐾'); return false; }
  if (!care.dry && id!=='toalha'){ say(care.n, 'O bichinho está molhado!'); SFX.cry(care.n.a); return false; }
  if (id==='toalha' && care.dry){ say(care.n, 'Ele já está sequinho!'); return false; }
  if (id==='escova'){
    if (care.n.a.sp!=='cachorro'){ say(care.n, care.n.a.sp==='ave' ? 'Passarinhos não precisam de escova 🐦' : 'Gatinhos não precisam de escova 😺'); return false; }
    if (care.brushed){ say(care.n, 'O pelo já está escovado!'); return false; }
  }
  if (id==='oleo' && care.oiled){ toast('O óleo já foi passado!'); return false; }
  if (care.visit!=null){
    const k = { racao:'fome', agua:'sede' }[id];
    if (k && care.n.st[k]>=80){ say(care.n, id==='racao' ? 'Não estou com fome' : 'Não estou com sede'); return false; }
    return true;
  }
  if (id==='racao' && s!=='racao'){ toast(foodBowl.level>=CONFIG.pours ? 'O pote está cheio' : 'Primeiro escove o pelo!'); return false; }
  if (id==='agua' && s!=='agua'){ toast(waterBowl.level>=CONFIG.pours ? 'O pote está cheio' : s==='escova' ? 'Primeiro escove o pelo!' : 'Primeiro a ração!'); return false; }
  return true;
}
function select(id){
  sel = id;
  lid.rotation.x = id==='racao' ? -2.1 : 0;
  cap.visible = id!=='agua';
  updateUI();
}
function pour(id){
  const water = id==='agua', b = water?waterBowl:foodBowl, obj = tools[id], home = obj.userData.home;
  busy = true;
  const target = table.worldToLocal(b.g.getWorldPosition(V()).add(V(water?.55:-.55, 1.05, 0)));
  SFX.pour(water);
  moveTo(obj, target, .5, .6, () => {
    tween(.75, k => {
      obj.rotation.z = Math.sin(Math.min(1,k*2.5)*Math.PI/2)*(water?1.9:-1.9);
      if (Math.random()<.5) burst(b.g.getWorldPosition(V()).add(V(0,.6,0)), '●', water?'#8fd4ff':'#9a6232', 1, -.9);
    }, () => {
      b.level++; b.content.visible = true;
      b.content.position.y = .2 + .06*b.level/CONFIG.pours*1.6;
      obj.rotation.z = 0;
      moveTo(obj, home, .5, .6, () => {
        busy = false;
        if (b.level>=CONFIG.pours){ toast('O pote está cheio'); SFX.ding(); select(null); feed(id); }
        updateUI();
      });
    });
  });
}
function toBed(i){
  const b = beds[i];
  if (b.animal) return toast('Essa almofada já está ocupada 💤');
  // A vaga já é consultada por missões, grupos e salvamento durante o trajeto.
  // Prepare o morador inteiro antes de registrá-lo, sem antecipar a recompensa.
  const n = care.n, presente = n.gift || 0;
  n.st = newStats();
  n.prog = newProg();
  n.prog.xp = n.prog.total = presente;
  n.prog.base = Math.round(presente / mult(econ.x));
  n.gift = 0;
  care.going = true;
  perf.marco('A caminho da vaga');
  b.order = ++bedOrder;
  b.animal = n;
  reverMissoes = reverTreino = reverGrupo = true;
  select(null); n.joy = 2;
  setView('room');
  const bed = BED_POS[i];
  path(n, [[V(1.2,0,.9),false], [V(0,0,.4),false], [apr(bed),false], [V(bed.x,.2,bed.z),true]], () => turnTo(n, 0, () => {
    n.mood = 'sleep'; n.joy = 0; SFX.purr(n.a); burst(above(n), '♥', '#ff5c85', 6);
    perf.marco('Chegada à vaga');
    care = null; say(n, 'Dormindo quentinho…');
    concluirChegada(b);
  }));
}

// O morador já ocupa a vaga durante o caminho, mas só recebe ao chegar.
// Ao reabrir, ele já acorda na posição final. Usar o mesmo pagamento.
function concluirChegada(b){
  const n=b.animal, [c,x]=byLevel(ON_END,n);
  award(n,c+(n.paid ? 0 : rescuePay(rescued)),x);
  if(n.name) label(n);
  save();
  updateUI();
  if(!n.name) openName(b);
}

//--- progresso salvo, nomes e loja
const saved = load('jogo', {}), names = load('nomes', {}), owned = new Set(saved.owned||[]), skin = saved.skin||{};
//=== [ECONOMIA] === multiplicadores (níveis 0–100) e XP de Petshop
const lv = v => Math.max(0, Math.min(100, Math.floor(Number(v)||0)));
const econ = { c:lv(saved.econ?.c), x:lv(saved.econ?.x), pxp:Math.max(0, Math.floor(Number(saved.econ?.pxp)||0)) };
const dec = saved.dec || {};
const shop = Object.fromEntries(['l','five','rare','leg','turned'].map(k => [k, Math.max(0, Math.floor(Number(saved.shop?.[k])||0))]));
shop.l = Math.max(1, Math.min(5, shop.l));
let shutUntil = Math.min(Number(saved.shut)||0, Date.now()+6e6); if (shutUntil) signTurn = Math.PI;
const exp = { lock:!!saved.exp?.lock, acol:!!saved.exp?.acol, hold:Number(saved.exp?.hold)||0, don5:Number(saved.exp?.don5)||0, paid5:Number(saved.exp?.paid5)||0, pins:Array.isArray(saved.exp?.pins) ? saved.exp.pins : [] };
const vagas = () => exp.acol ? 10 : 5;
//=== [DESPENSA] === rações (t:'r') e bebidas (t:'b'). rec = pontos ALÉM dos 10% da base; add = outras barras por porção.
// lib = [moedas, XP de Petshop] para liberar (uma vez); pac = [porções, preço]. Efeitos de grupo: parte 5.
const item = (id, t, nome, lib, pac, rec, add, txt) => ({ id, t, nome, lib, pac, rec, add, txt });
const ITEMS = [
  item('nut','r','Ração Nutritiva',[60,0],[50,60],10,{},'Recupera 20% da fome. +5% de XP na refeição.'),
  item('prot','r','Ração Proteica',[100,0],[40,120],20,{},'Recupera 30%. Cada porção soma +2% de XP para sempre neste bichinho.'),
  item('ener','r','Ração Energética',[120,0],[30,150],30,{ saude:10, feliz:20 },'Recupera 40%. +10 saúde, +20 humor e o humor cai menos por 1 minuto.'),
  item('nat','r','Ração Natural',[110,0],[30,160],35,{ saude:30, sede:10 },'Recupera 45%. +30 saúde, +10 sede e a fome cai menos por 40 segundos.'),
  item('relax','r','Ração Relaxante',[110,0],[30,150],40,{ feliz:100 },'Recupera 50% e enche o humor.'),
  item('prob','r','Ração Probiótica',[170,0],[10,250],50,{},'Recupera 60%. Por 1 minuto os cuidados pagam em dobro e a doação vale 20x.'),
  item('gour','r','Ração Gourmet',[200,50],[15,500],60,{ sede:50, feliz:50, saude:50 },'Recupera 70%. +50 sede, humor e saúde; +2% de ouro para sempre neste bichinho.'),
  item('cres','r','Ração de Crescimento',[300,100],[8,500],30,{},'Recupera 40%. +50 XP na hora. O pacote dura 8 porções.'),
  item('cel','r','Ração Celestial',[10000,8000],[8,2000],100,{ sede:80, saude:80, feliz:100 },'Recupera 100%. +80 sede e saúde, enche o humor. Grupo: +2% de ouro e XP para todos. O pacote acaba se 3 do grupo provarem.'),
  item('min','b','Água Mineral',[60,0],[50,50],10,{ saude:10 },'Recupera 20% da sede. +10 saúde.'),
  item('leite','b','Leite Especial',[100,0],[30,120],20,{ saude:15, feliz:15 },'Recupera 30%. +15 saúde e humor. Grupo: todos bebem 20% em seguida.'),
  item('suco','b','Suco de Frutas',[120,0],[30,150],35,{ saude:30 },'Recupera 45%. +30 saúde. Se quem beber for Raro ou mais, o grupo todo come.'),
  item('coco','b','Água de Coco',[110,0],[30,140],40,{ saude:60, feliz:30 },'Recupera 50%. +60 saúde e +30 humor.'),
  item('cha','b','Chá Calmante',[130,0],[20,200],40,{ saude:20, feliz:100 },'Recupera 50%. +20 saúde e enche o humor. Lendário ou mais: grupo sem perdas por 2 min.'),
  item('rev','b','Bebida Revitalizante',[180,0],[20,260],70,{ saude:70, feliz:80 },'Recupera 80%. +70 saúde e +80 humor. Grupo: +1,3 de recuperação de fome a cada gole.'),
  item('nec','b','Néctar Nutritivo',[220,60],[15,350],80,{ fome:80, saude:70 },'Recupera 90%. +80 fome e +70 saúde.'),
  item('elix','b','Elixir da Vitalidade',[350,150],[8,600],90,{ fome:90, saude:100 },'Recupera 100%. +90 fome, enche a saúde. Grupo: +2,5% em tudo a cada 2 s por 1 min.'),
  item('poc','b','Poção Celestial',[10000,8000],[5,2000],100,{},'Sede cheia por 5 min, +100 XP e moedas. Lendário: petshop com ração +30% e bebida +60%.'),
];
const ITEM = Object.fromEntries(ITEMS.map(i => [i.id, i])), BASE = { r:'Ração Tradicional', b:'Água Fresca' };
const food = { own:(saved.food?.own||[]).filter(id => ITEM[id]), stock:{ ...saved.food?.stock }, cnt:{ ...saved.food?.cnt },
  grp:[0,1].map(a => !!saved.food?.grp?.[a]),                       // 0 = almofadas, 1 = Acolchoado
  cel:[0,1].map(a => [...(saved.food?.cel?.[a]||[])]),              // quem já comeu do pacote Celestial aberto (b.order)
  boost:Math.max(0, Math.min(300, Number(saved.food?.boost)||0)),    // Poção Celestial: vale para o petshop todo
  boostSrc:Number(saved.food?.boostSrc)||0,                            // b.order de quem deu o boost
  grpName:[0,1].map(a => String(saved.food?.grpName?.[a]||'').slice(0,24)), hinted:!!saved.food?.hinted };
const mult = l => Math.pow(CONFIG.upGain, l), upCost = l => Math.round(CONFIG.upBase*Math.pow(CONFIG.upCost, l));
const fmt = v => Math.floor(v).toLocaleString('pt-BR');
function earnCoins(base){ reverMissoes=reverTreino=true; const v = Math.round(base*mult(econ.c)); coins += v; return v; }
function earnXp(n, base){            // XP do bichinho + o mesmo tanto de XP de Petshop
  reverMissoes=reverTreino=true;
  const v = Math.round(base*mult(econ.x)); econ.pxp += v;
  if (n){ if (n.prog){ n.prog.xp += v; n.prog.total += v; n.prog.base += base; } else n.gift = (n.gift||0) + v; }
  return v;
}
const canImprove = () => (econ.c<100 && coins>=upCost(econ.c)) || (econ.x<100 && econ.pxp>=upCost(econ.x));
function buyUp(k){
  const cost = upCost(econ[k]); if (econ[k]>=100 || (k==='c' ? coins : econ.pxp)<cost) return;
  if (k==='c') coins -= cost; else econ.pxp -= cost;
  econ[k]++; SFX.ding(); save(); drawHud(); atualizarSaldoPC(); atualizarObjetivos($('winBody'));
}
let coins = saved.coins||0, naming = null;
let pop = saved.pop ?? 20, shown = null, hudClock = 0;
const runaways = [];
//--- bichinhos perdidos: ignorados, cartazes, buscas e contatos do Petgram
const PET_NAMES = ['Biscoito','Mel','Pipoca','Nina','Thor','Paçoca','Luna','Fred','Amora','Bolinha','Mingau','Cacau','Frida','Pudim','Jujuba','Tobias','Maya','Farofa','Simba','Lola','Café','Nuvem','Pingo','Chico','Dengo','Açaí','Tapioca','Pitanga','Sushi','Zeca','Canela','Milho','Jade','Banzé','Kiwi','Malu','Toddy','Caju','Estrela','Quindim'];
function cleanLost(o){
  const ok = x => !!x && ALL.some(a => keyOf(a)===x.key), pet = x => ({ key:x.key, name:String(x.name||'Bichinho').slice(0,200) });
  const list = v => Array.isArray(v) ? v.filter(ok) : [];
  const posters = [0,1,2].map(i => ok(o?.posters?.[i]) ? pet(o.posters[i]) : null);
  const color = (v,d) => Number.isInteger(v) ? v : d, look = l => ({ shirt:color(l?.shirt,0x5a86c9), skin:color(l?.skin,0xd9a178), hair:color(l?.hair,0x2b2026), style:estiloPessoa(l?.style) });
  const call = ok(o?.call) ? pet(o.call) : null;     // cliente chamado pelo Petgram que ainda não foi atendido
  return { call, ignored:list(o?.ignored).map(pet), posters, paper:ok(o?.paper) ? pet(o.paper) : null, found:Math.max(0, Number(o?.found)||0),
    searches:list(o?.searches).filter(x => posters.some(p => p?.key===x.key)).map(x => ({ ...pet(x), look:look(x.look), waits:Number(x.waits)||0 })),
    gram:list(o?.gram).map(x => ({ ...pet(x), look:look(x.look), date:Number(x.date)||0, sent:!!x.sent, gone:['home','fled'].includes(x.gone) ? x.gone : undefined })),
    boost:Math.max(0, Math.min(60, Number(o?.boost)||0)), usedMsg:!!o?.usedMsg, usedAd:!!o?.usedAd };
}
const lost = cleanLost(saved.lost);
let arriving = null, holding = false;
const limit = v => Math.max(0, Math.min(100, v));
const newStats = o => Object.fromEntries(Object.entries({ fome:100, sede:100, feliz:80, saude:100 }).map(([k,v]) => [k, limit(Number(o?.[k] ?? v)||0)]));
const addPop = v => { pop = limit(pop+v); drawHud(); };
const meter = (v,w=80) => `<span class="meter" style="width:${w}px"><i style="width:${v}%;background:${v<35?'#e8657f':v<65?'#f3c24a':'#7fd0a8'}"></i></span>`;
let moedaHud, xpHud, famaHud, resgatesHud, adocoesHud;
function drawHud(){
  const fama=Math.round(pop*10)/10;
  if(moedaHud!==coins || xpHud!==econ.pxp || resgatesHud!==rescued || adocoesHud!==adopted){
    if(moedaHud!==coins) reverTreino=true;
    reverMissoes=true;
    moedaHud=coins; xpHud=econ.pxp; famaHud=fama; resgatesHud=rescued; adocoesHud=adopted;
    $('count').innerHTML='🏠 '+rescued+' · 💕 '+adopted+' · 🪙 '+fmt(coins)+' · ✨ '+fmt(econ.pxp)+' · ⭐ Popularidade '+meter(fama);
  }else if(fama!==famaHud){
    const barra=$('count').querySelector('.meter i');
    barra.style.width=fama+'%';
    barra.style.background=fama<35?'#e8657f':fama<65?'#f3c24a':'#7fd0a8';
    famaHud=fama;
  }
}
function openStatus(n){ shown = n; radialAt = performance.now(); $('status').hidden = false; drawStatus(); }
//--- balões em volta do bichinho
let radialAt = 0, radialCache=null;
const pointer = { x:-999, y:-999 }, bubbles = ['stBath','stPlay','stTrain','stFood','stWear','stCare','stNaming'].map(id => ({ el:$(id), mx:0, my:0, z:1 }));
addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; });
const toScreen = v => { v.project(camera); return { x:(v.x+1)/2*innerWidth, y:(1-v.y)/2*innerHeight }; };
const ease = k => k<.5 ? 4*k*k*k : 1-Math.pow(-2*k+2,3)/2;          // ease in out
function drawRadial(dt){
  const n = shown;
  const on = !!n && !paused && !travel && !busy && !sel && !drag && !training && !dressing && !feeding && $('naming').hidden && view!=='out' && !['choose','visit'].includes(guest?.state);
  if ($('radial').hidden && on) radialAt = performance.now();
  if ($('radial').hidden === on) $('radial').hidden = !on;

  if (on&&n?.st) bathButton(n);
  if (on){
    const base = n.root.position.clone();
    const c = toScreen(base.clone().add(V(0,.6,0))), head = toScreen(base.clone().add(V(0,1.4,0)));
    const R = Math.round(Math.max(82, Math.min(125, Math.abs(c.y-head.y)*1.5)));
    const list = bubbles.filter(b => !b.el.hidden), atRug = care?.n===n;
    const mid = atRug ? -30 : 40;                    // no tapete sobem, para não cobrir os potes
    const arc = start => { const l = [start];        // passo no arco até os quadrados quase se tocarem
      for (let i=1;i<list.length;i++){ const p = l[i-1]; let a = p;
        while (Math.max(Math.abs(Math.cos(a)-Math.cos(p)), Math.abs(Math.sin(a)-Math.sin(p)))*R < 49) a += .01;
        l.push(a); }
      return l; };
    if(!radialCache||radialCache.R!==R||radialCache.mid!==mid||radialCache.len!==list.length){
      let angs=arc(mid*Math.PI/180);
      for(let j=0;j<4;j++) angs=arc(mid*Math.PI/180-(angs[angs.length-1]-angs[0])/2);
      radialCache={angs,R,mid,len:list.length};
    }
    const {angs}=radialCache;
    list.forEach((b,i) => {
      const a = angs[i];
      const k = ease(Math.max(0, Math.min(1, (performance.now()-radialAt-i*70)/420)));
      const tx = Math.max(30, Math.min(innerWidth-30, c.x+Math.cos(a)*R)), ty = Math.max(30, Math.min(innerHeight-30, c.y+Math.sin(a)*R));
      const over = k===1 && Math.max(Math.abs(pointer.x-tx), Math.abs(pointer.y-ty))<=24, soft = 1-Math.pow(.00001, dt);
      b.mx += ((over ? (pointer.x-tx)*.35 : 0)-b.mx)*soft; b.my += ((over ? (pointer.y-ty)*.35 : 0)-b.my)*soft;
      b.z += ((over ? 1.18 : 1)-b.z)*soft; b.el.style.zIndex = over ? 4 : 3;
      const x = c.x+(tx-c.x)*k + b.mx, y = c.y+(ty-c.y)*k + b.my;
      b.el.style.transform = `translate(${x}px,${y}px) scale(${Math.max(.01,k)*b.z})`;
      b.el.style.opacity = Math.min(1,k*1.6) * (b.el.disabled || b.el.classList.contains('off') ? .55 : 1);

    });
  }

}
function closeStatus(){ if(dressing) closeWear(); shown = null; $('status').hidden = true; }
const atributosStatus=[['😊','Humor','feliz','passeio'],['❤️','Saúde','saude','saude'],['🍖','Alimentação','fome','fome'],['💧','Hidratação','sede','sede']];
let linhasStatus, descricaoStatus, efeitosStatus;
function atualizarStatus(n){
  const r=rarOf(n.a), titulo=(n.name || 'Sem nome')+' · Nv '+n.prog.lvl;
  if($('stName').textContent!==titulo) $('stName').textContent=titulo;
  if($('stName').className!=='rar r'+r) $('stName').className='rar r'+r;
  const descricao='<span class="chip" style="background:'+RAR[r].cor+'">'+RAR[r].nome+'</span><br>'+n.a.breed+' · '+n.a.mut+'<br>'+fmt(n.prog.xp)+' XP para gastar';
  if(descricao!==descricaoStatus) $('stBreed').innerHTML=descricaoStatus=descricao;
  const box=$('stBars');
  if(!linhasStatus){
    box.innerHTML=atributosStatus.map(([ic,t])=>'<div class="st"><span>'+ic+'</span><span>'+t+'</span><small></small><i><em></em></i></div>').join('');
    linhasStatus=Array.from(box.children,el=>({texto:el.querySelector('small'),barra:el.querySelector('em')}));
  }
  atributosStatus.forEach(([, ,k,tr],i)=>{
    const linha=linhasStatus[i], v=Math.round(n.st[k]), nivel=n.prog[tr]||0;
    if(linha.valor!==v){
      linha.valor=v;
      linha.texto.textContent=v+'%';
      linha.texto.style.color=v>50?'inherit':v>20?'#c96a12':'#d0304a';
      linha.barra.style.width=v+'%';
    }
    if(linha.nivel!==nivel){
      linha.nivel=nivel;
      linha.barra.className='tr'+nivel;
      linha.barra.style.animationDelay=-(performance.now()%2500)/1000+'s';
    }
  });
  const fx=effectsOf(n), chave=fx.join('\n');
  if(efeitosStatus!==chave){
    efeitosStatus=chave;
    for(const el of box.querySelectorAll('.fxl')) el.remove();
    if(fx.length) box.insertAdjacentHTML('beforeend',fx.map(t=>'<small class="fxl">🧪 '+esc(t)+'</small>').join(''));
  }
}
function drawStatus(){
  const n = shown; if (!n?.st) return;
  atualizarStatus(n);
  const here = care?.n===n;
  $('stPlay').hidden = !!n.play; $('stPlay').disabled = here || n.busy;
  const back = here || !!n.play;
  if ($('stCare').dataset.back!==String(back)){ $('stCare').dataset.back = back; $('stCare').innerHTML = back ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6v13M3 15h18v4M21 15v-2a3 3 0 0 0-3-3h-8v5"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20C6 16 3 12.500 3 9a4.500 4.500 0 0 1 9-1.500A4.500 4.500 0 0 1 21 9c0 3.500-3 7-9 11z"/></svg>'; } $('stCare').dataset.tip = back ? 'Voltar para a almofada' : 'Cuidar do bichinho';
  for (const id of ['stPlay','stTrain','stCare','stNaming']) $(id).setAttribute('aria-label', $(id).dataset.tip);
  $('stCare').disabled = n.play ? !n.play.on : here ? step()!=='visita' : !!care;
  $('stNaming').hidden = !!n.name;
  $('stWear').hidden = !beds.some(b=>b.animal===n);
  $('stFood').hidden = !(exp.acol && n.prog.lvl>=6); $('stFood').setAttribute('aria-label', $('stFood').dataset.tip);
}
function startCare(){
  const n = shown, i = beds.findIndex(b => b.animal===n); if (i<0 || care || n.play) return;
  if (guest && guest.state!=='out') return toast('Atenda a visita primeiro 🧑');
  const bed = BED_POS[i];
  care = { n, visit:i, dry:true, brushed:false, ready:false, going:false, rub:0, oil:0 };
  for (const b of [foodBowl, waterBowl]){ b.level = 0; b.content.visible = false; b.content.scale.y = 1; }
  n.mood = 'calm'; n.fear = 0; if (n.clock) n.clock.visible = false; setView('care');
  path(n, [[apr(bed),true], [V(0,0,.4),false], [HOME.clone(),false]], () => turnTo(n, 0, () => { care.ready = true; updateUI(); }));
}
function endCare(){
  if (step()!=='visita') return;
  const n = care.n, bed = BED_POS[care.visit];
  if (care.did && n.st.fome>=80 && n.st.sede>=80) award(n, ...byLevel(ON_END, n));
  care.going = true; select(null); endDrag();
  path(n, [[V(0,0,.4),false], [apr(bed),false], [V(bed.x,.2,bed.z),true]], () => turnTo(n, 0, () => {
    n.mood = 'sleep'; care = null; save(); updateUI();
  }));
  setView(bedView(care?.visit ?? beds.findIndex(b => b.animal===n))); openStatus(n);
}
function heal(n, gains){          // soma nas barrinhas; atender quem precisava dá fama
  const keys = Object.keys(gains), key = keys[0], before = n.st[key], g = n.prog;
  if (keys.some(k => n.st[k]<50)) addPop(2);
  if (before<80 && before+gains[key]>=80 && keys.length>1){          // carinho (1 barra) não paga
    care.did = true; award(n, ...byLevel(PER_CARE, n));
  }
  if (key==='fome') g.fed = 1;
  if (key==='sede') g.drank = 1;
  levelUp(n); drawHud();
  for (const k in gains) n.st[k] = limit(n.st[k]+gains[k]);
  save(); drawStatus();
}
// contagem de tolerância: 30 s com alguma barra zerada, depois 60 s e ele foge
function alarm(n, i, dt){
  const zero = n.st.fome<=0 ? 'fome' : n.st.sede<=0 ? 'sede' : n.st.saude<=0 ? 'a saúde muito fraca' : n.st.feliz<=0 ? 'muita tristeza' : null;
  if (!zero){
    if (n.zeroT){ n.zeroT = 0; n.fear = 0; if (n.clock) n.clock.visible = false; if (n.mood==='sad') n.mood = 'sleep'; }
    return;
  }
  n.zeroT = (n.zeroT||0) + dt;
  const left = Math.ceil(90 - n.zeroT);
  if (left>60) return;
  if (left<=0) return flee(n, i, zero);
  n.mood = 'sad'; n.fear = .4 + (1-left/60)*2.2;
  if (!n.clock){
    const t = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width:256, height:64 }));
    n.clock = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, depthTest:false })); n.clock.scale.set(1.6,.4,1); n.clock.position.y = 2.75; n.root.add(n.clock);
  }
  n.clock.visible = true;
  if (n.shownLeft!==left){
    n.shownLeft = left;
    const g = n.clock.material.map.image.getContext('2d');
    g.fillStyle = '#fff6ee'; g.fillRect(0,0,256,64); g.fillStyle = '#e8657f'; g.fillRect(6,6,244*left/60,52);
    g.fillStyle = '#2b2026'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${left}s`,146,34); drawIcon(g, 'hourglass', 88, 32, 34, '#2b2026');
    n.clock.material.map.needsUpdate = true;
  }
}
function flee(n, i, why){
  const bed = BED_POS[i]; beds[i].animal = null; guest?.picked.delete(i); runaways.push(n); markGone(n, 'fled'); dropFx(n); food.cnt.s = food.cnt.sx = 0;
  for (const o of [n.clock, n.need]) if (o) n.root.remove(o);
  if (shown===n) closeStatus();
  n.mood = 'calm'; n.fear = 0; addPop(-10); save(); updateUI();
  toast(`${n.name || n.a.breed} fugiu do petshop pois estava com ${why} 😿`, 7000);
  path(n, [[apr(bed),true], [V(-5.1,0,1.6),false]], () => { liberarAnimal(n); runaways.splice(runaways.indexOf(n),1); });
  tween(2.5, k => hinge.rotation.y = -1.9*Math.sin(k*Math.PI));
}
//=== [AUTONOMIA] === nível 6+: come/bebe no próprio potinho (30% até 80%, +10 por porção)
const PORCAO = 10, SELO = 'Seu bichinho é nível 6! Ele pode se cuidar sozinho.';
const seloTip = n => n.prog.lvl>6 ? 'Seu bichinho pode se cuidar sozinho!' : SELO;
const potes = beds.map((b,i) => [[-1,0xf2849e,0x9a6232],[1,0x6fa8e0,0xaee4ff]].map(([lado,cor,cheio]) => {
  const g = group(b.g, lado*(i<5?.42:.24), 0, i<5?.82:.66);
  cyl(g, cor, .18,.14,.13, 0,.065,0); cyl(g, cheio, .14,.14,.03, 0,.14,0); g.visible = false; return g;
}));
function autonomia(dt){
  beds.forEach((b,i) => {
    const n = b.animal, on = !!n?.st && n.prog?.lvl>=6 && i<vagas();
    potes[i].forEach(g => g.visible = on);
    if (!on || care?.n===n || n.play || n.judged){ if (n?.meal){ n.meal = null; n.eating = null; } return; }
    if (!n.meal){
      const k = n.prog.af && n.st.fome<=30 ? 'fome' : n.prog.aw && n.st.sede<=30 ? 'sede' : null;
      if (!k) return;
      n.meal = { k, t:0 }; n.eating = k==='fome'?'food':'water';
    }
    if ((n.meal.t += dt) < 1) return;
    const k = n.meal.k; n.meal.t = 0;
    if (n.st[k]<80 && eat(n, k)==='nut') n.meal.nut = true;
    if (n.st[k]<80) return;
    const xp = n.meal.nut ? 1.05 : 1, pay = ([c,x]) => award(n, c, x*xp);
    n.meal = null; n.eating = null;
    pay(byLevel(PER_CARE, n));
    if (n.st.fome>=80 && n.st.sede>=80) pay(byLevel(ON_END, n));
    save();
  });
}
//--- despensa: estoque, liberações e escolha por bichinho
const using = (n, t) => { const id = n.prog[t]; return id && food.stock[id]>0 ? ITEM[id] : null; };   // null = Tradicional / Água Fresca
// Cadeia: quem come ou bebe por um efeito pode disparar o seu, desde que seja um efeito DIFERENTE.
// Quem já causou um efeito na cadeia não recebe os seguintes, então não há laço.
// Por área, só 2 bichinhos disparam com ração de grupo e 2 com bebida de grupo.
const FXMIN = { cel:0, leite:0, suco:2, cha:4, rev:0, elix:0, poc:4 };   // raridade mínima de quem dispara
const fxOf = (m, t, id=m.prog[t]) => id in FXMIN && rarFx(m)>=FXMIN[id];
const fxOthers = (n, a, t) => members(a).filter(m => m!==n && fxOf(m, t)).length;
const triggers = (a, t) => members(a).filter(m => fxOf(m, t)).slice(0,2);
const AREAS = ['almofadas','Acolchoado'];
const areaOf = n => { const i = beds.findIndex(b => b.animal===n); return i<0 ? -1 : +(i>=5); };
const aCaminhoDaVaga = n => care?.going && care.visit==null && care.n===n;
const members = a => beds.slice(a*5, a*5+5).map(b => b.animal).filter(n => n && !aCaminhoDaVaga(n));
const livre = m => care?.n!==m && !m.play && !m.judged;        // dá para comer agora
const rarFx = n => n.rarTest ?? rarOf(n.a);                     // rarTest = só o console de testes
function eat(n, k, { forced=false, rec=null, chain={ who:new Set(), fx:new Set() } }={}){              // uma porção: gasta o estoque e aplica os efeitos
  const t = k==='fome' ? 'r' : 'b', it = using(n, t), g = n.prog;
  const extra = food.boost>0 && it ? (t==='r' ? 30 : 60) : 0;   // boost da Poção
  n.st[k] = limit(n.st[k] + (rec ?? PORCAO+(it?.rec||0)+extra) + (k==='fome' ? rvOf(n) : 0));
  if (!it) return '';
  const left = --food.stock[it.id];
  reverEstoque=true;
  if (left===5) toast(`${it.nome}: restam 5 porções`, 5000);
  recoverBars(n, it.add, 'extra', 2000);
  if (it.id==='prot') g.bx += 2;
  if (it.id==='gour') g.bo += 2;
  if (it.id==='ener') g.th = 60;
  if (it.id==='nat') g.tf = 40;
  if (it.id==='prob') g.tp = 60;
  if (it.id==='cres'){ earnXp(n, 50); levelUp(n); }
  if (it.id==='poc'){ earnXp(n, 100); earnCoins(100); levelUp(n); g.ts = 300; n.st.sede = 100; }
  const a = areaOf(n);
  if (a>=0 && food.grp[a] && fxOf(n, t, it.id) && !chain.fx.has(it.id) && triggers(a, t).includes(n)){
    chain.fx.add(it.id); chain.who.add(n); groupFx(n, a, it.id, chain);
  } else if (a>=0) groupNews(a, `${n.name || n.a.breed} ganhou: ${IFX[it.id]}`, false);
  if (it.id==='cel') openPack(n, a);
  if (!food.stock[it.id]) toast(`${it.nome} acabou. Voltando para ${BASE[it.t]}.`, 5000);
  return it.id;
}
function openPack(n, a){         // pacote Celestial: 8 porções, ou acaba quando 3 bichinhos do mesmo grupo comem dele
  if (food.stock.cel%8===0) return void (food.cel = [[],[]]);
  const order = beds.find(b => b.animal===n)?.order; if (a<0 || food.cel[a].includes(order)) return;
  food.cel[a].push(order);
  if (food.cel[a].length<3) return;
  food.stock.cel -= food.stock.cel%8; food.cel = [[],[]];
  toast('3 bichinhos do grupo provaram a Ração Celestial: o pacote aberto acabou.', 6000);
}
function force(m, k, rec, chain){       // um bichinho do grupo come/bebe por causa do efeito de outro
  const before = m.st[k];
  eat(m, k, { forced:true, rec, chain });
  if (m.st[k]>before) medal(m, k, STAT[k]+' +', 2500);
  if (!m.meal && livre(m)){ const e = k==='sede' ? 'water' : 'food'; m.eating = e; tween(2.5, () => {}, () => { if (m.eating===e && !m.meal && care?.n!==m) m.eating = null; }); }
  burst(above(m), '●', k==='sede' ? '#8fd4ff' : '#9a6232', 4, .5);
  if (before<80 && m.st[k]>=80 && m.meal?.k!==k) award(m, ...byLevel(PER_CARE, m));   // refeição em curso paga sozinha
}
function groupFx(n, a, id, chain){
  const all = members(a).filter(m => m===n || !chain.who.has(m)), prontos = all.filter(livre);
  if (id==='leite') prontos.filter(m => m!==n).forEach(m => force(m, 'sede', 20, chain));
  if (id==='suco' && rarFx(n)>=2) prontos.forEach(m => force(m, 'fome', null, chain));
  const src = beds.find(b => b.animal===n)?.order||0;
  groupNews(a, GFX[id]);
  if (id==='cel') all.forEach(m => { addGb(m, src, 2, 2, 0); medal(m, 'mult', '🪙✨ +2% de ouro e XP', 3000); });
  if (id==='rev') all.forEach(m => { addGb(m, src, 0, 0, 1.3); medal(m, 'mult', `🍖 +${(1.3/portion(m,'r')).toFixed(2)}x na eficiência da ração`, 3000); });
  if (id==='cha' && rarFx(n)>=4){ all.forEach(m => { m.prog.tx = 120; m.prog.txSrc = src; }); toast('Chá Calmante: o grupo não perde nada por 2 minutos', 4000); }
  if (id==='elix'){ n.prog.el = 60; n.elSkip = new WeakSet([...chain.who].filter(m => m!==n)); }
  if (id==='poc' && rarFx(n)>=4){ food.boost = 300; food.boostSrc = src; toast('Poção Celestial: rações +30% e bebidas +60% no petshop todo por 5 minutos', 5000); }
}
// ícones com o tempo restante: em cima do bichinho, no painel e (boost) no canto da tela
const FX = [['tx','hourglass','Pausa do Chá'], ['el','potion','Elixir'], ['ts','drop','Sede parada'], ['th','smile','Humor protegido'], ['tf','meat','Fome protegida'], ['tp','sparkle','Probiótica']];
const clockFx = s => s>=60 ? `${s/60|0}:${String(s%60).padStart(2,'0')}` : `${s}s`;
function dropFx(n){ removerAvisos(n); n.medals?.clear(); reverGrupo=reverMissoes=true; }   // saiu da vaga
let ultimoBoost;
function groupTick(dt){          // formação dos grupos, elixir e tempos
  if(reverGrupo){ pruneFx(); reverGrupo=false; }
  if (exp.acol && (!food.grp[0] || !food.grp[1]) && !$('load')) for (const a of [0,1]){        // o aviso só sai depois da tela de carregamento
    if (food.grp[a] || !members(a).some(m => m.prog.lvl>=6)) continue;
    food.grp[a] = true; save(); SFX.ding(); toast(`Essa área se tornou um grupo! (${AREAS[a]})`, 6000);
    const spot = { root:new THREE.Object3D() }; spot.root.position.copy(BED_POS[a*5+2]);
    say(spot, 'Essa área se tornou um grupo!', 6000);
  }
  for (const b of beds){
    const n = b.animal; if (!n?.prog) continue;
    const g = n.prog;
    if (g.el>0){
      if ((n.elT = (n.elT||0)+dt) >= 2){
        n.elT -= 2;
        for (const m of members(areaOf(n))) if (!n.elSkip?.has(m))
          recoverBars(m, { fome:2.5, sede:2.5, saude:2.5, feliz:2.5 }, 'elixir', 1350);
      }
    } else n.elT = 0;
    for (const k of ['th','tf','ts','tp','tx','el']) if (g[k]>0) g[k] = Math.max(0, g[k]-dt);
  }
  food.boost = Math.max(0, food.boost-dt);
  const segundos=Math.ceil(food.boost);
  if(segundos===ultimoBoost) return;
  ultimoBoost=segundos;
  const el = $('boost'), txt = segundos>0 ? `Boost da Poção · ${clockFx(segundos)}` : '';
  if (el.dataset.t!==txt){ el.dataset.t = txt; el.textContent = txt ? '⭐ '+txt : ''; el.hidden = !txt; }
}
const { removerAvisos, GFX, IFX, STAT, addGb, boOf, bxOf, effectsOf, groupNews, medal, petTick, portion, pruneFx, recoverBars, rvOf } = iniciarGrupos({
  members, food, PORCAO, using, limit, areaOf, FX, clockFx, withBonus, mult, econ, fmt, triggers, residentPhoto, AREAS, toast, save, $, seloTip, toScreen,
  get byLevel(){return byLevel},
  get PER_CARE(){return PER_CARE},
  get ON_END(){return ON_END},
  get esc(){return esc},
  get view(){return view},
  get care(){return care},
  get paused(){return paused},
  get pc(){return pc},
  get training(){return training},
  get dressing(){return dressing}
});
// contadores das liberações
const exists = (r, sp) => ALL.some(a => rarOf(a)===r && (!sp || a.sp===sp));
const got = (sp, r) => Math.max(food.cnt['g'+sp+r]||0, ALL.filter(a => a.sp===sp && rarOf(a)===r && found.has(keyOf(a))).length);
function countPet(a){ const r = rarOf(a); food.cnt['g'+a.sp+r] = got(a.sp, r)+1; }   // chamar antes de discover()
function countAdopt(a, score){
  const c = food.cnt, r = rarOf(a), add = k => c[k] = (c[k]||0)+1;
  if(score>=90) add('interest90');
  add('a'+r); add('s'); if (r===3) add('sx');
  if (r===4){ if (score>95) add('l95'); if (score>=100) add('l100'); }
  c.sMax = Math.max(c.sMax||0, c.s||0); c.sxMax = Math.max(c.sxMax||0, c.sx||0);
}
const homes = () => beds.map(b => b.animal).filter(Boolean);
const count = (r, lvl=1) => homes().filter(n => rarOf(n.a)===r && n.prog.lvl>=lvl).length;
const atLeast = (r, lvl=1) => homes().filter(n => rarOf(n.a)>=r && n.prog.lvl>=lvl).length;
const areaFull = (lvl, r) => Math.max(...[0,5].map(i => beds.slice(i,i+5).filter(b => b.animal && b.animal.prog.lvl>=lvl && rarOf(b.animal.a)>=r).length));
const soon = t => [t, 0, 1, 'breve'];                       // depende de animal que ainda não existe
const need = (t, have, n, r, sp) => r!=null && !exists(r, sp) ? soon(t) : [t, have, n];
const n6 = () => homes().filter(n => n.prog.lvl>=6).length, c = k => food.cnt[k]||0;
const catGoal = p => [`${p}% do catálogo`, found.size, Math.ceil(ALL.length*p/100)];
const REQS = {
  prot:() => [['Pet de nível 6 ou mais', n6(), 1]],
  ener:() => [['Pets de nível 6 ou mais', n6(), 3], need('Felinos raros resgatados', got('gato',2), 3, 2, 'gato')],
  nat:() => [need('Caninos exóticos conseguidos', got('cachorro',3), 2, 3, 'cachorro')],
  relax:() => [need('Animais raros adotados', c('a2'), 5, 2)],
  prob:() => ['comuns','incomuns','raros','exóticos'].map((t,r) => need(`2 ${t} ao mesmo tempo no petshop`, count(r), 2, r)),
  gour:() => [need('Animal lendário conseguido', atLeast(4), 1, 4), need('Exóticos adotados sem nenhuma fuga', c('sxMax'), 10, 3), need('Todas as vagas com raros ou mais', atLeast(2), vagas(), 2)],
  cres:() => [need('Animal especial conseguido', count(5), 1, 5), need('Lendários adotados com mais de 95% de interesse', c('l95'), 5, 4), catGoal(60), need('Uma área inteira de lendários nível 6+', areaFull(6,4), 5, 4)],
  cel:() => [need('Especiais adotados', c('a5'), 5, 5), need('Lendários adotados com 100% de interesse', c('l100'), 10, 4), catGoal(80),
    ['Todas as raças de felino encontradas', new Set(ALL.filter(a => a.sp==='gato' && !(a.r>=4) && found.has(keyOf(a))).map(a => a.breed)).size, BREEDS.gato.filter(b => !(b.r>=4)).length], need('Especiais nível 10 ao mesmo tempo', count(5,10), 2, 5)],
  leite:() => [['Pet de nível 6 ou mais', n6(), 1]],
  suco:() => [['Pets de nível 6 ou mais', n6(), 3], need('Caninos raros resgatados', got('cachorro',2), 3, 2, 'cachorro')],
  coco:() => [need('Felinos exóticos conseguidos', got('gato',3), 2, 3, 'gato')],
  cha:() => [need('Animais exóticos adotados', c('a3'), 5, 3)],
  rev:() => [need('Incomuns ao mesmo tempo', count(1), 3, 1), need('Raros ao mesmo tempo', count(2), 3, 2), need('Exóticos ao mesmo tempo', count(3), 2, 3)],
  nec:() => [need('Animal lendário conseguido', atLeast(4), 1, 4), ['Adoções seguidas sem nenhuma fuga', c('sMax'), 15]],
  elix:() => [need('Lendários nível 8+ ao mesmo tempo', atLeast(4,8), 2, 4), need('Animal especial conseguido', count(5), 1, 5), catGoal(65)],
  poc:() => [need('Especiais adotados', c('a5'), 5, 5), catGoal(80), ['Todas as aves encontradas', new Set(ALL.filter(a => a.sp==='ave' && found.has(keyOf(a))).map(a => a.breed)).size, BREEDS.ave.length], need('Uma área inteira de lendários nível 10', areaFull(10,4), 5, 4)],
};
const itemGoals = i => [...(REQS[i.id]?.()||[]), ['Juntar moedas', coins, i.lib[0], 'coin'], ...(i.lib[1] ? [['Juntar XP de Petshop', econ.pxp, i.lib[1]]] : [])];
function unlockItem(i){
  if (!exp.acol || food.own.includes(i.id) || !ready(itemGoals(i))) return;
  coins -= i.lib[0]; econ.pxp -= i.lib[1]; food.own.push(i.id); SFX.ding(); toast(`${i.nome} liberada na loja!`); save(); drawHud(); drawPC();
}
function buyPack(i){
  const [q, price] = i.pac;
  if (!food.own.includes(i.id) || coins<price) return;
  coins -= price; if (i.id==='cel' && !food.stock.cel) food.cel = [[],[]]; food.stock[i.id] = (food.stock[i.id]||0)+q; SFX.ding(); toast(`+${q} porções de ${i.nome}`);
  reverEstoque=true; save(); drawHud(); atualizarPaineis();
}
for (const i of ITEMS) CARDS[i.id] = { title:() => i.nome, has:() => !food.own.includes(i.id), done:'Liberada',
  desc:() => `<p>${i.txt}</p>`, goals:() => itemGoals(i), btn:() => 'Liberar', buy:() => unlockItem(i) };
const stockCard = i => { const q = food.stock[i.id]||0; return `<div class="icard ${i.t==='b'?'drink':''}"><h3>${i.nome}</h3><p>${i.txt}</p><b class="${q<=5?'low':''}">${q} porções</b>${q<=5 ? `<small class="low">${q ? 'Está acabando' : 'Acabou'}</small>` : ''}<span class="sp"></span><button data-pack="${i.id}" ${coins<i.pac[1]?'disabled':''}>+${i.pac[0]} por ${fmt(i.pac[1])} 🪙</button></div>`; };
const baseCard = t => `<div class="icard ${t==='b'?'drink':''}"><h3>${BASE[t]}</h3><p>Fabricado no petshop :)<br>Recupera ${PORCAO}% por porção.</p><b>∞ Sem limite</b></div>`;
function bindPacks(root){ for (const b of root.querySelectorAll('[data-pack]')) b.onclick = e => { e.stopPropagation(); buyPack(ITEM[b.dataset.pack]); }; }
const shopItems = t => !exp.acol ? '<div>Disponível depois de comprar o Acolchoado.</div>'
  : `<div class="cards">${baseCard(t)}${ITEMS.filter(i => i.t===t).map(i => food.own.includes(i.id) ? stockCard(i) : flipCard(i.id)).join('')}</div>`;
// telinha do osso: o que este bichinho come e bebe
//=== [ACESSORIOS] Parte 7.1: compras globais, escolhas por bichinho ===
const wearKinds = { hat:'Chapéus', eyes:'Óculos', suit:'Roupinhas' };
const wearIcons = {
  hat:'M3 16h18v3H3z M6 16l1-9 5-2 5 2 1 9 M7 12h10',
  eyes:'M2 10h8v4a4 4 0 0 1-8 0z M14 10h8v4a4 4 0 0 1-8 0z M10 12h4 M2 10l2-4 M22 10l-2-4',
  suit:'M8 4l-6 4 3 5 2-1v9h10v-9l2 1 3-5-6-4a4 4 0 0 1-8 0z'
};
const wearIcon = k => `<svg class="wearIcon" viewBox="0 0 24 24" aria-hidden="true"><path d="${wearIcons[k]}"/></svg>`;
const wearList = [
  ['cap','hat','Boné para trás',1500,'Boné com a aba virada para trás.',()=>[['Adoções',adopted,5]]],
  ['stripe','hat','Gorro listrado',2500,'Escolha as duas cores das listras.',()=>[['Bichinhos de nível 6 ou mais',n6(),3]]],
  ['cowboy','hat','Chapéu de cowboy',3500,'Chapéu de aba larga.',()=>[['Adoções',adopted,15]]],
  ['pumpkin','hat','Abóbora',4500,'Uma abóbora para usar na cabeça.',()=>[['Raros resgatados',got('gato',2)+got('cachorro',2)+got('ave',2),5]]],
  ['santa','hat','Gorro de Natal',6000,'Também é necessário para liberar a Roupa de Natal.',()=>[['Reencontros por cartaz',lost.found,10]]],
  ['glasses','eyes','Óculos padrão',2000,'Escolha o formato da armação.',()=>[['Bichinho de nível 6 ou mais',n6(),1]],['Redondo','Quadrado']],
  ['blindfold','eyes','Pano de cabra-cega',3000,'Faixa branca sobre os olhos.',()=>[['Brincadeiras',c('plays'),30]]],
  ['juliete','eyes','Juliete',5000,'Óculos de estilo esportivo.',()=>[['Adoções com 90% de interesse ou mais',c('interest90'),5]]],
  ['ski','eyes','Óculos de snowboard',7000,'Óculos para a neve.',()=>[['Ter Lince-das-neves ou Leopardo-das-neves',+homes().some(n=>['Lince-das-neves','Leopardo-das-neves'].includes(n.a.breed)),1]]],
  ['monocle','eyes','Monóculo',10000,'Uma lente para um olho só.',()=>[['Lendário de nível 10',count(4,10),1]]],
  ['vest','suit','Colete simples',4000,'Personalize a cor do colete.',()=>[['Bichinhos de nível 6 ou mais',n6(),5]]],
  ['fairy','suit','Fantasia de fada',7000,'Vestido com babado e asas.',()=>[['Exóticos de nível 8 ou mais',count(3,8),3]],['Preto','Rosa','Azul']],
  ['xmas','suit','Roupa de Natal',9000,'O chapéu substitui os chifres. O focinho de rena fica.',()=>[['Adoções',adopted,25],['Comprar o Gorro de Natal',+wearOwned.includes('santa'),1]]],
  ['fur','suit','Pele de animal',12000,'Escolha a pelagem da fantasia.',()=>[catGoal(50)],['Urso','Lobo','Ovelha']],
  ['hero','suit','Fantasia de herói',15000,'Escolha um dos três personagens.',()=>[['Lendários adotados',c('a4'),3]],['Guardiã da Chuva','Capitão Vaga-lume','Mago das Estrelas']]
].map(([id,kind,name,price,desc,req,styles])=>({id,kind,name,price,desc,req,styles}));
const wearOwned=wearList.filter(w=>Array.isArray(saved.wearOwned) && saved.wearOwned.includes(w.id)).map(w=>w.id);
const wearKey = w=>'wear_'+w.id;
const wearGoals = w=>[...w.req(),['Juntar moedas',coins,w.price,'coin']];
function buyWear(w){
  if(shop.l<2 || wearOwned.includes(w.id) || !ready(wearGoals(w))) return drawPC();
  coins-=w.price; wearOwned.push(w.id);
  exp.pins=exp.pins.filter(id=>id!==wearKey(w)); flipped.delete(wearKey(w));
  save(); drawHud(); drawPC(); SFX.ding(); toast(w.name+' liberado no guarda-roupa!');
}
for (const w of wearList) CARDS[wearKey(w)]={
  title:()=>w.name, has:()=>!wearOwned.includes(w.id),done:'No guarda-roupa',
  photo:()=>wearPhoto(w),
  desc:()=>wearPhoto(w)+'<p>'+w.desc+'</p>',goals:()=>wearGoals(w),
  cost:[w.price,0],btn:()=>'Comprar',buy:()=>buyWear(w)
};
function wearTabs(active){
  return '<nav class="wearTabs">'+Object.entries(wearKinds).map(([k,t])=>
    `<button data-kind="${k}" aria-pressed="${active===k}">${wearIcon(k)}${t}</button>`).join('')+'</nav>';
}
function wearShop(){
  const k=pc.wearKind||'hat';
  return `<section class="wearStore">${wearTabs(k)}<p><b>${wearOwned.length} de 15</b> · Cada compra vale para todos os bichinhos. Combine chapéus, óculos e roupinhas em 3D.</p>
    <div class="cards">${wearList.filter(w=>w.kind===k).map(w=>flipCard(wearKey(w))).join('')}</div></section>`;
}
// Só reconstruir opções conhecidas ao carregar um save antigo ou importado.
function cleanWear(raw){
  const out={};
  for(const w of wearList){
    const choice=raw?.[w.kind];
    if(choice?.id!==w.id || !wearOwned.includes(w.id)) continue;
    const v=out[w.kind]={id:w.id};
    if(w.styles) v.style=Number.isInteger(choice.style)&&w.styles[choice.style]?choice.style:0;
    if(w.id==='stripe'||w.id==='vest'){
      const valid=(s,f)=>typeof s==='string' && /^#[0-9a-f]{6}$/i.test(s)?s:f;
      v.color=valid(choice.color,'#e96790');
      if(w.id==='stripe') v.second=valid(choice.second,'#ffe6ae');
    }
  }
  return out;
}
let dressing=null;
// Vitrine e provador usam o mesmo renderizador das miniaturas, sem alterar o catálogo.
function wearScene(){
  if(!thumbR){thumbR=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});thumbR.setSize(200,200)}
  const sc=new THREE.Scene();
  luzPrevia(sc);
  return sc;
}
function wearPhoto({id,kind}){
  return '<img is="foto-rainy" class="hatPhoto" alt="" data-mini="'+fotos.chave('acessorio',id,kind)+'">';
}
fotos.registrar('acessorio',(id,kind)=>{
  if(kind==='suit'){
    const sc=wearScene(), cam=new THREE.PerspectiveCamera(32,1,.1,20);
    const model=makeAnimal(ALL.find(a=>a.sp==='gato'&&!a.kind&&!a.magia));
    sc.add(model.root);model.root.scale.setScalar(1);model.root.rotation.y=-.83;
    model.mood='calm';model.phase=0;animateAnimal(model,3,1);
    setAccessories(model,{suit:{id,style:id==='fairy'?1:0}});
    cam.position.set(0,1.66,4.13);cam.lookAt(0,1,0);
    perf.medirExtra('miniaturas',thumbR,sc,cam);releaseFitting(model);
  }else{
    const sc=wearScene(), cam=new THREE.OrthographicCamera(-.68,.68,.68,-.68,.01,10);
    const form=(kind==='eyes'?eyeForm(id):hatForm(id)).clone();
    if(id==='stripe') form.traverse(o=>{if(o.userData.knit) o.material=mat(o.userData.knit==='color'?0xe96790:0xffe6ae)});
    form.rotation.y=id==='cap'?-1.08:-.34;sc.add(form);
    if(kind==='eyes'){
      cam.position.set(0,.86,3);cam.lookAt(0,0,-.15);cam.zoom=1.2;cam.updateProjectionMatrix();
    }else{cam.position.set(0,1.15,3);cam.lookAt(0,.21,0);}
    perf.medirExtra('miniaturas',thumbR,sc,cam);
  }
  return thumbR.domElement;
});
function renderFitting(){
  if(!dressing) return;
  const {model,sc,cam,draft}=dressing;
  setAccessories(model,draft);
  suitMotion(model,performance.now()/1000);
  model.root.rotation.y=dressing.angle;
  const bulky=draft.suit && (draft.suit.id==='fairy'||draft.suit.id==='hero'||model.a.long>1.1||model.a.kind==='drake');
  const wide=model.a.ave==='pavao'||model.a.kind==='kitsune'||model.a.kind==='drake'||model.a.long>1.15;
  const zoom=wide?.76:bulky?.81:1;
  if(cam.zoom!==zoom){cam.zoom=zoom;cam.updateProjectionMatrix()}
  fotos.usarProvador();
  perf.medirExtra('provador',thumbR,sc,cam);
  const canvas=$('wearPic'), ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,200,200);ctx.drawImage(thumbR.domElement,0,0,200,200);
}
// A luz do Vaga-lume e as asas também se movem no provador.
function tickFitting(){
  if(!dressing?.model.outfit?.wings.length||$('wardrobe').hidden)return;
  const now=performance.now();
  if(now-(dressing.lastFrame||0)>65){dressing.lastFrame=now;renderFitting();}
}
function fitPreview(n){
  const sc=wearScene(), model=makeAnimal(n.a);
  sc.add(model.root);model.mood='calm'; model.phase=0;model.root.scale.setScalar(1);
  animateAnimal(model,3,1);
  const cam=new THREE.PerspectiveCamera(32,1,.1,20), high=['banshee','drake','coelho'].includes(n.a.kind)||n.a.magia==='celeste';
  cam.position.set(0,high?1.74:1.53,high?4.38:3.88);cam.lookAt(0,high?1.16:1.02,0);
  Object.assign(dressing,{sc,model,cam,angle:-.31});
}
$('wearPic').onpointerdown=e=>{
  if(!dressing)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  dressing.drag=e.clientX;
};
$('wearPic').onpointermove=e=>{
  if(!dressing||!e.currentTarget.hasPointerCapture(e.pointerId)) return;
  dressing.angle+=(e.clientX-dressing.drag)*.023;dressing.drag=e.clientX;renderFitting();
};
$('wearPic').onkeydown=e=>{
  if(!dressing||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();dressing.angle+=e.key==='ArrowLeft'?-.4:.4;renderFitting();
};

function openWear(n){
  if(!n?.prog || !beds.some(b=>b.animal===n)) return toast('Escolha um bichinho de uma almofada.');
  $('wardrobe').querySelector('.panel').scrollTop=0;
  dressing={n,kind:'hat',draft:cleanWear(n.prog.wear)};
  $('wearName').textContent=n.name||n.a.breed;
  fitPreview(n);
  $('wardrobe').hidden=false; drawWear();
}
// Sprites usam geometria compartilhada pelo Three. Só os mapas feitos
// para esta instância (nome, relógio e barras) podem ser descartados aqui.
function liberarSprite(sprite,mapaProprio=true){
  if(!sprite) return;
  sprite.removeFromParent();
  if(mapaProprio) sprite.material.map?.dispose();
  sprite.material.dispose();
}
function liberarAnimal(n){
  if(naming===n){ naming=null; $('naming').hidden=true; }
  retirarFala(n);
  n.root.removeFromParent();
  liberarSprite(n.need,false);
  for(const sprite of [n.tag,n.clock,n.calmS,n.play?.bar]) liberarSprite(sprite);

  releaseFitting(n);
}
function releaseFitting(model){
  // Primeiro separa os acessórios que compartilham moldes com o provador.
  setAccessories(model,null);
  liberarGeometrias(model.root);
  const locais=new Set();
  model.root.traverse(o=>{if(o.material?.userData?.exclusivoMini) locais.add(o.material)});
  for(const material of locais) material.dispose();
}
function closeWear(){ if(dressing) releaseFitting(dressing.model); dressing=null; $('wardrobe').hidden=true; }
function drawWear(){
  renderFitting();
  const {kind,draft}=dressing, sel=draft[kind], current=wearList.find(w=>w.id===sel?.id);
  $('wearSummary').innerHTML=Object.entries(wearKinds).map(([k,t])=>{
    const w=wearList.find(w=>w.id===draft[k]?.id);
    return `<button data-kind="${k}">${wearIcon(k)}${w?w.name:({hat:'Sem chapéu',eyes:'Sem óculos',suit:'Sem roupinha'})[k]}</button>`;
  }).join('');
  const items=wearList.filter(w=>w.kind===kind);
  const customize=current?.styles ? '<label>Estilo<select id="wearStyle">'+current.styles.map((s,i)=>`<option value="${i}" ${i===sel.style?'selected':''}>${s}</option>`).join('')+'</select></label>'
    : sel?.color ? ['color','second'].filter(k=>sel[k]).map(k=>`<label>${k==='second'?'Cor das listras':'Cor principal'}<input type="color" data-color="${k}" value="${sel[k]}"><input type="text" data-hex="${k}" aria-label="Cor em HEX" pattern="#[0-9a-fA-F]{6}" maxlength="7" required value="${sel[k]}"></label>`).join(''):'';
  $('wearOptions').innerHTML=wearTabs(kind)+items.map(w=>{
    const owned=wearOwned.includes(w.id), selected=w===current;
    return `<button class="wearRow" data-wear="${w.id}" aria-pressed="${selected}" ${owned?'':'disabled'}>${w.name}<small>${selected?'Em uso':owned?'Usar':fmt(w.price)+' moedas'}</small></button>`;
  }).join('')+customize+(sel?'<button id="wearRemove">Remover acessório</button>':'');
}
$('stWear').onclick=()=>openWear(shown);
$('wearCancel').onclick=closeWear;
$('wearSave').onclick=()=>{
  if(!dressing) return;
  const bad=$('wardrobe').querySelector('input:invalid');
  if(bad) return bad.reportValidity();
  const {n,draft}=dressing;
  if(beds.some(b=>b.animal===n)){n.prog.wear=cleanWear(draft);setAccessories(n,n.prog.wear);save();SFX.ding();toast('Escolhas salvas para '+(n.name||n.a.breed)+'!');}
  closeWear();
};
$('wardrobe').addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!dressing||!b) return;
  const {draft,kind}=dressing;
  if(b.dataset.kind){
    if(dressing.kind!==b.dataset.kind)dressing.angle=b.dataset.kind==='suit'?-.93:-.31;
    dressing.kind=b.dataset.kind;
  }
  else if(b.id==='wearRemove') delete draft[kind];
  else if(b.dataset.wear && wearOwned.includes(b.dataset.wear)){
    if(draft[kind]?.id===b.dataset.wear) return;
    draft[kind]=cleanWear({[kind]:{id:b.dataset.wear}})[kind];
  } else return;
  drawWear();
});
$('wearOptions').oninput=e=>{
  const el=e.target, v=dressing.draft[dressing.kind], {color,hex}=el.dataset;
  if(el.id==='wearStyle') v.style=+el.value;
  if(color) $('wearOptions').querySelector('[data-hex="'+color+'"]').value=v[color]=el.value;
  if(hex && el.validity.valid) $('wearOptions').querySelector('[data-color="'+hex+'"]').value=v[hex]=el.value;
  if(color||hex||el.id==='wearStyle')renderFitting();
};

let feeding = null;
function textoEstoque(id,q){
  return !id?'Ilimitada':q===0?'Sem estoque':q===1?'1 porção':q+' porções';
}
function atualizarEstoque(){
  if(feeding){
    for(const b of $('feedRows').querySelectorAll('button[data-id]')){
      const id=b.dataset.id, el=b.querySelector('small'), texto=textoEstoque(id,food.stock[id]||0);
      if(el.textContent!==texto) el.textContent=texto;
    }
  }
  if(!pc?.app || $('pc').hidden) return;
  for(const botao of $('winBody').querySelectorAll('[data-pack]')){
    const id=botao.dataset.pack, q=food.stock[id]||0, card=botao.closest('.icard');
    const qtd=card.querySelector('b');
    if(qtd.textContent===q+' porções') continue;
    qtd.textContent=q+' porções';
    qtd.classList.toggle('low',q<=5);
    let aviso=card.querySelector('small.low');
    if(q<=5){
      if(!aviso){aviso=document.createElement('small');aviso.className='low';qtd.after(aviso);}
      aviso.textContent=q?'Está acabando':'Acabou';
    }else aviso?.remove();
  }
}
function drawFeed(){
  const n = feeding; if (!n) return;
  $('feedName').textContent = 'Cardápio de '+(n.name || n.a.breed);
  $('feedRows').innerHTML = ['r','b'].map(t=>{
    const options = [{id:'',nome:BASE[t],txt:'Recupera 10%.'},...ITEMS.filter(i=>i.t===t && food.own.includes(i.id))];
    return '<section><h4>'+(t==='r'?'🍖 Ração':'💧 Bebida')+'</h4>'+options.map(({id,nome,txt})=>{
      const q=food.stock[id]||0, selected=(n.prog[t]||'')===id;
      const stock=textoEstoque(id,q);
      return '<button data-t="'+t+'" data-id="'+id+'" class="'+(selected?'on':'')+'" aria-pressed="'+selected+'" data-tip="'+esc(txt)+'">'+nome+'<small>'+stock+'</small></button>';
    }).join('')+'</section>';
  }).join('');
  for (const b of $('feedRows').querySelectorAll('button')) b.onclick = e => { e.stopPropagation(); const { t, id } = b.dataset, a = areaOf(n);
    if (a>=0 && fxOf(n, t, id) && fxOthers(n, a, t)>=2) return toast(`Esta área já tem 2 bichinhos com ${t==='r' ? 'ração' : 'bebida'} de efeito em grupo`, 4000);
    n.prog[t] = id; SFX.ding(); save(); drawFeed(); updateTip(); };
}
function openFeed(){ if (!shown?.prog) return; feeding = shown; $('feed').hidden = false; drawFeed(); }
function closeFeed(){ feeding = null; $('feed').hidden = true; }
$('stFood').onclick = openFeed; $('feedClose').onclick = closeFeed;
function drawAuto(n){
  const box = $('trAuto'); box.hidden = !(n.prog.lvl>=6);
  if (box.hidden) return;
  $('trSelo').dataset.tip = seloTip(n);
  for (const b of box.querySelectorAll('[data-auto]')){
    const k = b.dataset.auto; b.className = n.prog[k] ? 'on' : ''; b.setAttribute('aria-pressed', !!n.prog[k]);
    b.onclick = e => { e.stopPropagation(); n.prog[k] = n.prog[k] ? 0 : 1; SFX.ding(); toast(`${k==='af'?'Comer':'Beber'} sozinho: ${n.prog[k]?'ligado':'desligado'}`); save(); drawAuto(n); };
  }
}
// Relógio visual de 5 Hz. A simulação mantém cada dt original, inclusive
// os limites de refeição, o tempo do elixir e as regras de pausa.
function atualizarPaineis(){
  if(hudClock>=.2){
    hudClock%=.2;
    drawHud();
    if(shown?.st && !$('status').hidden) atualizarStatus(shown);
  }
  if(reverEstoque){
    reverEstoque=false;
    atualizarEstoque();
  }
  if(reverMissoes){
    drawHud();
    reverMissoes=false;
    if(!$('missions').hidden) drawMissions();
    if(pc?.app && !$('pc').hidden){
      atualizarSaldoPC();
      if(pc.tab==='up'||pc.tab==='exp') atualizarObjetivos($('winBody'));
    }
  }
}
function needs(dt){                       // passa o tempo para quem está nas almofadas
  if (exp.acol) for (let i=5;i<beds.length;i++){ const b = beds[i], alvo = (!!care && step()==='fim' && !b.animal) || !!guest?.picked.has(i);
    b.glow.visible = alvo || !b.animal; b.glow.material.opacity = alvo ? .9 : .28+.1*Math.sin(performance.now()/500); }
  if (exp.hold<60){
    const anterior=Math.floor(exp.hold);
    let avancados=0;
    for(const b of beds){
      if(b.animal?.prog?.lvl>=5) avancados++;
      if(avancados===5) break;
    }
    exp.hold = avancados>=5 ? exp.hold+dt : 0;
    if(anterior!==Math.floor(exp.hold) && (exp.pins.includes('acol') || pc?.tab==='exp')) reverMissoes=true;
  }
  groupTick(dt);
  autonomia(dt);
  let sum = 0, count = 0;
  for (const [i, { animal:n }] of beds.entries()){
    if (!n?.st || aCaminhoDaVaga(n)) continue;
    const t = n.st;
    const g = n.prog, parado = n.calm>0 || g.tx>0;          // banho ou Chá Calmante: nada cai
    if (!parado){
      t.fome = limit(t.fome - dt*(g.tf>0 ? 50 : 100)/(CONFIG.hungerTime*power(n,'fome')));
      if (!(g.ts>0)) t.sede = limit(t.sede - dt*100/(CONFIG.thirstTime*power(n,'sede')));
    }
    if (n.calm>0){ n.calm -= dt; calmBar(n); }
    const low = Math.min(t.fome, t.sede);
    if (!(n.calm>0)) t.saude = limit(t.saude + dt*(low<20 ? (parado ? 0 : -.5/(1+.25*(n.prog?.saude||0))) : low>50 ? .3 : 0));
    if (!parado) t.feliz = limit(t.feliz - dt*(low<35 ? .4 : .12)*(g.th>0 ? .5 : 1)/power(n,'passeio'));
    const icon = t.sede<35 ? '💧' : t.fome<35 ? '🍖' : t.saude<=0 ? '❤️' : t.feliz<=0 ? '😢' : null;
    if (!n.need){ n.need = new THREE.Sprite(new THREE.SpriteMaterial({ transparent:true, depthTest:false })); n.need.position.y = 2.15; n.need.scale.set(.7,.7,1); n.root.add(n.need); }
    n.need.visible = !!icon && !(care?.n===n && care.bath!=null); if (icon && !n.need.material.map) n.need.material.needsUpdate = true;
    if (icon) n.need.material.map = emoji(icon, '#4a90d9');
    sum += (t.feliz+t.saude)/2; count++;
    if (n.play?.on){ t.feliz = limit(t.feliz + dt*5); playBar(n); if (t.feliz>=100) stopPlay(n); }
    if (care?.n!==n && !n.play && !n.judged) alarm(n, i, dt);        // em atendimento, a contagem pausa
  }
  if (count){ const avg = sum/count; pop = limit(pop + dt*(avg>70 ? .08 : avg<40 ? -.15 : 0)); }
  hudClock += dt;
}
$('stCare').onclick = () => shown?.play ? stopPlay(shown) : care?.n===shown ? endCare() : startCare();
$('stClose').onclick = closeStatus;
$('shutOk').onclick = okShut; $('shutNo').onclick = cancelShut;
for (const b of document.querySelectorAll('#shut [data-i]')){
  b.onpointerdown = e => { e.preventDefault(); holdStep(+b.dataset.i, +b.dataset.d); };
  b.onpointerup = b.onpointerleave = b.onpointercancel = stopHold;
}
$('stBath').onclick = startBath;
$('stNaming').onclick = () => { const b = beds.find(b => b.animal===shown); if (b) openName(b); };
rescued = saved.rescued||0; adopted = saved.adopted||0;
const esc = t => t.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
let importing = false;
function save(){
  if (importing) return;
  reverMissoes=true;
  const paid = [care?.visit==null && !care?.going && care?.n.paid ? care.n : null, arriving].filter(Boolean);   // resgate pago não se perde ao fechar
  // Retornos de banho e de visitas não são novos resgates.
  const chegada = care?.going && care.visit==null ? beds.findIndex(b=>b.animal===care.n) : -1;
  store('jogo', { chegada:chegada>=0 ? chegada : undefined, exp, food, wearOwned, coins:coins+(care?.bath!=null && !care.going ? BATH_COST : 0), shop, shut:shutUntil, econ, dec, owned:[...owned], skin, rescued:rescued-(care && care.visit==null && !care.n.paid && !care.going ? 1 : 0), adopted, pop, lost,
    queue:[...paid, ...queue].map(n => n.paid || n.gift ? { key:keyOf(n.a), name:n.name, paid:n.paid, gift:n.gift } : keyOf(n.a)),
    beds: beds.flatMap((b,i) => b.animal ? [{ i, key:keyOf(b.animal.a), name:b.animal.name, order:b.order, st:b.animal.st, pg:b.animal.prog, calm:b.animal.calm, paid:b.animal.paid }] : []) });
}
// dá para treinar algum atributo agora? (mesmas regras de drawTrain)
function canUp(n){
  const g = n.prog;
  return !!g?.fed && !!g.drank && ['fome','sede','passeio'].some(k => { const v = g[k], c = 15*(v+1); return v<4 && coins>=c && g.xp>=(v?c:0); });
}
function label(n){          // plaquinha com o nome sobre o bichinho (+ aviso de upgrade)
  if (n.a.fixo) n.name = n.a.fixo;
  if (n.tag){ liberarSprite(n.tag); n.tag = null; }
  const up = n.canUp = canUp(n);
  if (!n.name && !up) return;
  const cv = document.createElement('canvas'); cv.width = 400; cv.height = 72;
  const g = cv.getContext('2d'); g.font = 'bold 34px Fredoka, sans-serif'; g.textBaseline = 'middle';
  const max = 280, lv = ` · Nv ${n.prog?.lvl||1}`;
  let text = n.name ? n.name + lv : '';
  if (text && g.measureText(text).width>max){          // corta o nome com “…” só aqui
    const ch = [...n.name];
    while (ch.length>1 && g.measureText(ch.join('')+'…'+lv).width>max) ch.pop();
    text = ch.join('').trimEnd()+'…'+lv;
  }
  const tw = text ? Math.min(g.measureText(text).width, max) : 0, extra = up ? (text ? 90 : 78) : 0;
  const w = tw+extra+28, x = (400-w)/2; n.tagW = w;
  const r = n.rarTest ?? rarOf(n.a), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const paint = time => {
  g.clearRect(0,0,400,72); g.fillStyle = '#fff6ee'; g.strokeStyle = RAR[r].cor; g.lineWidth = 6;
  g.beginPath(); g.roundRect(x,4,w,64,26); g.fill();
  if (r===5){ const q = g.createConicGradient(time*2.5, 200, 36); ['#ff4d4d','#ffa531','#ffe13d','#4fd06a','#3fb6ff','#7a5cff','#e65cd6','#ff4d4d'].forEach((c,i) => q.addColorStop(i/7, c)); g.strokeStyle = q; }
  g.stroke();
  if (r===4){ const p = (time%2.5)/.8; if (p<1){ const px = x-40+p*(w+80), q = g.createLinearGradient(px-30,0,px+30,0);
    q.addColorStop(0,'#fff0'); q.addColorStop(.5,'#fff'); q.addColorStop(1,'#fff0'); g.strokeStyle = q; g.stroke(); } }
  g.textAlign = 'left'; g.font = 'bold 34px Fredoka, sans-serif';
  g.fillStyle = '#4a3550'; if (text) g.fillText(text, x+14, 38, tw);
  if (up){
    const i = x+14+tw+(text?12:0);
    g.fillStyle = '#7a4fc0'; g.beginPath();          // setinha roxa
    [[16,14],[32,34],[23,34],[23,56],[9,56],[9,34],[0,34]].forEach(([px,py]) => g.lineTo(i+px,py)); g.fill();
    g.fillStyle = '#9a78c8'; g.strokeStyle = '#6f4fa3'; g.lineWidth = 4;   // ícone de XP
    g.beginPath(); g.arc(i+58,36,20,0,7); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText('XP', i+58, 37);
  }
  t.needsUpdate = true;
  };
  paint(0);
  let ultimo=0, brilhoAtivo=true;
  const atualizarBrilho = time=>{
    if(!n.tag?.visible || time-ultimo<.05) return;
    ultimo=time;
    const ativo=r===5 || time%2.5<.8;
    if(ativo||brilhoAtivo) paint(time);
    brilhoAtivo=ativo;
  };
  n.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, depthTest:false }));
  // A plaquinha só precisa de pintura quando o Three decide desenhá-la.
  if(r===4 || r===5) n.tag.onBeforeRender=()=>atualizarBrilho(clock.elapsedTime);
  n.tag.scale.set(1.5,.27,1); n.tag.position.y = n.labelHeight||n.hatHeight||1.55; n.root.add(n.tag);
}
function openName(b){ naming = b.animal; $('petName').value = naming.name||''; $('naming').hidden = false; $('petName').focus(); }
function confirmName(){
  const name = $('petName').value.trim(), n = naming; naming=null; $('naming').hidden = true;
  if (!n || !name) return;
  const k = keyOf(n.a), list = (names[k]||[]).filter(x => x!==n.name && x!==name);
  names[k] = [...list, name].slice(-4); n.name = name; store('nomes', names); label(n); save(); drawStatus();
}
$('nameOk').onclick = confirmName;
$('petName').onkeydown = e => { if (e.key==='Enter') confirmName(); if (e.key==='Escape'){ e.stopPropagation(); naming=null; $('naming').hidden = true; } };

const { SHOP, applySkin, drawShop, shopFx, skinned } = iniciarLoja({
  dec, $, canImprove, skin, fmt, owned, toast, save, updateUI, openMenu, showPanel, closeMenu,
  get noteClosed(){return noteClosed},
  set noteClosed(value){noteClosed=value},
  get pc(){return pc},
  get view(){return view},
  get travel(){return travel},
  wearScene, get thumbR(){return thumbR},
  get coins(){return coins},
  set coins(value){coins=value},
  get wake(){return wake}
});
function setHint(off){ document.body.classList.toggle('nohint', off); $('hintBtn').textContent = off ? '❓ Mostrar dica do topo' : '❓ Ocultar dica do topo'; }
setHint(load('semDica', false));
$('hintBtn').onclick = () => { const off = !document.body.classList.contains('nohint'); store('semDica', off); setHint(off); };
$('missBtn').onclick = () => { wake(); $('missions').hidden = false; drawMissions(); };
$('misClose').onclick = () => $('missions').hidden = true;
// Missões abertas recebem mudanças no fim do quadro. Ao abrir, a leitura é imediata.
$('infoBtn').onclick = () => { if (travel) return; wake(); openMenu(); showPanel('mInfo'); };
$('infoClose').onclick = () => closeMenu();
Object.keys(skinned).forEach(applySkin);
//=== [ACOLCHOADO] ===
const cantinho = inside.children.filter(o => !beds.some(b => b.g===o) && o.position.x>-5.9 && o.position.x<.4 && o.position.z>2);   // decorações do canto
const acolGroup = group(inside, 0,0,0);
box(acolGroup, 0xf2a7b8, 5.7,.05,1.9, -2.8,.025,3.4);   // tapete acolchoado, com borda
box(acolGroup, textured(TEX.tecido('#d9c6f0'),5,2), 5.5,.07,1.7, -2.8,.035,3.4);
[2.55,3.25,3.95].forEach((z,i) => box(acolGroup, i%2 ? 0xf2a7b8 : 0xc9b3ea, .2,.9,.66, -5.9,.55,z));
function applyAcol(){
  acolGroup.visible = exp.acol; beds.forEach((b,i) => { if (i>=5) b.g.visible = exp.acol; });
  if (exp.acol) cantinho.forEach(o => o.visible = false);
}
const ACOL = { c:10000, x:10000, req:() => [['1 minuto com 5 pets de nível 5 ao mesmo tempo', exp.hold, 60, 'segundos'], ['Doar 5 pets de nível 5', exp.don5, 5], ['Levar 3 pets achados por cartaz ao nível 5', exp.paid5, 3]] };
const acolGoals = () => [...ACOL.req(), ['Juntar moedas',coins,ACOL.c,'coin'], ['Juntar XP de Petshop',econ.pxp,ACOL.x]];
function buyAcol(){
  if (exp.acol || shop.l<2 || coins<ACOL.c || econ.pxp<ACOL.x || !ACOL.req().every(([,h,n]) => h>=n)) return;
  coins -= ACOL.c; econ.pxp -= ACOL.x; exp.acol = true; applyAcol();
  beds.forEach(b => b.animal && levelUp(b.animal)); SFX.ding(); toast('🏪 Acolchoado desbloqueado! Cabem mais 5.', 5000); save(); drawHud(); drawPC();
}
function drawExp(body){
  if (!exp.lock){
    body.innerHTML = '<div id="lock"><svg viewBox="0 0 100 120"><path class="arco" d="M28 58V38a22 22 0 0 1 44 0v20"/><rect x="14" y="54" width="72" height="56" rx="12"/><path class="racha" d="M50 56l-9 17 14 9-10 14 7 14M41 73l-22 6M55 82l27-7"/></svg></div>';
    SFX.unlock(); setTimeout(() => { exp.lock = true; save(); drawPC(); }, 2600); return;
  }
  const sub = pc.sub || 'exp', abas = [['racao','PetPortions'],['agua','PetDrinks'],['acess','PetCessories'],['exp','Expansão de petshop']];
    body.innerHTML = `<div id="subs">${abas.map(([k,t]) => `<button data-sub="${k}" class="${k===sub?'on':''}">${t}</button>`).join('')}</div><div id="stats">${sub==='racao' ? shopItems('r') : sub==='agua' ? shopItems('b') : sub==='acess' ? wearShop() :
    `<div class="cards">${flipCard('acol')}${'<div class="trancado">Expansão<br>bloqueada</div>'.repeat(3)}</div>`}</div>`;
  for (const b of body.querySelectorAll('[data-kind]')) b.onclick=()=>{pc.wearKind=b.dataset.kind; body.scrollTop=0; drawPC();};
  for (const b of body.querySelectorAll('[data-sub]')) b.onclick = e => { e.stopPropagation(); pc.sub = b.dataset.sub; drawPC(); };
  bindCards(body); bindPacks(body);
}
applyAcol();
for (const d of saved.beds||[]){           // bichinhos que já dormiam
  const a = ALL.find(x => keyOf(x)===d.key), b = beds[d.i]; if (!a || !b) continue;
  const n = makeAnimal(a); n.root.position.set(BED_POS[d.i].x, .2, BED_POS[d.i].z);
  n.mood = 'sleep'; n.wet = false; n.name = d.name; n.st = newStats(d.st); n.prog = newProg(d.pg); setAccessories(n,n.prog.wear); n.calm = Math.min(CALM, Number(d.calm)||0); n.paid = !!d.paid; label(n);
  b.animal = n; b.order = d.order; bedOrder = Math.max(bedOrder, d.order);
}
for (const q of saved.queue||[]){           // quem esperava na fila
  const a = ALL.find(x => keyOf(x)===(q?.key??q)); if (!a) continue;
  const n = makeAnimal(a); n.root.position.copy(SLOT(queue.length)); queue.push(n);
  n.gift = Number(q.gift)||0;
  if (q.paid){ n.paid = true; n.name = q.name; label(n); }
}
exp.paid5 = Math.max(exp.paid5, beds.filter(b => b.animal?.paid && b.animal.prog.lvl>=5).length);
updateUI();

function personKnock(){
  const pets = beds.filter(b => b.animal);
  if (visitor || guest || !pets.length) return;
  guest = makePerson(pets[Math.random()*pets.length|0].animal.a.sp);   // só pede espécie que existe
  guest.root.position.set(-40, 0, .4);
  guest.want = wantFor(guest.sp);
  arrive();
}
function walk(p, to, done){
  const from = p.root.position.clone(), dur = Math.max(.4, from.distanceTo(to)/2.4);
  p.root.rotation.y = Math.atan2(to.x-from.x, to.z-from.z);
  tween(dur, k => { p.root.position.lerpVectors(from, to, k); passoPessoa(p,k,dur); }, done);
}
function guestYes(){
  const p = guest;
  if (p.find) return reward();
  if (p.call){
    const i = bedOf(p.call), n = beds[i]?.animal;
    if (p.state!=='out' || travel) return;
    if (!n || n.play || care?.n===n) return toast('O bichinho não está livre agora');
    p.state = 'in'; p.root.position.set(-5.1,0,1.6); updateUI();
    goView('room', () => walk(p, V(.15,0,1.6), () => {
      if (guest!==p) return;
      p.root.rotation.y = 0; p.state = 'leaving'; say(p, 'Vim buscar! 💕', 2500);
      if (beds[i].animal!==n) return guestLeave();
      adopt(p, i, Math.max(50, interest(n.a, n)));
    }));
    return;
  }
  if (p.state==='out'){
    p.state = 'in'; p.root.position.set(-5.1, 0, 1.6); updateUI();
    goView('room', () => walk(p, V(.15,0,1.6), () => { p.root.rotation.y = 0; p.state = 'choose'; updateUI(); }));
    return;
  }
  if (p.state!=='choose') return;
  const list = [...p.picked];
  if (!list.length) return toast('Escolha pelo menos um bichinho 🐾');
  p.state = 'visit'; p.picked.clear(); p.icon.visible = false; closeStatus();
  for (const i of list) beds[i].animal.judged = true;
  setView(bedView(list[0])); visitPet(p, list, 0, null);
}
//=== [INTERESSE] === o que a visita procura e quanto gostou de cada bichinho
const NO_WAY = ['Ah, desculpe… não gostei da opção.','Hmm, não é bem o que eu procurava.','Acho que hoje não vai rolar…','Vou pensar mais um pouquinho, tá?','Não senti aquela conexão…','Ele é fofo, mas não é pra mim.','Talvez numa próxima visita!','Poxa, esperava outra coisa.','Meu coração ainda não bateu forte…','Vou dar mais uma voltinha, obrigado.'];
const NO_WAYS = ['Ah, desculpe… não gostei das opções.','Todos fofos, mas nenhum é pra mim.','Hoje nenhum me conquistou…'];
const pickOne = l => l[Math.random()*l.length|0];
// 40% pede um que está no petshop, 25% só a raça de um deles, 35% qualquer um da espécie
function wantFor(sp){
  const here = beds.map(b => b.animal?.a).filter(a => a?.sp===sp), comuns = ALL.filter(a => a.sp===sp && rarOf(a)<4), any = comuns.length ? comuns : here, r = Math.random();   // ave: só pedem as que você tem
  if (here.length && r<.4) return pickOne(here);
  if (here.length && r<.65){ const br = pickOne(here).breed; return pickOne(any.filter(a => a.breed===br)); }
  return pickOne(any);
}
const traits = (w,a) => a.sp!==w.sp ? 0 : 25 + (a.breed===w.breed ? 25 : 0) + (a.mut===w.mut ? 20 : 0);
// cuidado: cada barra verde soma 7,5; vermelhas tiram 10, 30, 60 ou 100 (acumulam)
function interest(w,n){
  const v = ['fome','sede','saude','feliz'].map(k => n.st[k]);
  const green = v.filter(x => x>=CONFIG.green).length, red = v.filter(x => x<CONFIG.red).length;
  return Math.round(limit(traits(w,n.a) + 7.5*green - 5*red*(red+1)));
}
const startInterest = w => Math.max(0, ...beds.map(b => b.animal ? traits(w,b.animal.a) : 0));
function meterWant(v){ $('wantFill').style.width = v+'%'; $('wantPct').textContent = Math.round(v)+'%'; $('wantFill').style.background = v>50 ? '#7fd0a8' : '#f2a35e'; }
function visitPet(p, list, k, best){
  if (guest!==p) return;
  if (k>=list.length) return verdict(p, list, best);
  const i = list[k], n = beds[i]?.animal, bed = BED_POS[i];
  if (n) setView(bedView(i));
  if (!n) return visitPet(p, list, k+1, best);
  const to = V(bed.x+.8, 0, bed.z+(bed.z>0 ? -.65 : .65)), from = startInterest(p.want);
  meterWant(from);
  walk(p, to, () => {
    const yaw = n.root.rotation.y, mood = n.mood, good = n.st.feliz>=50, score = interest(p.want, n);
    p.root.rotation.y = Math.atan2(bed.x-to.x, bed.z-to.z); turnTo(n, Math.atan2(to.x-bed.x, to.z-bed.z), () => {});
    n.mood = good ? 'happy' : 'quiet'; good ? SFX.happy(n.a) : SFX.cry(n.a);
    const dur = 5+Math.random()*3; let beat = 0;
    tween(dur, q => {
      const e = Math.min(1, q*dur/.6, (1-q)*dur/.6), t = q*dur;
      p.top.rotation.x = .45*e; p.head.rotation.x = .3*e;
      p.arms[1].rotation.x = (-1.15 + Math.sin(t*5)*.2)*e;
      if (good) n.joy = 1;
      if (t>beat){ beat += 1.1; burst(above(n,1.2), good ? '♥' : '😢', good ? '#ff5c85' : '#6fa8e0', good ? 3 : 1); }
      meterWant(from + (score-from)*q);
    }, () => {
      if (from<=50 && score>50) shop.turned++;
      n.mood = mood; n.joy = 0; turnTo(n, yaw, () => {});
      say(p, `${n.name || n.a.breed}: ${score}% de interesse`, 2000);
      tween(2.3, () => {}, () => visitPet(p, list, k+1, !best || score>best.score ? { i, n, score } : best));
    });
  });
}
function verdict(p, list, best){
  for (const b of beds) if (b.animal) b.animal.judged = false;
  p.state = 'leaving'; setView('room');
  if (best && best.score>=50 && beds[best.i].animal===best.n){ meterWant(best.score); say(p, 'É ele! Vou levar! 💕', 2500); return adopt(p, best.i, best.score); }
  say(p, pickOne(list.length>1 ? NO_WAYS : NO_WAY), 3500);
  addPop(-CONFIG.lostPop); toast(`A visita foi embora sem adotar. Popularidade -${CONFIG.lostPop}`, 4000); save(); updateUI();
  tween(2, () => {}, () => walk(p, V(-5.1,0,1.6), guestLeave));
}
function adopt(p, i, score){
  if (p.call) lost.call = null;
  markGone(beds[i].animal, 'home');
  const b = beds[i], n = b.animal, bed = BED_POS[i];
  b.animal = null; leaving = n; n.mood = 'happy'; dropFx(n);
  if (n.prog?.lvl>=5) exp.don5++;
  adopted++; const [, ac0, ax0] = ADOPT_PAY.find(([min]) => score>=min) || [0,0,0];
  const lm = ADOPT_LVL[(n.prog?.lvl||1)-1] * (p.call ? 5 : 1);
  const x20 = n.prog?.tp>0 ? 20 : 1; countAdopt(n.a, score);
  const pay = earnCoins(withBonus(n, ac0 + (n.paid ? 100 : 0))*lm*(1+boOf(n)/100)*x20), gotXp = earnXp(null, (ax0 + (n.paid ? 100 : 0))*lm*(1+bxOf(n)/100)*x20); addPop(n.st.feliz>=70 ? 8 : 3); if (n.need) n.root.remove(n.need); if (n.clock) n.root.remove(n.clock); n.fear = 0; closeStatus(); save(); updateUI();
  save();
  celebrate(n); toast(`💕 ${n.name || n.a.breed} ganhou uma família! +${fmt(pay)} 🪙${gotXp ? ` e +${fmt(gotXp)} XP` : ''}`, 4000);
  path(n, [[apr(bed),true], [V(-.9,0,1.2),false]], () => {
    walk(p, V(-5.2,0,1.9), () => {});
    path(n, [[V(-5.1,0,1.3),false]], () => guestLeave());
  });
}
function liberarVisita(p){
  retirarFala(p);
  scene.remove(p.root);
  liberarGeometrias(p.root);
  liberarSprite(p.icon);
}
function guestLeave(){
  if (guest.call){ lost.call = null; save(); }
  for (const b of beds) if (b.animal) b.animal.judged = false;
  if (leaving) liberarAnimal(leaving);
  if (guest.pet) liberarAnimal(guest.pet);
  liberarVisita(guest); guest = leaving = null; schedule(); updateUI();
}
function guestNo(){
  const p = guest;
  if (p.state==='out'){
    if (p.call){ lost.call = null; save(); }
    retirarFala(p); guest = null; sendAway(p); schedule(); updateUI();
  }
  else if (p.state==='choose' || p.state==='poster'){ p.state = 'leaving'; setView('room'); p.picked.clear(); updateUI(); walk(p, V(-5.1,0,1.6), guestLeave); }
}
function togglePet(i){
  const n = beds[i]?.animal; if (!n) return;
  if (n.play) return toast('Ele está brincando 🧶');
  if (care?.n===n) return toast('Ele está sendo cuidado 🛁'); if (call && bedOf(call.c)===i) return toast('Ele está reservado: a família do Petgram está vindo 💌');
  if (n.a.sp!==guest.sp) return toast(`Essa visita quer um ${BICHO[guest.sp]}`);
  guest.picked.has(i) ? guest.picked.delete(i) : guest.picked.add(i);
  n.joy = 1.5; SFX.happy(n.a); updateUI();
}

//--- níveis e treino
const PER_CARE = [[4,4],[8,8],[15,15],[30,40],[70,80]], ON_END = [[5,5],[10,10],[25,25],[25,25],[25,25]];
const ADOPT_PAY = [[100,400,300],[96,400,0],[86,190,0],[76,150,0],[61,120,0],[50,80,0]];   // [interesse, moedas, XP]
const ADOPT_LVL = [1, 1.3, 1.5, 2, 5, 6, 7, 8, 10, 12];
const XP_ALTO = [1000, 3000, 7000, 15000, 30000];   // XP base total para os níveis 6 a 10   // multiplica o total da adoção pelo nível do bichinho
const rescuePay = k => Math.min(130, 10 + 5*Math.floor(Math.max(0, k-1)/2));
const byLevel = (table, n) => { const [c,x] = table[Math.min(5, n.prog?.lvl||1)-1]; return n.paid ? [c+30, x+50] : [c,x]; };   // paid = achado por cartaz
function award(n, gain, xp){
  const g = n.prog, dobro = g?.tp>0 ? 2 : 1;          // probiótica; bo/bx = bônus permanentes da ração
  const c = earnCoins(withBonus(n, gain)*(1+boOf(n)/100)*dobro), x = earnXp(n, xp*(1+bxOf(n)/100)*dobro);
  burst(above(n,1.4), '★', '#ffd84a', 4); toast(`+${fmt(c)} 🪙  +${fmt(x)} XP`); if (n.prog) levelUp(n); drawHud();
}
function levelUp(n){
  reverTreino=reverMissoes=true;
  const g = n.prog; let lvl = g.fed && g.drank ? Math.min(5, 1+Math.floor(g.total/50)) : 1;
  const alto = lvl===5 && exp.acol ? XP_ALTO.filter(x => g.base>=x).length : 0; lvl += alto;
  if (lvl>g.lvl){ if (g.lvl<5 && lvl>=5){ shop.five++; if (n.paid) exp.paid5++; } g.lvl = lvl; label(n); updateUI(); SFX.ding(); toast(`⬆️ ${n.name || n.a.breed} subiu para o nível ${lvl}!`); }
}
// bichinho achado por cartaz: todos no petshop ganham XP (quem ainda não tem nível guarda em n.gift)
//--- brincar: gato no arranhador; cachorro com o osso ou a bolinha
const boneHome = { p:bone.position.clone(), r:bone.rotation.clone(), s:bone.scale.clone() };
const SPOTS = { pendurar:V(7.6,0,3.7), arranhar:V(7.58,0,3.7), osso:V(1.5,0,2.3), bola:V(2.5,0,2.3) };
const CATSPOT = v => v==='pendurar' || v==='arranhar';
const busySpot = v => beds.some(b => { const x = b.animal?.play?.v; return x && (x===v || (CATSPOT(x) && CATSPOT(v))); });
function startPlay(){
  const n = shown, i = beds.findIndex(b => b.animal===n); if (i<0 || n.play || n.busy || care?.n===n) return;
  if (guest && guest.state!=='out') return toast('Atenda a visita primeiro 🧑');
  if (n.st.feliz>=95) return say(n, 'Ele já está muito feliz 😊');
  const free = ({ gato:['pendurar','arranhar'], cachorro:['osso','bola'], ave:['bola'] })[n.a.sp].filter(v => !busySpot(v));
  if (!free.length) return toast('O brinquedo está ocupado 🧸');
  const v = free[Math.random()*free.length|0], bed = BED_POS[i], p = n.play = { v, i, on:false, from:n.st.feliz };
  n.mood = 'calm'; n.fear = 0; if (n.clock) n.clock.visible = false; setView('room'); openStatus(n);
  path(n, [[apr(bed),true], [V(0,0,.4),false], [SPOTS[v].clone(),false]],
    () => turnTo(n, CATSPOT(v) ? Math.PI/2 : 0, () => {
      food.cnt.plays=c('plays')+1; reverMissoes=true;
      p.on = true; SFX.happy(n.a);
      if (v==='osso'){ n.head.add(bone); bone.position.set(0,-.22,.56); bone.rotation.set(0,0,0); bone.scale.setScalar(1.3); }
      drawStatus();
    }));
}
function stopPlay(n){
  const p = n.play; if (!p?.on) return;
  p.on = false; const bed = BED_POS[p.i];
  if (p.v==='osso'){ inside.add(bone); bone.position.copy(boneHome.p); bone.rotation.copy(boneHome.r); bone.scale.copy(boneHome.s); }
  if (p.v==='bola') toyBall.position.x = 2.5;
  n.rig.rotation.x = 0; n.rig.position.set(0,0,0); n.head.rotation.set(0,0,0);
  liberarSprite(p.bar); p.bar=null;
  if (n.tag) n.tag.position.y = n.labelHeight||n.hatHeight||1.55; n.legs.forEach(l => l.scale.y = 1);
  if (p.from<80 && n.st.feliz-p.from>=8) award(n, 10, 10);
  drawStatus();
  path(n, [[V(0,0,.4),false], [apr(bed),false], [V(bed.x,.2,bed.z),true]], () => turnTo(n, 0, () => {
    n.play = null; n.mood = 'sleep'; save(); drawStatus();
  }));
}
function playBar(n){                     // felicidade subindo em cima dele
  const p = n.play, v = Math.round(n.st.feliz);
  if (!p.bar){
    const t = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width:256, height:64 }));
    p.bar = new THREE.Sprite(new THREE.SpriteMaterial({ map:t, depthTest:false })); p.bar.scale.set(1.6,.4,1); p.bar.position.y = 2.6; n.root.add(p.bar);
  }
  if (p.shown===v) return; p.shown = v;
  const g = p.bar.material.map.image.getContext('2d');
  g.fillStyle = '#fff6ee'; g.fillRect(0,0,256,64); g.fillStyle = '#7fd0a8'; g.fillRect(6,6,244*v/100,52);
  g.fillStyle = '#2b2026'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${v}%`,146,34); drawIcon(g, 'smile', 82, 32, 36, '#2b2026');
  p.bar.material.map.needsUpdate = true;
}
function playPose(n, t){                 // roda depois de animateAnimal
  const v = n.play.v, w = Math.sin(t*9), legs = n.legs;    // 0=frente esq, 2=frente dir
  if (n.wings){                          // ave: bica a bolinha e bate as asas
    const k = Math.sin(t*3.5); toyBall.position.x = 2.5+k*.5; toyBall.rotation.z -= Math.cos(t*3.5)*.1;
    n.head.rotation.x = Math.max(0,w)*.6; n.head.rotation.y = k*.4; n.rig.position.y = Math.abs(Math.sin(t*7))*.14;
    n.wings.forEach(a => a.rotation.z = a.userData.s*Math.abs(Math.sin(t*12))*.8);
  } else if (v==='pendurar'){
    n.rig.rotation.x = -1.45; n.rig.position.set(0, 1.63+Math.sin(t*3)*.03, 0);   // corpo em pé
    if (n.tag) n.tag.position.y = 3; if (n.play.bar) n.play.bar.position.y = 3.5;
    n.head.position.set(0, .66, .5); n.head.rotation.set(1.25, Math.sin(t*2)*.15, 0);  // olha para a bolinha
    legs[0].scale.y = legs[2].scale.y = 1.8;                     // patas da frente agarradas no topo
    legs[0].rotation.x = -1+Math.max(0,w)*.3; legs[2].rotation.x = -1+Math.max(0,-w)*.3;
    legs[1].rotation.x = 1.4+Math.sin(t*5)*.2; legs[3].rotation.x = 1.4-Math.sin(t*5)*.2;   // traseiras soltas
    postBall.position.x = -.3+Math.max(0,w)*.14;
  } else if (v==='arranhar'){
    n.rig.rotation.x = -.35; n.rig.position.set(0,.18,0);
    legs[0].rotation.x = -1.6+w*.45; legs[2].rotation.x = -1.6-w*.45; legs[1].rotation.x = legs[3].rotation.x = .35;
  } else if (v==='osso'){
    n.head.rotation.y = Math.sin(t*14)*.45; n.head.rotation.z = Math.sin(t*14)*.18;
  } else {
    const k = Math.sin(t*3.5);
    toyBall.position.x = 2.5+k*.5; toyBall.rotation.z -= Math.cos(t*3.5)*.1;
    legs[0].rotation.x = k<-.4 ? -1.2 : 0; legs[2].rotation.x = k>.4 ? -1.2 : 0; n.head.rotation.y = k*.35;
  }
}
$('stPlay').onclick = startPlay;
function newProg(o){
  const n = (k, max, min=0) => Math.max(min, Math.min(max, Math.floor(Number(o?.[k])||0)));
  const trained = k => !o?.v10 && n(k,10)===4 ? 5 : n(k,10);   // save antigo: quem estava no Max (4) continua no Max (5)
  return { base:o?.base!=null ? n('base',1e6) : Math.round(n('total',1e6)/mult(econ.x)), lvl:n('lvl',10,1), xp:n('xp',1e6), total:n('total',1e6), fed:n('fed',1), drank:n('drank',1), fome:trained('fome'), sede:trained('sede'), passeio:trained('passeio'), v10:1, saude:n('saude',10), af:o?.af===0?0:1, aw:o?.aw===0?0:1,
    wear:cleanWear(o?.wear),
    r:ITEM[o?.r]?.t==='r' ? o.r : '', b:ITEM[o?.b]?.t==='b' ? o.b : '',           // ração e bebida escolhidas
    bx:n('bx',1e6), bo:n('bo',1e6), th:n('th',60), tf:n('tf',40), ts:n('ts',300), tp:n('tp',60),   // bônus permanentes e efeitos com tempo
    tx:n('tx',120), el:n('el',60), rv:Math.max(0, Number(o?.rv)||0),
    txSrc:Number(o?.txSrc)||0,                                       // quem deu a Pausa do Chá
    gb:Object.fromEntries(Object.entries(o?.gb||{}).filter(([k,v]) => +k>0 && Array.isArray(v)).slice(0,20).map(([k,v]) => [+k, [0,1,2].map(i => Math.max(0, Number(v[i])||0))])),   // bônus de grupo por autor: [ouro%, xp%, fome]                // pausa (chá), elixir e revitalizante
    bonus:n('bonus',1e6) };
}
// nível 1 dura menos (70%); cada nível e cada treino aumentam a resistência
const shineAt = () => `animation-delay:-${(performance.now()%2500)/1000}s`;   // o brilho não reinicia ao redesenhar
const trainCap = lvl => Math.max(5, lvl), trainSlots = lvl => lvl>=6 ? 10 : 5;
function power(n, k){ return (.7+.15*(Math.min(5,n.prog.lvl)-1)) * (1+.25*n.prog[k]); }   // acima do 5 só o treino aumenta
let training = null, trainR = null;
function openTrain(){
  const n = shown; if (!n) return;
  if (!trainR){ trainR = new THREE.WebGLRenderer({ antialias:true, alpha:true }); trainR.setSize(200,200); $('trView').append(trainR.domElement); }
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 20);
  luzPrevia(sc);
  const m = makeAnimal(n.a); setAccessories(m,n.prog?.wear); sc.add(m.root); m.mood = 'calm'; m.root.scale.setScalar(1); m.root.rotation.y = -.45;
  cam.position.set(0,1.6,5.2); cam.lookAt(0,1.05,0);
  if(m.hat||m.outfit) cam.lookAt(0,1.16,0);
  const hand = group(sc, 0,1.8,.5); ball(hand, 0xf5cfae, 0,0,0, .2,.09,.17);
  for (let i=0;i<4;i++) ball(hand, 0xf5cfae, -.12+i*.08,-.02,.15, .04,.05,.09);
  training = { n, m, sc, cam, hand }; $('train').hidden = false; drawTrain();
}
function closeTrain(){ if(training) releaseFitting(training.m); training = null; $('train').hidden = true; }
function petting(t, dt){                 // carinho na aba de treino
  const { m, sc, cam, hand } = training; m.joy = 1; animateAnimal(m, t, dt);
  hand.position.set(Math.sin(t*3)*.28, (m.hat||m.outfit ? Math.max(1.82,m.labelHeight-.04) : 1.82)-Math.abs(Math.sin(t*3))*.07, .5); perf.medirExtra('treino',trainR,sc,cam);
}
function drawTrain(){
  const n = training.n, g = n.prog;
  $('trName').textContent = `${n.name || n.a.breed} · Nv ${g.lvl}`;
  $('trTotal').textContent = g.total; $('trXp').textContent = g.xp; $('trCoins').textContent = `🪙 ${coins}`;
  $('trRows').innerHTML = (g.fed && g.drank ? '' : '<small>Para treinar, dê ração E água a ele no tapete.</small>');
  drawAuto(n);
  const slots = trainSlots(g.lvl), cap = trainCap(g.lvl);
  for (const [k,label] of [['fome','Resistência à fome'],['sede','Resistência à sede'],['passeio','Passeio (humor)'],['saude','Saúde']]){
    const row = document.createElement('div'), b = document.createElement('button'), v = k ? g[k] : 0, cost = 15*(v+1), xpCost = v ? cost : 0;
    const max = v>=slots, travado = !max && v>=cap;
    row.className = 'trRow';
    row.innerHTML = `<div class="trTop"><b>${label}</b><small>${!k ? 'em breve' : max ? 'MAX' : `${v}/${slots}`}</small></div><div class="seg">${Array.from({length:slots}, (_,i) => `<i class="${i<v?'on tr'+v:i>=cap?'lock':''}" style="${shineAt()}"></i>`).join('')}</div>`;
    b.innerHTML = !k ? 'Em breve' : max ? 'Máximo' : travado ? `Libera no nível ${v+1}` : xpCost ? `${xpCost} <i class="xpc">XP</i> + ${cost} 🪙` : `${cost} 🪙`;
    b.disabled = !k || max || travado || !g.fed || !g.drank || g.xp<xpCost || coins<cost;
    b.onclick = () => { g.xp -= xpCost; coins -= cost; g[k]++; reverTreino=true; SFX.ding(); save(); drawTrain(); drawStatus(); drawHud(); };
    row.append(b); $('trRows').append(row);
  }
}
$('stTrain').onclick = openTrain;
$('trClose').onclick = closeTrain;

iniciarSalvamento({
  save, names, found, $, toast, keyOf, cleanLost, showPanel,
  get running(){return running},
  get importing(){return importing},
  set importing(value){importing=value},
  get wake(){return wake}
});
//=== [PERDIDOS] === computador da recepção, cartazes e quem encontra o bichinho
const petOf = key => ALL.findIndex(a => keyOf(a)===key);
const rewardOf = key => RARITY.find(([,l]) => l.includes(ALL[petOf(key)].mut))?.[0] ?? 30;   // recompensa pela raridade
const describe = a => `${ {gato:'Gato',cachorro:'Cachorro',ave:'Ave'}[a.sp] } ${a.breed}, ${a.mut.toLowerCase()}. ${a.txt}`;
const searching = i => lost.searches.some(x => x.key===lost.posters[i]?.key);
function forget(key){                    // o bichinho apareceu: some cartaz, busca e ficha
  lost.ignored = lost.ignored.filter(x => x.key!==key);
  lost.searches = lost.searches.filter(x => x.key!==key);
  lost.posters = lost.posters.map(p => p?.key===key ? null : p);
  if (lost.paper?.key===key){ lost.paper = null; holding = false; paper.visible = false; }
  drawPosters();
}
// cartaz 3D: mesma foto e texto do computador
function posterTex(p){
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 358;
  const g = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const text = (s,y,size,color='#4a3550') => { g.fillStyle = color; g.font = `bold ${size}px Fredoka, sans-serif`; g.textAlign = 'center'; g.fillText(s,128,y,232); };
  const draw = img => {
    g.fillStyle = '#fffdf6'; g.fillRect(0,0,256,358); g.strokeStyle = '#c0392b'; g.lineWidth = 8; g.strokeRect(4,4,248,350);
    text('PERDIDO', 48, 44, '#c0392b'); if (img) g.drawImage(img, 38,52,180,180);
    text(p.name, 260, 36); text(`${ALL[petOf(p.key)].breed}`, 290, 24); text(`Recompensa: ${rewardOf(p.key)} moedas`, 332, 24, '#c0392b');
    t.needsUpdate = true;
  };
  draw();
  const img=new Image();
  img.onload=()=>draw(img);
  const cancelar=fotos.solicitar(thumb(petOf(p.key)),url=>{img.src=url;});
  t.addEventListener('dispose',()=>{cancelar?.(); img.onload=null;});
  return t;
}
function drawPosters(){
  slots.forEach((q,i) => {
    const p = lost.posters[i], k = p?.key||'';
    q.art.visible = !!p;
    if (q.art.userData.key===k) return;
    q.art.userData.key = k; q.art.material.map?.dispose(); q.art.material.map = p ? posterTex(p) : null; q.art.material.needsUpdate = true;
  });
}
function showPaper(){
  paper.visible = !!lost.paper && !holding; if (!paper.visible) return;
  paperMesh.material.map?.dispose(); paperMesh.material.map = posterTex(lost.paper); paperMesh.material.color.set(0xffffff); paperMesh.material.needsUpdate = true;
}

//--- o computador
const APPS = [['trash','Lixeira','trash'], ['shop','Petshop','paw'], ['gram','Petgram','camera']];
let pc = null, printing = null;          // pc = { tab, pet, poster } enquanto está aberto
function openPC(){
  if (printing) return;
  perf.marco('Abrir computador');
  select(null); closeStatus(); setView('screen'); screenMat.color.set(0xd5e6fa); SFX.ding();
  document.body.classList.add('pc');
  pc = { app:false, tab:'stats', key:null, poster:false };
  const abertura=pc;
  setTimeout(() => { if (pc!==abertura) return; $('pc').hidden = false; drawPC(); perf.marco('Computador pronto'); }, 750);   // espera o zoom
}
function closePC(to='desk'){
  perf.marco('Fechar computador');
  $('gPost').hidden = true;
  clearTimeout(printing); printing = null; pc = null; $('pc').hidden = true; document.body.classList.remove('pc');
  screenMat.color.set(0x2b3560); setView(to);
}
function atualizarMelhorias(){
  for(const card of $('winBody').querySelectorAll('[data-melhoria]')){
    const k=card.dataset.melhoria, l=econ[k], custo=upCost(l), max=l>=100;
    const saldo=k==='c'?coins:econ.pxp, unidade=k==='c'?'🪙':'XP de Petshop';
    card.querySelector('b').textContent='Nível '+l;
    card.querySelector('span').textContent='Multiplicador x'+mult(l).toFixed(2)+(max?'':' → x'+mult(l+1).toFixed(2));
    card.querySelector('small').textContent='Você tem '+fmt(saldo)+' '+unidade;
    const botao=card.querySelector('[data-up]');
    botao.disabled=max||saldo<custo;
    botao.textContent=max?'Máximo':'Aprimorar ('+fmt(custo)+' '+unidade+')';
  }
}
function atualizarSaldoPC(){
  const texto='Nível '+shop.l+'   ·   🪙 '+fmt(coins)+'   ·   ✨ '+fmt(econ.pxp)+' XP';
  if($('winBalance').textContent===texto) return;
  $('winBalance').textContent=texto;
  if(pc.tab==='up') atualizarMelhorias();
  if(pc.tab==='stats' && $('winBody').dataset.view==='stats'){
    const saldo=$('winBody').querySelector('#stats > div:last-child b');
    if(saldo) saldo.textContent=coins;
  }
  for(const b of $('winBody').querySelectorAll('[data-pack]')) b.disabled=coins<ITEM[b.dataset.pack].pac[1];
}
function drawPC(){
  if (!pc) return;
  const inicio=perf.medindo ? performance.now() : 0;
  try{ montarPC(); }
  finally{
    if(perf.medindo) perf.marco('Janela do computador',{aba:pc.gram?'gram':pc.app?pc.tab:'desktop',montagemMs:+(performance.now()-inicio).toFixed(2)});
  }
}
function montarPC(){
  if (!$('icons').childElementCount) $('icons').innerHTML = APPS.map(([id,name,icon]) => `<button data-app="${id}" ><svg viewBox="-4 -4 32 32" aria-hidden="true"><path d="${ICON_D[icon]}"/></svg>${name}</button>`).join('');
  for (const icon of $('icons').children) icon.classList.remove('sel');
  $('gram').hidden = !pc.gram; if (pc.gram) drawGram(); else $('gPost').hidden = true;
  $('win').hidden = !pc.app; if (!pc.app) return;
  $('tabStats').className = pc.tab==='stats' ? 'on' : ''; $('tabLost').className = pc.tab==='lost' ? 'on' : ''; $('tabUp').className = pc.tab==='up' ? 'on' : '';
  $('tabExp').className = pc.tab==='exp' ? 'on' : '';
  $('tabStock').hidden = !exp.acol; $('tabStock').className = pc.tab==='stock' ? 'on' : '';
  atualizarSaldoPC();
  const body = $('winBody'); body.dataset.view=pc.tab; if (pc.tab==='exp' && !exp.lock && $('lock')) return;
  const view_ = `${pc.tab}/${pc.sub}/${pc.wearKind||''}`, top = pc.shownView===view_ ? body.scrollTop : 0; pc.shownView = view_;   // comprar não volta ao topo
  const atual=pc, revisao=pc.revisao=(pc.revisao||0)+1;
  requestAnimationFrame(()=>{ if(pc===atual && pc.revisao===revisao) body.scrollTop=top; });
  body.innerHTML = '';
  if (pc.tab==='stats'){
    const card = (t,v) => `<div><span>${t}</span><b>${v}</b></div>`;
    body.innerHTML = `<div id="stats">${card('⭐ Popularidade', Math.round(pop)+'%')}${card('🏠 Bichinhos acolhidos', rescued)}${card('💕 Bichinhos doados', adopted)}${card('🐾 No petshop agora', `${taken()}/${vagas()}`)}${card('📋 Perdidos reencontrados', lost.found)}${card('🪙 Moedas', coins)}</div>`;
  } else if (pc.tab==='stock'){
    body.innerHTML = `<div id="stats"><div class="cards">${baseCard('r')}${baseCard('b')}${food.own.map(id => stockCard(ITEM[id])).join('')}</div></div>`; bindPacks(body);
  } else if (pc.tab==='exp'){
    drawExp(body);
  } else if (pc.tab==='up'){
    const card=k=>'<div data-melhoria="'+k+'">'+(k==='c'?'🪙 Moedas':'✨ XP')+'<b></b><span></span><br><small></small><br><button data-up="'+k+'"></button></div>';
    body.innerHTML = '<div id="stats">'+card('c')+card('x')+shopCard()+'</div>';
    atualizarMelhorias();
    bindCards(body);
    for (const b of body.querySelectorAll('[data-up]')) b.onclick = e => { e.stopPropagation(); buyUp(b.dataset.up); };
  } else if (!pc.key){
    if (!lost.ignored.length){ body.innerHTML = '<div class="blank"><strong>Nenhum bichinho ignorado 💕</strong>Quando um bichinho precisar de um cartaz, ele aparecerá aqui.</div>'; return; }
    body.innerHTML = `<div id="lostGrid">${lost.ignored.map(x => `<button data-pet="${esc(x.key)}"><img is="foto-rainy" data-mini="${thumb(petOf(x.key))}" alt=""><b>${esc(x.name)}</b>${ALL[petOf(x.key)].breed}</button>`).join('')}</div>`;
  } else {
    const x = lost.ignored.find(x => x.key===pc.key), a = ALL[petOf(pc.key)];
    if (!x){ pc.key = null; return drawPC(); }
    const hung = lost.posters.some(p => p?.key===x.key), waiting = lost.paper?.key===x.key;
    body.innerHTML = pc.poster
      ? `<div id="poster"><h3>BICHINHO PERDIDO</h3><img is="foto-rainy" data-mini="${thumb(petOf(x.key))}" alt=""><h2>${esc(x.name)}</h2><p>${describe(a)}</p><p><b>Local:</b> Redondezas do petshop</p><p><b>Recompensa: ${rewardOf(x.key)} moedas</b></p></div><div id="winActions"></div>`
      : `<div id="stats"><div><img is="foto-rainy" data-mini="${thumb(petOf(x.key))}" alt="" width="160"><b>${esc(x.name)}</b>${a.breed} · ${a.mut}</div></div><div id="winActions"></div>`;
    const add = (label, id, off) => { const b = document.createElement('button'); b.textContent = label; b.id = id; b.disabled = !!off; if (id==='pcBack') b.className = 'alt'; $('winActions').append(b); };
    add('Voltar', 'pcBack', printing);
    if (hung) add('O cartaz já está na parede ✔', 'pcNone', true);
    else if (waiting) add('O cartaz está na impressora', 'pcNone', true);
    else if (lost.paper) add('Pegue o outro cartaz na impressora primeiro', 'pcNone', true);
    else if (lost.posters.every(Boolean)) add('Os 3 espaços de cartaz estão ocupados', 'pcNone', true);
    else if (!pc.poster) add('Imprimir cartaz de bichinho perdido', 'pcPoster');
    else if (printing){ add('Imprimindo…', 'pcNone', true); $('winActions').insertAdjacentHTML('afterend', '<div id="printBar"><i></i></div>'); }
    else add('Imprimir', 'pcPrint');
  }
}
function printPoster(){
  const x = lost.ignored.find(x => x.key===pc.key); if (!x || printing) return;
  SFX.printer();
  printing = setTimeout(() => {
    lost.paper = { key:x.key, name:x.name }; save(); closePC('printer'); showPaper(); SFX.ding();
    paper.position.set(.55,1.45,-3.4); moveTo(paper, V(.55,1.68,-3.15), .6);   // a folha sai
  }, CONFIG.printTime*1000);
  drawPC();
}
$('icons').onclick = e => {                    // um clique marca, dois abrem
  const b = e.target.closest('button'); if (!b) return;
  for (const o of $('icons').children) o.classList.toggle('sel', o===b);
};
$('icons').ondblclick = e => {
  const id = e.target.closest('button')?.dataset.app; if (!id) return;
  if (id==='gram'){ pc.gram = true; pc.app = false; pc.chat = null; drawPC(); }
  else if (id==='shop'){ pc.gram = false; pc.app = true; pc.tab = 'stats'; pc.key = null; drawPC(); }
  else if (id!=='trash') toast('Vai chegar em uma próxima atualização 🔒');
};
$('winBody').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.pet){ pc.key = b.dataset.pet; pc.poster = false; }
  else if (b.id==='pcBack'){ if (pc.poster) pc.poster = false; else pc.key = null; }
  else if (b.id==='pcPoster') pc.poster = true;
  else if (b.id==='pcPrint') return printPoster();
  drawPC();
};
$('tabStats').onclick = () => { if (printing) return; pc.tab = 'stats'; pc.key = null; drawPC(); };
$('tabExp').onclick = () => { if (printing) return; if (shop.l<2) return toast('Desbloqueia no nível 2 de petshop'); pc.tab = 'exp'; pc.key = null; drawPC(); };
$('tabStock').onclick = () => { if (printing) return; pc.tab = 'stock'; pc.key = null; drawPC(); };
$('tabUp').onclick = () => { if (printing) return; pc.tab = 'up'; pc.key = null; drawPC(); };
$('tabLost').onclick = () => { if (printing) return; pc.tab = 'lost'; pc.key = null; drawPC(); };
$('winClose').onclick = () => { if (printing) return; pc.app = false; drawPC(); };
$('pcExit').onclick = () => closePC();

//--- colar o cartaz
function takePaper(){ if (!lost.paper) return; holding = true; paper.visible = false; setView('place'); toast('Clique em um dos espaços na parede 📋'); }
function hang(i){
  if (!lost.paper) return;
  if (lost.posters[i]) return toast('Esse espaço já tem um cartaz');
  lost.posters[i] = lost.paper; lost.paper = null; holding = false; drawPosters(); save(); SFX.ding();
  toast('Cartaz colado! Mostre para quem vier visitar 🐾', 4000); updateUI();
}

//--- mostrar o cartaz a uma visita
$('posterBtn').onclick = () => { if (guest?.state!=='choose') return; guest.state = 'poster'; guest.picked.clear(); setView('place'); };
function showPoster(i){
  const p = guest, x = lost.posters[i]; if (!x) return;
  if (searching(i)) return toast('Já tem alguém procurando por ele 🔎');
  p.state = 'reading';
  walk(p, V(-4.9,0,SLOT_Z[i]), () => {
    p.root.rotation.y = -Math.PI/2; say(p, `Hmm… ${x.name}…`, 2500);
    tween(3, () => {}, () => {
      say(p, 'Muito obrigado! Irei procurar por ele', 2600);
      lost.searches.push({ key:x.key, name:x.name, look:p.look, waits:0 }); save();
      tween(2.8, () => {}, () => { p.state = 'leaving'; setView('room'); walk(p, V(-5.1,0,1.6), guestLeave); });
    });
  });
  updateUI();
}

//--- Petgram
let call = null;                                   // { c, t } = cliente a caminho
{ const c = lost.call && lost.gram.find(x => x.key===lost.call.key && x.name===lost.call.name);
  if (c) call = { c, t:10 }; else lost.call = null; }          // retoma o chamado ao reabrir o jogo
const callBusy = () => { const n = call && beds[bedOf(call.c)]?.animal; return !!n && (!!n.play || care?.n===n); };
const bedOf = c => beds.findIndex(b => b.animal && b.animal.name===c.name && keyOf(b.animal.a)===c.key);
const sameAs = (n,c) => !!n && n.name===c.name && keyOf(n.a)===c.key;
function markGone(n, why){ if (n.paid) for (const c of lost.gram) if (sameAs(n,c)) c.gone = why; }
function contactState(c){         // 'bed' | 'shop' (tapete ou fila) | 'home' | 'fled' | 'out'
  if (bedOf(c)>=0) return 'bed';
  if ([care?.n, arriving, ...queue].some(n => sameAs(n,c))) return 'shop';
  return c.gone || 'out';         // 'out': saiu antes de o jogo guardar o motivo
}
const CONTACT = { bed:['🟢 Pode chamar',''], shop:['Fora das almofadas','Esse bichinho não está numa almofada agora.'],
  home:['Já foi para casa 💕','Ele já está em casa, com a família 💕'], fled:['Fugiu 😿','Ele fugiu do petshop.'], out:['Não está mais no petshop','Ele não está mais no petshop.'] };
const avatar = i => `<img class="av" is="foto-rainy" data-mini="${thumb(i)}" alt="">`;
function drawList(){
  const list = $('gList'), y = list.childElementCount && lost.gram.length ? list.scrollTop : 0;
  list.innerHTML = !lost.gram.length ? '<small>Sem conversas ainda. Quem achar um bichinho pelo cartaz deixa o Petgram aqui.</small>'
    : lost.usedMsg ? '' : '<small><i class="tip">!<span style="left:0;right:auto;top:30px;bottom:auto">Clique num contato para mandar mensagem</span></i></small>';
  for (const c of [...lost.gram].reverse()){
    const b = document.createElement('button'); b.className = pc.chat===c ? 'sel' : '';
    const here = guest?.call===c;
    const st = here ? (guest.state==='out' ? '🚪 Na porta' : '🏠 No petshop') : call?.c===c ? '🚶 A caminho' : CONTACT[contactState(c)][0];
    b.innerHTML = `${avatar(petOf(c.key))}<span><b>Quem achou ${esc(c.name)}</b><br><small>${st}</small></span>`;
    b.onclick = e => { e.stopPropagation(); pc.chat = c; drawChat(); }; list.append(b);
  }
  if(y) list.scrollTop = y;
}
function drawGram(){
  if (!$('gFeed').childElementCount){
    $('gFeed').innerHTML = `<div id="gStories">${['Mel','Thor','Luna','Bob','Nina'].map(n => `<div>${avatar(Math.random()*ALL.length|0)}${n}</div>`).join('')}</div>`;
    morePosts();
    $('gPrev').dataset.mini = thumb(Math.random()*ALL.length|0);
  }
  drawChat(); drawAd();
}
function drawChat(){
  drawList();
  const c = pc?.chat, el = $('gChat'); el.hidden = !c; if (!c) return;
  const here = guest?.call===c, waiting = call?.c===c || here, home = bedOf(c)>=0;
  el.innerHTML = `<header>${avatar(petOf(c.key))}<b>Quem achou ${esc(c.name)}</b><button id="gX" class="alt" aria-label="Fechar conversa">✕</button></header><div id="gMsgs">`
    + (c.sent ? '<p class="me">Seu pet está pronto! pode vir buscar</p>' : '')
    + (c.sent && (!waiting || here || call.t<8.8) ? '<p>Estou indo, obg!</p>' : '')
    + (!waiting && !home ? `<small>${CONTACT[contactState(c)][1]}</small>` : '') + '</div>'
    + (!waiting && home ? '<button id="gSend">Enviar “Seu pet está pronto!”</button>' : '');
  $('gX').onclick = () => { pc.chat = null; drawChat(); };
  if ($('gSend')) $('gSend').onclick = e => {
    e.stopPropagation();
    if (call) return toast('Já tem um cliente a caminho');
    call = { c, t:10 }; lost.call = { key:c.key, name:c.name }; c.sent = true; lost.usedMsg = true; save(); SFX.ding(); drawChat();
  };
}
function drawAd(){
  const t = Math.ceil(lost.boost);
  $('gAdTime').textContent = t ? `Você tem um anúncio rodando por ${t}s` : '';
  $('tipAd').hidden = lost.usedAd;
  $('gPub').disabled = t>0 || coins<200 || !beds.some(b => b.animal);
}
function morePosts(){
  const one = a => a[Math.random()*a.length|0];
  for (let k=0; k<4; k++){
    const i = Math.random()*ALL.length|0, user = one(['ana.patas','leo_miau','bia.auau','caio.pets','duda_focinhos','nina.gatos']), d = document.createElement('article'); d.className = 'post';
    const cap = one(['Olha essa carinha!','Dia de preguiça 😴','Meu xodó chegou em casa 💕','Quem resiste?','Passeio na chuva 🌧️','Banho tomado, cheirinho bom 🫧','Adotar foi a melhor escolha']);
    d.innerHTML = `<header>${avatar(i)}<b>${user}</b><small>há ${1+(Math.random()*22|0)} h</small></header>
      <div class="foto" style="background:${one(['#d5e6fa','#fde6ec','#e6dcf5','#dcf1e4','#fdeccb'])}"><img is="foto-rainy" data-mini="${thumb(i)}" alt="${ALL[i].breed}"></div>
      <footer><button class="like">🤍 <b>${5+(Math.random()*900|0)}</b></button><br><b>${user}</b> ${cap}</footer>`;
    $('gFeed').append(d);
  }
}
$('gFeed').onclick = e => {
  const b = e.target.closest('.like'); if (!b) return;
  const on = b.classList.toggle('on'), n = b.querySelector('b');
  b.firstChild.textContent = on ? '❤️ ' : '🤍 '; n.textContent = +n.textContent + (on ? 1 : -1);
};
$('gFeed').onscroll = e => { const f = e.target; if (f.scrollTop+f.clientHeight > f.scrollHeight-300) morePosts(); };
$('gClose').onclick = () => { pc.gram = false; drawPC(); };
$('gPlus').onclick = () => { $('gPost').hidden = !$('gPost').hidden; drawAd(); };
$('gCancel').onclick = () => { $('gPost').hidden = true; };
$('gPub').onclick = () => {
  if (lost.boost>0 || coins<200) return;
  coins -= 200; lost.boost = 60; lost.usedAd = true; $('gPost').hidden = true; save(); drawHud(); drawAd(); SFX.ding(); toast('Anúncio publicado! 📣');
};
function callKnock(){
  const c = call.c, i = bedOf(c);
  if (i<0){ call = null; lost.call = null; save(); drawChat(); return toast(`${c.name} não está mais no petshop`); }
  const n = beds[i].animal; if (n.play || care?.n===n) return;   // espera o bichinho ficar livre
  guest = makePerson(n.a.sp, c.look); guest.call = c; call = null;
  guest.root.position.set(-40,0,.4); guest.root.children.at(-1).visible = false; guest.sayY = 2.6;
  arrive();
}
let chatState = '';
function petgramTick(dt){
  const sec = Math.ceil(lost.boost);
  if (lost.boost>0){ lost.boost = Math.max(0, lost.boost-dt); if (!lost.boost) save(); }
  if (call){ call.t -= dt; if (call.t<=0 && !visitor && !guest && !shutUntil && !leavers.size) callKnock(); }
  if (!pc?.gram) return;
  if (sec!==Math.ceil(lost.boost)) drawAd();                  // só o contador, a cada segundo
  const now = [!!call, !!call && call.t<8.8, guest?.call?.key, guest?.call && guest.state, ...lost.gram.map(contactState)].join();
  if (now!==chatState){ chatState = now; drawChat(); drawAd(); }
}

//--- alguém volta com o bichinho
function finderTurn(){
  if (!lost.searches.length) return false;
  const f = lost.searches[Math.random()*lost.searches.length|0];
  if (Math.random() >= CONFIG.foundChance + .15*f.waits){ f.waits++; return false; }   // cada batida sem ele aumenta a chance
  finderKnock(f); return true;
}
function finderKnock(f=lost.searches[0]){
  if (visitor || guest || !f) return;
  const a = ALL[petOf(f.key)];
  guest = makePerson(a.sp, f.look); guest.find = f; guest.root.position.set(-40.5,0,.4);
  guest.root.children.at(-1).visible = false; guest.sayY = 2.6;        // sem plaquinha de adoção; balão sobre a cabeça
  guest.pet = makeAnimal(a); guest.pet.root.position.set(-39.3,0,.6);
  arrive();
}
function reward(){
  const p = guest, f = p.find, cost = rewardOf(f.key), n = p.pet;
  if (p.state!=='out' || travel || coins<cost || taken()>=vagas()) return;
  coins -= cost; rescued++; lost.found++;
  p.state = 'talk'; p.pet = null; arriving = n; n.paid = true; n.name = f.name; label(n);
  lost.gram = [...lost.gram.filter(x => x.key!==f.key || x.name!==f.name), { key:f.key, name:f.name, look:f.look, date:Date.now() }];
  countPet(n.a); discover(n.a); forget(f.key); const c = earnCoins(withBonus(n, 150)), x = earnXp(n, 100); save(); drawHud(); toast(`🌟 Reencontro! +${fmt(c)} 🪙  +${fmt(x)} XP`, 4000);
  p.root.position.set(-5.1,0,1.6); n.root.position.set(-5.5,0,1.6); n.root.rotation.y = Math.PI/2;
  updateUI();
  goView('room', () => {
    path(n, [[V(-2.6,0,1.9),false]], () => turnTo(n, 0, () => {}));
    walk(p, V(-3.8,0,1.2), () => {
      p.root.rotation.y = 0; say(p, 'Pode me contatar assim que ele estiver pronto para adoção!', 3400);
      tween(3.8, () => {}, () => {
        const enter = () => { if (arriving!==n) return; arriving = null; admit(n, true); save(); };
        if (n.walking) return tween(1, () => {}, enter);
        enter();
        tween(1.6, () => {}, () => { p.state = 'leaving'; setView('room'); walk(p, V(-5.1,0,1.6), () => { guestLeave(); toast('Você conseguiu um Petgram novo! 📸', 5000); }); });
      });
    });
  });
}
drawPosters(); showPaper();

//=== [ENTRADA] ===
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
let drag = null;
function aim(e){ mouse.set(e.clientX/innerWidth*2-1, -e.clientY/innerHeight*2+1); ray.setFromCamera(mouse, camera); }
// Só superfícies com um alvo interativo podem vencer o teste de clique.
// Recolher a cada consulta acompanha animais, ferramentas e painéis móveis.
const alvos=[], impactos=[];
function coletarAlvos(obj, ativo=false){
  if (!obj.visible) return;
  const interativo=ativo || !!obj.userData.id;
  if (interativo && !obj.isGroup) alvos.push(obj);
  for (const filho of obj.children) coletarAlvos(filho, interativo);
}
function pick(){
  const roots = [view==='out'?outside:inside];
  if (care && care.bath==null) roots.push(care.n.root);   // no banho a área do bichinho não pode tampar a pia
  if (visitor && view==='out') roots.push(visitor.root);
  if (guest?.pet && view==='out') roots.push(guest.pet.root);
  alvos.length=impactos.length=0;
  for (const root of roots) coletarAlvos(root);
  ray.intersectObjects(alvos, false, impactos);
  for (const hit of impactos){
    let o = hit.object, hidden = false;
    for (let p = o; p; p = p.parent) if (!p.visible) hidden = true;
    if (hidden) continue;                     // ex.: folha da impressora antes de imprimir
    while (o && !o.userData.id) o = o.parent;
    if (o){ alvos.length=impactos.length=0; return o; }
  }
  alvos.length=impactos.length=0;
  return null;
}
function endDrag(){
  if (!drag) return;
  const g = drag.g; drag = null; $('bar').hidden = true;
  moveTo(g, g.userData.home, .35, .5);
}
addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('pointerdown', e => {
  if (!running || paused || busy || drag || travel) return;
  const touch = e.pointerType!=='mouse';
  if (!touch && e.button!==0) return;          // só o botão esquerdo seleciona
  aim(e);
  const o = pick(), id = o?.userData.id;

  if (holding){                               // com o cartaz na mão só vale a parede
    if (view==='out'){ if (id==='outDoor') goView('room'); return; }
    if (view!=='place') return setView('place');
    if (id==='slot') return hang(o.userData.i);
    return toast('Você tem que escolher onde colar o cartaz para ajudar o bichinho perdido!', 3500);
  }
  // banho: a tela da pia é só mais um lugar; dá para sair e voltar quando quiser
  const bathing = care?.bath!=null && !care.going;
  const atSink = ['bath','sink','faucet','bitem'].includes(id) || (bathing && ray.intersectObject(care.n.root, true).length>0);
  if (view==='wash'){ if (bathing && care.ready && atSink) return washDown(o, e); return setView('room'); }
  if (bathing && care.ready && atSink && view!=='out' && !(guest && guest.state!=='out')){ closeStatus(); return setView('wash'); }
  if (view==='bath'){
    if (id==='sink' || id==='faucet') toast('Ela limpa, seca, alimenta e hidrata os bixinhos (Incrível!)', 4000);
    else if (id!=='bath' && id!=='bitem') setView('room');
    return;
  }
  if (view==='room' && ['bath','sink','faucet','bitem'].includes(id)){ closeStatus(); return setView('bath'); }
  if (sel){                                   // caixa/garrafa aberta: só vale o pote certo
    if (id === (sel==='racao'?'foodBowl':'waterBowl')) pour(sel); else select(null);
    return;
  }
  // bichinho dormindo também conta como clique na almofada dele
  const petBed = beds.findIndex(b => b.animal && ray.intersectObject(b.animal.root, true).length);
  if (view!=='out' && petBed>=0 && beds[petBed].animal.play) return openStatus(beds[petBed].animal);
  if ((view==='beds' || view==='pad') && id!=='bed' && petBed<0) return setView('room');
  if (view==='out'){
    if (id==='sign') tapSign();
    else if (id==='outDoor') goView('room');
    else if (id==='animal' && (visitor || guest?.pet)) SFX.cry((visitor || guest.pet).a);
    return;
  }
  if (guest && guest.state!=='out'){          // visita dentro: só escolher bichinhos
    if (guest.state==='poster'){ if (id==='slot') showPoster(o.userData.i); return; }
    if (guest.state!=='choose') return;
    let i = petBed;
    if (i<0 && id==='bed') i = o.userData.i;
    if (i>=0) togglePet(i);
    return;
  }
  // no zoom da bacia, clicar fora dela volta a mostrar o petshop inteiro
  if (view==='care' && !['basin','foodBowl','waterBowl','tool','animal','table'].includes(id) && !(id==='bed' && step()==='fim')){
    goView('room');
    return;
  }
  // impressora sem nada impresso: só um recadinho
  if (id==='printer' && !lost.paper && (view==='room' || view==='desk')) return toast('Ela também ajuda os bichinhos! (do jeitinho dela)');
  if (view==='board'){
    const x = id==='slot' ? lost.posters[o.userData.i] : null;
    if (x) return toast(`Procura-se ${x.name} · ${rewardOf(x.key)} 🪙`);
    if (id==='slot' || id==='board'){ if (!lost.posters.some(Boolean)) toast('Não tem nenhum aviso aqui ainda!'); return; }
    return setView('room');
  }
  if (view==='room' && (id==='board' || id==='slot')){
    closeStatus(); setView('board');
    if (!lost.posters.some(Boolean)) toast('Não tem nenhum aviso aqui ainda!');
    return;
  }
  // recepção: mesa → monitor / impressora
  if (view==='desk' || view==='printer'){
    if (id==='paper') return takePaper();
    if (view==='desk' && id==='monitor') return openPC();
    if (id==='printer' && lost.paper) return setView('printer');
    if (!['desk','monitor','printer'].includes(id)) setView('room');
    return;
  }
  if (view==='room' && ['desk','monitor','printer','paper'].includes(id)){ closeStatus(); return setView(lost.paper && id!=='desk' && id!=='monitor' ? 'printer' : 'desk'); }
  if (id==='tool'){
    const t = o.userData.tool;
    if (view!=='care') return setView('care');
    if (!canUse(t)) return;
    if (t==='racao' || t==='agua') return select(t);
    drag = { g:o, id:t, last:null };
    renderer.domElement.setPointerCapture(e.pointerId);
    return;
  }
  if (id==='door') return goView('out');
  if (id==='bed' || (petBed>=0 && beds[petBed].animal!==care?.n)){
    const b = beds[id==='bed' ? o.userData.i : petBed];
    if (step()==='fim' && care.ready) return toBed(o.userData.i);
    setView(bedView(beds.indexOf(b)));
    if (b.animal){ b.animal.joy = 1.5; SFX.purr(b.animal.a); openStatus(b.animal); }
    return;
  }
  if (id==='animal' && care){ if (care.n.wet) SFX.cry(care.n.a); else { if (care.visit!=null && !(care.n.joy>0)) heal(care.n, { feliz:8 }); celebrate(care.n); } setView('care'); if (care.visit!=null) openStatus(care.n); return; }
  if (id==='foodBowl' || id==='waterBowl'){
    if (care && care.bath==null && view==='care') return toast(!care.dry ? 'O bichinho está molhado!' : (id==='foodBowl'?foodBowl:waterBowl).level>=CONFIG.pours ? 'O pote está cheio' : `Primeiro clique na ${id==='foodBowl'?'caixa de ração':'garrafa de água'}.`);
    return setView('care');
  }
  if (id==='basin' || id==='table') return setView('care');
  if (care?.visit==null) closeStatus();                 // clique no vazio fecha os balões
});
// Agrupa só o hover. Clique, banho e arraste continuam imediatos.
let hoverPendente=null;
function atualizarCursor(){
  const e=hoverPendente;
  hoverPendente=null;
  if (!e || drag) return;
  aim(e);
  const cursor=running && pick() ? 'pointer' : 'default';
  if(renderer.domElement.style.cursor!==cursor) renderer.domElement.style.cursor=cursor;
}
renderer.domElement.addEventListener('pointerleave',()=>{ hoverPendente=null; });
renderer.domElement.addEventListener('pointerdown',()=>{ hoverPendente=null; },true);
renderer.domElement.addEventListener('pointermove', e => {
  if (!drag) { hoverPendente=e; return; }
  aim(e);
  // o utensílio segue o cursor num plano de frente para a câmera, na altura do animal
  const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()), V(BASIN.x, 1, BASIN.z+.7));
  const p = ray.ray.intersectPlane(plane, V());
  if (p) drag.g.position.copy(table.worldToLocal(p));
  const over = ray.intersectObject(care.n.root, true).length > 0;
  const now = performance.now();
  if (over && drag.last) rub(drag.id, Math.min(.1, (now-drag.last)/1000));
  if (drag) drag.last = over ? now : null;
});
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
$('yes').onclick = () => guest ? guestYes() : accept();
$('no').onclick = () => guest ? guestNo() : ignore();
$('back').onclick = () => {
  if (busy || travel) return;
  if (guest?.state==='poster') guest.state = 'choose';
  select(null); goView('room');
};
const wake = () => { if (!ac) initAudio(); else ac.resume(); };
addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);   // o navegador só libera som após um clique
$('menuBtn').onclick = () => $('menu').hidden || $('menu').classList.contains('closing') ? openMenu() : closeMenu();
$('openCat').onclick = () => { wake(); showPanel('mCat'); };
$('openSound').onclick = () => { wake(); showPanel('mSound'); };
document.querySelectorAll('.toHome').forEach(b => b.onclick = () => showPanel('mHome'));
for (const id of ['vGeral','vChuva','vPets','vFx','mute']){
  const el = $(id), prop = id==='mute' ? 'checked' : 'value';
  el[prop] = vol[id];
  el.oninput = () => { vol[id] = id==='mute' ? el.checked : +el.value; store('som', vol); applyVolume(); };
  if (id==='vPets') el.onchange = () => SFX.happy(ALL[0]);
  if (id==='vFx') el.onchange = () => SFX.ding();
}
addEventListener('keydown', e => { if (e.key==='Escape' && !$('shut').hidden) return cancelShut();
  if (e.key==='Escape' && pc) return closePC();
  if (e.key==='Escape' && training) return closeTrain();
  if (e.key==='Escape' && dressing) return closeWear();
  if (e.key==='Escape' && feeding) return closeFeed();
  if (e.key==='Escape' && $('naming').hidden && running && !travel) paused ? closeMenu() : openMenu(); });

//=== [LOOP] ===
let repintarFundo=true;
function resize(){ repintarFundo=true; renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth/innerHeight; camera.updateProjectionMatrix(); if (!travel){ const g = camGoal(view); camera.position.copy(g.p); camT.copy(g.t); } setView(view); }
addEventListener('resize', resize);
resize();

const restaurarCena=criarVisibilidade(scene,camera,sun,renderer);

const clock = new THREE.Clock();
// Saves antigos não têm esse índice. concluirChegada salva sem a pendência.
if(Number.isInteger(saved.chegada) && beds[saved.chegada]?.animal){
  concluirChegada(beds[saved.chegada]);
}
let ultimoFundo=-1;
const animaisDoQuadro=new Set();
renderer.setAnimationLoop(() => {
  if(perf.medindo) perf.iniciarCiclo();
  const real = Math.min(.1, clock.getDelta()), dt = paused ? 0 : real, t = clock.elapsedTime;
    tutorialFx(clock.elapsedTime);
  shutTick(real);
  if (!paused){
    petgramTick(dt);
    const ad = lost.boost>0 && beds.some(b => b.animal);
    if (!visitor && !guest){ if ((ad || !frozen()) && !(call && call.t<=0 && !callBusy()) && !leavers.size && !shutUntil){ knockIn = Math.min(knockIn, knockRange()[2]) - dt*(ad?10:1); if (knockIn<=0) ad ? adKnock() : knock(); } }
    else { remind -= dt; if (remind<=0 && view!=='out' && atDoor()){ remind = 14; SFX.knock(); } }
  }
  if (!paused && tweens.length) for (const w of [...tweens]){
    w.t += dt; const k = Math.min(1, w.t/w.dur); w.fn(k);
    if (k>=1){ tweens.splice(tweens.indexOf(w),1); w.done && w.done(); }
  }
  if (running && !paused && !training && !dressing) needs(dt);
  if (care?.bath!=null && !paused) washTick(real);
  if (training) petting(t, real);
  if(dressing)tickFitting();
  if(!paused && guest) piscarPessoa(guest,t);
  if (running && !paused) moveQueue();
  // Mantém a ordem e evita animar duas vezes quem está em atendimento.
  animaisDoQuadro.add(visitor).add(guest?.pet);
  for(const m of leavers) if(m.a) animaisDoQuadro.add(m);
  animaisDoQuadro.add(arriving);
  for(const m of queue) animaisDoQuadro.add(m);
  animaisDoQuadro.add(leaving);
  for(const m of runaways) animaisDoQuadro.add(m);
  animaisDoQuadro.add(care?.n);
  for(const b of beds) animaisDoQuadro.add(b.animal);
  for (const n of animaisDoQuadro){
    if (!n) continue;
    animateAnimal(n, t, dt);
    if (n.play?.on) playPose(n, t);
    n.nextSound -= dt;
    if (n.nextSound<=0){
      n.nextSound = n.mood==='sad' ? 4+Math.random()*3 : 9+Math.random()*8;
      if (n.mood==='sleep') burst(above(n,1.1), 'z', '#ffffff', 1, .35);
      else if (n===visitor || n===guest?.pet || leavers.has(n)){ if (view==='out') SFX.cry(n.a); }
      else if (!paused && n.mood!=='quiet'){ if (n.mood==='sad') SFX.cry(n.a); else SFX.happy(n.a); }
    }
  }
  animaisDoQuadro.clear();
  if(particles.length) atualizarParticulas(dt);
  shopFx(t);
  rainStep(real, t);
  doorMark.scale.setScalar(.9+Math.sin(t*8)*.15);
  let movendo=travel;
  if (!travel){
    const g = camGoal(view), k = 1-Math.pow(.004, dt);
    camera.position.lerp(g.p, k); camT.lerp(g.t, k);
    movendo=camera.position.distanceToSquared(g.p)>=.0001 || camT.distanceToSquared(g.t)>=.0001;
    if(perf.medindo && !movendo) perf.fimZoom();
  }
  camera.lookAt(camT);
  camera.updateMatrixWorld();
  drawRadial(real);
  // Mantém simulação, câmera e provador independentes do fundo coberto.
  // O zoom do PC é visível até a abertura do painel.
  const coberto=(paused && $('mHome').hidden)||(pc && !$('pc').hidden)||dressing||training;
  if(!coberto || movendo || repintarFundo || t-ultimoFundo>=1/24){
    repintarFundo=false;
    try {
      if(perf.medindo){
        const cena=training?'treino':dressing?'provador':pc && !$('pc').hidden?'pc':paused?'menu':view;
        perf.desenhar(renderer,scene,camera,cena,beds.filter(b=>b.animal).length,particles.length);
      } else renderer.render(scene,camera);
    } finally { restaurarCena(); }
    ultimoFundo=t;
  }
  const inicioInterface=perf.medindo ? performance.now() : 0;
  atualizarPaineis();
  petTick();
  if(hoverPendente) atualizarCursor();
  if(perf.medindo) perf.registrarInterface(inicioInterface);
});

//--- abertura: carregamento → escuro → tudo surge
// A rua usa uma luz a mais. Preparar só os materiais desse cenário
// durante a abertura evita compilar suas variantes ao abrir a porta.
function prepararRua(){
  if(!renderer.compileAsync || !renderer.extensions.has('KHR_parallel_shader_compile')) return;
  const anterior=lamp.visible;
  try {
    // O Three coleta as luzes na chamada síncrona. A espera pela GPU
    // continua em segundo plano, sem mudar a iluminação de um quadro.
    lamp.visible=true;
    renderer.compileAsync(outside,camera,scene).catch(()=>{});
  } catch {
    // Sem suporte, o próprio renderizador prepara os materiais no uso.
  } finally {
    lamp.visible=anterior;
  }
}
async function intro(){
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));   // só conta depois de aparecer
  // Inicializa o contexto 3D e os shaders comuns enquanto a abertura já está na tela.
  // A primeira foto do catálogo fica disponível sem prolongar a espera.
  fotos.solicitar(thumb(0),()=>{});
  const abertura=Promise.all([wait(2200), Promise.race([document.fonts.ready, wait(3000)])]);
  prepararRua();
  await abertura;
  $('load').classList.add('out'); await wait(600);
  $('load').classList.add('gone'); await wait(700);
  paused = false; running = true; $('menuBtn').hidden = $('shopBtn').hidden = false;
  $('menuBtn').offsetWidth; document.body.classList.add('ready'); updateUI();
  if(naming) $('petName').focus();
  if (firstRun()) toast('Bem-vindo ao Rainy! Logo alguém vai bater na porta 🚪', 5000);
  await wait(800); $('load').remove();
}
intro();
if (navigator.userAgent.includes('Electron')) wake();   // no app de PC o som começa sozinho

window.__game = { board, printer, lost, finderKnock, ignore, monitor, desk3d, paper, slots, get guest(){ return guest; }, get pc(){ return pc; }, get coins(){ return coins; }, set coins(v){ coins = v; updateUI(); }, personKnock, found, knock, accept, ALL, beds, camera, tools, table, foodBowl, waterBowl, basin, door, outDoor, goView,
  get state(){ return { running, paused, travel, view, step:step(), visitor:visitor?.a, care, rescued, adopted, sel, busy }; } };
iniciarDebug({
  PET_NAMES, save, XP_ALTO, keyOf, newStats, rollPet, SHOP_REQ, rewardOf, SHOP, RARE, LEGEND, wearList, ITEMS, exp, toast, personKnock, knock, updateUI, earnCoins, mult, econ, levelUp, label, drawHud, drawPC, $, fmt, searchKey, ITEM, accept, openShop, food, triggers, eat, drawStatus, drawFeed, homes, shop, ACOL, wearOwned, openWear, members, groupTick, openFeed, flipCard, drawMissions, buyAcol, vagas, owned, found, queue,
  get importing(){return importing},
  set importing(value){importing=value},
  get visitor(){return visitor},
  get guest(){return guest},
  get shutUntil(){return shutUntil},
  set shutUntil(value){shutUntil=value},
  get signTurn(){return signTurn},
  set signTurn(value){signTurn=value},
  get coins(){return coins},
  get rescued(){return rescued},
  get adopted(){return adopted},
  get care(){return care}
});
