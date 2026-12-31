import * as THREE from 'three';
import { molde, V, ball, group, mesh, shapeMini } from './base.js';

//=== [ANIMAL] ===
// pelo deitado: textura de fios que correm do focinho/topo para trás e para baixo.
// A "casca" é uma 2ª camada vazada, só um pouco maior, que deixa o contorno macio.
function furTex(bg, tons, n, w){
  const cv = document.createElement('canvas'); cv.width = cv.height = 256;
  const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(0,0,256,256); g.lineCap = 'round';
  for (let i=0;i<n;i++){
    const x = Math.random()*256, y = Math.random()*256, l = 12+Math.random()*16, dx = (Math.random()-.5)*6;
    g.strokeStyle = tons[i%tons.length]; g.lineWidth = w*(.6+Math.random()*.6);
    for (const ox of [-256,0,256]) for (const oy of [-256,0,256]){    // emenda sem costura
      g.beginPath(); g.moveTo(x+ox,y+oy); g.quadraticCurveTo(x+ox+dx,y+oy+l*.5, x+ox+dx*.6,y+oy+l); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3,2); t.anisotropy = 4; return t;
}
const FUR_MAP = furTex('#ececec', ['#ffffff','#d2d2d2','#f8f8f8','#dedede'], 1800, 2.2);
FUR_MAP.colorSpace = THREE.SRGBColorSpace;
const FUR_HOLES = furTex('#000', ['#fff'], 750, 2.6);
const furMats = {}, shellMats = {};
const furMat = c => furMats[c] || (furMats[c] = new THREE.MeshLambertMaterial({ color:c, map:FUR_MAP }));
const shellMat = c => shellMats[c] || (shellMats[c] = new THREE.MeshLambertMaterial({ color:c, map:FUR_MAP, alphaMap:FUR_HOLES, alphaTest:.5 }));
// casca da cabeça aberta na frente, para não cobrir o rosto
const HEAD_SHELL = new THREE.SphereGeometry(1, 28, 20, Math.PI/2+1.1, Math.PI*2-2.2);
function shell(m, k, geo){
  const c = new THREE.Mesh(geo||m.geometry, shellMat(m.material.color.getHex()));
  c.scale.setScalar(k); c.receiveShadow = true; m.add(c);
}
// cápsula com textura por igual (a padrão do Three.js estica os fios no trecho reto)
function capsula(R,len,c1,c2){
  return molde(['capsula',R,len,c1,c2].join('/'),()=>criarCapsula(R,len,c1,c2));
}
function criarCapsula(R, len, c1, c2){
  const g = new THREE.CapsuleGeometry(R, len, c1, c2), pos = g.attributes.position, uv = g.attributes.uv;
  const h = len/2, max = h+R*Math.PI/2;
  for (let i=0;i<pos.count;i++){
    const y = pos.getY(i), e = Math.abs(y)-h;
    const d = e<=0 ? y : Math.sign(y)*(h+R*Math.asin(Math.min(1,e/R)));
    uv.setY(i, (d+max)/1.66);        // mesma densidade de fios em qualquer comprimento
  }
  return g;
}
// cauda ou pescoço que afina ao longo de uma curva
function afina(parent, pts, r0, r1, c){
  const curve = new THREE.CatmullRomCurve3(pts.map(v => V(...v))), g = new THREE.TubeGeometry(curve, 40, r0, 10), p = g.attributes.position, q = V(0,0,0);
  for (let i=0;i<=40;i++){ const o = curve.getPointAt(i/40), k = 1+(r1/r0-1)*i/40;
    for (let j=0;j<=10;j++){ const x = i*11+j; q.fromBufferAttribute(p,x).sub(o).multiplyScalar(k).add(o); p.setXYZ(x,q.x,q.y,q.z); } }
  mesh(g, c, parent).castShadow = true; ball(parent, c, ...pts.at(-1), r1);
  return curve;
}
const cone = (p,c,x,y,z,r,h,rx=0,rz=0) => { const m = mesh(new THREE.ConeGeometry(r,h,8), c, p, x,y,z); m.rotation.set(rx,0,rz); return m; };
function asa(parent, side, pts, c, opacity){     // asa plana desenhada por pontos [z, y]
  const sh = new THREE.Shape(pts.map(([z,y]) => new THREE.Vector2(z,y)));
  const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), materialLocal(new THREE.MeshLambertMaterial({ color:c, side:THREE.DoubleSide, transparent:opacity<1, opacity })));
  const g = group(parent, side*.4, .72, 0); m.rotation.y = -Math.PI/2; g.add(m); g.rotation.z = -side*.22; return g;
}
// Pontas arredondadas para escamas, penas, labaredas e barbatanas.
function petala3D(p,c,x,y,z,r,h,rx=0,rz=0){
  const m=ball(p,c,x,y,z,r*.88,h*.5,r*.68);
  shapeMini(m,.94,.53);
  m.rotation.set(rx,0,rz);
  return m;
}
function materialLocal(material){
  material.userData.exclusivoMini=true;
  return material;
}
function liberarGeometrias(root){
  const unicas=new Set();
  root.traverse(o=>{
    if(o.isInstancedMesh) o.dispose();
    if(o.isMesh&&!o.geometry.userData.miniCompartilhada&&o.geometry!==HEAD_SHELL) unicas.add(o.geometry);
  });
  for(const geo of unicas) geo.dispose();
}

export { materialLocal, afina, asa, capsula, cone, furMat, liberarGeometrias, petala3D };
