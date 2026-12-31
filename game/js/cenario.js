import { instanciar, unirFixas } from './lotes.js';
import * as THREE from 'three';
import { TEX, V, mat, molde, ball, box, canvasTex, cyl, group, hitbox, mesh, paw, scene, textured } from './base.js';

//=== [CENARIO] ===
const inside = group(scene), outside = group(scene, -40, 0, 0);

// piso de madeira e 3 paredes (papel de parede + rodapé de azulejo)
box(inside, textured(TEX.madeira('#e9c49a','#c69a70'), 4.8, 3, 0x241a14), 14.6,.2,9, 1.3,-.1,0);
const wallB = textured(TEX.parede, 6, 2), wallS = textured(TEX.parede, 4.5, 2);
box(inside, wallB, 15,4,.2, 1.3,2,-4.6);
box(inside, wallS, .2,4,9.2, -6.1,2,0);
box(inside, wallS, .2,4,9.2,  8.7,2,0);
box(inside, textured(TEX.azulejo, 11, 1), 14.6,1,.08, 1.3,.5,-4.47);
box(inside, textured(TEX.azulejo, 7, 1), .08,1,9, 8.58,.5,0);
box(inside, textured(TEX.azulejo, 4, 1), .08,1,4.9, -5.98,.5,-2.05);
box(inside, textured(TEX.azulejo, 1, 1), .08,1,1.8, -5.98,.5,3.55);
box(inside, 0xf2a7b8, 14.6,.1,.14, 1.3,1.05,-4.44); box(inside, 0xf2a7b8, .14,.1,9, 8.55,1.05,0);
box(inside, 0xfff6ee, 15.1,.14,.32, 1.3,4.05,-4.6); for (const x of [-6.1,8.7]) box(inside, 0xfff6ee, .32,.14,9.2, x,4.05,0);

// porta (parede esquerda)
const door = group(inside, -5.9, 0, 1.6, 'door');
box(door, 0xfff6ee, .12,3.1,2, 0,1.55,0);
box(door, 0x141a30, .02,2.9,1.7, .065,1.45,0);        // noite do lado de fora
const hinge = group(door, .11,0,.85);                 // folha gira na dobradiça
box(hinge, 0xb9744f, .1,2.9,1.7, 0,1.45,-.85);
box(hinge, 0x2b3560, .12,.8,.9, 0,2.2,-.85);
ball(hinge, 0xffd36b, .1,1.35,-1.4, .11);
box(inside, 0xc97f8f, 1.1,.03,1.8, -5.2,.02,1.6);     // capacho

// almofadas (canto superior esquerdo)
const BED_POS = [V(-4.8,0,-3.4), V(-3.1,0,-3.4), V(-1.4,0,-3.4), V(-4.8,0,-1.6), V(-3.1,0,-1.6),
  V(-4.9,0,3.4), V(-3.85,0,3.4), V(-2.8,0,3.4), V(-1.75,0,3.4), V(-.7,0,3.4)];   // 5 a 9 = Acolchoado
const apr = b => V(b.x+.2, 0, b.z + (b.z>0 ? -.75 : 1.15));   // ponto de chegada na almofada
const bedView = i => i>=5 ? 'pad' : 'beds';
const beds = BED_POS.map((p,i) => {
  const g = group(inside, p.x, 0, p.z, 'bed'); g.userData.i = i;
  let glow;
  if (i<5){
  const color = [0xf2a7b8,0xa9c8f0,0xc9b3ea,0xffd58a,0xa6dcb0][i%5];
  cyl(g, textured(TEX.tecido('#'+color.toString(16).padStart(6,'0')),3,1), .72,.78,.22, 0,.11,0);
  ball(g, color, 0,.2,0, .52,.1,.52);
  const rim = mesh(molde('vaga/aro',()=>new THREE.TorusGeometry(.62,.15,12,28)), color, g, 0,.25,0); rim.rotation.x = Math.PI/2;
  glow = mesh(molde('vaga/luz',()=>new THREE.TorusGeometry(.86,.05,8,32)), new THREE.MeshBasicMaterial({color:0xfff27a}), g, 0,.06,0);
  glow.rotation.x = Math.PI/2; glow.visible = false;
  } else {   // vaga no tapete do Acolchoado: área de clique invisível e brilho sutil
    cyl(g, new THREE.MeshBasicMaterial({ transparent:true, opacity:0, depthWrite:false }), .5,.5,.2, 0,.1,0);
    glow = mesh(molde('vaga/anel',()=>new THREE.RingGeometry(.3,.5,32)), new THREE.MeshBasicMaterial({ color:0xfff6b0, transparent:true, opacity:.35, depthWrite:false }), g, 0,.09,0);
    glow.rotation.x = -Math.PI/2; glow.visible = false;
  }
  return { g, glow, animal:null, order:0 };
});

