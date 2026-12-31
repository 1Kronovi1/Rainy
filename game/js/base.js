import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

//=== [BASE] ===
const renderer = new THREE.WebGLRenderer({ antialias:true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, .1, 200);
const hemi = new THREE.HemisphereLight(0xfff1e0, 0x6a5a70, 1.9); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffdcb0, 1.6); sun.position.set(4,12,7); sun.castShadow = true;
Object.assign(sun.shadow.camera, {left:-10,right:10,top:10,bottom:-10}); sun.shadow.mapSize.set(1024,1024); scene.add(sun,sun.target);
sun.shadow.normalBias=.009;
sun.shadow.bias=-.00016;
sun.shadow.camera.near=.5;
sun.shadow.camera.far=35;
sun.shadow.camera.updateProjectionMatrix();
// Luz de recorte sem mapa de sombra adicional.
const recorte=new THREE.DirectionalLight(0xffe6de,.62);
recorte.position.set(-5,5,-7);
scene.add(recorte);
function luzPrevia(sc){
  const key=new THREE.DirectionalLight(0xfff3e7,1.64);
  const rim=new THREE.DirectionalLight(0xffe6ee,.86);
  key.position.set(-3,5,4);
  rim.position.set(3,3,-4);
  sc.add(new THREE.HemisphereLight(0xfffaff,0xd4b8ce,1.94),key,rim);
}

