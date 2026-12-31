import * as THREE from 'three';
import { V, scene, tween } from './base.js';
import { EMOJI, drawIcon } from './icones.js';
import { suitMotion } from './acessorios.js';

function animateAnimal(n, t, dt){
  suitMotion(n,t);
  n.joy = Math.max(0, n.joy-dt);
  const moving = n.walking || n.hopping, eat = n.eating;
  const asleep = n.mood==='sleep' && !moving, sad = n.mood==='sad' && !moving, quiet = n.mood==='quiet' && !moving;
  const glad = !asleep && (n.joy>0 || n.mood==='happy'), sit = !moving && !asleep && !eat;
  const soft = 1-Math.pow(.001, dt);               // suaviza a troca de pose
  const to = (obj, key, v) => obj[key] += (v-obj[key])*soft;
  const blink = (t+n.phase)%3.7 < .12;
  n.open.visible = !asleep && !glad && !blink; n.happy.visible = glad && !asleep; n.sleep.visible = asleep || (blink && !glad);
  n.tears.forEach((tr,i) => { const k=(t*.7+i*.5)%1; tr.visible = sad; tr.position.y = -.05-k*.22; });
  n.rig.position.x = sad ? Math.sin(t*45)*.022*(n.fear||1) : 0;                 // tremendo de frio

  // pernas: andar (diagonais juntas), pular, sentar, deitar
  to(n, 'curLift', asleep ? 0 : sit ? n.lift*.6 : n.lift);
  n.legs.forEach((leg,i) => {
    const front = leg.userData.front;
    let rx = 0;
    if (n.walking) rx = Math.sin(t*13 + (i===0||i===3 ? 0 : Math.PI))*.7;
    else if (n.hopping) rx = front ? -.9 : .9;
    else if (asleep) rx = -1.45;
    else if (sit) rx = front ? 0 : -1.25;
    if (sit && n.joy>0 && i===2) rx = -1.3 + Math.sin(t*14)*.35;    // acena com a patinha
    n.walking ? leg.rotation.x = rx : to(leg.rotation, 'x', rx);
    to(leg.scale, 'y', asleep ? .5 : 1);
  });

  const bob = n.walking ? Math.abs(Math.sin(t*13))*.07 : 0;
  const munch = eat ? Math.abs(Math.sin(t*(eat==='water'?11:8))) : 0;
  n.body.position.y = n.curLift + bob - .08;   // tronco mais junto das pernas
  to(n.body.rotation, 'x', eat ? .15 : sit ? -.14 : 0);
  n.body.scale.y = asleep ? .72+Math.sin(t*2+n.phase)*.025 : 1+Math.sin(t*3+n.phase)*.015;
  to(n.head.position, 'y', eat ? .6+n.lift*.3 : (asleep ? .74 : .92)+n.curLift);
  to(n.head.position, 'z', eat ? .25*n.L+.41 : .25*n.L);
  n.head.position.y += bob*.5 + munch*.012;
  to(n.head.rotation, 'x', eat ? .5+munch*.18 : sad ? .18 : quiet ? .42 : asleep ? .35 : 0);
  const look = sit && !sad && !quiet && (t+n.phase*2)%7 < 2.2;                 // olha para os lados
  to(n.head.rotation, 'y', look ? Math.sin(t*2.4)*.45 : 0);
  n.head.rotation.z = glad && !eat ? Math.sin(t*5+n.phase)*.14 : 0;
  n.tongue.visible = eat==='water' && munch>.45;
  const twitch = (t*1.3+n.phase)%5 < .25 ? Math.sin(t*40)*.18 : 0;
  n.wings?.forEach(w => w.rotation.z = w.userData.s*(asleep ? 0 : n.walking || n.hopping ? .35+Math.abs(Math.sin(t*14))*.8 : glad ? Math.abs(Math.sin(t*9))*.55 : 0));
  n.ears.forEach((e,i) => e.rotation.z = e.userData.z + twitch*(i?1:-1) + (n.walking ? Math.sin(t*13)*.1 : 0));
  n.tails.forEach((tl,i) => tl.rotation.z = (n.tails.length>1 ? (i?-.8:.8) : 0) + (asleep ? 1.3 : sad || quiet ? .15 : Math.sin(t*(glad?12:3)+i)*.55));
}

