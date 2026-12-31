// Diagnóstico local. Nenhuma amostra é gravada no save.
const limite = 24000;
const nomes = {room:'Petshop', beds:'Almofadas', pad:'Tapete', desk:'Mesa', screen:'Monitor',
  care:'Cuidados', out:'Rua', wash:'Banho', bath:'Banheira', printer:'Impressora', board:'Mural',
  place:'Vagas', pc:'Computador', menu:'Menu', treino:'Treino', provador:'Provador'};
const arred = n => Math.round(n*100)/100;
const media = a => a.reduce((s,n)=>s+n,0)/a.length;
const mostrar = n => n==null?'—':n.toLocaleString('pt-BR',{maximumFractionDigits:1});
let sessao=null, painel, relogio, versao='navegador';
export let medindo=false;

function resumo(ms){
  if (!ms.length) return null;
  const a=ms.slice().sort((a,b)=>a-b);
  const percentil=p=>arred(a[Math.ceil(a.length*p)-1]);
  return {intervalos:a.length, fps:arred(1000/media(a)), baixo1:arred(1000/media(a.slice(-Math.ceil(a.length/100)))),
    mediaMs:arred(media(a)), p95:percentil(.95), p99:percentil(.99), maiorMs:percentil(1),
    acima50:a.filter(t=>t>50).length, acima100:a.filter(t=>t>100).length};
}

function iniciar(){
  const agora=performance.now();
  sessao={inicio:agora, fim:null, data:new Date().toISOString(), janela:[innerWidth,innerHeight,devicePixelRatio],
    quadros:0, quadrosValidos:0, soma:0, pior:0, lentos:0, muitoLentos:0, amostras:[], anterior:0, volta:0, ciclos:0, interfaceMs:0, eventos:[], erros:0, extras:{}, vista:null,
    memoria:null, descartados:0, ultimaCena:null};
  medindo=true;
  addEventListener('error',erro);
  addEventListener('unhandledrejection',erro);
  document.addEventListener('visibilitychange',visibilidade);
  relogio=setTimeout(parar,60000);
  atualizar();
}
function parar(){
  if(!medindo) return;
  medindo=false;
  sessao.fim=performance.now();
  sessao.resultado=resumo(sessao.amostras.map(a=>a.dt));
  clearTimeout(relogio);
  removeEventListener('error',erro);
  removeEventListener('unhandledrejection',erro);
  document.removeEventListener('visibilitychange',visibilidade);
  atualizar();
}
function visibilidade(){
  marco(document.hidden?'Janela oculta':'Janela visível');
  sessao.anterior=0;
}
function erro(e){
  sessao.erros++;
  // Não registrar mensagens, caminhos locais, nomes de bichinhos ou pilhas.
  const tipo=['TypeError','SyntaxError','ReferenceError','RangeError'].find(t=>t===(e.error||e.reason)?.name);
  marco(tipo || e.type, {linha:e.lineno||null});
}
export function marco(evento,dados){
  if(!medindo) return;
  const s=sessao;
  if(s.eventos.length>=300){s.eventos.shift();s.descartados++;}
  s.eventos.push({ms:arred(performance.now()-s.inicio),evento,...dados});
}

export function iniciarCiclo(){
  sessao.volta=performance.now();
  if(!document.hidden) sessao.ciclos++;
}
export function registrarInterface(inicio){
  sessao.interfaceMs+=performance.now()-inicio;
}
export function alvoZoom(vista){
  if(!medindo) return;
  sessao.vista=vista;
  sessao.zoom=performance.now();
  marco('Câmera · '+(nomes[vista]||vista));
}
export function fimZoom(){
  if(!medindo || sessao.zoom==null) return;
  marco('Câmera estabilizada · '+(nomes[sessao.vista]||sessao.vista),{duracaoMs:arred(performance.now()-sessao.zoom)});
  sessao.zoom=null;
}
export function medirExtra(tipo,r,sc,cam){
  if(!medindo) return r.render(sc,cam);
  const antes=performance.now();
  r.render(sc,cam);
  const e=sessao.extras[tipo] ||= {desenhos:0,chamadas:0,triangulos:0,tempoMs:0};
  e.desenhos++;
  e.chamadas+=r.info.render.calls;
  e.triangulos+=r.info.render.triangles;
  e.tempoMs+=performance.now()-antes;
}
export function foto(r){
  if(!medindo) return r.domElement.toDataURL();
  const antes=performance.now(), imagem=r.domElement.toDataURL();
  marco('Miniatura criada',{conversaoMs:arred(performance.now()-antes)});
  return imagem;
}

