import { ALL } from './dados.js';
import { load, store } from './armazenamento.js';

export function iniciarSalvamento(contextoRainy){
  const { save, names, found, $, toast, keyOf, cleanLost, showPanel } = contextoRainy;
  //--- salvamento automático e exportar/importar (como no Cookie Clicker)
  const desk = window.rainy;                  // só existe no aplicativo de PC
  let quitting = false;                       // saindo pelo botão: já fez o backup
  function makeCode(){
    save();
    const data = { v:1, jogo:load('jogo',{}), nomes:names, catalogo:[...found] };
    return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(data))));
  }
  const exportCode = () => $('code').value = makeCode();
  const backup = tag => desk?.backup ? desk.backup(makeCode(), tag).catch(() => false) : Promise.resolve(true);
  async function autoSave(){
    if (!contextoRainy.running || contextoRainy.importing) return;
    save(); toast(await backup() ? '💾 Jogo salvo' : '💾 Salvo, mas o backup em arquivo falhou');
  }
  setInterval(autoSave, 5*60*1000);
  addEventListener('pagehide', () => { if (contextoRainy.running && !contextoRainy.importing && !quitting){ save(); backup(); } });
  function importCode(){
    let d;
    try {
      d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob($('code').value.trim()), c => c.charCodeAt(0))));
      const j = d.jogo;
      if (d.v!==1 || !Array.isArray(j.beds) || !Array.isArray(j.owned||[]) || !Array.isArray(d.catalogo) || !Object.values(d.nomes).every(Array.isArray)) throw 0;
      for (const k of ['coins','rescued','adopted','pop']) j[k] = Number(j[k])||0;
      j.queue = Array.isArray(j.queue) ? j.queue.filter(q => ALL.some(a => keyOf(a)===(q?.key??q))).slice(0,10) : [];
      j.lost = cleanLost(j.lost);
      j.beds = j.beds.filter(b => b && ALL.some(a => keyOf(a)===b.key)).map(b => ({ i:b.i, key:b.key, order:Number(b.order)||0, st:b.st, pg:b.pg, calm:b.calm, paid:!!b.paid, name:b.name ? String(b.name).slice(0,200) : undefined }));
      // Uma vaga repetida criaria dois modelos e só um morador acessível.
      const vagas = new Set();
      for(const b of j.beds){
        if(!Number.isInteger(b.i) || b.i<0 || b.i>=10 || vagas.has(b.i)) throw 0;
        vagas.add(b.i);
      }
      if(!vagas.has(j.chegada)) delete j.chegada;
      for (const k in d.nomes) d.nomes[k] = d.nomes[k].map(String).slice(-4);
    } catch { return toast('Código inválido 😿'); }
    if ($('loadSave').dataset.ok!=='1'){ $('loadSave').dataset.ok = '1'; $('loadSave').textContent = 'Clique de novo: substitui o progresso atual'; return; }
    replaceSave(d.jogo, d.nomes, d.catalogo, 'importar');
  }
  async function replaceSave(jogo, nomes, catalogo, tag){     // guarda o atual antes de trocar
    if (contextoRainy.importing) return;
    if (!await backup(tag)) return toast('Não consegui fazer o backup, nada foi alterado 😿');
    contextoRainy.importing = true; store('jogo', jogo); store('nomes', nomes); store('catalogo', catalogo); location.reload();
  }
  $('openSave').onclick = () => { contextoRainy.wake(); $('code').value = ''; $('resetSave').dataset.ok = ''; $('resetSave').textContent = 'Reiniciar progresso'; showPanel('mSave'); };
  $('code').oninput = () => { $('loadSave').dataset.ok = ''; $('loadSave').textContent = 'Importar código'; };
  $('saveNow').onclick = async () => { save(); toast(await backup() ? '💾 Jogo salvo' : '💾 Salvo, mas o backup em arquivo falhou'); };
  $('copySave').onclick = () => { exportCode(); $('code').select(); navigator.clipboard?.writeText($('code').value).then(() => toast('Código copiado 📋'), () => toast('Copie o código com Ctrl+C')); };
  $('fileSave').onclick = () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([exportCode()], { type:'text/plain' }));
    a.download = 'rainy-save.txt'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  $('loadSave').onclick = importCode;
  $('resetSave').onclick = () => {
    const b = $('resetSave');
    if (b.dataset.ok!=='1'){ b.dataset.ok = '1'; b.textContent = 'Clique de novo: apaga tudo'; return; }
    replaceSave({}, {}, [], 'reiniciar');
  };
  if (desk?.backup){
    $('openBackups').hidden = $('quit').hidden = false;
    $('openBackups').onclick = () => desk.openBackups();
    $('quit').onclick = async () => { if (quitting) return; quitting = true; if (contextoRainy.running){ save(); await backup(); } desk.quit(); };
  }
}
