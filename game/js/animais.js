import { instanciar } from './lotes.js';
import * as THREE from 'three';
import { aro, ball, group, hitbox, mesh, miniBall, miniLine, narizCao, narizGato, olhosPet, scene, shapeMini } from './base.js';
import { materialLocal, capsula } from './formas.js';
import { detalhes, especial, magia } from './fantasticos.js';
import { makeBird } from './aves.js';

// A rotação e o pivô continuam a cargo da animação original.
function miniEar(a,e,q,k){
  const golden=a.breed==='Golden';
  const coat=a.york?a.d:a.c;
  if(a.ear==='pe'){
    const outer=miniBall(e,coat,0,.068*k,0,.152*k,.184*k,.119*k);
    shapeMini(outer,.93,.49);
    const inner=miniBall(e,0xf3a199,0,.072*k,.088*k,.09*k,.118*k,.04*k);
    shapeMini(inner,.94,.42);
    e.rotation.z=-q*.35;
    if(a.fold){e.rotation.x=1.2;e.position.y=.27;}
    return;
  }
  const half=a.ear==='meia';
  const color=golden?new THREE.Color(a.c).multiplyScalar(.76).getHex():a.sc??(a.d===0x9fe0c4||a.breed==='São Bernardo'||a.breed==='Pug'?a.d:coat);
  const gloss=golden?a.c:new THREE.Color(color).lerp(new THREE.Color(a.d),.23).multiplyScalar(1.12).getHex();
  if(half){
    const flap=miniBall(e,coat,q*.11,.004,0,.146,.196,.105);
    shapeMini(flap,.92,.34);
    miniBall(e,gloss,q*.115,.04,.081,.105,.128,.055);
    e.rotation.z=-q*.7;
    return;
  }
  const w=.135*k, height=.31*k, y=-.2*k;
  e.rotation.z=q*.2;
  const m=miniBall(e,color,q*.14,y,0,w,height,.108);
  shapeMini(m,.89,.25);
  miniBall(e,gloss,q*.133,y+.06*k,.066,w*.67,height*.66,.049,q*.18);
  if(a.curls) for(const t of [-1,0,1])
    miniBall(e,color,q*.14+t*w*.55,y-height*.62+Math.abs(t)*.03,.036,w*.52,height*.31,.082);
}
function miniCatEar(a,e,q,k){
  e.rotation.z=-q*.35;
  if(a.redonda) return; // detalhes() monta o par redondo dos lendários
  const round=a.pintas!==undefined||a.breed==='Leão-africano'||a.breed==='Tigre-de-Bengala';
  const color=a.van||(a.points&&!a.mask)?a.d:a.c;
  if(round){
    miniBall(e,color,0,.08,0,.15,.155,.096);
    miniBall(e,0xe39990,0,.08,.066,.092,.1,.042);
    return;
  }
  if(a.fold){e.rotation.x=1.2;e.position.y=.27;}
  const outer=miniBall(e,color,0,.06*k,0,.15*k,.195*k,.115*k);
  const inner=miniBall(e,0xf69e9b,0,.06*k,.092*k,.081*k,.125*k,.034*k);
  shapeMini(outer,.91,.46);
  shapeMini(inner,.91,.46);
  if(a.tuft) for(const side of [-1,1]){
    const tip=miniBall(e,side<0?color:a.d,side*.023,.242,0,.033,.103,.036,-side*.31);
    shapeMini(tip,.99,.56);
  }
}
function miniCatFace(a,h,body){
  const dark=a.points&&!a.mask;
  const fur=new THREE.Color(a.mask?0xffffff:a.d);
  if(dark) fur.lerp(new THREE.Color(a.c),.14);
  const pad=a.breed==='Siamês'&&a.d===0x5a4038?0x976f58:fur.getHex();
  const ink=new THREE.Color(pad).getHSL({}).l<.13?0xffb1a9:0x42232a;
  // Mantém o vértice do ∧ junto ao nariz mesmo nos rostos achatados.
  const z=a.flat?.418:.47;
  for(const q of [-1,1]){
    miniBall(h,pad,q*.059,-.142,z-.065,.089,.071,.061);
    miniLine(h,ink,.009,[0,-.104,z],[q*.033,-.135,z-.002],[q*.066,-.166,z-.011]);
    if(a.fluffy&&!a.mane) for(const i of [0,1])
      miniBall(h,a.c,q*(.351-i*.027),-.137-i*.076,.119,.105,.077,.091,-q*.36);
    if(a.many) for(const [x,y,t,r] of [[.382,.55,-.09,.042],[.35,.692,-.21,.039],[.379,.59,.113,.033],[.343,.386,-.196,.036]])
      miniBall(body,a.sc,q*x,y,t,.026,r,r*1.17);
    if(a.stripes) for(const i of [0,1])
      miniBall(h,a.listra??0xc46f25,q*(.362-i*.008),-.043-i*.068,.258,.052,.015,.024,q*.31);
  }
}
function miniPet(a,cat,n,h,nose,hip){
  shapeMini(n.skull,a.kind==='robo'?.71:.85,.065);
  shapeMini(nose,.75,-.23);
  if(a.narigao) nose.visible=false;
  if(a.breed==='Dálmata'){
    for(const [x,y,z,r] of [[-.17,.29,.258,.064],[.26,.203,.261,.054],[.327,-.013,.269,.038],[-.32,-.162,.227,.044],[.083,.34,.233,.036]])
      miniBall(h,a.sc,x,y,z,r,r*.91,r*.65);
    for(const q of [-1,1]) for(const [x,y,z,r] of [[.382,.55,-.09,.075],[.341,.703,-.22,.063],[.382,.52,.09,.042],[.344,.38,-.23,.051]])
      miniBall(n.body,a.sc,q*x,y,z,.029,r,r*.93);
  }
  if(cat) miniCatFace(a,h,n.body);
  const short=a.breed==='Pug'||a.breed==='Boxer';
  const brow=cat?0x603c31:a.mask||a.c<0x404040?a.d:new THREE.Color(a.c).multiplyScalar(.45).getHex();
  for(const q of [-1,1]){
    if(!cat) miniBall(h,a.d,q*.075,-.142,.473,short?.127:.117,short?.104:.091,.075);
    if(!a.pinscher&&!a.barba&&!['kitsune','tanuki','alien'].includes(a.kind)) miniBall(h,brow,q*.185,.209,.319,.056,.016,.019,-q*.19);
    if(!cat) miniLine(h,a.d<0x525252?0xda9f8c:0x482629,.008,[0,-.113,.555],[q*.038,-.153,.553],[q*.082,-.147,.549]);
    if(a.breed==='Pug') miniBall(h,a.d,q*.17,.045,.32,.14,.151,.064);
    if(a.breed==='Husky'||a.breed==='Shiba Inu') miniBall(h,a.d,q*.292,-.171,.218,.104,.064,.085,q*.32);
  }
  const paw=({kitsune:0xd93a3a,tanuki:0x2446c8,robo:0x35e0ff})[a.kind]??a.botas??(a.meias?0xfdfbf7:a.d);
  if(!a.dedos&&a.kind!=='robo') for(const leg of n.legs) for(const u of [-1,0,1]){
    if(a.patonas) miniBall(leg,paw,u*.093,-hip+.075,.16,.073,.078,.093);
    else miniBall(leg,paw,u*.065,-hip+.075,.104,.058,.061,.077);
  }
  if(!a.kind&&!a.magia&&!a.curls&&!a.crista&&!a.york&&!a.liso&&!a.stripes&&!a.heart&&!a.van)
    for(let i=-1;i<=1;i++) miniBall(h,a.c,i*.07,.377,.128,.067,.079,.091,-.54+i*.22);
}

