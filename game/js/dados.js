//=== [CONFIG] ===
const CONFIG = { firstKnock: 8, knock: [[2,7,15], [4,10,30], [5,30,90]], rubTime: 4, pours: 3, adoptPay: 80, hungerTime: 240, thirstTime: 180, foundChance: .35, printTime: 4.5, posterXp: 40, green: 60, red: 30, lostPop: 8, upBase: 90, upCost: 1.1, upGain: 1.045, adoptXp: 20 };

//=== [DADOS] ===
// raça: cor do corpo, cor de detalhe, forma, altura da voz (pitch)
const BREEDS = {
  gato: [
    { n:'Siamês', txt:'Conversador e apegado, de pontas escuras e origem tailandesa.',     c:0xf1e2c6, d:0x5a4038, pitch:1.15, points:true },
    { n:'Persa', txt:'Calmo, de focinho curtinho e pelo longo.',      c:0xf7f3ee, d:0xe3d3c4, pitch:0.9,  fluffy:true, flat:true },
    { n:'Laranjinha', txt:'Guloso, carinhoso e cheio de listras.', c:0xf0a04b, d:0xfff0d8, pitch:1.0,  stripes:true },
    { n:'Maine Coon', txt:'Um gigante gentil, com tufos nas orelhas.', c:0x8a6a52, d:0xd9c3a5, pitch:0.75, fluffy:true, tuft:true, size:1.15 },
    { n:'Frajola', txt:'De terninho preto e peito branco, sempre aprontando.', c:0x2e2c34, d:0xf8f6f2, pitch:1.05, mask:true },
    { n:'Azul Russo', txt:'Reservado e elegante, de pelo cinza-azulado.', c:0x8794a8, d:0xaab5c6, pitch:1.1 },
    { n:'Bengal', txt:'Atlético, pintado como um leopardo em miniatura.', c:0xdda257, d:0xf7dfb4, sc:0x5a3a22, pitch:0.95, spots:1, many:1 },
    { n:'Angorá', txt:'Gato turco de pelo longo e sedoso.', c:0xfdfbf7, d:0xf1e9e0, pitch:1.2, fluffy:true },
    { n:'Felino Alienígena', txt:'Visitante de outro planeta, com antenas que brilham.', c:0x8fd96b, d:0xd9f7b8, pitch:1.6, ear:'pe', kind:'alien', eye:0x7a3fd1, liso:true, r:5 },
    { n:'Felino Robótico', txt:'Gato de metal polido que ronrona em modo econômico.', c:0xaab4c2, d:0x5b6676, pitch:1.3, ear:'pe', kind:'robo', eye:0x35e0ff, liso:true, r:5 },
  ],
  cachorro: [
    { n:'Caramelo', txt:'O orgulho das ruas do Brasil: esperto e leal.', c:0xd9954a, d:0xf6dcae, pitch:1.0,  ear:'meia' },
    { n:'Salsicha', txt:'Corpo comprido, patas curtas e muita coragem.', c:0x8c4a2b, d:0xc77d4a, pitch:1.25, ear:'caida', long:1.45, legs:0.55 },
    { n:'Poodle', txt:'Muito inteligente e de pelo encaracolado.',   c:0xeee6ea, d:0xf7f2f4, pitch:1.55, ear:'caida', curls:true },
    { n:'Husky', txt:'Cheio de energia e adora “conversar”.',    c:0x77808f, d:0xf5f7fa, pitch:0.7,  ear:'pe', size:1.15, mask:true },
    { n:'Golden', txt:'Dócil, brincalhão e amigo de todo mundo.', c:0xdcae62, d:0xf3dcae, pitch:0.75, ear:'caida', size:1.15, fluffy:true },
    { n:'Dálmata', txt:'Cada um tem um desenho único de pintas.', c:0xf8f6f2, d:0xf8f6f2, sc:0x252226, pitch:0.85, ear:'caida', spots:1, many:1, size:1.1 },
    { n:'Corgi', txt:'Pastor baixinho, de orelhas em pé.', c:0xdb8b42, d:0xfff4e4, pitch:1.2, ear:'pe', legs:0.6, long:1.15, mask:true },
    { n:'Pug', txt:'Companheiro carinhoso de rosto enrugadinho.', c:0xdcc09a, d:0x4a3a36, pitch:1.4, ear:'caida', size:0.9 },
    { n:'Allon Drake', txt:'Dragãozinho esguio de escamas negras, asas dobradas e cauda sem fim.', c:0x26252b, d:0x4a4952, pitch:0.6, ear:'pe', kind:'drake', eye:0xff6f8d, liso:true, long:1.35, r:5 },
    { n:'Water Banshee', txt:'Serpente alada turquesa, de bico dourado e asas de cristal.', c:0x1fa6a6, d:0x8fdcd0, pitch:1.45, ear:'pe', kind:'banshee', eye:0xf0a020, liso:true, long:1.1, r:5 },
    { n:'Tanuki', txt:'Amarelinho fofo coberto de espirais azul-cobalto.', c:0xf7df7a, d:0xfbeeb0, pitch:1.1, ear:'pe', bigEar:1.3, kind:'tanuki', eye:0x2a2024, fluffy:true, r:5 },
    { n:'Kitsune', txt:'Raposa do folclore, branca como a lua, com nove caudas.', c:0xfbf6ee, d:0xf2e8da, pitch:1.25, ear:'pe', bigEar:1.25, kind:'kitsune', eye:0xe0a422, fluffy:true, r:5 },
    { n:'Canino Alienígena', txt:'Farejador das estrelas, de três olhos e muita curiosidade.', c:0x7a6ee0, d:0xc4bdfa, pitch:0.9, ear:'pe', kind:'alien', eye:0x20c9a6, liso:true, r:5 },
    { n:'Coelho Cósmico', txt:'Pula entre constelações e guarda estrelinhas no pelo.', c:0x2e2a66, d:0x8a7fd6, pitch:1.7, ear:'pe', kind:'coelho', eye:0x66d9ff, fluffy:true, r:5 },
  ],
};
// 2 mutações por raça (mesma ordem das raças)
const MUTATIONS = {
  gato: [
    [['Olhos bicolores',{hetero:1}], ['Pontas lilás',{d:0xa98bc4}]],
    [['Algodão-doce rosa',{c:0xffc4d8,d:0xfff0f5}], ['Orelhas dobradas',{fold:1}]],
    [['Rabo duplo',{tails:2}], ['Coração na testa',{heart:1}]],
    [['Pelagem estrelada',{c:0x39335c,d:0xbfb6ff,stars:1}], ['Juba de leão',{mane:1,c:0xd8a455}]],
    [['Luvinhas brancas',{points:1}], ['Fumaça',{c:0x6d6b76}]],
    [['Lilás',{c:0xbcaab8,d:0xd8c9d4}], ['Albino',{c:0xfbf7f4,d:0xffdfe4}]],
    [['Da neve',{c:0xeee7da,d:0xfffaf0,sc:0x8a7868}], ['Melanístico',{c:0x3a3634,d:0x57504c,sc:0x151210}]],
    [['Olhos bicolores',{hetero:1}], ['Cálico',{spots:1,sc:0xe08a3a}]],
    [['Original',{}]], [['Original',{}]],
  ],
  cachorro: [
    [['Manchinhas',{spots:1}], ['Coração na testa',{heart:1}]],
    [['Orelhas gigantes',{bigEar:1.7}], ['Chocolate com menta',{c:0x6b4636,d:0x9fe0c4}]],
    [['Algodão-doce azul',{c:0xaedcf5,d:0xe4f6ff}], ['Lilás de pompom',{c:0xcdb2ee,d:0xeee2ff}]],
    [['Olhos bicolores',{hetero:1}], ['Lobinho dourado',{c:0xd7a64a,d:0xfff3d6}]],
    [['Creme inglês',{c:0xf3e3c0,d:0xfff5e0}], ['Ruivo',{c:0xb45f2c,d:0xd68a50}]],
    [['Pintas fígado',{sc:0x7a4226}], ['Olhos bicolores',{hetero:1}]],
    [['Tricolor',{c:0x342a2c,d:0xfff0dc}], ['Merle azul',{c:0x9aa6b8,spots:1,sc:0x465066}]],
    [['Preto',{c:0x322e30,d:0x1c191a}], ['Albino',{c:0xfaf2e8,d:0xf2cdc4}]],
    [['Original',{}]], [['Original',{}]], [['Original',{}]],
    [['Original',{}]], [['Original',{}]], [['Original',{}]],
  ],
};
// PARTE 6, lotes 1 e 2 (comuns): [nome, texto, cor, cor2, traços]
const NOVOS = { gato:[
 ['Abissínio','Esguio, de orelhas grandes e pelo rajado.',0xc8813f,0xf0cf9a,{bigEar:1.3,stripes:true,legs:1.15,eye:0xc99a2e}],
 ['Bobtail Japonês','Pernas longas e um pompom no lugar da cauda.',0xf7f3ee,0xe58a3c,{legs:1.3,rabo:.32,spots:1,sc:0x2b2624}],
 ['Chartreux','Robusto, azul-acinzentado, de olhos cobre.',0x76808f,0x98a1af,{size:1.08,eye:0xd98a2b}],
 ['Cornish Rex','Magrinho, de orelhas enormes e pelo ondulado.',0xd8b89a,0xf1e1d0,{bigEar:1.55,curls:true,legs:1.2,size:.9}],
 ['Cymric','Redondinho, peludo e quase sem cauda.',0xb98a5e,0xf0e0c8,{fluffy:true,rabo:.2,size:1.05}],
 ['Exotic Shorthair','Rosto achatado e olhos bem redondos.',0xe9bd83,0xfbeed8,{flat:true,eye:0xd98a2b,size:.95}],
 ['LaPerm','Cheio de cachos e ondas.',0xc96f46,0xf0c7a8,{curls:true,fluffy:true}],
 ['Neva Masquerade','Peludo, de extremidades escuras e olhos azuis.',0xeee2cc,0x5b463c,{points:true,fluffy:true,eye:0x3fa9f5,size:1.1}],
 ['Norueguês da Floresta','Forte, de cauda espessa e tufos nas orelhas.',0x8d8478,0xede7dc,{fluffy:true,tuft:true,stripes:true,size:1.15}],
 ['RagaMuffin','Grandão, macio e felpudo.',0xcbb8a4,0xfaf5ee,{fluffy:true,size:1.18,mask:true}],
 ['Ragdoll','Grande e sedoso, de olhos azuis.',0xf4ecdd,0x8a6c5c,{points:true,fluffy:true,eye:0x5ab4ff,size:1.15}],
 ['Sagrado da Birmânia','Extremidades escuras, olhos azuis e patas brancas.',0xf3e7cf,0x4f3b33,{points:true,meias:true,eye:0x3f8fe0}],
 ['Scottish Fold','Orelhas dobradas e olhos redondos.',0xa9a7ad,0xe8e6ea,{fold:1,eye:0xd9a32b}],
 ['Scottish Straight','Rosto redondo e orelhas retas.',0xd9a066,0xf8e6cc,{size:.95,eye:0xd9a32b}],
 ['Selkirk Rex','Robusto e todo encaracolado.',0xe4d6c2,0xfaf3e8,{curls:true,fluffy:true,size:1.1}],
], cachorro:[
 ['Border Collie','Atlético, preto e branco.',0x2c2a30,0xfaf8f4,{ear:'pe',mask:true,meias:true,fluffy:true}],
 ['Beagle','Compacto, tricolor, de orelhas longas.',0xc9843f,0xfaf3e6,{ear:'caida',mask:true,meias:true,sela:0x2f2723,size:.92}],
 ['Shiba Inu','Cara de raposinha e cauda enrolada.',0xdd8f46,0xfbf0dc,{ear:'pe',mask:true,enrola:true,size:.95}],
 ['Pastor Alemão','Forte, preto e castanho.',0xb9813f,0x3a2d26,{ear:'pe',bigEar:1.2,sela:0x2b231f,size:1.18}],
 ['Labrador Retriever','Amigável, de pelo curto e denso.',0xe3bd78,0xf3d9a8,{ear:'caida',size:1.14}],
 ['Samoieda','Uma nuvem branca e sorridente.',0xfdfcf8,0xf1ede4,{ear:'pe',fluffy:true,enrola:true,size:1.08}],
 ['Chow Chow','Volumoso, com juba de ursinho.',0xc6793a,0xdc9a58,{ear:'pe',bigEar:.75,fluffy:true,enrola:true,size:1.08}],
 ['Boxer','Musculoso, de peito largo e focinho curto.',0xbd7a43,0xfaf4ec,{ear:'caida',mask:true,meias:true,size:1.12}],
 ['Schnauzer','Sobrancelhas e barba de vovô.',0x77777d,0xdcdbe0,{ear:'pe',barba:true}],
 ['Shar-Pei','Todo enrugadinho.',0xd3a873,0xe6c79c,{ear:'caida',bigEar:.65,rugas:true}],
 ['Cocker Spaniel Inglês','Orelhas compridas e pelo ondulado.',0xc98a46,0xb4713a,{ear:'caida',bigEar:1.45,curls:true,size:.95}],
 ['Basset Hound','Comprido, baixinho e orelhudo.',0xb87a44,0xfaf3e8,{ear:'caida',bigEar:1.65,long:1.4,legs:.5,mask:true,rugas:true}],
 ['Doberman','Esguio, preto e castanho.',0x2a2526,0xb4713a,{ear:'pe',bigEar:1.15,legs:1.35,rabo:.45,size:1.12}],
 ['São Bernardo','Um gigante gentil.',0xf6f0e6,0xa85f34,{ear:'caida',sela:0xa85f34,fluffy:true,size:1.35}],
 ['Dogue Alemão','Altíssimo, de pernas longas.',0xc2a27a,0x4a3a32,{ear:'caida',legs:1.75,size:1.3}],
]};
for (const sp in NOVOS) for (const [n,txt,c,d,x] of NOVOS[sp]){ BREEDS[sp].push({ n, txt, c, d, pitch:(sp==='gato'?1.1:.95)/(x.size||1), ...x }); MUTATIONS[sp].push([['Original',{}]]); }
// lotes 3 e 4 (incomuns, r:1)
const INCOMUNS = { gato:[
 ['Lykoi','Cinza e preto falhado, um mini lobisomem.',0x55535a,0x2c2a30,{many:1,spots:1,sc:0x9b98a0,eye:0xd9a32b}],
 ['Savannah','Alto, de pernas longas e manchas de serval.',0xd9a95a,0xf6e3bd,{spots:1,many:1,sc:0x3a2a1e,legs:1.55,bigEar:1.35,size:1.12}],
 ['Peterbald','Elegante, quase sem pelo, de orelhas enormes.',0xe0b4a4,0xc99486,{liso:true,magro:true,bigEar:1.6,legs:1.25}],
 ['Levkoy Ucraniano','Rosto anguloso, rugas e orelhas dobradas.',0xc7a39c,0xa9837e,{liso:true,magro:true,rugas:true,fold:1}],
 ['Pixie-Bob','Jeito selvagem, manchado e de cauda curta.',0xb08a62,0xecdcc0,{spots:1,many:1,sc:0x4a3425,rabo:.45,tuft:true,size:1.15}],
 ['Mau Egípcio','Prateado, pintado e de olhos verdes.',0xc4c6cc,0xf0f1f3,{spots:1,many:1,sc:0x34333a,eye:0x5fbf45}],
 ['Tonquinês','Elegante, de olhos água-marinha.',0xcaa98a,0x6b4a39,{points:true,eye:0x49c7c4}],
 ['Van Turco','Branco, com cabeça e cauda coloridas.',0xfbf9f4,0xd9782f,{fluffy:true,van:true}],
 ['Burmês','Compacto, de pelo marrom brilhante.',0x6b432f,0x8a5a40,{size:.98,eye:0xe0b23a}],
 ['Ocicat','Manchas grandes de gatinho selvagem.',0xc69a68,0xf0dbb8,{spots:1,many:1,sc:0x4f3220,size:1.08}],
 ['Sokoke','Esguio e rajado em tons de marrom.',0xa8774c,0xe3c79c,{stripes:true,magro:true,legs:1.2}],
 ['Bobtail Kurilian','Peludo, de cauda curtinha e redonda.',0x9a826a,0xe9ddca,{fluffy:true,stripes:true,rabo:.3}],
 ['Khao Manee','Todo branco, com olhos de joia.',0xffffff,0xf2eee8,{hetero:1}],
 ['Singapura','Pequenino, de olhos grandes.',0xe3c49a,0xf8ecd6,{size:.72,bigEar:1.3,eye:0x8fbf4a}],
 ['Korat','Cinza-prateado, de rosto em coração.',0x8f9bad,0xc6cfdb,{eye:0x6fc25a}],
], cachorro:[
 ['Azawakh','Magríssimo e de pernas longas.',0xc4874f,0xf7ecdc,{ear:'caida',magro:true,legs:1.8,meias:true}],
 ['Xoloitzcuintli','Pele lisa e orelhas grandes em pé.',0x4a4247,0x6a5d61,{ear:'pe',bigEar:1.4,liso:true}],
 ['Thai Ridgeback','Uma crista de pelo ao contrário no dorso.',0x6f7280,0x8d909d,{ear:'pe',faixa:true}],
 ['Lundehund Norueguês','Pequeno, com dedinhos a mais.',0xc56f38,0xfaf1e4,{ear:'pe',mask:true,dedos:true,size:.85}],
 ['Catalburun','Focinho dividido, como dois narizes.',0xf1e7d8,0x8a5a3c,{ear:'caida',spots:1,sc:0x8a5a3c,narigao:true}],
 ['Lagotto Romagnolo','Cacheado como um urso de pelúcia.',0xc7a07a,0xe9d4bb,{ear:'caida',curls:true,fluffy:true}],
 ['Bergamasco','Mechas compridas como cordas.',0x9a958e,0x6d6963,{ear:'caida',cordas:true,size:1.18}],
 ['Pumi','Orelhas grandes dobradas e muitos cachos.',0x55525a,0x77737d,{ear:'pe',bigEar:1.35,fold:1,curls:true}],
 ['Mudi','Atlético, ondulado e de orelhas eretas.',0x2e2a2c,0x55494a,{ear:'pe',curls:true}],
 ['Cão de Crista Chinês','Quase pelado, com tufos charmosos.',0xd9a99a,0xf6efe4,{ear:'pe',bigEar:1.3,liso:true,magro:true,crista:true}],
 ['Basenji','Elegante, de cauda enrolada.',0xc8753a,0xfaf2e6,{ear:'pe',mask:true,meias:true,enrola:true}],
 ['Cirneco dell’Etna','Pequeno, esguio e orelhudo.',0xc67a44,0xe9b888,{ear:'pe',bigEar:1.6,magro:true,size:.85,legs:1.25}],
 ['Sloughi','Galgo esguio de cabeça estreita.',0xd9b381,0xf3e2c4,{ear:'caida',magro:true,legs:1.7}],
 ['Pharaoh Hound','Avermelhado, com grandes orelhas em pé.',0xbd6434,0xd98a5a,{ear:'pe',bigEar:1.5,legs:1.4,eye:0xd98a2b}],
 ['Cão Urso da Carélia','Forte, preto e branco.',0x28262b,0xfaf8f4,{ear:'pe',mask:true,meias:true,fluffy:true,enrola:true,size:1.15}],
]};
for (const sp in INCOMUNS) for (const [n,txt,c,d,x] of INCOMUNS[sp]){ BREEDS[sp].push({ n, txt, c, d, pitch:(sp==='gato'?1.1:.95)/(x.size||1), r:1, ...x }); MUTATIONS[sp].push([['Original',{}]]); }
// lote 5 (raros, r:2)
const RAROS = { gato:[
 ['Manx','Redondo, de traseiras fortes e quase sem cauda.',0xc98d52,0xf6e6cc,{stripes:true,rabo:.15,size:1.02}],
 ['Nebelung','Sedoso, cinza-azulado e de olhos verdes.',0x7d8ba3,0xaab5c8,{fluffy:true,eye:0x5fbf45}],
 ['Thai','Elegante, de olhos azuis intensos.',0xf2e4cb,0x4a352e,{points:true,magro:true,eye:0x2f86e8,legs:1.15}],
 ['Australian Mist','Marmorizado e de olhos grandes.',0xc9ab8c,0xf1e3d3,{stripes:true,spots:1,many:1,sc:0x8a6a52,eye:0x8fbf4a}],
 ['American Wirehair','Pelo áspero e ondulado.',0xd8823f,0xfbf1e2,{curls:true,mask:true,eye:0xd9a32b}],
 ['American Bobtail','Robusto, de cauda curta.',0x8b6f55,0xe6d5bd,{stripes:true,rabo:.4,fluffy:true,size:1.12}],
 ['German Longhair','Denso, de cauda emplumada e jeito selvagem.',0x6d5a48,0xcdbba0,{fluffy:true,tuft:true,stripes:true,size:1.14}],
 ['Havana Brown','Marrom-chocolate e de olhos verdes.',0x5a3628,0x6f4535,{eye:0x67c95a}],
], cachorro:[
 ['Grand Basset Griffon Vendéen','Comprido, baixinho e desgrenhado.',0xf1e6d2,0xc98a46,{ear:'caida',bigEar:1.55,long:1.4,legs:.55,fluffy:true,barba:true,spots:1,sc:0xc98a46}],
 ['Harrier','Atlético e tricolor.',0xc58040,0xfaf3e6,{ear:'caida',mask:true,meias:true,sela:0x2c2421,legs:1.2}],
 ['Chinook','Forte, cor de mel.',0xcf9a52,0xf0d29c,{ear:'caida',size:1.2}],
 ['Cesky Terrier','Perninhas curtas e pelo sedoso.',0x8d8f99,0xc9cad1,{ear:'caida',long:1.25,legs:.6,barba:true,fluffy:true,size:.9}],
 ['Pastor Belga Laekenois','Áspero e encaracolado, castanho-avermelhado.',0xaa6638,0x7a4830,{ear:'pe',curls:true,size:1.14}],
 ['Spitz Finlandês','Vermelho-dourado, de cauda enrolada.',0xd8782e,0xf7dcae,{ear:'pe',fluffy:true,enrola:true,size:.95}],
 ['Otterhound','Grandalhão, barbudo e desgrenhado.',0x9c7a52,0x5c4636,{ear:'caida',bigEar:1.5,fluffy:true,curls:true,barba:true,size:1.28}],
]};
for (const sp in RAROS) for (const [n,txt,c,d,x] of RAROS[sp]){ BREEDS[sp].push({ n, txt, c, d, pitch:(sp==='gato'?1.1:.95)/(x.size||1), r:2, ...x }); MUTATIONS[sp].push([['Original',{}]]); }
// lote 6 (exóticos, r:3): raposas, lobos e grandes felinos
const SELVAGENS = { gato:[
 ['Tigre-de-Bengala','Laranja, de listras pretas e ventre branco.',0xe8872e,0xfbf3e4,{stripes:true,listra:0x221c1a,mask:true,size:1.4}],
 ['Leão-africano','Dourado, com uma juba majestosa.',0xd9a550,0xf1d9a2,{mane:1,size:1.42}],
 ['Leopardo-das-neves','Cinza-claro, de rosetas e cauda grossa.',0xd9dbe0,0xfafbfc,{pintas:0x55555e,roseta:true,fluffy:true,rabo:1.35,eye:0x8fc3c9,size:1.3}],
 ['Onça-pintada','Forte, dourada e cheia de rosetas.',0xd99a3a,0xf8e8c6,{pintas:0x2a1d14,roseta:true,size:1.35}],
 ['Guepardo','Esguio e veloz, pintado e com lágrimas negras.',0xe0ae56,0xf9ecd0,{pintas:0x2b2019,lagrima:true,magro:true,legs:1.55,size:1.25}],
], cachorro:[
 ['Raposa-do-Ártico','Toda branca, fofa e de orelhas curtas.',0xfafcfd,0xe4ebf0,{ear:'pe',bigEar:.8,fluffy:true,rabo:1.35,size:.9}],
 ['Raposa-do-Feneco','Cor de areia, com orelhas gigantes.',0xecd09a,0xfcf3df,{ear:'pe',bigEar:2,rabo:1.15,size:.68}],
 ['Raposa-das-Ilhas','Pequena, cinza e ruiva.',0x8d867f,0xc9743a,{ear:'pe',mask:true,meias:true,rabo:1.15,size:.75}],
 ['Raposa-de-Corsac','Amarelada, de cauda cheia e ponta escura.',0xd0ab74,0xf6e9cd,{ear:'pe',bigEar:1.2,fluffy:true,rabo:1.3,size:.9}],
 ['Lobo-etíope','Ruivo, de peito branco e cauda escura.',0xb9562a,0xfaf3e8,{ear:'pe',bigEar:1.25,mask:true,legs:1.4,size:1.12}],
 ['Lobo-guará','Ruivo, de pernas altíssimas e botas pretas.',0xc4692b,0x33261f,{ear:'pe',bigEar:1.65,botas:0x241b17,legs:2,size:1.15}],
 ['Lobo-vermelho','Canela, com o dorso escuro.',0xae6e44,0xf0ddc4,{ear:'pe',mask:true,sela:0x4a3a33,legs:1.3,size:1.22}],
]};
for (const sp in SELVAGENS) for (const [n,txt,c,d,x] of SELVAGENS[sp]){ BREEDS[sp].push({ n, txt, c, d, pitch:(sp==='gato'?1:.9)/(x.size||1), r:3, ...x }); MUTATIONS[sp].push([['Original',{}]]); }
// lote 7 (felinos fantásticos, exóticos r:3)
for (const [n,txt,c,d,x] of [
 ['Felino Nebular','Azul-acinzentado, com manchinhas que brilham.',0x7488a8,0xb9c8de,{magia:'nebular',eye:0x9fe8ff}],
 ['Felino Cristalino','Translúcido, com cristais e olhos multicoloridos.',0xcfeaf7,0xf4fbff,{magia:'cristal',hetero:1,liso:true}],
 ['Felino Vulcânico','Preto, riscado por linhas de lava.',0x252022,0x443a3c,{magia:'lava',eye:0xff8a1e}],
 ['Felino Lunar','Branco-prateado, com marcas de lua.',0xe6e9f2,0xfbfcff,{magia:'lua',eye:0x8fd4ff}],
 ['Felino Espectral','Semitransparente, de olhos lilás.',0xf8f8ff,0xffffff,{magia:'espectro',eye:0xb06ae8,liso:true}],
 ['Felino Galáctico','Escuro, coberto de nebulosas e estrelas.',0x1f1a3d,0x4b3a7a,{magia:'galaxia',eye:0xc78bff}],
 ['Felino Musgoso','Verde e macio, com folhinhas nas orelhas.',0x6f9e54,0xc4dc9a,{magia:'musgo',fluffy:true,eye:0xd9a32b}],
 ['Felino Abissal','Azul profundo, com barbatanas e olhos luminosos.',0x14325e,0x2d6a8f,{magia:'abismo',liso:true,eye:0x5dfff0}],
 ['Felino Solar','Dourado radiante, de cauda em chamas.',0xf2bd3a,0xffe9a8,{magia:'sol',eye:0xd9822b}],
 ['Felino Prismático','Muda de cor como um arco-íris.',0xf3eefc,0xffffff,{magia:'prisma',eye:0x7a6ee0,liso:true}],
]){ BREEDS.gato.push({ n, txt, c, d, pitch:1.2, r:3, ...x }); MUTATIONS.gato.push([['Original',{}]]); }
// lote 8 (cães fantásticos, exóticos r:3)
for (const [n,txt,c,d,x] of [
 ['Cão Dracônico','Escamas, chifrinhos e cauda pontiaguda.',0x8a3f38,0xd9a066,{magia:'draco',eye:0xffc21a}],
 ['Cão Boreal','Azul-gelo, com cristais de neve e hálito frio.',0xbfe4f5,0xf2fbff,{magia:'boreal',fluffy:true,eye:0x3fa9f5}],
 ['Cão Ígneo','Vermelho incandescente, de juba de fogo.',0xc9321f,0xf2782e,{magia:'igneo',eye:0xff9a1e}],
 ['Cão Celestial','Branco, com asas de luz e marcas douradas.',0xfdfcf8,0xf6efdc,{magia:'celeste',fluffy:true,eye:0xd9a32b}],
 ['Cão Rochoso','Coberto de pedras, com cristais nas costas.',0x8d867c,0xb5ac9e,{magia:'rocha',liso:true,size:1.2}],
 ['Cão Elétrico','Amarelo, soltando faíscas pela cauda.',0xf7d32e,0xfff2a8,{magia:'eletro',eye:0x2f86e8}],
 ['Cão Oceânico','Verde-mar, com nadadeiras.',0x2f9e9a,0x9fe0d4,{magia:'oceano',liso:true,eye:0x2446c8}],
 ['Cão Florido','Coberto de flores e vinhas.',0xf1e3c8,0xfbf5e8,{magia:'flor'}],
 ['Cão Sombrio','Envolto em fumaça, de olhos vermelhos.',0x201c26,0x3a3346,{magia:'sombra',liso:true,eye:0xff2e3e}],
 ['Cão Cósmico','Um céu noturno cheio de constelações.',0x131a3f,0x2f3b78,{magia:'cosmo',eye:0x9fd6ff}],
]){ BREEDS.cachorro.push({ n, txt, c, d, pitch:.9, ear:'pe', r:3, ...x }); MUTATIONS.cachorro.push([['Original',{}]]); }
// lote 9 (lendários de quatro patas, r:4: só no petshop nível 2 com o Acolchoado). fixo = nome permanente
for (const [sp,n,txt,c,d,x] of [
 ['cachorro','Yorkshire','Pequenina, de pelos longos e sedosos, dourados e cinza.',0x77767f,0xd8a250,{fixo:'Belinha',york:true,ear:'pe',bigEar:.85,size:.68,legs:.75,pitch:1.8,eye:0x3a2418}],
 ['cachorro','Pinscher','Miudinho e corajoso, preto com detalhes caramelo.',0x201c1f,0xc47a34,{fixo:'Pequeno',pinscher:true,ear:'pe',bigEar:1.5,size:.62,magro:true,legs:1.25,pitch:1.9,eye:0x4a2c1a}],
 ['gato','Tigre albino','Grande felino creme, de listras cinza e olhos azulados.',0xf4eee2,0xffffff,{stripes:true,listra:0xa7a3a6,mask:true,redonda:true,aneis:0xa7a3a6,size:1.42,pitch:.7,eye:0x6cc4ff}],
 ['gato','Pantera negra','Grande felino preto como a noite, forte e silencioso.',0x1d1b20,0x2e2a32,{redonda:true,forte:true,size:1.42,pitch:.65,eye:0xe6d238}],
 ['gato','Lince-das-neves','Pelagem espessa, patas largas e tufos escuros nas orelhas.',0xcfd0d4,0xf6f6f8,{fluffy:true,tufo:0x201c20,ponta:0x201c20,patonas:true,mask:true,rabo:.45,size:1.3,legs:1.15,pitch:.8,eye:0xd9a32b}],
]){ BREEDS[sp].push({ n, txt, c, d, r:4, ...x }); MUTATIONS[sp].push([['Original',{}]]); }
// lote 11 (aves, lendárias r:4). Modelo próprio: makeBird()
BREEDS.ave = []; MUTATIONS.ave = [];
for (const [n,txt,c,d,x] of [
 ['Papaléguas','Corredor de pernas longas, crista e cauda comprida.',0x93704e,0xe9dcc4,{ave:'papaleguas',legs:2,size:1.1,pitch:.9,bico:0x4a4550}],
 ['Calopsita','Cinza, de crista amarela e bochechas alaranjadas.',0x8e8f97,0xc9cad0,{ave:'calopsita',fixo:'Totó',size:.9,pitch:1.2,bico:0xbcae9e}],
 ['Periquito-australiano','Pequenino e tagarela, de ondinhas na cabeça e nas asas.',0x58b845,0xa6dd5c,{ave:'periquito',size:.76,pitch:1.45,bico:0xe0a63c}],
 ['Canário','Amarelinho e cantor, de patas finas.',0xf7d32e,0xfff0a0,{ave:'canario',size:.72,pitch:1.6,bico:0xf0a080}],
 ['Agapornis','Papagaio miúdo e compacto, de peito colorido.',0x3f9f49,0xf4b43c,{ave:'agapornis',size:.82,pitch:1.35,bico:0xe85a3a}],
 ['Mandarim','Bico vermelho, laterais alaranjadas e pintinhas brancas.',0xa9adb8,0xf7f5f0,{ave:'mandarim',size:.68,pitch:1.7,bico:0xf0482a}],
 ['Diamante-de-Gould','Uma paleta de tintas com asas.',0x35a94f,0xf6d53a,{ave:'gould',size:.74,pitch:1.55,bico:0xf3e8dc}],
 ['Pavão','Azul metálico, com um leque de olhos na cauda.',0x1c4fc4,0x2a9d7c,{ave:'pavao',legs:1.5,size:1.2,pitch:.6,bico:0xd9c9a8}],
]){ BREEDS.ave.push({ n, txt, c, d, r:4, ...x }); MUTATIONS.ave.push([['Original',{}]]); }
const BICHO = { gato:'gatinho 🐱', cachorro:'cachorrinho 🐶', ave:'passarinho 🐦' };
const EMO = { gato:'🐱', cachorro:'🐶', ave:'🐦' };
const ALL = [];
for (const sp in BREEDS) BREEDS[sp].forEach((b,i) => MUTATIONS[sp][i].forEach(([mut,m]) => ALL.push({ ...b, ...m, sp, breed:b.n, mut })));