// bacia de banho sem água + potes
const BASIN = V(6.1, 0, 1.75), HOME = V(BASIN.x, .04, BASIN.z-.15);
const basin = group(inside, BASIN.x, 0, BASIN.z, 'basin');
cyl(basin, 0x8fc7e8, 1.85,1.85,.04, 0,.02,0);   // tapete redondo
const rimB = mesh(new THREE.TorusGeometry(1.45,.09,8,56), 0xb9def5, basin, 0,.045,0); rimB.rotation.x = Math.PI/2; rimB.scale.z = .25;
function bowl(x, color, fill, id){
  const g = group(basin, x, .03, .75, id);
  cyl(g, color, .36,.28,.24, 0,.12,0);
  cyl(g, 0x5a4a55, .3,.3,.02, 0,.245,0);
  const content = cyl(g, fill, .29,.29,.1, 0,.27,0); content.visible = false;
  hitbox(g, .85,.8,.85, .3);
  return { g, content, level:0 };
}
const foodBowl = bowl(-1.05, 0xf2849e, 0x9a6232, 'foodBowl');
const waterBowl = bowl(1.05, 0x6fa8e0, 0xaee4ff, 'waterBowl');

// mesinha baixa de utensílios, ao lado do tapete (grade 2 + 2 + 1)
const TURN = .8, table = group(inside, 7.08, 0, -.6, 'table'); table.rotation.y = TURN;
box(table, textured(TEX.madeira('#c98f62','#a26d45'),1,1), 1.6,.12,2.5, 0,.45,0);
for (const x of [-.65,.65]) for (const z of [-1.1,1.1]) box(table, 0xa9744c, .14,.42,.14, x,.21,z);
instanciar(table);
function tool(id, x, z, label){
  const up = z<0 ? .44 : z===0 ? .22 : 0;   // escadinha: nada fica escondido na câmera baixa
  if (up) box(table, 0xa9744c, .68,up,.64, x,.51+up/2,z);
  const g = group(table, x, .51+up, z, 'tool'); g.rotation.y = -TURN; g.userData.tool = id; g.userData.home = g.position.clone(); g.userData.label = label;
  g.userData.size = .68; g.scale.setScalar(.68); hitbox(g, .95,.6,.85, .28);
  return g;
}
const tools = {
  toalha: tool('toalha', -.4,-.8, 'Toalha'), escova: tool('escova', .38,-.8, 'Escova'), oleo: tool('oleo', -.4,0, 'Óleo'),
  racao: tool('racao', .4,0, 'Ração'), agua: tool('agua', 0,.8, 'Água'),
};
box(tools.toalha, textured(TEX.tecido('#ffb3c6'),2,2), .8,.16,.75, 0,.08,0); box(tools.toalha, 0xfff6ee, .8,.17,.12, 0,.085,.18);
box(tools.escova, 0x9a6b4a, .75,.16,.35, 0,.28,0); box(tools.escova, 0x9a6b4a, .4,.12,.16, .5,.28,0);
// Repetições fixas compartilham geometria e material, inclusive nas sombras.
function repetirPeca(modelo, pontos){
  const lote=new THREE.InstancedMesh(modelo.geometry,modelo.material,pontos.length);
  lote.castShadow=modelo.castShadow;
  lote.receiveShadow=modelo.receiveShadow;
  pontos.forEach(([x,y,z],i)=>{
    modelo.position.set(x,y,z);
    modelo.updateMatrix();
    lote.setMatrixAt(i,modelo.matrix);
  });
  modelo.parent.add(lote);
  modelo.removeFromParent();
}
repetirPeca(box(tools.escova,0xfdf0c8,.05,.2,.05,0,0,0),
  Array.from({length:18},(_,i)=>[-.3+Math.floor(i/3)*.12,.11,-.11+i%3*.11]));
