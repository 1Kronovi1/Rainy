import { V, camera } from './base.js';
import { beds } from './cenario.js';

export function iniciarGrupos(contextoRainy){
  const { members, food, PORCAO, using, limit, areaOf, FX, clockFx, withBonus, mult, econ, fmt, triggers, residentPhoto, AREAS, toast, save, $, seloTip, toScreen } = contextoRainy;
  //=== [GRUPOS] painel dos grupos, medalhões e selo do nível 6 ===
  const gbSum = (n, i) => Object.values(n.prog?.gb||{}).reduce((t,v) => t+v[i], 0);
  const boOf = n => (n.prog?.bo||0)+gbSum(n,0), bxOf = n => (n.prog?.bx||0)+gbSum(n,1), rvOf = n => (n.prog?.rv||0)+gbSum(n,2);
  function addGb(m, src, bo, bx, rv){ const v = m.prog.gb[src] ||= [0,0,0]; v[0] += bo; v[1] += bx; v[2] = Math.round((v[2]+rv)*10)/10; }
  // quem deu o efeito saiu do grupo (adoção, fuga…): o que ele deu aos outros sai junto
  const origensAtivas = new Set();
  function pruneFx(){
    for (let inicio=0; inicio<beds.length; inicio+=5){
      const fim=Math.min(inicio+5,beds.length), here=origensAtivas;
      here.clear();
      for(let i=inicio;i<fim;i++) if(beds[i].animal) here.add(beds[i].order);
      for(let i=inicio;i<fim;i++){
        const m=beds[i].animal;
        if(!m) continue;
        const g=m.prog;
        for (const k in g.gb) if (!here.has(+k)) delete g.gb[k];
        if (g.tx>0 && g.txSrc && !here.has(g.txSrc)) g.tx = 0;
      }
    }
    if (food.boost>0 && food.boostSrc && !beds.some(b => b.animal && b.order===food.boostSrc)) food.boost = 0;
  }
  const STAT = { fome:'🍖', sede:'💧', saude:'❤️', feliz:'😊' };
  const IFX = { nut:'+5% de XP nesta refeição', prot:'+2% de XP permanente', ener:'humor protegido por 1 min', nat:'fome protegida por 40 s', relax:'humor cheio',
    prob:'cuidados em dobro e adoção 20x por 1 min', gour:'+2% de ouro permanente', cres:'+50 XP', cel:'barras recuperadas', min:'saúde', leite:'saúde e humor',
    suco:'saúde', coco:'saúde e humor', cha:'saúde e humor', rev:'saúde e humor', nec:'fome e saúde', elix:'fome e saúde', poc:'sede cheia por 5 min, +100 XP e moedas' };
  const GFX = { cel:'+2% de ouro e XP', leite:'todos bebem um pouco (+20 de sede)', suco:'todos comem a própria ração', cha:'nada cai por 2 minutos',
    rev:'ração mais eficiente', elix:'+2,5 em tudo a cada 2 s por 1 min', poc:'ração e bebida melhores por 5 min' };
  const portion = (m, t) => PORCAO+(using(m,t)?.rec||0);
  function recoverBars(n, amounts, source, duration){
    const gains = [];
    for (const [bar,value] of Object.entries(amounts)){
      const before = n.st[bar];
      n.st[bar] = limit(before+value);
      if (n.st[bar]>before) gains.push(STAT[bar]+' +');
    }
    if (gains.length) medal(n, source, gains.join('  '), duration);
  }
  function medal(n, key, text, ms){ (n.medals ||= new Map()).set(key, { text, until:performance.now()+ms }); }
  // efeitos que este bichinho tem agora (ícone de poção no painel)
  function effectsOf(m){
    const g = m.prog, a = areaOf(m), out = [];
    const bo = gbSum(m,0), bx = gbSum(m,1), rv = gbSum(m,2);
    if (bo||bx) out.push(`Celestial: +${bo}% ouro e +${bx}% XP`);
    if (rv) out.push(`Revitalizante: +${rv.toFixed(1)} de fome por porção`);
    if (g.rv) out.push('+'+g.rv.toFixed(1)+' de fome por porção');
    if (g.bx) out.push(`+${g.bx}% de XP permanente`);
    if (g.bo) out.push(`+${g.bo}% de ouro permanente`);
    for (const [k,,t] of FX) if (g[k]>0) out.push(t+' ('+clockFx(Math.ceil(g[k]))+')');
    if (food.boost>0) out.push('Boost da Poção');
    if (a>=0 && members(a).some(x => x!==m && x.prog.el>0 && !x.elSkip?.has(m))) out.push('Elixir de um amigo');
    return out;
  }
  // quanto o grupo rende numa rodada (comida + água + bônus final), já com os bônus
  function round4(m){
    const g = m.prog, [c1,x1] = contextoRainy.byLevel(contextoRainy.PER_CARE, m), [c2,x2] = contextoRainy.byLevel(contextoRainy.ON_END, m), d = g.tp>0 ? 2 : 1;
    return { coins:Math.round((2*withBonus(m,c1)+withBonus(m,c2))*(1+boOf(m)/100)*d*mult(econ.c)), xp:Math.round((2*x1+x2)*(1+bxOf(m)/100)*d*mult(econ.x)), tp:g.tp };
  }
  const avg = (list, fn) => list.reduce((t,m) => t+fn(m), 0)/(list.length||1);
  const x2 = v => v.toFixed(2).replace('.', ',')+'x';
  function groupInfo(a){
    const list = members(a), R = list.map(round4), tp = R.filter(r => r.tp>0), left = tp.length ? clockFx(Math.ceil(Math.max(...tp.map(r => r.tp)))) : '';
    const temp = (k, unit) => tp.length ? ` <em>+${fmt(tp.reduce((t,r) => t+r[k]/2, 0))} ${unit} por ${left}</em>` : '';
    const food_ = t => x2(avg(list, m => (portion(m,t)+(food.boost>0 && using(m,t) ? (t==='r'?30:60) : 0)+(t==='r' ? rvOf(m) : 0))/portion(m,t)));
    const givers = ['r','b'].flatMap(t => triggers(a,t).filter(m => using(m,t) && GFX[using(m,t).id]).map(m => ({ m, it:using(m,t) })));
    const line = (l,v) => `<p><span>${l}</span><b>${v}</b></p>`;
    return '<h5>Ganhos por rodada</h5><small>Comida, água e bônus final</small>'
      + '<p class="income">Moedas <b>'+fmt(R.reduce((t,r)=>t+r.coins,0))+'</b></p>'
      + '<p class="income">XP <b>'+fmt(R.reduce((t,r)=>t+r.xp,0))+'</b></p>'
      + '<h5>Multiplicadores médios</h5>'
      + line('XP',x2(1+avg(list,m=>gbSum(m,1))/100)+temp('xp','XP'))
      + line('Moedas',x2(1+avg(list,m=>gbSum(m,0))/100)+temp('coins','moedas'))
      + line('Alimentação',food_('r')) + line('Hidratação',food_('b'))
      + '<h5>Quem dá efeitos ao grupo</h5>'
      + (givers.map(({m,it}) => `<div class="giver"><img is="foto-rainy" data-mini="${residentPhoto(m)}" alt=""><span><b>${contextoRainy.esc(m.name || m.a.breed)}</b><br>${it.nome}: ${GFX[it.id]}</span></div>`).join('') || '<small>Ninguém com ração ou bebida de grupo.</small>');
  }
  const gUI = [0,1].map(a => ({ a, open:false, back:false, naming:false, html:'', el:null }));
  function groupNews(a, text, group=true){
    if (!food.grp[a]) return;
    const u = gUI[a], name = food.grpName[a] || AREAS[a];
    toast(name+' · '+(group ? 'Efeito de grupo: ' : '')+text, 4800, true);
    if (!food.hinted){ food.hinted = true; u.hint = performance.now()+14000; save(); }
  }
  function groupBox(u){
    if (u.el) return u.el;
    const e = u.el = document.createElement('div'); e.className = 'gbox';
    e.innerHTML = '<div class="ghead"><button class="gname"></button><button class="gedit" aria-label="Dar nome ao grupo" data-tip="Dar nome ao grupo">✎</button></div><form class="gform" hidden><input maxlength="24" autocomplete="off" placeholder="Nome do grupo"><button>OK</button></form><div class="resumoFx" hidden></div><div class="gbody" hidden><div class="gcontent"></div><button class="gflip">Status do grupo</button></div><div class="ghint" hidden><span class="arrow">➜</span><p>Você pode ver aqui quais os efeitos aplicados no grupo, e quais bichinhos estão com ele.</p><button aria-label="Fechar">✕</button></div>';
    const q = c => e.querySelector(c);
    const rename = () => { u.naming = !u.naming; q('.gform').hidden = !u.naming; if (u.naming){ q('input').value = food.grpName[u.a]; q('input').focus(); } };
    q('.gname').onclick = () => {
      if (!u.open){
        for (const other of gUI){
          if (other===u || !other.el) continue;
          other.open = other.naming = false;
          other.el.querySelector('.gform').hidden = true;
        }
        if (!food.grpName[u.a] && !u.naming) rename();
      } else if (u.naming) rename();
      u.open = !u.open; u.back = false; u.hint = 0; u.html = ''; u.next = 0; drawGroups();
    };
    q('.gedit').onclick = rename;
    q('.gform').onsubmit = ev => { ev.preventDefault(); food.grpName[u.a] = q('input').value.trim().slice(0,24); u.naming = false; q('.gform').hidden = true; save(); };
    q('.gform').addEventListener('keydown', ev => ev.stopPropagation());
    q('.gbody').addEventListener('click', ev => { if (!ev.target.closest('.gflip')) return; ev.target.blur(); u.back = !u.back; u.html = ''; u.next = 0; drawGroups(); const b = q('.gbody'); b.classList.remove('flip'); void b.offsetWidth; b.classList.add('flip'); });
    q('.ghint button').onclick = () => u.hint = 0;
    $('groups').append(e); return e;
  }
  function ocultar(el,valor){
    if(el.hidden!==valor) el.hidden=valor;
  }
  function drawGroups(){
    const now = performance.now();
    let any = false;
    for (const u of gUI){
      const list = members(u.a), on = !!food.grp[u.a] && list.length>0;
      if (!on){ if (u.el) ocultar(u.el,true); continue; }
      any = true; const e = groupBox(u), q = c => e.querySelector(c); ocultar(e,false);
      const title = `👥 ${contextoRainy.esc(food.grpName[u.a] || 'Dar nome ao grupo')} ${u.open ? '▴' : '▾'}`;
      if (u.title!==title) q('.gname').innerHTML = u.title = title;
      ocultar(q('.ghint'),!(u.hint>now) || u.open);
      ocultar(q('.gbody'),!u.open);
      if (!u.open || now<(u.next||0)) continue;
      u.next = now+200;                               // até 5 leituras/s, só no grupo aberto
      const flip = u.back ? 'Voltar aos bichinhos' : 'Status do grupo';
      if (q('.gflip').textContent!==flip) q('.gflip').textContent = flip;
      const content=q('.gcontent');
      if(u.back){
        const html=groupInfo(u.a);
        if(u.html!==html){ content.innerHTML=u.html=html; u.cards=null; }
        continue;
      }
      // Mantém as fotos no DOM enquanto mudam apenas os efeitos ou as barras.
      if(!u.cards){u.cards=new Map();content.replaceChildren();}
      for(const [n,card] of u.cards) if(!list.includes(n)){card.remove();u.cards.delete(n);}
      list.forEach((m,i)=>{
        let card=u.cards.get(m);
        if(!card){
          card=document.createElement('div');card.className='gpet';
          card.innerHTML='<img is="foto-rainy" alt=""><div><span class="pot" hidden>🧪 <strong></strong></span><b></b><div class="gst">'+
            ['Fome','Sede','Humor','Saúde'].map(t=>'<span>'+t+'<small></small></span>').join('')+'</div></div>';
          u.cards.set(m,card);
        }
        if(content.children[i]!==card)content.insertBefore(card,content.children[i]||null);
        const photo=residentPhoto(m), img=card.firstChild;
        if(card.foto!==photo){card.foto=photo;img.dataset.mini=photo;}
        const pot=card.querySelector('.pot'),fx=effectsOf(m);
        ocultar(pot,!fx.length);
        if(fx.length){
          const tip='Efeitos ativos\n'+fx.join('\n');
          if(pot.dataset.tip!==tip)pot.dataset.tip=tip;
          if(pot.lastChild.textContent!==String(fx.length))pot.lastChild.textContent=fx.length;
        }
        const b=card.querySelector('b'),name=m.name||m.a.breed;
        if(b.textContent!==name)b.textContent=name;
        const values=card.querySelectorAll('.gst small');
        ['fome','sede','feliz','saude'].forEach((k,j)=>{
          const val=Math.round(m.st[k])+'%';
          if(values[j].textContent!==val)values[j].textContent=val;
        });
      });
    }
    return any;
  }
  // Painel geral reúne avisos iguais. Na aproximação, cada bichinho tem sua própria pilha.
  const simbolosFx={tx:'⏳',el:'🧪',ts:'💧',th:'😊',tf:'🍖',tp:'✨'};
  const tempoFx=s=>clockFx(Math.max(1,Math.ceil(s)));
  function nomeFx(n,grupo){
    const nome=n.name||n.a.breed;
    return grupo.some(m=>m!==n&&(m.name||m.a.breed)===nome)
      ? nome+' (vaga '+(beds.findIndex(b=>b.animal===n)+1)+')' : nome;
  }
  function avisosPet(n,grupo,now){
    const rows=[];
    if(n.medals) for(const [key,v] of n.medals){
      if(v.until<=now){n.medals.delete(key);continue;}
      rows.push({key:'ganho-'+key,text:v.text,ms:v.until-now,ganho:true,detail:v.text});
    }
    for(const [key,,nome] of FX){
      const tempo=n.prog[key];
      if(!(tempo>0)) continue;
      const icon=simbolosFx[key],clock=tempoFx(tempo);
      rows.push({key,ms:tempo*1000,text:icon+(key==='ts'?' 100% por ':' ')+clock,detail:nome+' · '+clock});
    }
    const fontes=grupo.filter(x=>x!==n&&x.prog.el>0&&!x.elSkip?.has(n));
    if(fontes.length){
      const detail=fontes.map(x=>nomeFx(x,grupo)+' · '+tempoFx(x.prog.el)).join(', ');
      rows.push({key:'recebe',ms:Math.max(...fontes.map(x=>x.prog.el))*1000,text:'🧪 Recebendo Elixir',detail:'Elixir de '+detail});
    }
    return rows.sort((a,b)=>a.ms-b.ms);
  }
  const countFx=n=>n===1?'1 bichinho':n+' bichinhos';
  function resumoFx(u,pets,grupo){
    const panel=u.el.querySelector('.resumoFx'), itens=new Map(), ganhos=new Map();
    for(const {n,rows} of pets) for(const r of rows){
      const key=r.ganho?r.text:r.key==='recebe'?'el':r.key;
      const mapa=r.ganho?ganhos:itens;
      if(!mapa.has(key)) mapa.set(key,{key,ms:r.ms,nomes:new Map()});
      const item=mapa.get(key);
      item.ms=Math.min(item.ms,r.ms);
      const nome=nomeFx(n,grupo);
      const anterior=item.nomes.get(n);
      item.nomes.set(n,anterior?anterior+' / '+r.detail:nome+' · '+r.detail);
    }
    const chips=[];
    for(const item of [...ganhos.values(),...itens.values()].sort((a,b)=>a.ms-b.ms)){
      const {key,nomes,ms}=item, timer=itens.has(key);
      const compacto=itens.size>=4&&(innerHeight<=620||innerWidth<=1050);
      const label=timer?simbolosFx[key]+' '+(compacto?'':key==='el'?'Elixir ':key==='ts'?'100% ':'')+tempoFx(ms/1000):key;
      const tip=[countFx(nomes.size),...nomes.values()].join('\n');
      chips.push({id:timer?key:'+'+key,label,count:nomes.size,tip,timer});
    }
    // O texto dos contadores muda sem reconstruir os ícones nem reiniciar a animação.
    const current=new Map([...panel.children].map(el=>[el.dataset.id,el]));
    chips.forEach(({id,label,count,tip,timer},i)=>{
      let el=current.get(id);
      if(!el){
        el=document.createElement('span');el.className=timer?'fxTempo':'fxGanho';
        el.dataset.id=id;el.append(document.createElement('b'),document.createElement('small'));
        panel.append(el);
      }
      current.delete(id);
      if(el.style.order!==String(i))el.style.order=i;
      if(el.dataset.tip!==tip) el.dataset.tip=tip;
      if(el.dataset.label!==label){el.dataset.label=label;el.firstChild.textContent=label;}
      if(el.lastChild.textContent!=='×'+count)el.lastChild.textContent='×'+count;
    });
    for(const el of current.values())el.remove();
    if(panel.hidden!==!chips.length)panel.hidden=!chips.length;
  }
  function pintarAvisos(n,rows){
    const box=n.dom.m;
    const stamp=rows.map(r=>r.key+':'+r.text).join('|');
    if(n.dom.html===stamp)return;
    n.dom.html=stamp;
    const old=new Map([...box.children].map(e=>[e.dataset.key,e]));
    rows.forEach(({key,text,ganho},i)=>{
      let row=old.get(key);
      if(!row){
        row=document.createElement('span');row.dataset.key=key;box.append(row);
        if(ganho)row.classList.add('ganho');
      }
      old.delete(key);
      clearTimeout(row.saida); row.saida=null;
      row.classList.remove('out');row.style.order=i;
      if(row.dataset.label!==text){row.dataset.label=text;row.textContent=text;}
    });
    for(const row of old.values()) if(!row.classList.contains('out')){
      row.classList.add('out');
      row.saida=setTimeout(()=>{if(row.classList.contains('out'))row.remove()},260);
    }
  }
  const camRight=V(), pontoBase=V(), pontoAviso=V(), petDoms=new Set();
  function removerAvisos(n){
    // Cartões de um grupo fechado também podem guardar a referência do ex-morador.
    for(const u of gUI){
      u.cards?.get(n)?.remove();
      u.cards?.delete(n);
    }
    if(!n.dom) return;
    for(const row of n.dom.m.children) clearTimeout(row.saida);
    n.dom.m.remove();
    n.dom.s.remove();
    n.dom=null;
    petDoms.delete(n);
  }
  let proximoFx=0,ultimaVistaFx='';
  function atualizarAvisos(now){
    const alive=new Set();
    drawGroups();
    for(const u of gUI){
      const grupo=members(u.a);
      const pets=grupo.filter(n=>n.prog).map(n=>({n,rows:avisosPet(n,grupo,now)}));
      // Não alternar a cada pulso de recuperação quando há muitos efeitos.
      const perto=contextoRainy.view===(u.a?'pad':'beds');
      const estreito=innerHeight<610 || innerWidth<(u.a?1250:1020);
      if(pets.some(p=>p.rows.length>3))u.compactoAte=now+2300;
      const resumo=food.grp[u.a]&&(!perto||estreito||now<u.compactoAte);
      for(const {n,rows} of pets){
        alive.add(n);
        if(!n.dom){
          const m=document.createElement('div'),s=document.createElement('div');
          m.className='medals';s.className='selo';s.textContent='🏅';
          $('petfx').append(m,s); n.dom={m,s,html:''};
        }
        if(n.dom.m.hidden!==!!resumo)n.dom.m.hidden=!!resumo;
        pintarAvisos(n,resumo?[]:rows);
        const selo=n.dom.s;
        ocultar(selo,n.prog.lvl<6||contextoRainy.care?.n===n);
        if(!selo.hidden && selo.dataset.tip!==seloTip(n))selo.dataset.tip=seloTip(n);
      }
      if(u.el)resumoFx(u,resumo?pets:[],grupo);
    }
    for(const n of petDoms) if(!alive.has(n)){
      removerAvisos(n);
    }
    for(const n of alive)petDoms.add(n);
  }
  const posicoes=new WeakMap();
  function moverFx(el,x,y){
    const pos='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
    if(posicoes.get(el)!==pos){
      posicoes.set(el,pos);
      el.style.transform=pos;
    }
  }
  function petTick(){
    const hide=!!(contextoRainy.paused||contextoRainy.pc||contextoRainy.training||contextoRainy.dressing||contextoRainy.view==='out'||!$('naming').hidden||$('load'));
    document.body.classList.toggle('nofx',hide);
    if(hide){ultimaVistaFx='';return;}
    if(!ultimaVistaFx) for(const u of gUI) u.next=0;
    const now=performance.now();
    const atualizar=now>=proximoFx||contextoRainy.view!==ultimaVistaFx;
    if(atualizar){
      atualizarAvisos(now); proximoFx=now+100; ultimaVistaFx=contextoRainy.view;
    }
    camRight.setFromMatrixColumn(camera.matrixWorld,0);
    const labels=[],selos=[];
    for(const n of petDoms){
      const {m:box,s:selo}=n.dom;
      const ativo=!box.hidden&&box.childElementCount;
      if(!ativo&&selo.hidden)continue;
      const base=pontoBase.set(0,n.tag?.position.y||n.labelHeight||n.hatHeight||1.55,0).applyMatrix4(n.root.matrixWorld);
      if(ativo){
        const p=toScreen(pontoAviso.copy(base));
        if(p.x>=0&&p.x<=innerWidth&&p.y>=0&&p.y<=innerHeight)
        {
          // Durante o zoom só a posição muda entre atualizações dos efeitos.
          if(atualizar || !n.dom.w || n.dom.quantidade!==box.childElementCount){
            n.dom.w=box.offsetWidth;
            n.dom.h=box.offsetHeight;
            n.dom.quantidade=box.childElementCount;
          }
          labels.push({box,p,w:n.dom.w,h:n.dom.h});
        }
        else moverFx(box,-1000,-1000);
      }
      if(!selo.hidden){
        const half=n.tag?.visible?(n.tagW||0)/400*.75*n.root.scale.x:0;
        const q=toScreen(base.addScaledVector(camRight,half));
        selos.push({selo,x:q.x+(half?3:-13),y:q.y-13});
      }
    }
    for(const {selo,x,y} of selos)moverFx(selo,x,y);
    const occupied=[];
    for(const {box,p,w,h} of labels.sort((a,b)=>b.p.y-a.p.y)){
      const x=Math.max(5,Math.min(innerWidth-w-5,p.x-w/2));
      let y=p.y-18-h;
      for(const r of occupied.sort((a,b)=>b.y-a.y))
        if(x<r.x+r.w+4&&x+w+4>r.x&&y<r.y+r.h+4&&y+h+4>r.y)y=r.y-h-4;
      y=Math.max(4,y);occupied.push({x,y,w,h});moverFx(box,x,y);
    }
  }
  return { removerAvisos, GFX, IFX, STAT, addGb, boOf, bxOf, effectsOf, groupNews, medal, petTick, portion, pruneFx, recoverBars, rvOf };
}
