import { ALL } from './dados.js';
import { SFX } from './audio.js';
import { beds } from './cenario.js';

export function iniciarMissoes(contextoRainy){
  const { buyAcol, save, toast, drawHud, drawPC } = contextoRainy;
  //=== [NIVEL DO PETSHOP] ===
  //=== [MISSOES] === cards que viram, alfinete e tela de Missões
  const goalList = list => `<ul class="goals">${list.map(([t,h,n,u]) => { const v = Math.min(Math.floor(h),n), c = u==='coin' ? ' 🪙' : '';
    if (u==='breve') return `<li><b>${t}</b><span>Ainda não existe no jogo</span><i></i></li>`;
    return `<li class="${v>=n?'ok':''}"><b>${t}</b><span>${contextoRainy.fmt(v)}${c} / ${contextoRainy.fmt(n)}${c}${u==='segundos' ? ' segundos' : ''}</span><i><em style="width:${v/n*100}%"></em></i></li>`; }).join('')}</ul>`;
  const CARDS = {
    shop: { title:() => `Petshop nível ${SHOP_REQ[contextoRainy.shop.l+1] ? contextoRainy.shop.l+1 : contextoRainy.shop.l}`, has:() => !!SHOP_REQ[contextoRainy.shop.l+1], done:'Nível máximo',
      desc:() => `<p>Suba o seu petshop para o nível ${contextoRainy.shop.l+1}!</p><p>Libera ${contextoRainy.shop.l===1?'a pia, o banho e as parcerias':'uma surpresa'}.</p>`,
      goals:() => [...SHOP_REQ[contextoRainy.shop.l+1].req(), ['Juntar moedas',contextoRainy.coins,SHOP_REQ[contextoRainy.shop.l+1].c,'coin'], ['Juntar XP de Petshop',contextoRainy.econ.pxp,SHOP_REQ[contextoRainy.shop.l+1].x]],
      btn:() => `Subir de nível`, buy:() => buyShop() },
    acol: { title:() => 'Acolchoado', has:() => !contextoRainy.exp.acol, done:'Liberado',
      desc:() => '<p>Libere mais 5 espaços para bichinhos no petshop!</p><p>Eles também poderão evoluir até o nível 10, aprimorando a resistência à fome, à sede e ao mau humor.</p>',
      goals:() => contextoRainy.acolGoals(), btn:() => 'Comprar', buy:() => buyAcol() },
  };
  const flipped = new Set();
  const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l-1 6 4 4v2H6v-2l4-4zM12 15v6"/></svg>';
  const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m6-6-6 6 6 6"/></svg>';
  const ready = list => list.every(([,h,n]) => h>=n);
  const pinBtn = id => `<button class="pin${contextoRainy.exp.pins.includes(id)?' on':''}" data-pin="${id}" aria-label="Alternar missão fixada" data-tip="${contextoRainy.exp.pins.includes(id)?'Desafixar missão':'Fixar nas Missões'}">${PIN}</button>`;
  function flipCard(id){
    const d = CARDS[id];
    if (!d.has()) return `<div class="fcard"><div class="finner"><div class="face"><h3>${d.title()}</h3>${d.photo?.()||''}<p>${d.done}</p></div></div></div>`;
    const list = d.goals();
    const price = id==='shop' ? SHOP_REQ[contextoRainy.shop.l+1] : id==='acol' ? contextoRainy.ACOL : null;
    const [gold,xp] = price ? [price.c,price.x] : (d.cost || contextoRainy.ITEM[id].lib);
    const cost = [gold && contextoRainy.fmt(gold)+' 🪙',xp && contextoRainy.fmt(xp)+' XP'].filter(Boolean).join(' + ');
    return `<div class="fcard${flipped.has(id)?' flipped':''}" data-card="${id}"><div class="finner">
    <div class="face front">${pinBtn(id)}<h3>${d.title()}</h3>${d.desc()}<span class="sp"></span><small class="cost">${cost}</small>${ready(list)?`<button data-buy="${id}">${d.btn()}</button>`:''}<button data-flip="${id}">Ver missões →</button></div>
    <div class="face verso">${goalList(list)}</div></div>
    <div class="fbtns"><button data-flip="${id}" aria-label="Voltar">${BACK}</button>${pinBtn(id)}</div></div>`;
  }
  function bindCards(root){
    const on = (sel, fn) => root.querySelectorAll(sel).forEach(b => b.onclick = e => { e.stopPropagation(); fn(b); });
    on('[data-flip]', b => { const id = b.dataset.flip; flipped.has(id) ? flipped.delete(id) : flipped.add(id); b.closest('.fcard').classList.toggle('flipped', flipped.has(id)); });
    on('[data-pin]', b => { const id = b.dataset.pin, has = contextoRainy.exp.pins.includes(id); contextoRainy.exp.pins = has ? contextoRainy.exp.pins.filter(x => x!==id) : [...contextoRainy.exp.pins, id];
      document.querySelectorAll(`[data-pin="${id}"]`).forEach(x => { x.classList.toggle('on', !has); x.dataset.tip=has?'Fixar nas Missões':'Desafixar missão'; }); SFX.ding(); save(); if (!contextoRainy.$('missions').hidden) drawMissions(); });
    on('[data-buy]', b => CARDS[b.dataset.buy].buy());
  }
  // Só os objetivos visíveis mudam. Manter o cartão preserva foco, verso e rolagem.
  const progressoPC=new WeakMap();
  function atualizarObjetivos(root){
    for(const card of root.querySelectorAll('.fcard[data-card]')){
      const id=card.dataset.card, alvo=CARDS[id];
      if(!alvo?.has()) continue;
      const lista=alvo.goals(), html=goalList(lista);
      if(progressoPC.get(card)===html) continue;
      progressoPC.set(card,html);
      card.querySelector('.verso').innerHTML=html;
      const frente=card.querySelector('.front'), botao=frente.querySelector('[data-buy]');
      if(!ready(lista)) botao?.remove();
      else if(!botao){
        const novo=document.createElement('button');
        novo.dataset.buy=id;
        novo.textContent=alvo.btn();
        novo.onclick=e=>{e.stopPropagation();alvo.buy();};
        frente.querySelector('[data-flip]').before(novo);
      }
    }
  }
  let ultimoPainel;
  function drawMissions(){
    const box = contextoRainy.$('misList'), ids = contextoRainy.exp.pins.filter(id => CARDS[id]?.has());
    const html = ids.length ? ids.map(id => { const list = CARDS[id].goals();
      return `<div class="board">${pinBtn(id)}<h3>${CARDS[id].title()}</h3><span class="progressText">${list.filter(([,h,n])=>h>=n).length} de ${list.length} ${list.length===1?'objetivo concluído':'objetivos concluídos'}</span>${goalList(list)}${ready(list)?'<small>Tudo pronto! Compre no computador.</small>':''}</div>`; }).join('')
      : '<div class="blank"><strong>Nenhuma missão fixada</strong>Abra o Meu Petshop no computador e clique no alfinete de uma melhoria para acompanhar seus objetivos aqui.</div>';
    if(html===ultimoPainel) return;
    const top=box.scrollTop;
    contextoRainy.$('missionCount').textContent=ids.length===1?'1 fixada':ids.length+' fixadas';
    box.innerHTML=ultimoPainel=html;
    bindCards(box); box.scrollTop=top;
  }
  const RARE = 100, LEGEND = 150;   // usa as faixas de recompensa de RARITY
  const lv5 = () => Math.max(contextoRainy.shop.five, beds.filter(b => b.animal?.prog.lvl>=5).length);
  const SHOP_REQ = {
    2: { c:200, x:120, req:() => [['Pets acolhidos',contextoRainy.rescued,5], ['Adoções',contextoRainy.adopted,3], ['Pet no nível 5',lv5(),1]] },
    3: { c:600, x:400, req:() => [['Pets acolhidos',contextoRainy.rescued,15], ['Adoções',contextoRainy.adopted,10], ['Pets nível 4+ nas almofadas',beds.filter(b => b.animal?.prog.lvl>=4).length,5], ['Achados por cartaz',contextoRainy.lost.found,3]] },
    4: { c:1500, x:1000, req:() => [['Pets acolhidos',contextoRainy.rescued,40], ['Adoções',contextoRainy.adopted,35], ['Pets que chegaram ao nível 5 (desde o 3)',contextoRainy.shop.five,20], ['Acolhidos Raros ou mais',contextoRainy.shop.rare+contextoRainy.shop.leg,4], ['Achados por cartaz',contextoRainy.lost.found,10]] },
    5: { c:10000, x:10000, req:() => [['Pets acolhidos',contextoRainy.rescued,100], ['Adoções',contextoRainy.adopted,100], ['Catálogo',contextoRainy.found.size,ALL.length], ['Pets que chegaram ao nível 5 (desde o 4)',contextoRainy.shop.five,60], ['Acolhidos Raros',contextoRainy.shop.rare,20], ['Acolhidos Exóticos',contextoRainy.shop.leg,10], ['Achados por cartaz',contextoRainy.lost.found,25], ['Convencer adotantes indecisos',contextoRainy.shop.turned,15]] },
  };
  const shopCard = () => `<div class="unlock">${flipCard('shop')}</div>`;
  function buyShop(){
    const q = SHOP_REQ[contextoRainy.shop.l+1]; if (!q || contextoRainy.coins<q.c || contextoRainy.econ.pxp<q.x || !q.req().every(([,h,n]) => h>=n)) return;
    contextoRainy.coins -= q.c; contextoRainy.econ.pxp -= q.x; contextoRainy.shop.l++; contextoRainy.shop.five = 0; SFX.ding(); toast(`🏪 Petshop nível ${contextoRainy.shop.l}!`); save(); drawHud(); drawPC();
  }
  return { CARDS, LEGEND, RARE, SHOP_REQ, atualizarObjetivos, bindCards, drawMissions, flipCard, flipped, ready, shopCard };
}