// O Three r160 zera os contadores depois das sombras. Contar o desenho
// inteiro apenas nesta chamada e restaurar a configuração até em caso de erro.
export function desenhar(r,scene,camera,cena,animais,particulas){
  const s=sessao, info=r.info, auto=info.autoReset;
  const inicio=performance.now();
  info.autoReset=false;
  try{
    info.reset();
    r.render(scene,camera);
  } finally {
    info.autoReset=auto;
  }
  const fim=performance.now();
  if(document.hidden){s.anterior=0;return;}
  const dt=s.anterior?inicio-s.anterior:0;
  s.anterior=inicio;
  s.quadros++;
  s.memoria={...info.memory};
  if(s.ultimaCena!==cena){marco('Cena · '+(nomes[cena]||cena));s.ultimaCena=cena;}
  if(dt>0){
    s.soma+=dt;
    s.pior=Math.max(s.pior,dt);
    if(dt>50) s.lentos++;
    if(dt>100) s.muitoLentos++;
    const amostra={dt,cena,ms:arred(inicio-s.inicio),chamadas:info.render.calls,triangulos:info.render.triangles,
      logica:inicio-s.volta,desenho:fim-inicio,animais,particulas};
    s.amostras[s.quadrosValidos%limite]=amostra;
    s.quadrosValidos++;
    s.ultima=amostra;
  }
}
function relatorio(){
  const s=sessao, lista=s.amostras, cenas={};
  const picos=lista.slice().sort((a,b)=>b.dt-a.dt).slice(0,10).map(a=>({
    fimMs:a.ms,intervaloMs:arred(a.dt),cenaNoFim:nomes[a.cena]||a.cena,
    logicaMs:arred(a.logica),envioDesenhoMs:arred(a.desenho),chamadas:a.chamadas
  }));
  for(const a of lista) (cenas[a.cena] ||= []).push(a);
  function resumir(itens){
    if(!itens.length) return null;
    const avg=k=>arred(media(itens.map(a=>a[k])));
    return {...resumo(itens.map(a=>a.dt)), chamadasMedias:avg('chamadas'), triangulosMedios:avg('triangulos'),
      logicaMediaMs:avg('logica'), envioDesenhoMedioMs:avg('desenho'),
      maxAnimais:Math.max(...itens.map(a=>a.animais)), maxParticulas:Math.max(...itens.map(a=>a.particulas))};
  }
  return {rainy:versao,inicio:s.data,duracaoMs:arred((s.fim??performance.now())-s.inicio),janelaInicial:s.janela,
    nota:'Intervalos entre desenhos 3D da cena principal, incluindo sombras. O fundo coberto pode rodar a 24 FPS. Tempos de CPU incluem espera do driver. GPU e apresentação física não medidas. Janela oculta excluída.',
    ciclosVisiveis:s.ciclos,desenhos:s.quadros,maioresIntervalos:picos,
    avisosEMouseMsPorCiclo:s.ciclos?arred(s.interfaceMs/s.ciclos):null,
    intervalosDescartados:(s.quadrosValidos||0)-lista.length,geral:resumir(lista),
    porCena:Object.fromEntries(Object.entries(cenas).map(([k,a])=>[nomes[k]||k,resumir(a)])),
    recursosFinais:s.memoria,extras:s.extras,erros:s.erros,eventosDescartados:s.descartados,eventos:s.eventos};
}
function exportar(){
  if(!sessao) return;
  const blob=new Blob([JSON.stringify(relatorio(),null,2)],{type:'application/json'});
  const link=document.createElement('a');
  link.download='Rainy-desempenho-'+sessao.data.replace(/[:.]/g,'-')+'.json';
  link.href=URL.createObjectURL(blob);
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}
const campos=['FPS recente','FPS médio','1% low','Quadro médio','P95','P99','Maior pausa','> 50 ms',
  'Chamadas','Triângulos','Geometrias','Texturas','Bichinhos','Partículas','Erros','> 100 ms'];
