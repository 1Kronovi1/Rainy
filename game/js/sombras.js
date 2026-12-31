import * as THREE from 'three';

// O mapa direcional depende da luz e dos objetos que projetam sombra.
// A câmera só muda a seleção desses objetos, já feita em visibilidade.js.
// Reutilizar o mapa inteiro evita combinar duas sombras na mesma superfície.
export function criarCacheSombras(sol){
  const sombra=sol.shadow, luz=new THREE.Matrix4(), alvo=new THREE.Matrix4();
  const projecao=new THREE.Matrix4(), registros=[];
  const ultimaPose=new THREE.Matrix4(), ultimaCamera=new THREE.Matrix4();
  let movimento=null;
  let valido=false, total=0, indice=0, igual=false, mapa=null, camadas=0;
  let anterior=true, ativo=false, seguro=true;
  function invalidar(){ valido=false; movimento=null; }

  function conferir(o){
    if(!o.castShadow) return;
    if(!o.isMesh){
      if(o.isLine || o.isPoints) seguro=false;
      return;
    }
    const m=o.material, g=o.geometry;
    // As peças do Rainy têm geometria local fixa. Para deformações ou
    // recortes animados, manter o caminho normal do Three.
    if(Array.isArray(m) || o.isSkinnedMesh || o.morphTargetInfluences ||
       o.customDepthMaterial || m.displacementMap || m.alphaTest || m.alphaHash){
      seguro=false;
      return;
    }
    let item=registros[indice++];
    if(!item) registros[indice-1]=item={matriz:new THREE.Matrix4()};
    const pos=g.attributes.position.version, inst=o.instanceMatrix?.version;
    if(item.id===o.id && item.geo===g.id && item.pos===pos && item.inst===inst &&
       item.quantidade===o.count && item.visivel===m.visible && item.lado===m.side &&
       item.sombra===m.shadowSide && item.camada===o.layers.mask && item.matriz.equals(o.matrixWorld)) return;
    if(item.id===o.id && !item.matriz.equals(o.matrixWorld)){
      movimento=o.matrixWorld;
      ultimaPose.copy(movimento);
    }
    igual=false;
    item.id=o.id; item.geo=g.id; item.pos=pos; item.inst=inst;
    item.quantidade=o.count; item.visivel=m.visible; item.lado=m.side;
    item.sombra=m.shadowSide; item.camada=o.layers.mask;
    item.matriz.copy(o.matrixWorld);
  }
  function preparar(cena,camera){
    // Se a última peça móvel ainda mudou, já sabemos que é preciso
    // redesenhar. Guardar só a matriz não retém o animal nem a geometria.
    // Uma troca de câmera exige escolher novamente as peças candidatas.
    if(movimento && ultimaCamera.equals(camera.matrixWorld) && !ultimaPose.equals(movimento)){
      ultimaPose.copy(movimento);
      valido=false;
      return;
    }
    movimento=null;
    ultimaCamera.copy(camera.matrixWorld);
    anterior=sombra.autoUpdate;
    ativo=true;
    igual=valido && mapa===sombra.map && !!mapa && camadas===camera.layers.mask &&
      luz.equals(sol.matrixWorld) && alvo.equals(sol.target.matrixWorld) &&
      projecao.equals(sombra.camera.projectionMatrix);
    valido=false;
    seguro=true;
    indice=0;
    cena.traverseVisible(conferir);
    if(seguro && igual && indice===total) sombra.autoUpdate=false;
    total=indice;
    camadas=camera.layers.mask;
    luz.copy(sol.matrixWorld); alvo.copy(sol.target.matrixWorld);
    projecao.copy(sombra.camera.projectionMatrix);
  }
  function finalizar(sucesso){
    if(!ativo) return;
    ativo=false;
    sombra.autoUpdate=anterior;
    mapa=sombra.map;
    valido=sucesso && seguro && anterior;
  }
  return {preparar,finalizar,invalidar};
}
