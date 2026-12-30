//=== [ICONES] === todo emoji vira um desenho branco de traço grosso (grade 24x24)
const O = (x,y,r) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`;     // círculo
const HEART = 'M12 20C6 16 3 12.5 3 9a4.5 4.5 0 0 1 9-1.5A4.5 4.5 0 0 1 21 9c0 3.500-3 7-9 11z';
const CAT = 'M5 10V3l5 4h4l5-4v7c2 6-2 11-7 11S3 16 5 10zM9 13h.01M15 13h.01M10.500 16.500l1.500 1 1.500-1';
const ICON_D = {
  house:'M3 11l9-8 9 8M5.500 9.500V21h13V9.500M10 21v-6h4v6',
  hearts:'M9 19c-4-3-6-5-6-8a3 3 0 0 1 6-1a3 3 0 0 1 6 1c0 3-2 5-6 8zM15 4a2.500 2.500 0 0 1 3 2a2.500 2.500 0 0 1 4 .5c0 2-1.500 3.500-3.500 5',
  heart:HEART, coin:O(12,12,9)+'M12 7v10M9.500 9.500h4M10 14.500h4',
  star:'M12 3l2.700 5.800 6.300.7-4.700 4.300 1.300 6.200L12 16.900 6.400 20l1.300-6.200L3 9.500l6.300-.7z',
  bag:'M5 8h14l1 13H4zM8.500 11V6.500a3.500 3.500 0 0 1 7 0V11',
  book:'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',
  speaker:'M4 9h4l5-4v14l-5-4H4zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11',
  disk:'M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6',
  play:'M7 4l13 8-13 8z', back:'M20 12H4M10 5l-7 7 7 7', up:'M12 20V5M5 11l7-7 7 7',
  check:'M4 13l5 5L20 6', menu:'M4 6h16M4 12h16M4 18h16', close:'M6 6l12 12M18 6L6 18',
  door:'M6 21V3h12v18M3 21h18M14.500 12h.01',
  drop:'M12 3c4 5 6.500 8 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 11 8 8 12 3z',
  meat:'M13 4a6 6 0 0 1 7 7c-1 4-6 5-9 4l-2 2a2.300 2.300 0 1 1-4 2a2.300 2.300 0 1 1 2-4l2-2c-1-3 0-8 4-9z',
  medal:'M12 2.500a7 7 0 1 0 .01 0zM8.500 15.500L7 22l5-2.500 5 2.500-1.500-6.500M12 6l1.050 2.150 2.350.350-1.700 1.650.400 2.350L12 11.400l-2.100 1.100.400-2.350L8.600 8.500l2.350-.350z',
  potion:'M9 3h6M10 3v6l-4 8a3 3 0 0 0 3 4h6a3 3 0 0 0 3-4l-4-8V3M8 15h8', bottle:'M10 2h4v4h-4zM10 6c0 2-2 2-2 5v9a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-9c0-3-2-3-2-5M8 13h8',
  group:'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6.500M17.500 14.500c2.500.500 4 2.500 4 5.500',
  pencil:'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', arrow:'M4 12h15M13 6l6 6-6 6',
  bird:'M4 13c0-5 3-8 7-8 3 0 5 2 5 4l4 1-4 2c0 5-3 7-7 7-3 0-5-2-5-4l-3 1zM12 9h.01M9 19v3M13 19v3', cat:CAT, dog:'M7 6c2-2 8-2 10 0M7 6C4 4 2 8 3 13l4-1M17 6c3-2 5 2 4 7l-4-1M7 9v6c0 8 10 8 10 0V9M10 12h.01M14 12h.01M11 16h2l-1 1.500z',
  person:O(12,7,4)+'M4 21c0-5 3.500-8 8-8s8 3 8 8',
  paw:O(5,11,2)+O(9,5.500,2)+O(15,5.500,2)+O(19,11,2)+'M12 11c3 0 6 5 4.500 8-1 2-3 .5-4.500.5s-3.500 1.500-4.500-.5C6 16 9 11 12 11z',
  sparkle:'M10 4c1 5 2 6 7 7-5 1-6 2-7 7-1-5-2-6-7-7 5-1 6-2 7-7zM18 3v5M15.500 5.500h5',
  bath:'M3 12h18v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM6 12V5a2 2 0 0 1 4 0M7 19l-1 2M17 19l1 2',
  ball:O(12,12,9)+'M4 8c6 0 10 5 9 13M11 3c0 6 5 10 10 9',
  sleep:'M4 11h8l-8 9h8M14 4h6l-6 7h6',
  smile:O(12,12,9)+'M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01', sad:O(12,12,9)+'M8 17c2-3 6-3 8 0M9 9h.01M15 9h.01',
  tag:'M4 4h8l8 8-8 8-8-8zM8.500 8.500h.01', lock:'M5 11h14v10H5zM8 11V8a4 4 0 0 1 8 0v3',
  clipboard:'M8 5H5v16h14V5h-3M8 3h8v4H8zM9 12h6M9 16h6', hourglass:'M6 3h12M6 21h12M7 3c0 5 3 6 5 9 2-3 5-4 5-9M7 21c0-5 3-6 5-9 2 3 5 4 5 9',
  trash:'M5 7h14M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6M14 11v6', camera:'M4 8h4l2-3h4l2 3h4v12H4zM12 17a3.500 3.500 0 1 0 0-7a3.500 3.500 0 1 0 0 7z',
  alert:'M12 4v10M12 20h.01', question:'M8 8c0-6 9-5 8 0 0 3-4 3-4 7M12 20h.01',
};
const EMOJI = { '🏠':'house','💕':'hearts','🧡':'heart','❤':'heart','♥':'heart','🪙':'coin','⭐':'star','★':'star','🛍':'bag','📖':'book','🔊':'speaker','💾':'disk',
  '▶':'play','⬅':'back','⬆':'up','✔':'check','☰':'menu','✕':'close','🚪':'door','💧':'drop','🍖':'meat','🐱':'cat','😺':'cat','😿':'sad','😢':'sad','😊':'smile',
  '🐶':'dog','🐦':'bird','🏅':'medal','🧪':'potion','🧴':'bottle','👥':'group','✎':'pencil','➜':'arrow','🧑':'person','🐾':'paw','🦮':'paw','✨':'sparkle','🌟':'sparkle','🛁':'bath','🧶':'ball','🧸':'ball','💤':'sleep','🏷':'tag','🔒':'lock','📋':'clipboard','📸':'camera','🔎':'question',
  '⏳':'hourglass','❗':'alert','❓':'question' };
const EMO_RE = new RegExp('(' + Object.keys(EMOJI).join('|') + ')\uFE0F?', 'gu');
function paintIcons(root){            // troca os emojis dos textos da tela por desenhos
  const nodes = [];
  if (root.nodeType===3) nodes.push(root);
  else { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) nodes.push(w.currentNode); }
  for (const t of nodes){
    if (!t.parentNode || /^(SCRIPT|STYLE|TEXTAREA)$/.test(t.parentNode.nodeName)) continue;
    const parts = t.data.split(EMO_RE); if (parts.length<2) continue;
    const span = document.createElement('span');
    parts.forEach((x,i) => {
      if (!(i%2)) return x && span.append(x);
      span.insertAdjacentHTML('beforeend', `<svg class="ico" data-icon="${EMOJI[x]}" viewBox="-3 -3 30 30" aria-hidden="true"><path d="${ICON_D[EMOJI[x]]}"/></svg>`);
    });
    t.replaceWith(span);
  }
}
new MutationObserver(list => { for (const m of list){ if (m.type==='characterData') paintIcons(m.target); else m.addedNodes.forEach(paintIcons); } })
  .observe(document.body, { childList:true, subtree:true, characterData:true });
paintIcons(document.body);
// o mesmo desenho dentro da cena 3D (canvas); x,y = centro
function drawIcon(g, name, x, y, size, color='#fff', width=3){
  g.save(); g.translate(x-size/2, y-size/2); g.scale(size/24, size/24);
  g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(ICON_D[name])); g.restore();
}

export { EMOJI, ICON_D, drawIcon };