cyl(tools.oleo, 0xf3c24a, .22,.25,.55, 0,.28,0); cyl(tools.oleo, 0x6d4c3d, .09,.09,.18, 0,.64,0);
box(tools.racao, 0xf08a4b, .62,.8,.4, 0,.4,0); box(tools.racao, 0xfff6ee, .4,.3,.42, 0,.4,0);
const lid = group(tools.racao, 0,.8,-.2); box(lid, 0xd96f33, .62,.06,.4, 0,.03,.2);
cyl(tools.agua, 0x8fd0f2, .24,.24,.65, 0,.33,0); cyl(tools.agua, 0xbfe8fb, .1,.2,.18, 0,.74,0);
const cap = cyl(tools.agua, 0x3f7fc4, .11,.11,.12, 0,.88,0);

//=== [BANHO] === cabine com pia na parede direita
const BATH = V(7.22, 0, -3.63), bath = group(inside, BATH.x, 0, BATH.z, 'bath');
box(bath, textured(TEX.azulejo,2,2), 2.5,3,.1, 0,1.5,-.75);
for (const x of [-1.28,1.28]) box(bath, 0xa9c8f0, .08,3,1, x,1.5,-.25);
box(bath, 0xfff6ee, 2.66,.16,1.2, 0,3.05,-.2);
const sink = group(bath, 0,0,0, 'sink');
box(sink, 0xc98f62, 2.4,.7,1, 0,.35,0); box(sink, 0xfff6ee, 2.48,.12,1.1, 0,.76,0);
for (const [w,d,x,z] of [[1.3,.1,0,.48],[1.3,.1,0,-.48],[.1,1,.62,0],[.1,1,-.62,0]]) box(sink, 0x8fc7e8, w,.28,d, x,.96,z);
unirFixas(sink,mat(0x8fc7e8));
const faucet = group(bath, -.52,.82,-.5, 'faucet'); faucet.rotation.y = .8; hitbox(faucet, .45,1.25,.6, .6);
cyl(faucet, 0xb8c2d0, .06,.06,.95, 0,.48,0); box(faucet, 0xb8c2d0, .1,.1,.42, 0,.95,.2);
const water = box(faucet, 0xbfe8fb, .06,.75,.06, 0,.55,.38); water.visible = false;
const bitem = (k, x, z) => { const g = group(bath, x,.82,z, 'bitem'); g.userData.k = k; g.userData.home = g.position.clone(); hitbox(g, .5,.6,.5, .25); return g; };
const washItems = [null, bitem('sabao',-1,.3), bitem('toalha',-.95,-.25), bitem('sache',.95,.3), bitem('garrafa',.98,-.25)];
box(washItems[1], 0xc9b3ea, .34,.16,.24, 0,.08,0); box(washItems[2], 0xffb3c6, .4,.14,.34, 0,.07,0);
box(washItems[3], 0xf08a4b, .24,.38,.1, 0,.19,0); cyl(washItems[4], 0x8fd0f2, .12,.12,.4, 0,.2,0); cyl(washItems[4], 0x3f7fc4, .06,.06,.1, 0,.45,0);

