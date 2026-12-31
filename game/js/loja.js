import * as fotos from './miniaturas.js';
import * as perf from './desempenho.js';
import * as THREE from 'three';
import { SFX } from './audio.js';
import { TEX, V, ball, box, camera, cyl, group, textured } from './base.js';
import { basin, beds, inside, monitor, rimB, tools, wallB, wallS } from './cenario.js';

export function iniciarLoja(contextoRainy){
  const { dec, $, canImprove, skin, fmt, owned, toast, save, updateUI, openMenu, showPanel, closeMenu } = contextoRainy;
  // loja: [id, tipo, nome, preço, cor]
  const SHOP = [
    ['cama0','cama','Almofadas coloridas',0], ['cama1','cama','Almofadas morango',30,'#e8657f'], ['cama2','cama','Almofadas noite',50,'#4a5590'], ['cama3','cama','Almofadas douradas',100,'#e8b84a'],
    ['parede0','parede','Parede menta',0], ['parede1','parede','Parede rosa',40,'#f6c9d6'], ['parede2','parede','Parede céu',40,'#bcd9f5'], ['parede3','parede','Parede lavanda',60,'#d5c6ee'],
    ['bacia0','bacia','Tapete azul',0], ['bacia1','bacia','Tapete rosa',30,'#f5a9bd'], ['bacia2','bacia','Tapete dourado',80,'#e8b84a'],
    ['toalha0','toalha','Toalha rosa',0], ['toalha1','toalha','Toalha verde',20,'#9fd8b0'], ['toalha2','toalha','Toalha roxa',20,'#b9a0e8'],
    ['escova0','escova','Escova de madeira',0], ['escova1','escova','Escova rosa',40,'#f2849e'], ['escova2','escova','Escova menta',40,'#7fd0a8'],
    ['racao0','racao','Ração laranja',0], ['racao1','racao','Ração lilás',60,'#b9a0e8'],
    ['agua0','agua','Garrafa azul',0], ['agua1','agua','Garrafa morango',60,'#e8657f'],
    ['parede4','parede','Parede pêssego',80,'#f8cdaa'], ['cama4','cama','Almofadas menta',150,'#7fd0a8'],
    ['parede5','parede','Parede arco-íris',1500,'anim:arco'], ['parede6','parede','Parede aurora',1200,'anim:aurora'],
    ['cama5','cama','Almofadas arco-íris',900,'anim:arco'], ['cama6','cama','Almofadas brilho dourado',1200,'anim:ouro'],
    ['bacia3','bacia','Tapete aurora',700,'anim:aurora'], ['toalha3','toalha','Toalha arco-íris',500,'anim:arco'], ['escova3','escova','Escova dourada viva',600,'anim:ouro'],
    ['natal','deco','Árvore de Natal',200], ['vaso','deco','Vaso florido',90], ['patinha','deco','Tapete de patinha',120],
    ['baloes','deco','Balões flutuantes',350], ['aquario','deco','Aquário',600],
  ];
  //--- objetos de decoração (aparecem quando comprados e em uso)
  const decor = {}, fx = [], place = (id,x,z) => { const g = group(inside, x,0,z); g.visible = !!dec[id]; return decor[id] = g; };
  { const g = place('natal', 5.2,-3.4);
    cyl(g, 0x8c5a3a, .14,.16,.4, 0,.2,0);
    [[.75,.7],[.6,1.2],[.42,1.7]].forEach(([r,y]) => cyl(g, 0x3f8f62, .05,r,.7, 0,y,0));
    ball(g, 0xffd84a, 0,2.15,0, .13);
    for (let i=0;i<12;i++){ const a = i*2.4, y = .55+i*.11, r = .66-i*.042; fx.push({ blink:ball(g, [0xe8455f,0xffd84a,0x6fb8ff][i%3], Math.cos(a)*r,y,Math.sin(a)*r, .07), i }); }
  }
  { const g = place('vaso', 1.3,3.8);
    cyl(g, 0xd98a62, .32,.22,.45, 0,.23,0); ball(g, 0x5fa877, 0,.65,0, .38);
    for (let i=0;i<6;i++) ball(g, [0xffc4d8,0xfff0a0,0xd5c6ee][i%3], Math.cos(i)*.3,.8+(i%2)*.14,Math.sin(i)*.3, .09);
  }
  { const g = place('patinha', -.2,3.4);
    cyl(g, 0xf5a9bd, .8,.8,.03, 0,.02,0); ball(g, 0xfff6ee, 0,.04,.18, .32,.02,.26);
    for (const [x,z] of [[-.42,-.14],[-.15,-.36],[.15,-.36],[.42,-.14]]) ball(g, 0xfff6ee, x,.04,z, .12,.02,.14);
  }
  { const g = place('baloes', -5.2,3.7);
    [[0xe8657f,-.3],[0x6fa8e0,.05],[0xffd84a,.38]].forEach(([c,x],i) => { const b = group(g, x,0,0); cyl(b, 0xfff6ee, .008,.008,1.7, 0,.85,0); ball(b, c, 0,1.95+i*.12,0, .25,.31,.25); fx.push({ float:b, i }); });
  }
  { const g = place('aquario', 3,3.8);
    box(g, 0x8c5a3a, 1.2,.5,.6, 0,.25,0); box(g, 0x3f7fc4, 1.1,.04,.52, 0,.52,0); box(g, 0x3f7fc4, 1.1,.04,.52, 0,1.22,0);
    const water = box(g, 0x8fd0f2, 1.05,.66,.48, 0,.87,0); water.material = water.material.clone(); water.material.transparent = true; water.material.opacity = .35; water.material.depthWrite = false;
    [0xf08a4b,0xffd84a,0xe8657f].forEach((c,i) => { const f = group(g, 0,.7+i*.17,0); ball(f, c, 0,0,0, .1,.07,.04); ball(f, c, -.12,0,0, .04,.07,.02); fx.push({ fish:f, i }); });
  }
  const cloths = {}, cloth = (c,x,y) => cloths[c+x] || (cloths[c+x] = textured(TEX.tecido(c),x,y));
  const animMats = {};
  function animMat(kind, type){
    const k = kind+type; if (animMats[k]) return animMats[k].m;
    const m = textured(TEX.tecido('#ffffff'), type==='parede'?6:2, 2).clone(); animMats[k] = { m, kind }; return m;
  }
  const skinMat = (color, type, x) => color.startsWith('anim:') ? animMat(color.slice(5), type) : cloth(color, x, 2);
  function shopFx(t){
    for (const { m, kind } of Object.values(animMats)){
      if (kind==='arco') m.color.setHSL((t*.08)%1, .65, .72);
      else if (kind==='aurora') m.color.setHSL(.55+Math.sin(t*.6)*.18, .6, .65);
      else m.color.setHSL(.11, .8, .55+Math.sin(t*2.5)*.14);
    }
    for (const f of fx){
      if (f.blink) f.blink.visible = Math.sin(t*3+f.i*1.7)>-.5;
      if (f.float) f.float.position.y = Math.sin(t*1.4+f.i*2)*.09;
      if (f.fish){ const a = t*(.7+f.i*.25)+f.i*2; f.fish.position.x = Math.sin(a)*.34; f.fish.rotation.y = Math.cos(a)>0 ? 0 : Math.PI; }
    }
    const note = $('upNote'), can = canImprove(); if (!can) contextoRainy.noteClosed = false;   // fechado só até surgir uma nova melhoria
    const on = can && !contextoRainy.noteClosed && !contextoRainy.pc && contextoRainy.view!=='out' && !contextoRainy.travel && !document.body.classList.contains('menu');
    if (!on && note.classList.contains('open')) note.classList.remove('open');
    if (note.hidden === on) note.hidden = !on;
    if (on){ const p = monitor.getWorldPosition(V()).add(V(0,1.45,0)).project(camera); note.style.left = (p.x+1)/2*innerWidth+'px'; note.style.top = (1-p.y)/2*innerHeight+'px'; }
  }
  const skinned = {
    cama: beds.flatMap(b => b.g.children.filter(m => m.isMesh && m!==b.glow && !m.material.transparent)),
    parede: [...inside.children].filter(m => m.material===wallB || m.material===wallS),
    bacia: [basin.children[0], rimB],
    toalha: [tools.toalha.children[1]],
    escova: tools.escova.children.slice(1,3), racao: [tools.racao.children[1]], agua: [tools.agua.children[1]],
  };
  for (const list of Object.values(skinned)) for (const m of list) m.userData.orig = m.material;
  function applySkin(type){
    const color = SHOP.find(i => i[0]===skin[type])?.[4];
    for (const m of skinned[type]) m.material = color ? skinMat(color, type, type==='parede'?6:2) : m.userData.orig;
  }
  // foto 3D de cada item, feita com as mesmas peças do cenário
  fotos.registrar('loja',(id,type,color)=>{
    const sc=contextoRainy.wearScene(), cam=new THREE.PerspectiveCamera(30, 1, .1, 60);
    const item = group(sc);
    const copy = (m, material) => { const c = new THREE.Mesh(m.geometry, material); c.position.copy(m.position); c.rotation.copy(m.rotation); c.scale.copy(m.scale); item.add(c); };
    const paint = (m, x=6) => color ? skinMat(color, type, x) : m.userData.orig;
    let dir = V(0,1,1.25);
    if (type==='cama') for (const [i,dx] of color ? [[0,0]] : [[0,-1.1],[1,1.1],[2,0]])
      for (const m of skinned.cama.filter(m => m.parent===beds[i].g)){ copy(m, paint(m,3)); const c = item.children[item.children.length-1]; c.position.x += dx; c.position.z += dx ? 0 : 1.3; }
    if (type==='bacia') for (const m of skinned.bacia) copy(m, paint(m,2));
    if (type==='toalha') for (const m of tools.toalha.children.filter(m => !m.material.transparent)) copy(m, skinned.toalha.includes(m) ? paint(m,2) : m.material);
    if (type==='deco'){ const c = decor[id].clone(); c.position.set(0,0,0); c.visible = true; item.add(c); }
    if (['escova','racao','agua'].includes(type)) for (const m of tools[type].children.filter(m => m.isMesh && !m.material.transparent)) copy(m, skinned[type].includes(m) ? paint(m,2) : m.material);
    if (type==='parede'){ dir = V(.35,.25,1);
      box(item, color ? skinMat(color,type,6) : wallB, 3,2.2,.2, 0,1.1,0); box(item, textured(TEX.azulejo,3,1), 3,.55,.08, 0,.3,.12); box(item, 0xf2a7b8, 3,.08,.1, 0,.6,.14); }
    const b = new THREE.Box3().setFromObject(item), mid = b.getCenter(V()), r = b.getSize(V()).length()/2;
    cam.position.copy(mid).addScaledVector(dir.normalize(), r/Math.sin(cam.fov*Math.PI/360)*.95); cam.lookAt(mid);
    perf.medirExtra('miniaturas',contextoRainy.thumbR,sc,cam);
    if(type==='parede'){
      // Só a amostra de parede cria caixas próprias e uma textura de azulejo.
      for(const m of item.children) if(!m.geometry.userData.miniCompartilhada) m.geometry.dispose();
      const azulejo=item.children[1].material;
      azulejo.map.dispose();
      azulejo.dispose();
    }
    return contextoRainy.thumbR.domElement;
  });
  let shopTab = 'deco';
  const tabOf = ([,type,,,color]) => color?.startsWith('anim:') ? 'anim' : type==='deco' || type==='parede' ? 'deco' : 'item';
  function drawShop(){
    const lista=$('items');
    $('money').textContent = '🪙 '+fmt(contextoRainy.coins);
    if(lista.dataset.aba!==shopTab){
      lista.replaceChildren();
      lista.dataset.aba=shopTab;
      for(const b of $('shopTabs').children) b.className=b.dataset.tab===shopTab?'':'alt';
      for(const [id,type,name,price,color] of SHOP.filter(i=>tabOf(i)===shopTab)){
        const card=document.createElement('figure');
        card.innerHTML='<img is="foto-rainy" data-mini="'+fotos.chave('loja',id,type,color)+'" alt=""><figcaption>'+name+'</figcaption><button></button>';
        const el=card.lastChild;
        el.onclick=()=>{
          const has=!price||owned.has(id);
          if(!has){
            if(contextoRainy.coins<price) return toast('Moedas insuficientes 🪙');
            contextoRainy.coins-=price; owned.add(id); SFX.ding();
          }
          if(type==='deco') decor[id].visible=dec[id]=!(has && dec[id]);
          else{ skin[type]=id; applySkin(type); }
          save(); drawShop(); updateUI();
        };
        lista.append(card);
      }
    }
    let i=0;
    for(const [id,type,,price] of SHOP.filter(item=>tabOf(item)===shopTab)){
      const card=lista.children[i++], el=card.lastChild, has=!price||owned.has(id);
      const used=type==='deco'?!!dec[id]:(skin[type]||type+'0')===id;
      card.classList.toggle('used',used);
      el.classList.toggle('alt',!has && contextoRainy.coins<price);
      el.textContent=used?(type==='deco'?'✔ Guardar':'✔ Em uso'):has?'Usar':'Comprar · '+fmt(price)+' 🪙';
    }
  }
  for (const b of $('shopTabs').children) b.onclick = () => { $('items').scrollTop=0; shopTab = b.dataset.tab; drawShop(); };
  $('shopBtn').onclick = () => { if (contextoRainy.travel) return; contextoRainy.wake(); openMenu(); showPanel('mShop'); };
  $('shopClose').onclick = () => closeMenu();
  return { SHOP, applySkin, drawShop, shopFx, skinned };
}