function makeAnimal(a){
  const n=montarAnimal(a);
  // Chapéus ocultam a parte alta da cabeça. Língua, lágrimas e crânio
  // são alvos individuais. A roupa oculta apenas o trecho de trás do corpo.
  instanciar(n.head,p=>p!==n.skull && p!==n.tongue && !n.tears.includes(p) && p.position.y<=.31);
  if(a.kind!=='banshee'){
    const limite=.5+((a.long||1)-1)*.25+.11;
    instanciar(n.body,p=>p.position.z<limite);
  }
  for(const pai of [n.open,...n.legs,...n.ears,...n.tails,...(n.wings||[])]) instanciar(pai);
  return n;
}
function montarAnimal(a){
  if (a.sp==='ave') return makeBird(a);
  const root = group(scene), rig = group(root), cat = a.sp==='gato';
  root.userData.id = 'animal';
  const body = group(rig), L = a.long||1, legH = a.legs||1;
  // tronco em cápsula deitada (dorso reto); zf = frente, zb = traseira
  const zf = .5+(L-1)*.25, len = .5+(L-1)*.8, zb = zf-len-.74, mid = (zf+zb)/2, headZ = zf-.2;
  const torso = mesh(capsula(.37, len, 8, 20), a.c, body, 0,.55,mid);
  torso.rotation.x = Math.PI/2; torso.scale.x = 1.05; torso.castShadow = true;
  const chest = ball(body, a.d, 0,.5,zf-.15, .27,.29,.2);                                   // peito
  // pernas articuladas (giram no quadril): 0=frente esq, 1=trás esq, 2=frente dir, 3=trás dir
  const hip = .34*Math.max(legH,.75), lift = hip-.2, legs = [];   // hip maior = pernas mais compridas
  for (const x of [-.19,.19]) for (const z of [zf-.28, zb+.28]){
    const leg = group(rig, x, hip, z); leg.userData.front = z>mid;
    mesh(capsula(.12, Math.max(.02,hip-.2), 4, 10), a.c, leg, 0,-(hip-.11)/2,0);
    ball(leg, a.points?a.d:a.c, 0,-hip+.075,.035, .125,.08,.145);
    if (a.curls) ball(leg, a.d, 0,-hip+.15,.015, .145,.09,.145);
    legs.push(leg);
  }
  const head = group(rig, 0, .92, headZ);
  const skull = ball(head, a.c, 0,0,0, .46,.42,.4);
  if (a.mask || a.points) ball(head, a.d, 0,-.08,.17, .3,.26,.27);
  if (!cat || !a.flat) ball(head, a.points?a.d:(a.mask?0xffffff:a.d), 0,-.13,.34, cat?.17:.2, cat?.11:.15, cat?.1:.2);
  const nose=ball(head, cat?narizGato:narizCao, 0,-.07,cat?(a.flat?.4:.45):.54, .06,.045,.04);
  for (const s of [-1,1]) ball(head, 0xff9db0, s*.29,-.11,.31, .07,.045,.03);       // bochechas
  const tongue = ball(head, 0xff6f8d, 0,-.25,cat?.38:.46, .07,.03,.11); tongue.visible = false;
  // olhos: abertos, fechados (felizes/dormindo) e lágrimas
  const open = group(head), happy = group(head), sleep = group(head), tears = [], ears = [];
  for (const s of [-1,1]){
    const iris = a.eye ?? (a.hetero ? (s<0?0x3fa9f5:0x67c95a) : (cat?0x8fbf4a:0x6b4028));
    ball(open, iris, s*.17,.05,.35, .103,.118,.06);
    ball(open, olhosPet, s*.17,.05,.397, .078,.096,.032);
    ball(open, 0xffffff, s*.17+.028,.09,.418, .036);      // brilho grande
    ball(open, 0xffffff, s*.17-.028,.012,.422, .016);     // brilho pequeno
    for (const [g,flip] of [[happy,0],[sleep,Math.PI]]){
      const arc = mesh(aro(.085,.018,6,16,Math.PI), 0x2b2026, g, s*.17,.04,.4); arc.rotation.z = flip;
    }
    tears.push(ball(head, 0x8fd4ff, s*.19,-.07,.4, .035,.055,.03));
    // orelhas
    const ear = group(head, s*.29,.3,0); const k = a.bigEar||1; ears.push(ear);
    if(cat) miniCatEar(a,ear,s,k);
    else miniEar(a,ear,s,k);
  }
  if (a.fluffy || a.mane){
    const n = a.mane?16:9, r = a.mane?.44:.36;
    for (let i=0;i<n;i++){ const t=i/n*Math.PI*2; ball(a.mane?head:body, a.mane?0xa5672f:a.c, Math.cos(t)*(a.mane?r:.33), a.mane?Math.sin(t)*r:.62+Math.sin(t)*.25, a.mane?-.08:zf-.22, .15); }
  }
  if (a.curls){
    for (const [x,y,z] of [[0,.42,0],[-.16,.36,.08],[.16,.36,.08]]) ball(head, a.d, x,y,z, .17);
  }
  if (a.stripes) for (const z of [mid-.25,mid,mid+.22]){ const t = mesh(aro(.375,.035,6,24,Math.PI), (a.listra??0xc46f25), body, 0,.55,z); t.scale.set(1.05,1.02,1); }
  if (a.stripes) for (const x of [-.13,0,.13]) ball(head, (a.listra??0xc46f25), x,.31,.27, .032,.1,.05);      // listras na testa
  if (a.spots) for (const [x,y,z] of [[.26,.7,-.1],[-.29,.57,-.35],[.16,.79,-.38], ...(a.many ? [[-.2,.84,0],[.3,.5,-.42],[-.3,.66,.1]] : [])]) ball(body, a.sc??0x7a4a2a, x,y,z, .12);
  if (a.spots) ball(head, a.sc??0x7a4a2a, -.2,.12,.28, .15,.17,.1);
  if (a.stars) for (let i=0;i<14;i++){ const g=-.5+(i*3%7)*.69, z=zb+.25+i/13*(zf-zb-.5); ball(body, materialLocal(new THREE.MeshBasicMaterial({color:0xfff7b0})), Math.cos(g)*.394, .55+Math.sin(g)*.375, z, .028); }
  if (a.heart){ for (const s of [-1,1]) ball(head, 0xe8506e, s*.04,.25,.35, .055); const c = mesh(new THREE.ConeGeometry(.078,.11,4), 0xe8506e, head, 0,.19,.365); c.rotation.x = Math.PI; }
  const tails = [];
  for (let i=0;i<(a.tails||1);i++){
    const tail = group(body, a.tails?(i-.5)*.4:0, .74, zb+.15);
    // rabo plumado: fino na base, cheio no meio, com tufos e ponta afinada
    const H = cat?.8:.5, R = (cat?.14:.1)*(a.fluffy?1.25:1), tc = (a.points||a.van)?a.d:a.c;
    const plume = group(tail); plume.rotation.x = -.6;
    const prof = [[0,0],[.5,.04],[.75,.2],[1,.45],[.95,.62],[.65,.8],[0,1]];
    mesh(new THREE.LatheGeometry(prof.map(([r,y]) => new THREE.Vector2(r*R, y*H)), 16), tc, plume).castShadow = true;
    tails.push(tail);
  }
  detalhes(a, { body, head, tails, legs, ears, zf, zb });
  if (a.kind) especial(a, { body, head, tails, legs, ears, tongue, chest, zf, zb });
  if(a.kind==='drake'||a.kind==='banshee'){
    shapeMini(skull,.87,.05);
  } else {
    miniPet(a,cat,{skull,ears,legs,body},head,nose,hip);
  }
  if (a.magia) magia(a, { rig, body, head, tails, legs, ears, open, zf, zb });
  const s = (a.size||1)*(cat?.95:1.05)*.74;
  hitbox(root, 1.2,1.8,1.7, .9);
  root.scale.setScalar(s);
  for (const e of ears) e.userData.z = e.rotation.z;
  return { a, name:a.fixo, root, rig, head, skull, body, open, happy, sleep, tears, tails, legs, ears, tongue, lift, L:headZ*4, curLift:lift, walking:false, hopping:false, eating:null, mood:'sad', joy:0, wet:true, nextSound:1, phase:Math.random()*9 };
}

export { makeAnimal };