//--- decoração de dentro
function sign(parent, text, sub, w, h, x, y, z){
  const t = canvasTex((c,W,H) => { c.fillStyle='#fff6ee'; c.fillRect(0,0,W,H); c.strokeStyle='#f2849e'; c.lineWidth=14; c.strokeRect(7,7,W-14,H-14);
    c.textAlign='center'; c.fillStyle='#e8657f'; c.font='bold 62px Fredoka, sans-serif'; c.fillText(text, W/2, 72, W-160);   // encolhe para não cobrir as patinhas
    c.fillStyle='#4a3550'; c.font='30px Fredoka, sans-serif'; c.fillText(sub, W/2, 112, W-60); paw(c,44,70,24,'#f2a7b8'); paw(c,W-44,70,24,'#f2a7b8'); }, 1,1,512,136);
  box(parent, 0xb9744f, w+.16,h+.16,.1, x,y,z);
  mesh(new THREE.PlaneGeometry(w,h), new THREE.MeshBasicMaterial({ map:t }), parent, x,y,z+.06);
}
function plant(parent, x, z, sc=1){
  const g = group(parent, x,0,z); g.scale.setScalar(sc);
  cyl(g, 0xc9704a, .34,.25,.5, 0,.25,0); cyl(g, 0xd9845c, .39,.39,.12, 0,.5,0);
  for (let i=0;i<9;i++){ const a = i*2.4, leaf = ball(g, i%2?0x5fae6e:0x76c382, Math.cos(a)*.22, .72+(i%3)*.2, Math.sin(a)*.22, .17,.3,.1); leaf.rotation.set(Math.sin(a)*.5, -a, Math.cos(a)*.5); }
  instanciar(g);
  return g;
}
function frame(parent, x,y,z, ry, color){
  const g = group(parent, x,y,z); g.rotation.y = ry;
  box(g, 0xb9744f, .9,.8,.08, 0,0,0);
  mesh(new THREE.PlaneGeometry(.72,.62), new THREE.MeshBasicMaterial({ map:canvasTex(c => { c.fillStyle=color; c.fillRect(0,0,256,256); paw(c,128,140,80,'#fff6ee'); }) }), g, 0,0,.05);
}
// tapetes
const rug = cyl(inside, textured(TEX.tecido('#f3c4d0'),2,2), 1,1,.03, -3.1,.015,-2.4); rug.scale.set(2.8,1,1.9);
const rug2 = cyl(inside, textured(TEX.tecido('#bcd4f2'),2,2), 1,1,.03, 2.1,.015,2.7); rug2.scale.set(1.5,1,1);
// janela com chuva lá fora
const janela=group(inside);
box(janela, 0xfff6ee, 2.5,1.8,.12, -3.1,2.6,-4.46);
mesh(new THREE.PlaneGeometry(2.25,1.55), new THREE.MeshBasicMaterial({ color:0x1b2547 }), janela, -3.1,2.6,-4.39);
box(janela, 0xfff6ee, .08,1.6,.06, -3.1,2.6,-4.36); box(janela, 0xfff6ee, 2.3,.08,.06, -3.1,2.6,-4.36);
box(janela, 0xfff6ee, 2.7,.12,.35, -3.1,1.67,-4.34);
for (const s of [-1,1]) for (let i=0;i<3;i++) cyl(janela, 0xf2849e, .11,.15,1.95, -3.1+s*(1.28+i*.17),2.57,-4.33);
cyl(janela, 0x9a6b4a, .05,.05,3.6, -3.1,3.55,-4.3).rotation.z = Math.PI/2;
instanciar(janela);
unirFixas(janela,mat(0xfff6ee));
// placa, prateleira, quadros e luzinhas
sign(inside, 'Rainy', 'aqui todo bichinho é bem-vindo', 3.2,.85, 2.7,3.05,-4.44);
box(inside, 0xc98f62, 1.9,.1,.45, .1,2.1,-4.28);
const potes=group(inside);
[0xf08a4b,0xa9c8f0,0xf3c24a,0xc9b3ea].forEach((c,i) => { cyl(potes, c, .15,.15,.42, -.6+i*.47,2.36,-4.28); cyl(potes, 0xfff6ee, .12,.12,.08, -.6+i*.47,2.61,-4.28); });
instanciar(potes);
frame(inside, 8.55,2.4,-1.8, -Math.PI/2, '#a9c8f0'); frame(inside, 8.55,2.7,0, -Math.PI/2, '#f2a7b8'); frame(inside, 8.55,2.3,1.8, -Math.PI/2, '#a6dcb0');
frame(inside, -5.95,2.5,3.6, Math.PI/2, '#ffd58a');
const fairy = [0xffd36b,0xff9db0,0x9fd8ff,0xb6f0a8];
fairy.forEach((color,k)=>{
  const pontos=[];
  for(let i=k;i<30;i+=4) pontos.push([-5.7+i*.393,3.75-Math.abs(Math.sin(i*.8))*.2,-4.4]);
  repetirPeca(ball(inside,new THREE.MeshBasicMaterial({color}),0,0,0,.06),pontos);
});
// plantas, arranhador, sacos de ração e brinquedos
plant(inside, -5.35, 3.7); plant(inside, 5.4,-3.8, 1.2); plant(inside, -5.45,-.1, .8);
const post = group(inside, 8,0,3.7);
box(post, 0xc9b3ea, 1,.14,1, 0,.07,0); cyl(post, textured(TEX.tecido('#d8b98a'),2,4), .14,.14,1.3, 0,.75,0); cyl(post, 0xc9b3ea, .48,.48,.16, 0,1.45,0); const postBall = ball(post, 0xf2849e, -.3,1.66,0, .13);
for (const [x,z,c] of [[0,4,0xf08a4b],[-.9,4.1,0xa6dcb0]]){ const bag = group(inside, x,0,z); box(bag, c, .65,.8,.45, 0,.4,0); box(bag, 0xfff6ee, .42,.34,.47, 0,.42,0); box(bag, c, .55,.14,.3, 0,.84,0); }
const toyBall = ball(inside, 0xe8657f, 2.5,.22,2.9, .22);
const bone = group(inside, 1.5,.1,2.6); bone.rotation.y = .5;
cyl(bone, 0xfff6ee, .07,.07,.5, 0,0,0).rotation.z = Math.PI/2; for (const x of [-.27,.27]) for (const z of [-.07,.07]) ball(bone, 0xfff6ee, x,0,z, .1);
instanciar(bone);
ball(inside, 0x9fd0f0, 3.2,.18,3.7, .18); for (let i=0;i<3;i++) mesh(new THREE.TorusGeometry(.18,.015,6,24), 0x6fa8e0, inside, 3.2,.18,3.7).rotation.set(i, i*1.3, 0);

