import { criarCacheSombras } from './sombras.js';
import * as THREE from 'three';

// A câmera efetiva, inclusive durante um zoom, define os seis planos.
// Nunca usar o destino do zoom para decidir o que já pode sair da tela.
export function criarVisibilidade(scene,camera,sol,renderer){
  const sombras=criarCacheSombras(sol);
  renderer.domElement.addEventListener('webglcontextrestored',sombras.invalidar);
  const volume=new THREE.Frustum(), projecao=new THREE.Matrix4();
  const centro=new THREE.Vector3(), ext=new THREE.Vector3(), limites=new WeakMap();
  const direcao=new THREE.Vector3();
  const inclinacao=new Float64Array(6), ocultos=[];

  function contribui(obj){
    // O Three já trata sprites, partículas e linhas. Não adivinhar limites
    // de objetos que usam outra forma de desenho ou deformação de vértices.
    if(!obj.isMesh || !obj.frustumCulled || obj.isSkinnedMesh || obj.morphTargetInfluences) return true;
    if(obj.material.visible===false) return false;
    const fonte=obj.isInstancedMesh ? obj : obj.geometry;
    // Uma esfera para a parede inteira cobria até as câmeras mais próximas.
    // A caixa acompanha escala, rotação e peças desenhadas com instâncias.
    // As peças e os lotes têm vértices locais fixos. Somente a matriz muda.
    let local=limites.get(fonte);
    if(!local){
      if(!fonte.boundingBox) fonte.computeBoundingBox();
      const caixa=fonte.boundingBox;
      local={centro:caixa.getCenter(new THREE.Vector3()),meio:caixa.getSize(new THREE.Vector3()).multiplyScalar(.5)};
      limites.set(fonte,local);
    }
    centro.copy(local.centro).applyMatrix4(obj.matrixWorld);
    // Projetar os três eixos da meia-caixa evita transformar oito cantos.
    const e=obj.matrixWorld.elements, {x,y,z}=local.meio;
    ext.set(Math.abs(e[0])*x+Math.abs(e[4])*y+Math.abs(e[8])*z,
            Math.abs(e[1])*x+Math.abs(e[5])*y+Math.abs(e[9])*z,
            Math.abs(e[2])*x+Math.abs(e[6])*y+Math.abs(e[10])*z);
    // A peça e sua sombra formam um segmento com espessura. Intersectar
    // os intervalos dos planos até abaixo do piso, com margem para o PCF.
    let inicio=0, fim=obj.castShadow ? Math.max(0,centro.y+ext.y+1.25) : 0;
    for(let i=0;i<6;i++){
      const plano=volume.planes[i], normal=plano.normal;
      const raio=Math.abs(normal.x)*ext.x+Math.abs(normal.y)*ext.y+Math.abs(normal.z)*ext.z;
      const d=plano.distanceToPoint(centro)+raio+.25, passo=inclinacao[i];
      if(d<0){
        if(passo<=0) return false;
        inicio=Math.max(inicio,-d/passo);
      }else if(passo<0) fim=Math.min(fim,-d/passo);
      if(inicio>fim) return false;
    }
    return true;
  }

  function filtrar(obj){
    // Na vista geral, deixar os moradores no centro para o descarte nativo.
    // Esse atalho só mantém objetos. Nunca esconde uma parte pelo pivô.
    if(obj.userData.id==='animal'){
      centro.set(0,1,0).applyMatrix4(obj.matrixWorld);
      let central=true;
      for(const plano of volume.planes) if(plano.distanceToPoint(centro)<1){ central=false; break; }
      if(central) return true;
    }
    let manter=!obj.isGroup && contribui(obj);
    // Testar a pose atual com acessórios. Guardar só a raiz de cada ramo
    // descartado, sem reativar roupas, olhos ou decorações já ocultas.
    const marca=ocultos.length;
    for(const filho of obj.children){
      if(!filho.visible) continue;
      if(filtrar(filho)) manter=true;
      else ocultos.push(filho);
    }
    if(!manter) ocultos.length=marca;
    return manter;
  }
  function restaurar(sucesso=false){
    sombras.finalizar(sucesso);
    for(const obj of ocultos) obj.visible=true;
    ocultos.length=0;
  }
  scene.onBeforeRender=(_r,_s,cam)=>{
    if(cam!==camera){ sombras.invalidar(); return; }
    if(!_r.shadowMap.enabled || !_r.shadowMap.autoUpdate){ sombras.invalidar(); return; }
    direcao.subVectors(sol.target.position,sol.position);
    if(direcao.y>=0){ sombras.invalidar(); return; }
    direcao.divideScalar(-direcao.y);
    volume.setFromProjectionMatrix(projecao.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
    for(let i=0;i<6;i++) inclinacao[i]=volume.planes[i].normal.dot(direcao);
    filtrar(scene);
    for(const obj of ocultos) obj.visible=false;
    sombras.preparar(scene,camera);
  };
  scene.onAfterRender=()=>restaurar(true);
  return restaurar;
}