const RARITY = [[150,['Pelagem estrelada','Juba de leão','Rabo duplo']], [100,['Algodão-doce rosa','Algodão-doce azul','Chocolate com menta','Lilás de pompom','Lobinho dourado','Lilás']],
  [60,['Olhos bicolores','Coração na testa','Albino','Melanístico','Merle azul','Orelhas gigantes','Orelhas dobradas']]];
//=== [RARIDADE] === vem da recompensa (RARITY); animal novo pode trazer r:0..6
// bonus = moedas a mais por ação, antes dos multiplicadores
const RAR = [
  { nome:'Comum', cor:'#f2a7b8', peso:1/2, bonus:0 },   { nome:'Incomum', cor:'#4fb36f', peso:1/4, bonus:10 },
  { nome:'Raro', cor:'#f08c2e', peso:1/6, bonus:20 },   { nome:'Exótico', cor:'#2b3f91', peso:1/10, bonus:40 },
  { nome:'Lendário', cor:'#e8b330', peso:1/25, bonus:150 }, { nome:'Especial', cor:'#b05fd6', peso:1/40, bonus:300 },
  { nome:'Mitológico', cor:'#b05fd6', peso:0, bonus:1000 },   // só preparado (petshop nível 3)
];
const rarOf = a => a.r ?? ({ 60:1, 100:2, 150:3 }[RARITY.find(([,l]) => l.includes(a.mut))?.[0]] || 0);
// console de testes: Ctrl+Shift+D, no app ou no navegador; altera o save real
const DEBUG = true;

export { ALL, BICHO, BREEDS, CONFIG, DEBUG, EMO, RAR, RARITY, rarOf };