//--- recepção: mesa em L, computador, impressora e gabinete
const desk3d = group(inside, 0,0,0, 'desk'), deskWood = textured(TEX.madeira('#d9a878','#ad7a50'),2,1,0x302018);
box(desk3d, deskWood, 4.2,.14,1.05, 2.15,1.05,-2.4);                 // braço da frente
box(desk3d, deskWood, 1.0,.14,1.6, .55,1.049,-3.68);                  // braço que sobe até a parede
box(desk3d, 0xc98f62, 4.1,.9,.1, 2.15,.53,-1.95); box(desk3d, 0xc98f62, .1,.98,2.5, .1,.49,-3.2);
box(desk3d, 0xc98f62, .12,.98,.9, 4.15,.49,-2.45);
box(desk3d, 0x3a3644, .42,.8,.7, 3.6,.4,-2.55); ball(desk3d, new THREE.MeshBasicMaterial({color:0x7fd0a8}), 3.82,.62,-2.3, .035);   // gabinete
const monitor = group(desk3d, 2.3,1.12,-2.55, 'monitor');
cyl(monitor, 0x3a3644, .22,.27,.05, 0,.025,0); box(monitor, 0x3a3644, .1,.3,.08, 0,.18,0);
box(monitor, 0x3a3644, 1.3,.82,.09, 0,.68,0);
const screenMat = new THREE.MeshBasicMaterial({ color:0x2b3560 });
mesh(new THREE.PlaneGeometry(1.18,.7), screenMat, monitor, 0,.68,.051);
hitbox(monitor, 1.4,1.2,.4, .6);
box(desk3d, 0x3a3644, .95,.05,.3, 2.15,1.145,-2.08); for (let i=0;i<24;i++) box(desk3d, 0xfff6ee, .085,.02,.07, 1.75+(i%8)*.115,1.175,-2.17+Math.floor(i/8)*.09);   // teclado
box(desk3d, 0xf2849e, .48,.02,.4, 3.05,1.13,-2.12); ball(desk3d, 0x3a3644, 3.05,1.18,-2.12, .07,.05,.11);   // mousepad e mouse
instanciar(desk3d);
unirFixas(desk3d,deskWood);
unirFixas(desk3d,mat(0xc98f62));
const printer = group(desk3d, .55,1.12,-3.6, 'printer');
box(printer, 0xeeeaf2, .8,.34,.68, 0,.17,0); box(printer, 0x3a3644, .56,.03,.1, 0,.35,.2); box(printer, 0xd9d3e3, .6,.06,.4, 0,.06,.45);
box(printer, 0xfff6ee, .5,.36,.03, 0,.5,-.22).rotation.x = -.25; ball(printer, new THREE.MeshBasicMaterial({color:0x7fd0a8}), .28,.35,.22, .03);
hitbox(printer, .9,.7,.9, .3);
const paper = group(desk3d, .55,1.5,-3.3, 'paper'); paper.visible = false;
const paperMesh = mesh(new THREE.PlaneGeometry(.55,.74), new THREE.MeshBasicMaterial({ color:0xfffdf6, side:THREE.DoubleSide }), paper, 0,0,0);
paper.rotation.x = -.7; hitbox(paper, .7,.9,.3);
// quadro de avisos na parede esquerda, à direita da porta (3 espaços de cartaz)
const board = group(inside, -5.985, 2.35, -2, 'board');
box(board, textured(TEX.tecido('#c99a6b'),4,2), .03,1.85,3.85, 0,0,0);      // cortiça
const boardWood = textured(TEX.madeira('#a9744c','#7a5236'),2,1);
for (const y of [-.97,.97]) box(board, boardWood, .09,.13,4.05, .02,y,0);
for (const z of [-1.96,1.96]) box(board, boardWood, .09,2.07,.13, .02,0,z);
unirFixas(board,boardWood);
const boardTitle = mesh(new THREE.PlaneGeometry(1.5,.34), new THREE.MeshBasicMaterial({ map:canvasTex((c,W,H) => { c.fillStyle='#fff6ee'; c.fillRect(0,0,W,H); c.strokeStyle='#f2849e'; c.lineWidth=10; c.strokeRect(5,5,W-10,H-10);
  c.fillStyle='#e8657f'; c.font='bold 46px Fredoka, sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('AVISOS', W/2, H/2+3); }, 1,1,320,72) }), board, .07,1.2,0);
boardTitle.rotation.y = Math.PI/2;
const SLOT_Z = [-.75,-2,-3.25];
const slots = SLOT_Z.map((z,i) => {
  const g = group(inside, -5.96, 2.35, z, 'slot'); g.userData.i = i;
  const glow = group(g), gm = new THREE.MeshBasicMaterial({ color:0xfff27a });
  for (const y of [-.75,.75]) box(glow, gm, .04,.05,1.1, .03,y,0);
  for (const zz of [-.55,.55]) box(glow, gm, .04,1.55,.05, .03,0,zz);
  const art = mesh(new THREE.PlaneGeometry(1,1.4), new THREE.MeshBasicMaterial({ color:0xffffff }), g, .04,0,0);
  art.rotation.y = Math.PI/2; art.visible = false; glow.visible = false;
  hitbox(g, .25,1.6,1.15);
  return { g, glow, art };
});

//--- área externa
box(outside, textured(TEX.pedra, 14, 1.5,0x393951), 40,.3,4.2, 0,-.15,.9);
box(outside, textured(TEX.asfalto, 12, 3,0x45485e), 40,.2,9, 0,-.25,7.4);
for (let x=-18;x<=18;x+=3) box(outside, 0xd9c56a, 1.4,.05,.22, x,-.15,6);
box(outside, 0x9a93a8, 40,.16,.24, 0,-.05,3.05);
box(outside, textured(TEX.tijolo, 5, 3), 9,5,.4, 0,2.5,-1.2);
box(outside, 0x6d4c5f, 9.5,.3,.7, 0,5.05,-1.1); box(outside, 0x7d586c, 9.3,.25,.55, 0,.12,-.95);
const outDoor = group(outside, 0,0,-.95, 'outDoor');
box(outDoor, 0xfff6ee, 1.9,3.1,.06, 0,1.55,0);
box(outDoor, 0x8a5a48, 1.6,2.9,.02, 0,1.45,.04);      // luz de dentro
const outHinge = group(outDoor, -.8,0,.1);
box(outHinge, textured(TEX.madeira('#b9744f','#8a5236'),1,2), 1.6,2.9,.1, .8,1.45,0);
ball(outHinge, 0xffd36b, 1.35,1.35,.1, .1);
ball(outHinge, 0xfff0c8, .8,2.3,.02, .33,.33,.07);
// Halos locais nos postes e nas janelas, sem pós-processamento.
const haloTex=canvasTex((ctx,w,h)=>{
  const grad=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  grad.addColorStop(0,'rgba(255,220,146,.55)');
  grad.addColorStop(.35,'rgba(255,179,99,.19)');
  grad.addColorStop(1,'rgba(255,158,99,0)');
  ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
},1,1,128,128);
const haloMat=new THREE.SpriteMaterial({map:haloTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
function luzLocal(x,y,z,w,h){
  const halo=new THREE.Sprite(haloMat);
  halo.position.set(x,y,z);halo.scale.set(w,h,1);outside.add(halo);
}
const glowMat = new THREE.MeshBasicMaterial({ color:0xffd98a });
for (const x of [-2.8,2.8]){
  luzLocal(x,2,-.855,3.3,2.8);
  box(outside, 0xfff6ee, 1.85,1.55,.12, x,2,-1.02); box(outside, glowMat, 1.6,1.3,.1, x,2,-.96);
  box(outside, 0x6d4c5f, .08,1.3,.12, x,2,-.94); box(outside, 0x6d4c5f, 1.6,.08,.12, x,2,-.94);
  box(outside, 0xb9744f, 1.9,.28,.4, x,1.1,-.82);   // floreira
  const flores=group(outside);
  for (let i=0;i<7;i++){ ball(flores, 0x5fae6e, x-.75+i*.25,1.29,-.8, .16); ball(flores, [0xff9db0,0xffd58a,0xc9b3ea][i%3], x-.75+i*.25,1.42,-.7, .08); }
  instanciar(flores);
}
const toldo=group(outside);
for (let i=0;i<10;i++){ const x = -1.8+i*.4, c = i%2 ? 0xfff6ee : 0xf2849e;   // toldo listrado
  box(toldo, c, .4,.12,.95, x,3.36,-.6).rotation.x = .3; ball(toldo, c, x,3.19,-.14, .2,.12,.06); }
instanciar(toldo);
sign(outside, 'Petshop Rainy', 'aberto para quem precisa', 4,1.05, 0,4.25,-.93);
box(outside, textured(TEX.tecido('#c97f8f'),2,1), 1.6,.05,.8, 0,.03,-.35);
for (const x of [3.6,-7.5]){                                 // postes
  cyl(outside, 0x2f3345, .09,.14,4.6, x,2.3,1.8); cyl(outside, 0x2f3345, .22,.28,.25, x,.13,1.8);
  luzLocal(x,4.7,2.12,2.55,2.55);
  ball(outside, glowMat, x,4.7,1.8, .3); cyl(outside, 0x2f3345, .1,.45,.25, x,5.02,1.8);
}
const bench = group(outside, -5.6,0,.1);
for (let i=0;i<3;i++){ box(bench, 0xb9744f, 2,.1,.22, 0,.6,i*.25); box(bench, 0xb9744f, 2,.2,.08, 0,.85+i*.25,-.18); }
for (const x of [-.85,.85]) box(bench, 0x2f3345, .12,1.45,.12, x,.72,-.22), box(bench, 0x2f3345, .12,.6,.12, x,.3,.45);
unirFixas(bench,mat(0xb9744f));
unirFixas(bench,mat(0x2f3345));
const mail = group(outside, 5.6,0,.3); cyl(mail, 0x2f3345, .08,.08,.8, 0,.4,0); box(mail, 0xd0566a, .75,.75,.55, 0,1.1,0); box(mail, 0xfff6ee, .45,.07,.04, 0,1.25,.28);
const bin = group(outside, -4,0,-.5); cyl(bin, 0x5c7a8a, .38,.3,.8, 0,.4,0); cyl(bin, 0x6f909f, .43,.43,.14, 0,.85,0);
for (const [x,z] of [[4.7,-.6],[-6.9,-.7],[6.8,-.5]]){
  const arbusto=group(outside);
  for (let i=0;i<5;i++) ball(arbusto, i%2?0x3f7a5c:0x4c8c68, x+(i-2)*.28, .3+(i%2)*.22, z, .38);
  instanciar(arbusto);
}
const janelas=[];
for (let i=0;i<11;i++){                                      // prédios ao fundo
  const x = -25+i*5, h = 5+(i*7%5), b = box(outside, 0x252c4a, 4.2,h,1, x,h/2,-6);
  b.castShadow = false;
  for (let j=0;j<8;j++) if ((i+j)%3) janelas.push([x-1+(j%2)*2,1+Math.floor(j/2)*1.1,-5.48]);
}
repetirPeca(box(outside,new THREE.MeshBasicMaterial({color:0x8d7f5a}),.5,.6,.05,0,0,0),janelas);
const lamp = new THREE.PointLight(0xffd89a, 35, 16); lamp.position.set(-36.4, 4.4, 2.4); scene.add(lamp);

//--- chuva: gotas com vento, respingos no chão e ondas nas poças
function makeRain(parent, n, x0,x1, y0,y1, z0,z1, len, opacity){
  const d = [...Array(n)].map(() => ({ x:x0+Math.random()*(x1-x0), y:y0+Math.random()*(y1-y0), z:z0+Math.random()*(z1-z0), v:.75+Math.random()*.6 }));
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n*6),3).setUsage(THREE.DynamicDrawUsage));
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color:0xbcd4ff, transparent:true, opacity }));
  // A geometria muda a cada quadro. Incluir o comprimento máximo da gota
  // e sua inclinação pelo vento para a borda da chuva nunca ser cortada.
  const margem=len*1.35;
  geo.boundingSphere=new THREE.Box3(V(x0-margem,y0,z0),V(x1,y1+margem,z1)).getBoundingSphere(new THREE.Sphere());
  parent.add(lines);
  return (dt, speed, wind) => {
    const a = geo.attributes.position.array;
    for(let i=0;i<n;i++){
      const p=d[i];
      p.y -= dt*speed*p.v; p.x += dt*speed*p.v*wind;
      if (p.y<y0) p.y += y1-y0; if (p.x>x1) p.x -= x1-x0;
      const l=len*p.v,j=i*6;
      a[j]=p.x;a[j+1]=p.y;a[j+2]=p.z;
      a[j+3]=p.x-l*wind;a[j+4]=p.y+l;a[j+5]=p.z;
    }
    geo.attributes.position.needsUpdate = true;
  };
}
const rainFar = makeRain(outside, 1300, -16,16, 0,10, -.6,11, .3, .4);
const rainNear = makeRain(outside, 180, -10,10, 0,9, 3,9, .65, .75);
const rainWindow = makeRain(inside, 45, -4.2,-2.0, 1.85,3.35, -4.375,-4.37, .14, .8);
const puddleMat = new THREE.MeshPhongMaterial({color:0x617da6,emissive:0x3c5278,specular:0xc5deff,shininess:24,transparent:true,opacity:.37,depthWrite:false});
const PUDDLES = [[-2.6,1.6,.9],[2.2,2.3,.7],[4.8,1,.55],[-5,2.2,.8],[.6,4.5,1.2],[-3.8,6.6,1.4],[3.8,7,1]];
for (const [x,z,rad] of PUDDLES){ const m = mesh(new THREE.CircleGeometry(rad,32), puddleMat, outside, x, z<3?.012:-.135, z); m.rotation.x = -Math.PI/2; m.scale.y = .6; m.castShadow = false; }
const ringGeo = new THREE.RingGeometry(.8,1,20);
const ripples = [...Array(70)].map(() => {
  const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color:0xcfe2ff, transparent:true, depthWrite:false }));
  m.rotation.x = -Math.PI/2; outside.add(m); return { m, life:Math.random() };
});
function rainStep(dt, t){
  const wind = .12+Math.sin(t*.4)*.06;
  if(!outside.visible){rainWindow(dt,2.4,wind);return;}
  rainFar(dt,9,wind);rainNear(dt,12,wind);
  for (const r of ripples){
    if(!r.big) r.life=1;
    r.life += dt*1.8;
    if (r.life>=1){
      r.life = 0;
      if (Math.random()<.5){ const [x,z,rad] = PUDDLES[Math.random()*PUDDLES.length|0]; r.m.position.set(x+(Math.random()-.5)*rad, z<3?.02:-.125, z+(Math.random()-.5)*rad*.6); r.big = .25; }
      else { const z = -.3+Math.random()*9; r.m.position.set(Math.random()*18-9, z<3?.015:-.13, z); r.big = .1; }
    }
    r.m.scale.setScalar(.02+r.life*r.big); r.m.material.opacity = (1-r.life)*.6;
  }
}

export { BASIN, BATH, BED_POS, HOME, SLOT_Z, apr, basin, bath, bedView, beds, board, bone, cap, desk3d, door, faucet, foodBowl, hinge, inside, lamp, lid, monitor, outDoor, outHinge, outside, paper, paperMesh, postBall, printer, rainStep, rimB, screenMat, slots, table, tools, toyBall, wallB, wallS, washItems, water, waterBowl };
