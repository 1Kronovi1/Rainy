import * as THREE from 'three';
import { mat, coresFixas } from './base.js';

// Só filhos diretos de um mesmo pivô. A animação do pai move o lote inteiro,
// sem recalcular posições individuais nos quadros seguintes.
export function instanciar(pai,aceitar=()=>true){
  const lotes=new Map();
  for(const p of pai.children){
    const trico=p.userData.knit;
    if(!p.isMesh || p.isInstancedMesh || !p.visible || p.children.length ||
       (!trico && !coresFixas.has(p.material)) || p.material.transparent || !p.material.visible ||
       p.scale.x<=0 || p.scale.y<=0 || p.scale.z<=0 ||
       (!trico && Object.keys(p.userData).length) || !aceitar(p)) continue;
    const chave=p.geometry.id+'/'+p.castShadow+'/'+p.receiveShadow+'/'+(trico?p.material.id:'fixa');
    if(!lotes.has(chave)) lotes.set(chave,[]);
    lotes.get(chave).push(p);
  }
  for(const pecas of lotes.values()){
    if(pecas.length<3) continue;
    const modelo=pecas[0], mesmaCor=pecas.every(p=>p.material===modelo.material);
    const lote=new THREE.InstancedMesh(modelo.geometry,mesmaCor?modelo.material:mat(0xffffff),pecas.length);
    lote.matrixAutoUpdate=false;
    lote.castShadow=modelo.castShadow;
    lote.receiveShadow=modelo.receiveShadow;
    pecas.forEach((p,i)=>{
      p.updateMatrix();
      lote.setMatrixAt(i,p.matrix);
      if(!mesmaCor) lote.setColorAt(i,p.material.color);
      pai.remove(p);
    });
    pai.add(lote);
  }
}

// Caixas estáticas de dimensões diferentes. Preservar normais, UVs, índices
// e o pai interativo original. Nunca atravessar a fronteira entre móveis.
export function unirFixas(pai,material){
  const pecas=pai.children.filter(m=>m.isMesh && !m.isInstancedMesh && m.material===material &&
    m.visible && !m.children.length && m.castShadow && m.receiveShadow);
  if(pecas.length<2 || material.transparent) return;
  const pos=[], norm=[], uv=[], indices=[];
  for(const m of pecas){
    m.updateMatrix();
    const g=m.geometry.clone().applyMatrix4(m.matrix);
    const inicio=pos.length/3;
    for(const v of g.attributes.position.array) pos.push(v);
    for(const v of g.attributes.normal.array) norm.push(v);
    for(const v of g.attributes.uv.array) uv.push(v);
    const n=g.index?.count ?? g.attributes.position.count;
    for(let i=0;i<n;i++) indices.push(inicio+(g.index?g.index.getX(i):i));
    pai.remove(m);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  const conjunto=new THREE.Mesh(geo,material);
  conjunto.matrixAutoUpdate=false;
  conjunto.castShadow=conjunto.receiveShadow=true;
  pai.add(conjunto);
}