function atualizar(){
  if(!painel) return;
  const s=sessao, a=s?.ultima;
  const t=s?((s.fim??performance.now())-s.inicio)/1000:0;
  const q=id=>painel.querySelector('#'+id);
  q('perfEstado').textContent=medindo?'Medindo · '+Math.max(0,Math.ceil(60-t))+' s restantes':s?'Teste encerrado · '+mostrar(t)+' s':'Pronto para medir';
  q('perfBar').value=Math.min(60,t);
  q('perfIniciar').textContent=medindo?'Parar teste':'Iniciar teste de 60 s';
  q('perfZerar').disabled=!s;
  q('perfExportar').disabled=!s;
  q('perfCena').textContent=s?(nomes[s.ultimaCena]||'Aguardando cena')+' · '+s.quadros+' desenhos':'Abra as áreas que deseja testar.';
  const recentes=[];
  if(s) for(let i=1;i<=Math.min(60,s.quadrosValidos);i++)
    recentes.push(s.amostras[(s.quadrosValidos-i)%limite].dt);
  const stats=medindo?null:s?.resultado;
  const vals=[recentes.length?1000/media(recentes):null,
    stats?.fps??(s?.soma>0?1000*s.quadrosValidos/s.soma:null),stats?.baixo1,stats?.mediaMs??(s?.soma>0?s.soma/s.quadrosValidos:null),
    stats?.p95,stats?.p99,s?.pior,s?.lentos,a?.chamadas,a?.triangulos,s?.memoria?.geometries,s?.memoria?.textures,a?.animais,a?.particulas,s?.erros,s?.muitoLentos];
  painel.querySelectorAll('.perfGrid b').forEach((el,i)=>{
    el.textContent=mostrar(vals[i])+(vals[i]!=null&&i>=3&&i<=6?' ms':'');
  });
}
export function montarMonitor(box){
  painel=box.querySelector('[data-panel="4"]');
  painel.innerHTML=`<section><h4 id="perfEstado"></h4><progress max="60" value="0" id="perfBar" aria-label="Segundos de teste"></progress>
    <p id="perfCena"></p><button class="main" id="perfIniciar"></button>
    <div class="pair"><button id="perfZerar">Zerar</button><button id="perfExportar">Exportar JSON</button></div>
    <p>Durante o teste, feche o painel e jogue. Reabra para ver o resultado.</p></section>
    <section><h4>Fluidez da cena 3D</h4><div class="perfGrid"></div>
    <p>1% low, P95 e P99 aparecem no fim. Alguns menus limitam o fundo a 24 FPS.</p></section>
    <section><h4>Último quadro e recursos</h4><div class="perfGrid"></div>
    <p>Inclui sombras. O relatório separa as cenas, miniaturas, treino e provador. Nenhum dado do save é exportado.</p></section>`;
  painel.querySelectorAll('.perfGrid').forEach((el,i)=>{
    el.innerHTML=campos.slice(i*8,i*8+8).map(k=>'<div>'+k+'<b>—</b></div>').join('');
  });
  const q=id=>painel.querySelector('#'+id);
  q('perfIniciar').onclick=()=>{
    if(medindo) parar();
    else {
      iniciar();
      window.rainy?.info?.().then(x=>{versao=x.version}).catch(()=>{versao='indisponível'});
    }
  };
  q('perfZerar').onclick=()=>{parar();sessao=null;atualizar()};
  q('perfExportar').onclick=exportar;
  atualizar();
  return atualizar;
}