//--- andar pelo cenário
function go(n, to, hop, done){
  const from = n.root.position.clone(), dx = to.x-from.x, dz = to.z-from.z;
  const dur = hop ? .65 : Math.max(.35, Math.hypot(dx,dz)/2.6);
  const y0 = n.root.rotation.y, turn = Math.atan2(Math.sin(Math.atan2(dx,dz)-y0), Math.cos(Math.atan2(dx,dz)-y0));
  n.walking = !hop; n.hopping = hop;
  tween(dur, k => {
    n.root.position.lerpVectors(from, to, k); if (hop) n.root.position.y += Math.sin(k*Math.PI)*.9;
    n.root.rotation.y = y0 + turn*Math.min(1, k*dur/.25);
  }, () => { n.walking = n.hopping = false; done && done(); });
}
// caminho = [[ponto, é_pulo], ...]
function path(n, steps, done){ if (!steps.length) return done(); go(n, steps[0][0], steps[0][1], () => path(n, steps.slice(1), done)); }
function turnTo(n, yaw, done){
  const y0 = n.root.rotation.y, d = Math.atan2(Math.sin(yaw-y0), Math.cos(yaw-y0));
  tween(.3, k => n.root.rotation.y = y0+d*k, done);
}

//--- partículas (corações, z, brilhos, gotas)
const texCache = {};
function emoji(ch, color){
  const key = ch+color; if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), name = EMOJI[ch.replace('\uFE0F','')];
  if (!name){ x.font = 'bold 46px sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle=color; x.fillText(ch,32,34); }
  else if (name==='alert' || color==='#4a90d9'){      // avisos: quadrado rosa
    x.fillStyle = '#f2849e'; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.roundRect(4,4,56,56,16); x.fill(); x.stroke();
    drawIcon(x, name, 32, 32, 40);
  } else { drawIcon(x, name, 32, 32, 52, color, 6); drawIcon(x, name, 32, 32, 52, '#fff', 2.5); }   // partículas
  return texCache[key] = new THREE.CanvasTexture(c);
}
// A reserva limita apenas objetos inativos. Nunca descartar um efeito visível.
const particles=[], reserva=[], MAX_RESERVA=48;
function burst(pos,ch,color,count=1,vy=.8){
  const mapa=emoji(ch,color);
  for(let i=0;i<count;i++){
    const p=reserva.pop() || {s:new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthWrite:false}))};
    const s=p.s;
    s.material.map=mapa;
    s.material.opacity=1;
    s.position.set(pos.x+(Math.random()-.5)*.9,pos.y+Math.random()*.3,pos.z+(Math.random()-.5)*.5);
    s.scale.setScalar(.4);
    p.life=1.4;
    p.vy=vy*(.7+Math.random()*.6);
    scene.add(s);
    particles.push(p);
  }
}
function atualizarParticulas(dt){
  // Compactar no próprio vetor preserva a ordem e evita uma cópia por quadro.
  let ativos=0;
  for(const p of particles){
    p.life-=dt;
    const s=p.s;
    if(p.life>0){
      s.position.y+=p.vy*dt;
      s.material.opacity=Math.min(1,p.life*1.5);
      particles[ativos++]=p;
    }else{
      s.removeFromParent();
      s.material.map=null; // A textura pertence a texCache e também serve aos alertas.
      if(reserva.length<MAX_RESERVA) reserva.push(p);
      else s.material.dispose();
    }
  }
  particles.length=ativos;
}
function above(n,y=1.6,out=V()){
  const v=n.root.position;
  return out.set(v.x,v.y+y,v.z+.2);
}

export { above, animateAnimal, atualizarParticulas, burst, emoji, go, particles, path, turnTo };
