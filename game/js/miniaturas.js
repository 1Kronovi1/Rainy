// Fotos de 200 × 200. A chave guarda valores, nunca o morador ou o cartão.
import * as perf from './desempenho.js';

const cache=new Map(), fila=new Map(), desenhos=new Map();
const limite=12*1024*1024, orcamento=4;
let descansar=false, bytes=0, agendado=false, convertendo=false;

export function registrar(tipo,desenhar){ desenhos.set(tipo,desenhar); }
export function chave(...dados){ return encodeURIComponent(JSON.stringify([200,...dados])); }

function guardar(id,blob,url){
  // Estimativa conservadora da imagem decodificada mais o PNG.
  const custo=200*200*4+blob.size;
  cache.set(id,{url,custo});
  bytes+=custo;
  while(bytes>limite && cache.size>1){
    const antigo=cache.keys().next().value, foto=cache.get(antigo);
    cache.delete(antigo);
    bytes-=foto.custo;
    URL.revokeObjectURL(foto.url);
  }
}
function agendar(){
  if(agendado || convertendo || !fila.size) return;
  agendado=true;
  requestAnimationFrame(processar);
}
export function solicitar(id,receber){
  const foto=cache.get(id);
  if(foto){
    cache.delete(id);
    cache.set(id,foto);
    receber(foto.url);
    return;
  }
  let grupo=fila.get(id);
  if(!grupo){ grupo=new Set(); fila.set(id,grupo); }
  grupo.add(receber);
  agendar();
  return ()=>{
    grupo.delete(receber);
    if(!grupo.size && fila.get(id)===grupo) fila.delete(id);
  };
}
// O provador desenha no mesmo canvas. Se ele mudou durante a espera,
// refazer a foto pendente em vez de capturar a roupa de outra tela.
let revisao=0;
export function usarProvador(){ revisao++; }
function aguardarGPU(canvas,pronta){
  const gl=canvas.getContext('webgl2');
  const sinal=gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  if(!sinal) return pronta();
  gl.flush();
  function conferir(){
    if(gl.clientWaitSync(sinal,0,0)===gl.TIMEOUT_EXPIRED) return requestAnimationFrame(conferir);
    gl.deleteSync(sinal);
    pronta();
  }
  requestAnimationFrame(conferir);
}
function processar(){
  agendado=false;
  if(!fila.size) return;
  // Um desenho 3D é indivisível. Se ultrapassar 4 ms, devolver o quadro
  // seguinte ao jogo antes de começar outra foto.
  if(descansar){ descansar=false; agendar(); return; }
  const inicio=performance.now();
  const [id,grupo]=fila.entries().next().value;
  const [,tipo,...dados]=JSON.parse(decodeURIComponent(id));
  convertendo=true;
  const terminar=blob=>{
    try{
      // Uma aba fechada ou uma troca de roupa pode invalidar até a mesma chave.
      if(fila.get(id)!==grupo) return;
      fila.delete(id);
      if(!blob) return;
      const url = URL.createObjectURL(blob);
      guardar(id,blob,url);
      for(const receber of grupo) receber(url);
    }finally{
      grupo.clear();
      convertendo=false;
      agendar();
    }
  };
  try{
    const canvas=desenhos.get(tipo)(...dados), antes=performance.now();
    descansar=antes-inicio>orcamento;
    const versao=revisao;
    aguardarGPU(canvas,()=>{
      if(versao!==revisao || fila.get(id)!==grupo){
        convertendo=false;
        agendar();
        return;
      }
      const captura=performance.now();
      try{
        canvas.toBlob(blob=>{
          if(perf.medindo) perf.marco('Miniatura criada',{tipo,preparoEDesenhoMs:+(antes-inicio).toFixed(2),esperaMs:+(captura-antes).toFixed(2),conversaoMs:+(performance.now()-captura).toFixed(2)});
          terminar(blob);
        },'image/png');
      }catch(erro){
        terminar();
        console.error('Erro ao converter miniatura',erro);
      }
    });
  }catch(erro){
    terminar();
    console.error('Erro ao criar miniatura',erro);
  }
}

const visibilidade=new IntersectionObserver(lote=>{
  for(const {target:img,isIntersecting} of lote){
    if(!img.isConnected) continue;
    img.visivel=isIntersecting;
    img.atualizar();
  }
});

// O Chromium do Electron chama estes métodos também ao trocar o innerHTML.
class Miniatura extends HTMLImageElement {
  static observedAttributes=['data-mini'];
  connectedCallback(){ visibilidade.observe(this); }
  disconnectedCallback(){
    visibilidade.unobserve(this);
    this.visivel=false;
    this.atualizar();
  }
  attributeChangedCallback(){ this.atualizar(); }
  atualizar(){
    this.cancelar?.();
    this.cancelar=null;
    this.removeAttribute('src');
    const id=this.dataset.mini;
    if(!this.visivel || !id) return;
    this.cancelar=solicitar(id,url=>{
      this.cancelar=null;
      if(this.isConnected && this.dataset.mini===id && this.visivel) this.src=url;
    });
  }
}
customElements.define('foto-rainy',Miniatura,{extends:'img'});
