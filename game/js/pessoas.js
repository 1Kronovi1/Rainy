import { instanciar } from './lotes.js';
import * as THREE from 'three';
import { aro, V, ball, group, mesh, miniBall, miniLine, olhosVisita, scene, shapeMini } from './base.js';
import { drawIcon } from './icones.js';

// 6 penteados × 4 roupas × 2 opções de óculos. Estilo 0 é o visual dos saves antigos.
function estiloPessoa(v){
  return Number.isInteger(v)&&v>=0&&v<48?v:0;
}
function cabeloPessoa(h,cor,tipo,detalhe){
  const mecha=(...args)=>miniBall(h,cor,...args);
  const base=mecha(0,.313,-.068,.4,.295,.395);
  shapeMini(base,.87,.04);
  mecha(0,.189,-.191,.357,.288,.25);
  if(tipo===2){ // cachos curtos
    for(let i=0;i<12;i++){
      const t=i*Math.PI/6;
      mecha(.302*Math.sin(t),.4+.018*(i%2),.299*Math.cos(t)-.035,.135,.125,.123);
    }
    for(const q of [-1,1]) mecha(q*.133,.524,-.02,.188,.126,.202);
  } else if(tipo===3){ // chanel e franja
    shapeMini(mecha(0,.191,-.207,.405,.37,.252),.64,.07);
    for(const q of [-1,1]) shapeMini(mecha(q*.333,.206,.059,.093,.29,.162,q*.063),.71);
    for(let i=-2;i<=2;i++) mecha(i*.108,.406,.276-i*i*.017,.097,.117,.078,i*.09);
    miniBall(h,detalhe,-.303,.321,.238,.072,.021,.022,.64);
  } else {
    for(const q of [-1,1]){
      mecha(q*.314,.283,.121,.082,tipo===1?.125:.183,.132,q*.25);
      if(tipo!==1) mecha(q*.278,.121,-.192,.146,.215,.183);
    }
    mecha(-.099,.406,.218,.241,.109,.132,.38);
    mecha(.203,.395,.204,.156,.092,.129,-.68);
    if(tipo===0){
      mecha(-.058,.54,-.224,.222,.183,.215);
      miniBall(h,0xffbc69,.294,.352,.28,.066,.021,.021,-.74);
    } else if(tipo===1){
      mecha(.046,.492,.16,.212,.121,.149,-.31);
      mecha(.142,.535,.058,.093,.138,.106,-.77);
    } else if(tipo===4){
      for(const q of [-1,1]){
        mecha(q*.354,.413,-.13,.178,.186,.183);
        miniBall(h,detalhe,q*.307,.363,.048,.056);
      }
    } else {
      miniBall(h,detalhe,0,.397,-.423,.138,.117,.088);
      shapeMini(mecha(0,.169,-.494,.192,.323,.167,.23),.9,-.16);
    }
  }
}
function miniPessoa(n,look){
  const {top,head:h,arms,legs,eyes}=n;
  const {shirt,skin,hair,style}=look;
  const roupa=Math.floor(style/6)%4, creme=0xfff3de;
  const claro=new THREE.Color(shirt).lerp(new THREE.Color(creme),.46).getHex();
  const escuro=new THREE.Color(shirt).multiplyScalar(.54).getHex();
  const blush=new THREE.Color(skin).lerp(new THREE.Color(0xe65c76),.41).getHex();
  const calca=[0x4a4a6a,0x374866,0x694946,0x395963][roupa];
  shapeMini(ball(top,shirt,0,.4,0,.42,.55,.32),.66,.07);
  shapeMini(ball(h,skin,0,.15,0,.36),.85,-.02);
  cabeloPessoa(h,hair,style%6,claro);
  for(const q of [-1,1]){
    const i=q<0?0:1, arm=arms[i], leg=legs[i];
    // Barra, tênis e sola acompanham a perna ao andar.
    shapeMini(ball(leg,calca,0,-.349,0,.144,.378,.151),.54,-.038);
    shapeMini(ball(leg,calca,0,-.581,0,.15,.056,.156),.65);
    shapeMini(ball(leg,0x3a2e34,0,-.698,.07,.15,.089,.22),.68);
    shapeMini(ball(leg,creme,0,-.742,.07,.154,.038,.224),.61);
    miniBall(leg,shirt,0,-.651,.192,.11,.042,.082);
    miniBall(leg,creme,0,-.617,.189,.067,.009,.012);
    shapeMini(ball(arm,shirt,0,-.208,0,.126,.344,.134),.71,.04);
    shapeMini(ball(arm,roupa===2?creme:claro,0,-.48,0,.129,.056,.139),.66);
    miniBall(arm,skin,0,-.586,0,.097,.123,.104,-q*.14);
    miniBall(arm,skin,-q*.069,-.566,.066,.05,.074,.053,-q*.2);
    miniBall(h,skin,q*.34,.12,0,.077,.086,.055);
    miniBall(h,blush,q*.365,.12,.036,.035,.048,.019);
    miniBall(h,blush,q*.213,.075,.294,.056,.029,.018,-q*.15);
    ball(eyes,olhosVisita,q*.13,0,.34,.052,.069,.034);
    ball(eyes,0xffffff,q*.13-.013,.027,.37,.015);
    miniBall(h,hair,q*.147,.248,.31,.056,.013,.018,-q*.19);
    if(style>=24){
      mesh(aro(.1,.012,8,32),0x543548,h,q*.127,.15,.389);
      miniLine(h,0x543548,.01,[q*.227,.156,.389],[q*.32,.17,.286],[q*.368,.177,.04]);
    }
  }
  if(style>=24) miniLine(h,0x543548,.011,[-.031,.16,.389],[0,.17,.392],[.031,.16,.389]);
  miniLine(h,skin===0x7a4c36?0x391e25:0x70382f,.01,[-.045,.071,.355],[0,.049,.358],[.045,.071,.355]);
  if(roupa===0){
    for(const q of [-1,1]) miniBall(top,creme,q*.102,.775,.268,.122,.078,.049,q*.45);
    for(const y of [.59,.437,.284]) ball(top,0xffdc99,0,y,.319,.03);
  } else if(roupa===1){
    shapeMini(ball(top,escuro,0,.722,-.131,.415,.222,.309),.83);
    shapeMini(ball(top,claro,0,.222,.301,.242,.117,.04),.63);
    for(const q of [-1,1]){
      miniLine(top,creme,.013,[q*.128,.793,.269],[q*.087,.65,.331],[q*.082,.49,.339]);
      ball(top,creme,q*.082,.49,.339,.023);
    }
  } else if(roupa===2){
    for(const q of [-1,1]) shapeMini(miniBall(top,escuro,q*.175,.654,.287,.052,.209,.042,-q*.13),.65);
    shapeMini(ball(top,escuro,0,.323,.269,.326,.248,.067),.54);
    shapeMini(ball(top,claro,0,.31,.332,.127,.094,.021),.59);
    for(const q of [-1,1]) ball(top,0xffce68,q*.155,.527,.338,.034);
  } else {
    shapeMini(miniBall(top,claro,0,.785,.012,.392,.121,.339),.72);
    shapeMini(miniBall(top,claro,.156,.612,.315,.08,.226,.046,.22),.66);
    for(const y of [.24,.325]){
      // Segue a mesma curva do tronco modelado por shapeMini.
      const v=(y-.4)/.55, r=(1-Math.abs(v)**(2/.66))**.33;
      const curva=x=>Math.sign(x)*Math.abs(x)**.66;
      const pontos=Array.from({length:40},(_,i)=>{
        const t=i*Math.PI/20;
        return V(.42*r*(1-v*.07)*curva(Math.cos(t)),y,.32*r*curva(Math.sin(t)));
      });
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pontos,true),56,.018,6,true),creme,top);
    }
  }
}
function piscarPessoa(p,t){
  const fase=(t+p.look.style*.71)%4.17;
  p.eyes.scale.y=fase<.18?.09+.91*Math.abs(fase/.09-1):1;
}
function passoPessoa(p,k,dur){
  const ritmo=k*dur*9, passo=Math.sin(ritmo)*Math.min(1,k*dur*9,(1-k)*dur*9);
  for(let i=0;i<2;i++){
    const swing=passo*(i?-1:1);
    p.legs[i].rotation.x=swing*.55;
    p.legs[i].position.y=.75+Math.max(0,swing)*.047-.065*swing*swing;
    p.arms[i].rotation.x=-swing*.31;
  }
  p.top.position.y=.75-.023*passo*passo;
  p.top.rotation.y=.067*passo;
  p.head.rotation.z=-.032*passo;
}