// Os reflexos dos olhos e focinhos são mais concentrados que os do corpo.
const olhosPet=new THREE.MeshPhongMaterial({color:0x1c1418,specular:0x574755,shininess:49});
const olhosVisita=new THREE.MeshPhongMaterial({color:0x251923,specular:0x493947,shininess:43});
const narizGato=new THREE.MeshPhongMaterial({color:0xe9788f,specular:0x38222b,shininess:24});
const narizCao=new THREE.MeshPhongMaterial({color:0x2b2026,specular:0x393037,shininess:26});
const mats = {};
export const coresFixas=new WeakSet();
function mat(c){
  if(!mats[c]){
    mats[c]=new THREE.MeshPhongMaterial({color:c,specular:0x141019,shininess:12});
    coresFixas.add(mats[c]);
  }
  return mats[c];
}
// Moldes locais de dimensões fixas. Ao atingir o limite, cada peça extra
// volta a ser descartada pelo dono. Nunca alterar os vértices após registrar.
const moldes=new Map();
export function molde(chave,criar){
  if(moldes.has(chave)) return moldes.get(chave);
  const geo=criar();
  if(moldes.size<192){
    geo.userData.miniCompartilhada=true;
    moldes.set(chave,geo);
  }
  return geo;
}
function mesh(geo, color, parent, x=0, y=0, z=0){
  const m = new THREE.Mesh(geo, typeof color==='number' ? mat(color) : color);
  m.position.set(x,y,z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}
// caixas e cilindros com cantos arredondados
// RoundedBoxGeometry expande a malha de cada face. Reconstituir os índices
// só quando todos os atributos dos vértices repetidos forem idênticos.
const divisoes=3, grade=2*divisoes+1;
const indicesCaixa=new THREE.BoxGeometry(1,1,1,grade,grade,grade).index.array;
const verticesCaixa=6*(grade+1)**2;
function caixaArredondada(w,h,d,r){
  const g=new RoundedBoxGeometry(w,h,d,divisoes,r);
  if(g.index || g.attributes.position.count!==indicesCaixa.length) return g;
  const compactos={};
  for(const [nome,atributo] of Object.entries(g.attributes)){
    const {array,itemSize}=atributo;
    const valores=new Float32Array(verticesCaixa*itemSize);
    const vistos=new Uint8Array(verticesCaixa);
    for(let i=0;i<indicesCaixa.length;i++){
      const ind=indicesCaixa[i];
      for(let k=0;k<itemSize;k++){
        const valor=array[i*itemSize+k], alvo=ind*itemSize+k;
        if(vistos[ind] && valores[alvo]!==valor) return g;
        valores[alvo]=valor;
      }
      vistos[ind]=1;
    }
    compactos[nome]=new THREE.BufferAttribute(valores,itemSize);
  }
  for(const [nome,atributo] of Object.entries(compactos)) g.setAttribute(nome,atributo);
  g.setIndex(new THREE.BufferAttribute(indicesCaixa,1));
  return g;
}
function box(p,c,w,h,d,x,y,z){
  const min = Math.min(w,h,d);
  return mesh(molde(['caixa',w,h,d].join('/'),()=>min<.06 ? new THREE.BoxGeometry(w,h,d) : caixaArredondada(w,h,d,Math.min(.1,min*.35))), c, p, x,y,z);
}
function cyl(p,c,rt,rb,h,x,y,z){
  const geo=molde(['cil',rt,rb,h].join('/'),()=>{
    const e = Math.min(.07, h*.3, rt*.4, rb*.4), y0 = -h/2, y1 = h/2, q = .3*e;
    const pts = [[0,y0],[rb-e,y0],[rb-q,y0+q],[rb,y0+e],[rt,y1-e],[rt-q,y1-q],[rt-e,y1],[0,y1]].map(([a,b]) => new THREE.Vector2(a,b));
    return new THREE.LatheGeometry(pts,32);
  });
  return mesh(geo,c,p,x,y,z);
}
// texturas desenhadas no código (sem imagens externas)
function canvasTex(draw, rx=1, ry=1, w=256, h=256){
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx,ry); t.anisotropy = 8; return t;
}
const textured = (draw, rx, ry, brilho=0) => {
  const map=canvasTex(draw,rx,ry);
  return brilho ? new THREE.MeshPhongMaterial({map,specular:brilho,shininess:18}) : new THREE.MeshLambertMaterial({map});
};
function speckle(x, n, colors, size=3){ for (let i=0;i<n;i++){ x.fillStyle = colors[i%colors.length]; x.fillRect(Math.random()*256, Math.random()*256, size, size); } }
function paw(x, cx, cy, r, color){
  x.fillStyle = color; x.beginPath(); x.ellipse(cx, cy+r*.35, r*.62, r*.5, 0, 0, 7); x.fill();
  for (const [dx,dy] of [[-.72,-.25],[-.27,-.68],[.27,-.68],[.72,-.25]]){ x.beginPath(); x.arc(cx+dx*r, cy+dy*r, r*.24, 0, 7); x.fill(); }
}
const TEX = {
  madeira: (base, line) => x => { x.fillStyle = base; x.fillRect(0,0,256,256);
    for (let i=0;i<4;i++){ x.fillStyle = i%2 ? '#00000010' : '#ffffff14'; x.fillRect(0,i*64,256,64);
      x.fillStyle = line; x.fillRect(0,i*64,256,3); x.fillRect((i*97)%256, i*64, 3, 64); }
    speckle(x, 500, ['#7a4a2a22','#ffffff22'], 6); },
  parede: x => { x.fillStyle = '#c4e6de'; x.fillRect(0,0,256,256); x.fillStyle = '#b3dbd2'; for (let i=0;i<256;i+=64) x.fillRect(i,0,32,256);
    paw(x,48,70,20,'#ffffff90'); paw(x,176,190,20,'#ffffff90'); },
  azulejo: x => { x.fillStyle = '#e9d7e6'; x.fillRect(0,0,256,256); x.fillStyle = '#fbeff5'; for (let i=0;i<4;i++) for (let j=0;j<4;j++) x.fillRect(i*64+3,j*64+3,58,58); },
  tijolo: x => { x.fillStyle = '#5e4256'; x.fillRect(0,0,256,256); const c = ['#a86f7c','#9c6574','#b07a82'];
    for (let j=0;j<8;j++) for (let i=-1;i<4;i++){ x.fillStyle = c[(i+j+3)%3]; x.fillRect(i*64+(j%2)*32+3, j*32+3, 58, 26); } },
  pedra: x => { x.fillStyle = '#454b63'; x.fillRect(0,0,256,256); for (let i=0;i<2;i++) for (let j=0;j<2;j++){ x.fillStyle = (i+j)%2 ? '#687090' : '#606886'; x.fillRect(i*128+3,j*128+3,122,122); } speckle(x, 700, ['#ffffff18','#00000025']); },
  asfalto: x => { x.fillStyle = '#272c3e'; x.fillRect(0,0,256,256); speckle(x, 1800, ['#3a4058','#1c2030','#4a5478'], 2); },
  tecido: color => x => { x.fillStyle = color; x.fillRect(0,0,256,256); for (let i=0;i<256;i+=8){ x.fillStyle = '#ffffff1c'; x.fillRect(i,0,3,256); x.fillStyle = '#00000012'; x.fillRect(0,i,256,3); } },
};

