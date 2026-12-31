import { montarMonitor } from './desempenho.js';
import { ALL, DEBUG, RAR, rarOf } from './dados.js';
import { load, store } from './armazenamento.js';
import { BED_POS, beds } from './cenario.js';

export function iniciarDebug(contextoRainy){
  const { PET_NAMES, save, XP_ALTO, keyOf, newStats, rollPet, SHOP_REQ, rewardOf, SHOP, RARE, LEGEND, wearList, ITEMS, exp, toast, personKnock, knock, updateUI, earnCoins, mult, econ, levelUp, label, drawHud, drawPC, $, fmt, searchKey, ITEM, accept, openShop, food, triggers, eat, drawStatus, homes, shop, ACOL, wearOwned, openWear, members, groupTick, openFeed, flipCard, drawMissions, buyAcol, vagas, owned, found, queue } = contextoRainy;
  //=== [DEBUG] === console de testes (só existe com DEBUG)
  // Patamares do progresso aleatório: edite à vontade. Os números variam ±15% (menos nível do petshop).
  // casa = bichinhos nas almofadas; nv = nível deles [mín, máx]; up = upgrades de moedas/XP; itens = comprados na loja;
  // cinco = bichinhos que chegaram ao nível 5 desde o nível atual; cartaz = reencontros; convencidos = adotantes virados.
  const PATAMARES = [
    { nome:'1 · Início',                 loja:1, rescued:2,   adopted:0,   casa:1, nv:[1,1], coins:30,   pxp:20,   up:0,  itens:0,  cinco:0,  cartaz:0,  convencidos:0,  pop:20 },
    { nome:'2 · Início/intermediário',   loja:1, rescued:10,  adopted:4,   casa:3, nv:[1,3], coins:150,  pxp:100,  up:2,  itens:2,  cinco:0,  cartaz:0,  convencidos:0,  pop:35 },
    { nome:'3 · Avançado do nível 1',    loja:1, rescued:25,  adopted:15,  casa:4, nv:[2,4], coins:350,  pxp:250,  up:6,  itens:5,  cinco:2,  cartaz:2,  convencidos:2,  pop:50 },
    { nome:'4 · Fim do 1 / começo do 2', loja:2, rescued:45,  adopted:25,  casa:4, nv:[2,5], coins:500,  pxp:400,  up:12, itens:8,  cinco:1,  cartaz:4,  convencidos:4,  pop:60 },
    { nome:'5 · Nível 2 (meio)',         loja:2, rescued:90,  adopted:60,  casa:5, nv:[3,5], coins:1500, pxp:1500, up:25, itens:16, cinco:12, cartaz:8,  convencidos:8,  pop:70 },
    { nome:'6 · Nível 2 (avançado)',     loja:2, rescued:200, adopted:150, casa:5, nv:[3,5], coins:6000, pxp:7000, up:45, itens:28, cinco:35, cartaz:18, convencidos:20, pop:85 },
  ];
  if (DEBUG){
    const int = (a,b) => a + Math.floor(Math.random()*(b-a+1));
    const vary = v => Math.round(v*(.85 + Math.random()*.3));
    const petName = () => PET_NAMES[int(0, PET_NAMES.length-1)];
    // altera o save de teste e recarrega (evita mexer em animações e estados no meio)
    const apply = fn => {
      save();
      const j = load('jogo', {}), cat = new Set(load('catalogo', [])), nm = load('nomes', {});
      fn(j, cat, nm);
      contextoRainy.importing = true; store('jogo', j); store('catalogo', [...cat]); store('nomes', nm); location.reload();
    };
    const progOf = (lvl, extra={}) => ({ lvl, total:(Math.min(lvl,5)-1)*50, xp:(Math.min(lvl,5)-1)*50, base:lvl>5 ? XP_ALTO[lvl-6] : (lvl-1)*50, fed:+(lvl>1), drank:+(lvl>1), ...extra });
    const bedPet = (i, a, lvl, prog) => ({ i, key:keyOf(a), name:petName(), order:i+1, st:newStats(), pg:prog||progOf(lvl), calm:0, paid:false });

    function randomPet(i, t){
      const lvl = int(...t.nv), total = (lvl-1)*50 + (lvl>1 ? int(0,49) : int(0,40));
      const g = { lvl, total, fed:+(lvl>1), drank:+(lvl>1), fome:0, sede:0, passeio:0, bonus:int(0, lvl*3) };
      let xp = total;
      for (const k of ['fome','sede','passeio']){
        const want = int(0, lvl-1);
        while (g[k]<want){ const cost = g[k] ? 15*(g[k]+1) : 0; if (xp<cost) break; xp -= cost; g[k]++; }
      }
      g.xp = xp;
      return { ...bedPet(i, rollPet(), lvl, g), st:{ fome:int(55,100), sede:int(55,100), feliz:int(55,100), saude:int(80,100) } };
    }
    function randomize(n){
      const t = PATAMARES[n];
      apply((j, cat, nm) => {
        for (const k in nm) delete nm[k];
        cat.clear();
        // contadores, sempre cumprindo o SHOP_REQ dos níveis já comprados
        const num = { rescued:vary(t.rescued), adopted:vary(t.adopted), cartaz:vary(t.cartaz) };
        const req = {};
        for (let l=2; l<=t.loja; l++) for (const [label,,min] of SHOP_REQ[l].req()) req[label] = Math.max(req[label]||0, min);
        num.adopted = Math.max(num.adopted, req['Adoções']||0);
        num.rescued = Math.max(num.rescued, req['Pets acolhidos']||0, num.adopted + t.casa);
        const got = Array.from({ length:num.rescued }, () => rollPet());
        const beds = Array.from({ length:t.casa }, (_,i) => randomPet(i, t));
        beds.forEach((b,i) => { got[i] = ALL.find(a => keyOf(a)===b.key); (nm[b.key] ||= []).push(b.name); });
        got.forEach(a => cat.add(keyOf(a)));
        const worth = v => got.filter(a => rewardOf(keyOf(a))===v).length;
        const lv5s = beds.filter(b => b.pg.lvl===5).length;
        // itens: os baratos tendem a ser comprados antes
        const owned = SHOP.filter(i => i[3]).map(i => [i, i[3]*(.3+Math.random()*1.4)]).sort((a,b) => a[1]-b[1]).slice(0, t.itens).map(x => x[0]);
        const skin = {}, dec = {};
        for (const [id,type] of owned) if (type==='deco') dec[id] = true; else skin[type] = id;
        const ignored = [...new Set(Array.from({ length:Math.round(num.rescued/8) }, () => keyOf(rollPet())))]
          .filter(k => !cat.has(k)).map(key => ({ key, name:petName() }));
        Object.assign(j, {
          coins:vary(t.coins), rescued:num.rescued, adopted:num.adopted, pop:Math.min(100, vary(t.pop)), shut:0,
          econ:{ c:vary(t.up), x:vary(t.up), pxp:vary(t.pxp) },
          shop:{ l:t.loja, five:Math.max(t.cinco, t.loja===1 ? lv5s : 0), rare:worth(RARE), leg:worth(LEGEND), turned:t.convencidos },
          owned:owned.map(i => i[0]), skin, dec, beds, queue:[], exp:{}, food:{}, wearOwned:[],
          lost:{ ignored, found:num.cartaz, usedMsg:num.cartaz>0, usedAd:n>2 },
        });
      });
    }
    function maxAll(){
      apply(j => {
        j.econ = { ...j.econ, c:100, x:100 };
        j.wearOwned=wearList.map(w=>w.id);
        j.shop = { ...j.shop, l:5 }; j.exp = { ...j.exp, acol:true, lock:true };
        for (const b of j.beds||[]) b.pg = { ...b.pg, lvl:10, base:XP_ALTO[4], total:Math.max(200, b.pg?.total||0), xp:Math.max(1000, b.pg?.xp||0), fed:1, drank:1, fome:10, sede:10, passeio:10, saude:10, v10:1 };
      });
    }
    function unlockAll(){
      apply((j, cat) => {
        ALL.forEach(a => cat.add(keyOf(a)));
        j.owned = SHOP.filter(i => i[3]).map(i => i[0]); j.exp = { ...j.exp, acol:true };
        j.food = { own:ITEMS.map(i => i.id), stock:Object.fromEntries(ITEMS.map(i => [i.id, 50])), cnt:{} };
        j.shop = { ...j.shop, l:5 };
      });
    }
    // area: 0 a 4 = almofada; 'fila' = fila/tapete
    function putPet(area, idx, lvl){
      apply((j, cat) => {
        const a = ALL[idx]; cat.add(keyOf(a));
        if (area==='fila') j.queue = [...(j.queue||[]), keyOf(a)].slice(0, 10);
        else j.exp = { ...j.exp, acol:exp.acol || +area>=5 || lvl>5 }, j.beds = [...(j.beds||[]).filter(b => b.i!==+area), bedPet(+area, a, lvl)];
      });
    }
    function removePet(area){
      apply(j => {
        if (area==='tudo'){ j.beds = []; j.queue = []; }
        else if (area==='fila') j.queue = [];
        else j.beds = (j.beds||[]).filter(b => b.i!==+area);
      });
    }
    function forceKnock(kind, idx){
      if (contextoRainy.visitor || contextoRainy.guest) return toast('Já tem alguém na porta');
      if (kind==='pessoa'){ if (!beds.some(b => b.animal)) return toast('Coloque um bichinho numa almofada antes'); personKnock(); }
      else knock(idx==='' ? undefined : +idx, true);
      updateUI();
    }
    function give(kind, v, area){
      if (!(v>0)) return toast('Digite um valor maior que zero');
      if (kind==='coins') earnCoins(v/mult(econ.c));        // divide para dar o valor exato
      else if (kind==='pxp') econ.pxp += Math.round(v);
      else {
        const list = beds.filter((b,i) => b.animal && (area==='tudo' || i===+area)).map(b => b.animal);
        if (!list.length) return toast('XP do bichinho: escolha uma almofada ocupada ou "todas"');
        for (const n of list){ n.prog.xp += Math.round(v); n.prog.total += Math.round(v); n.prog.base += Math.round(v); n.prog.fed = n.prog.drank = 1; levelUp(n); label(n); }
      }
      save(); drawHud(); drawPC(); updateUI(); toast('Feito');
    }
    function closeShop(min){
      contextoRainy.shutUntil = Date.now() + Math.max(1, Math.min(99, min||1))*60000; contextoRainy.signTurn = Math.PI; $('shut').hidden = true; save(); updateUI();
    }

    const opt = (v,t) => `<option value="${v}">${t}</option>`;
    const petOpts = ALL.map((a,i) => opt(i, `${ {gato:'Felino',cachorro:'Canino',ave:'Ave'}[a.sp] } · ${a.breed} · ${a.mut} (${RAR[rarOf(a)].nome})`)).join('');
    const areas = BED_POS.map((_,i) => opt(i, 'Almofada '+(i+1))).join('');
    const box2 = document.createElement('div'); box2.id = 'dbg';
    box2.innerHTML = `<style>
    #dbg{position:fixed;inset:12px auto auto 12px;z-index:9999;width:min(412px,calc(100vw - 24px));max-height:calc(100vh - 24px);display:flex;flex-direction:column;color:#49364e;background:#fff8f3;border:3px solid #f2a7b8;border-radius:22px;box-shadow:0 10px 40px #29163355;font-size:14px;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}
    #dbg header,#dbg nav,#dbg section,#dbg footer,#dbg label{display:flex;gap:8px}
    #dbg header{align-items:center;background:#ffe3eb;padding:12px 14px;color:#a33256;flex:none}
    #dbg h3{font-size:20px;margin-right:auto}
    #dbg kbd{font:600 12px Fredoka,sans-serif;padding:5px 8px;background:white;border-radius:9px}
    #dbg :is(button,select,input){min-width:0;font:600 14px Fredoka,sans-serif;color:#604569;border:0;border-radius:11px;padding:9px;box-shadow:none;margin:0}
    #dbg :is(select,input){width:100%;background:white;border:2px solid #ebdfe6;font-weight:500}
    #dbg button{background:#efe7f6;transition:background .15s,transform .15s}
    #dbg button:hover{background:#e1d2f0;transform:translateY(-1px)}
    #dbg button.main{background:#c83c68;color:white}
    #dbg button.main:hover{background:#aa3057}
    #dbg button.warn{background:#ffe5e7;color:#a52b47}
    #dbg button.warn:hover{background:#ffcbd3}
    #dbg button:disabled{opacity:.52;transform:none;cursor:default}
    #dbg header button .ico{stroke:currentColor}
    #dbg header button{background:white;color:#ad395e;padding:6px 9px}
    #dbg nav{display:grid;grid-template-columns:repeat(4,1fr);padding:10px 12px 0;gap:4px;flex:none}
    #dbg nav button{font-size:13px;padding:9px 2px;background:transparent}
    #dbg nav button[aria-pressed=true]{color:white;background:#8260a6}
    #dbg nav button:hover{background:#ecdffa;color:#593d78}
    #dbg main{overflow:auto;min-height:100px;padding:12px;scrollbar-width:thin;scrollbar-color:#e6a6ba transparent}
    #dbg section,#dbg label{flex-direction:column;gap:6px}
    #dbg section{border:1px solid #eedbe2;background:white;padding:10px;border-radius:16px}
    #dbg section+section{margin-top:10px}
    #dbg label{font-weight:600;gap:4px}
    #dbg h4{font-size:16px;color:#ac3459}
    #dbg p,#dbg footer{font-size:13px;color:#78617a;line-height:1.35}
    #dbg .pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
    #dbg .wide{grid-column:1/-1}
    #dbg footer{flex:none;padding:9px 15px;background:#f4eaf4;align-items:center}
    #dbg footer b{color:#654078}
    #dbg:has(#dbgBody[hidden]){width:max-content}
    #dbg:has(#dbgBody[hidden]) :is(nav,footer,kbd){display:none}
    #dbg #dbgTarget{background:#f6effb;padding:10px;border-radius:13px;margin-bottom:10px}
    #dbg #dbgTarget select{border-color:#e3d3ef}
    #dbg #dbgLive{margin-left:auto;font-weight:600;white-space:nowrap}
    #dbg [data-page="4"]{grid-column:1/-1;padding:6px}
    #dbg #perfBar{width:100%;height:9px;accent-color:#c83c68}
    #dbg .perfGrid{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
    #dbg .perfGrid div{background:#f6f0fa;border-radius:10px;padding:7px 2px;text-align:center;font-size:12px;color:#6e5279}
    #dbg .perfGrid b{display:block;color:#492e53;font-size:16px;margin-top:3px}
    #dbg .perfGrid div:first-child{background:#ffe5ed}
    #dbg [data-panel="4"] p{font-size:12px}
  </style>
  <header><h3>Testes do Rainy</h3><kbd>Ctrl + Shift + D</kbd><button id="dbgToggle" aria-label="Recolher painel">−</button><button id="dbgExit" aria-label="Fechar painel">✕</button></header>
  <nav aria-label="Categorias de teste">${['Bichinhos','Efeitos','Petshop','Progresso','Desempenho'].map((t,i)=>`<button data-page="${i}">${t}</button>`).join('')}</nav>
  <main id="dbgBody">
    <label id="dbgTarget">Área selecionada<select id="dbgArea">${areas}${opt('fila','Fila / tapete')}${opt('tudo','Todas as áreas')}</select></label>
    <div data-panel="0">
      <section><h4>Colocar um bichinho</h4>
        <input id="dbgFind" type="search" placeholder="Buscar por raça, mutação ou raridade" aria-label="Buscar bichinho">
        <select id="dbgPet" aria-label="Bichinho">${petOpts}</select>
        <div class="pair"><select id="dbgLvl" aria-label="Nível">${Array.from({length:10},(_,i)=>opt(i+1,'Nível '+(i+1))).join('')}</select><button id="dbgPut" class="main">Colocar</button></div>
        <p id="dbgPlaceNote"></p><button id="dbgDel" class="warn">Remover da área</button>
      </section>
      <section><h4>Raridade</h4><select id="dbgRar" aria-label="Raridade">${RAR.slice(0,6).map((x,i)=>opt(i,x.nome)).join('')}</select>
        <div class="pair"><button id="dbgBorder">Prévia da borda</button><button id="dbgRoll">Testar sorteio</button></div></section>
    </div>
    <div data-panel="1">
      <section><h4>Efeito de grupo</h4><p>Escolha uma almofada ocupada em um grupo ativo.</p>
        <select id="dbgFx" aria-label="Efeito">${ITEMS.filter(i=>['cel','leite','suco','cha','rev','elix','poc'].includes(i.id)).map(i=>opt(i.id,i.nome)).join('')}</select>
        <p id="dbgExplain"></p><button id="dbgFire" class="main">Disparar efeito</button>
        <div class="pair"><button id="dbgGroup">Rever aviso de grupo</button><button id="dbgNotices">Testar quatro avisos</button>
        <button id="dbgHungry">Fome e sede de todos em 25%</button><button class="warn" id="dbgFxOff">Zerar efeitos</button></div></section>
      <section><h4>Despensa</h4><p>Define a quantidade de cada ração e bebida.</p>
        <div class="pair"><button id="dbgFood">50 porções</button><button id="dbgLow">6 porções</button><button class="wide warn" id="dbgNoFood">Esvaziar despensa</button></div></section>
    </div>
    <div data-panel="2">
      <section><h4>Visita à porta</h4><select id="dbgKind" aria-label="Visitante">${opt('animal','Bichinho')}${opt('pessoa','Pessoa')}</select>
        <select id="dbgKnockPet" aria-label="Bichinho na porta">${opt('','Aleatório')}${petOpts}</select>
        <div class="pair"><button id="dbgKnock" class="main">Bater à porta</button><button id="dbgAccept">Levar para dentro</button></div></section>
      <section><h4>Horário do petshop</h4><label>Tempo fechado em minutos (1 a 99)<input id="dbgMin" type="number" value="5" min="1" max="99"></label>
        <div class="pair"><button id="dbgOpen">Abrir agora</button><button id="dbgClose">Fechar por 5 min</button></div></section>
      <section><h4>Acolchoado</h4><div class="pair"><button class="wide" id="dbgReq">Cumprir requisitos</button><button id="dbgAcol">Alternar</button><button id="dbgLock">Rever cadeado</button></div></section>
    </div>
    <div data-panel="3">
      <section><h4>Adicionar moedas ou XP</h4><p>A área selecionada vale apenas para o XP dos bichinhos.</p>
        <input id="dbgValue" type="number" aria-label="Quantidade" value="1000" min="1">
        <div class="pair"><button data-give="coins">Moedas</button><button data-give="pxp">XP do petshop</button><button class="wide main" data-give="xp">XP dos bichinhos</button></div></section>
      <section><h4>Melhorias</h4><div class="pair"><button id="dbgMax">Maximizar upgrades</button><button id="dbgUnlock">Desbloquear tudo</button></div></section>
      <section><h4>PetCessories</h4><div class="pair"><button id="dbgWearAll">Liberar 15 peças</button><button id="dbgWear">Abrir guarda-roupa</button></div></section><section><h4>Gerar progresso de teste</h4><p>Substitui o progresso atual por uma partida aleatória do patamar escolhido.</p><select id="dbgTier" aria-label="Patamar">${PATAMARES.map((t,i)=>opt(i,t.nome)).join('')}</select><button id="dbgRandom" class="warn">Substituir partida…</button></section>
    </div>
    <div data-panel="4" hidden></div>
  </main><footer><b>Altera a partida salva</b><span id="dbgLive"></span></footer>`;
    box2.hidden = true;
    document.body.append(box2);
    const q = id => box2.querySelector('#'+id);
    const atualizarMonitor=montarMonitor(box2);
    let page=0;
    function refreshDebug(){
      if(page===4) return atualizarMonitor();
      const area=q('dbgArea').value, n=beds[+area]?.animal;
      beds.forEach((b,i)=>{
        const a=b.animal, label=(i<5?'Almofada '+(i+1):'Acolchoado '+(i-4))+' · '+(a?(a.name||a.a.breed)+' · Nv '+a.prog.lvl:'Livre');
        if(q('dbgArea').options[i].text!==label) q('dbgArea').options[i].text=label;
      });
      q('dbgPut').disabled=area==='tudo'||!q('dbgPet').value;
      q('dbgPlaceNote').textContent=area==='tudo'?'Selecione uma vaga para colocar um bichinho.':n?'Colocar aqui substitui o bichinho atual e recarrega o jogo.':'Ao colocar um bichinho, o jogo recarrega.';
      q('dbgDel').textContent=area==='tudo'?'Remover todos os bichinhos e limpar a fila…':area==='fila'?'Limpar fila…':'Remover desta vaga…';
      q('dbgDel').disabled=!n && !['tudo','fila'].includes(area);
      q('dbgAcol').textContent=exp.acol?'Desativar':'Ativar';
      q('dbgLive').textContent=fmt(contextoRainy.coins)+' moedas · '+fmt(econ.pxp)+' XP';
    }
    function debugPage(i){
      page=i;
      for(const b of box2.querySelectorAll('[data-page]')) b.setAttribute('aria-pressed',+b.dataset.page===i);
      for(const p of box2.querySelectorAll('[data-panel]')) p.hidden=+p.dataset.panel!==i;
      box2.querySelector('footer').hidden=i===4;
      q('dbgTarget').hidden=i===2||i===4; q('dbgBody').scrollTop=0; refreshDebug();
    }
    for(const b of box2.querySelectorAll('[data-page]')) b.onclick=()=>debugPage(+b.dataset.page);
    q('dbgArea').onchange=refreshDebug;
    const options=Array.from(q('dbgPet').options);
    q('dbgFind').oninput=()=>{
      const text=searchKey(q('dbgFind').value);
      const matches=options.filter(o=>searchKey(o.text).includes(text));
      q('dbgPet').replaceChildren(...matches);
      if(!matches.length) q('dbgPet').add(new Option('Nenhum resultado',''));
      refreshDebug();
    };
    q('dbgKind').onchange=()=>q('dbgKnockPet').hidden=q('dbgAccept').disabled=q('dbgKind').value==='pessoa';
    q('dbgFx').onchange=()=>q('dbgExplain').textContent=ITEM[q('dbgFx').value].txt;
    q('dbgFx').onchange();
    q('dbgMin').oninput=()=>{
      const v=q('dbgMin').value;
      q('dbgClose').disabled=!v||!q('dbgMin').validity.valid;
      q('dbgClose').textContent='Fechar por '+(v||'…')+' min';
    };
    function collapseDebug(on){
      if(!on && page===4) atualizarMonitor();
      q('dbgBody').hidden=on; q('dbgToggle').textContent=on?'+':'−';
      q('dbgToggle').setAttribute('aria-label',on?'Expandir painel':'Recolher painel');
    }
    q('dbgToggle').onclick=()=>collapseDebug(!q('dbgBody').hidden);
    q('dbgExit').onclick=()=>box2.hidden=true;
    addEventListener('keydown',e=>{
      const shortcut=e.ctrlKey && e.shiftKey && e.code==='KeyD';
      if (!shortcut && (box2.hidden || e.key!=='Escape')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      if(e.repeat) return;
      box2.hidden=!box2.hidden;
      if(!box2.hidden){ collapseDebug(false); debugPage(page); }
    },true);
    setInterval(()=>{if(!box2.hidden && !q('dbgBody').hidden) refreshDebug()},1000);
    for (const ev of ['pointerdown','pointerup','click','keydown','wheel']) box2.addEventListener(ev,e=>e.stopPropagation());
    q('dbgKnock').onclick = () => forceKnock(q('dbgKind').value, q('dbgKnockPet').value);
    q('dbgAccept').onclick = () => contextoRainy.visitor ? accept() : toast('Não há animal na porta');
    q('dbgPut').onclick = () => {
      const area=q('dbgArea').value;
      if(beds[+area]?.animal && !confirm('Substituir o bichinho desta vaga e recarregar a partida?')) return;
      putPet(area,+q('dbgPet').value,+q('dbgLvl').value);
    };
    q('dbgDel').onclick = () => {
      const area=q('dbgArea');
      if(confirm('Remover bichinhos de "'+area.selectedOptions[0].text+'"? O jogo será salvo e recarregado.')) removePet(area.value);
    };
    for (const b of box2.querySelectorAll('[data-give]')) b.onclick = () => give(b.dataset.give, +q('dbgValue').value, q('dbgArea').value);
    q('dbgOpen').onclick = openShop;
    const famintos = () => { for (const b of beds) if (b.animal?.st) b.animal.st.fome = b.animal.st.sede = 25; save(); };
    q('dbgHungry').onclick = famintos;
    const despensa = v => { food.own = v===null ? [] : ITEMS.map(i => i.id); food.stock = v===null ? {} : Object.fromEntries(food.own.map(id => [id, v])); save(); drawPC(); contextoRainy.drawFeed(); toast('Feito'); };
    const fire = (area, id) => {
      const n = beds[+area]?.animal; if (!n) return toast('Escolha na área uma almofada ocupada');
      if (!food.grp[+(+area>=5)]) return toast('A área ainda não é um grupo (Acolchoado + um bichinho nível 6)');
      const t = ITEM[id].t, k = t==='r' ? 'fome' : 'sede';
      if (['cha','poc','suco'].includes(id)) n.rarTest = 4;       // lendários ainda não existem
      if (!food.own.includes(id)) food.own.push(id);
      food.stock[id] ||= 8; n.prog[t] = id; if (!triggers(+(+area>=5), t).includes(n)) toast('Limite: já há 2 com este tipo de efeito na área'); else toast(`Efeito: ${ITEM[id].nome}`); n.st[k] = 25; eat(n, k); save(); drawStatus();
    };
    const fxOff = () => { food.boost = 0; for (const n of homes()){ for (const k of ['th','tf','ts','tp','tx','el','rv']) n.prog[k] = 0; delete n.rarTest; } save(); };
    q('dbgNotices').onclick = () => { for(let i=1;i<=4;i++) toast('Aviso de teste '+i+' de 4'); };
    q('dbgFire').onclick = () => fire(q('dbgArea').value, q('dbgFx').value);
    q('dbgGroup').onclick = () => { food.grp = [false,false]; };
    q('dbgFxOff').onclick = fxOff;
    q('dbgFood').onclick = () => despensa(50); q('dbgLow').onclick = () => despensa(6); q('dbgNoFood').onclick = () => despensa(null);
    const acolReq = () => apply(j => { j.shop = { ...j.shop, l:Math.max(2, shop.l) }; j.exp = { ...j.exp, hold:60, don5:5, paid5:3 }; j.coins = Math.max(j.coins, ACOL.c); j.econ = { ...j.econ, pxp:Math.max(j.econ.pxp, ACOL.x) }; });
    const acolTog = () => apply(j => { j.exp = { ...j.exp, acol:!exp.acol }; if (!j.exp.acol) j.beds = j.beds.filter(b => b.i<5); });
    q('dbgReq').onclick = acolReq; q('dbgAcol').onclick = acolTog;
    q('dbgLock').onclick = () => apply(j => { j.exp = { ...j.exp, lock:false }; });
    const borda = (area, r) => { const n = beds[+area]?.animal; if (!n) return toast('Escolha na área uma almofada ocupada');
      n.rarTest = r; if (!n.name) n.name = 'Teste'; label(n); };   // só visual, não é salvo como raridade
    const sorteio = (k=10000) => { const c = Array(RAR.length).fill(0); for (let i=0;i<k;i++) c[rarOf(rollPet())]++; return c.map(v => +(v*100/k).toFixed(1)); };
    q('dbgBorder').onclick = () => borda(q('dbgArea').value, +q('dbgRar').value);
    q('dbgRoll').onclick = () => toast(sorteio().map((v,i) => v ? `${RAR[i].nome} ${v}%` : '').filter(Boolean).join(' · '), 8000);
    q('dbgClose').onclick = () => closeShop(+q('dbgMin').value);
    q('dbgWearAll').onclick=()=>{
      for(const w of wearList) if(!wearOwned.includes(w.id)) wearOwned.push(w.id);
      save();drawPC();toast('15 acessórios liberados!');
    };
    q('dbgWear').onclick=()=>{
      const n=beds[+q('dbgArea').value]?.animal;
      if(!n) return toast('Selecione uma almofada ocupada.');
      box2.hidden=true;openWear(n);
    };
    q('dbgMax').onclick = maxAll;
    q('dbgUnlock').onclick = unlockAll;
    q('dbgRandom').onclick = () => { const n = +q('dbgTier').value; if (confirm(`Substituir o SEU SAVE pelo patamar "${PATAMARES[n].nome}"?`)) randomize(n); };
    window.__debug = { food, ITEMS, fire, fxOff, members, groupTick, despensa, eat, openFeed, famintos, beds, flipCard, drawMissions, acolReq, acolTog, buyAcol, exp, vagas, borda, sorteio, forceKnock, putPet, removePet, give, closeShop, maxAll, unlockAll, randomize, PATAMARES,
      get dump(){ return { coins: contextoRainy.coins, rescued: contextoRainy.rescued, adopted: contextoRainy.adopted, econ, shop, shut:contextoRainy.shutUntil, owned:owned.size, found:found.size, beds:beds.map(b => b.animal && { key:keyOf(b.animal.a), pg:b.animal.prog }), queue:queue.length, care:!!contextoRainy.care, visitor:!!contextoRainy.visitor, guest:!!contextoRainy.guest, req:SHOP_REQ[shop.l]?.req() }; } };
  }
}