//--- visitas de quem quer adotar
function makePerson(sp, look){
  const root = group(scene), pick = l => l[Math.random()*l.length|0];
  look = look ? {...look,style:estiloPessoa(look.style)} : {
    shirt:pick([0xe8657f,0x5a86c9,0x6bb58a,0xd99a3d,0x9a78c8]),
    skin:pick([0xf5cfae,0xd9a178,0xa8714f,0x7a4c36]),
    hair:pick([0x2b2026,0x6b4028,0xc98a3d,0x9a9aa4]),
    style:Math.floor(Math.random()*48)
  };
  const legs = [-.17,.17].map(x=>group(root,x,.75,0));
  const top=group(root,0,.75,0), head=group(top,0,1.05,0), eyes=group(head,0,.15,0);
  const arms=[-.44,.44].map(x=>group(top,x,.65,0));
  miniPessoa({top,head,arms,legs,eyes},look);
  for(const pai of [head,eyes,top,...legs,...arms]) instanciar(pai);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d'); g.fillStyle = '#f2849e'; g.strokeStyle = '#fff'; g.lineWidth = 8;
  g.beginPath(); g.arc(64,64,56,0,Math.PI*2); g.fill(); g.stroke();
  drawIcon(g, {gato:'cat',cachorro:'dog',ave:'bird'}[sp], 64, 64, 80);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const icon = new THREE.Sprite(new THREE.SpriteMaterial({ map:t })); icon.scale.set(.85,.85,1); icon.position.y = 2.95; root.add(icon);
  return { root, legs, top, head, arms, eyes, icon, sp, look, sayY:3.5, state:'out', picked:new Set() };
}

export { estiloPessoa, makePerson, passoPessoa, piscarPessoa };