const sphereGeo = new THREE.SphereGeometry(1,20,16);
const esferaMedia = new THREE.SphereGeometry(1,16,12);
const esferaPequena = new THREE.SphereGeometry(1,12,9);
for(const geo of [sphereGeo,esferaMedia,esferaPequena]) geo.userData.miniCompartilhada=true;
function ball(p,c,x,y,z,sx,sy=sx,sz=sx){
  const r=Math.max(Math.abs(sx),Math.abs(sy),Math.abs(sz));
  const geo=r<=.065?esferaPequena:r<=.166?esferaMedia:sphereGeo;
  const m=mesh(geo,c,p,x,y,z);
  m.scale.set(sx,sy,sz);
  if(r<=.05) m.castShadow=false;
  return m;
}
function group(parent, x=0,y=0,z=0, id){ const g = new THREE.Group(); g.position.set(x,y,z); if (id) g.userData.id = id; parent.add(g); return g; }
const hitMat = new THREE.MeshBasicMaterial({visible:false}); // Continua disponível ao Raycaster.
function hitbox(parent,w,h,d,y=0){ const m = box(parent, hitMat, w,h,d, 0,y,0); m.castShadow = m.receiveShadow = false; return m; }

let tweens = [];
function tween(dur, fn, done){ tweens.push({ t:0, dur, fn, done }); }
function moveTo(obj, to, dur, arc=0, done){
  const from = obj.position.clone();
  tween(dur, k => { obj.position.lerpVectors(from, to, k); obj.position.y += Math.sin(k*Math.PI)*arc; }, done);
}
const V = (x,y,z) => new THREE.Vector3(x,y,z);

// Miniaturas foscas. A forma é compartilhada, sem alterar a esfera base.
const formasMini=new Map();
function shapeMini(m,power,taper=0){
  const key=power+','+taper;
  if(!formasMini.has(key)){
    const g=new THREE.SphereGeometry(1,28,20),v=g.attributes.position;
    const f=x=>Math.sign(x)*Math.abs(x)**power;
    for(let i=0;i<v.count;i++){
      const y=f(v.getY(i));
      v.setXYZ(i,f(v.getX(i))*(1-y*taper),y,f(v.getZ(i)));
    }
    g.computeVertexNormals();
    g.userData.miniCompartilhada=true;
    formasMini.set(key,g);
  }
  m.geometry=formasMini.get(key);
}
function miniBall(p,c,x,y,z,w,h=w,d=w,roll=0){
  const m=ball(p,c,x,y,z,w,h,d);
  m.rotation.z=roll;
  return m;
}
export function aro(...dimensoes){
  return molde('aro/'+dimensoes.join('/'),()=>new THREE.TorusGeometry(...dimensoes));
}
function miniLine(p,c,w,...pts){
  const geo=molde('linha/'+w+'/'+pts.join('/'),()=>{
    const curva=new THREE.CatmullRomCurve3(pts.map(v=>new THREE.Vector3(...v)));
    return new THREE.TubeGeometry(curva,10,w,6,false);
  });
  mesh(geo,c,p);
}

export { TEX, V, ball, box, camera, canvasTex, cyl, group, hemi, hitbox, luzPrevia, mat, mesh, miniBall, miniLine, moveTo, narizCao, narizGato, olhosPet, olhosVisita, paw, recorte, renderer, scene, shapeMini, sun, textured, tween, tweens };
