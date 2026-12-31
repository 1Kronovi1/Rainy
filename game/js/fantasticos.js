import * as THREE from 'three';
import { V, ball, group, mat, mesh, miniBall, miniLine, shapeMini } from './base.js';
import { materialLocal, afina, asa, capsula, cone, petala3D } from './formas.js';

function especial(a, { body, head, tails, legs, ears, tongue, chest, zf, zb }){
  const tail = tails[0]; tail.clear();
  const focinho = head.children.filter(o => o.isMesh && o.position.z>.3 && o!==tongue);
  if (a.kind==='tanuki'){
    const azul = 0x2446c8;
    for (const side of [-1,1]) for (const [y,z,rr] of [[.62,.2,.14],[.6,-.2,.17],[.7,zb+.3,.11]]){
      const t = mesh(new THREE.TorusGeometry(rr,.028,6,24,4.6), azul, body, side*.41,y,z); t.rotation.set(0,Math.PI/2,z*5);
      cone(body, azul, side*.34,y+.2,z-.08, .035,.22, -1.1); }
    for (const side of [-1,1]){ const t = mesh(new THREE.TorusGeometry(.13,.028,6,20,4), 0x1c1418, head, side*.17,.05,.37); t.rotation.z = side;
      const u = mesh(new THREE.TorusGeometry(.1,.022,6,20,4), azul, head, side*.3,.17,.27); u.rotation.y = side*.8; }
    for (const e of ears) petala3D(e,azul,0,.235,0,.104,.183);
    for (const leg of legs) ball(leg, azul, 0,-leg.position.y+.08,.037, .132,.095,.152);
    const c = afina(tail, [[0,0,0],[0,.15,-.4],[.35,-.1,-.55],[.65,-.45,-.15],[.6,-.55,.45]], .15,.2, a.c);
    for (const f of [.3,.55,.8]){ const t = mesh(new THREE.TorusGeometry(.2,.035,6,24), azul, tail); t.position.copy(c.getPointAt(f)); t.quaternion.setFromUnitVectors(V(0,0,1), c.getTangentAt(f)); }
    ball(tail, azul, .6,-.55,.47, .2);
  } else if (a.kind==='drake'){       // filhote fofo: cabeção, focinho redondo, asas de morcego em pé, cauda enrolada
    const claro = 0xcfc8dc, lilas = 0x9d8cc4, pele = 0x57466f, barriga = 0x615a70;
    focinho.forEach(o => o.visible = false); ears.forEach(e => e.visible = false);
    chest.material = mat(barriga); head.scale.setScalar(1.08);
    shapeMini(ball(head, a.c, 0,-.14,.35, .25,.16,.22),.81,.08); ball(head, barriga, 0,-.21,.36, .21,.1,.19);          // focinho
    for (const side of [-1,1]){
      ball(head, 0x8d81aa, side*.08,-.08,.565, .026,.02,.016);
      miniLine(head,0xd6b8ed,.008,[0,-.19,.576],[side*.075,-.202,.565],[side*.142,-.178,.548]);
      miniBall(head,lilas,side*.177,.222,.31,.059,.015,.023,-side*.22);
      ball(head, 0xff9db0, side*.31,-.09,.3, .075,.045,.035);
      cone(head, 0xffffff, side*.1,-.235,.52, .024,.07, Math.PI);                                  // dentinhos
      const horn=group(head); horn.userData.crown=true;
      const h = afina(horn, [[side*.18,.33,-.02],[side*.25,.52,-.12],[side*.31,.6,-.3]], .075,.022, claro);
      for (const t of [.3,.6]){ const r = mesh(new THREE.TorusGeometry(.075-t*.045,.012,6,16), lilas, horn); r.position.copy(h.getPointAt(t)); r.quaternion.setFromUnitVectors(V(0,0,1), h.getTangentAt(t)); }
      const f = group(head, side*.4,.12,-.05); f.rotation.set(0, side*.35, -side*.5);              // orelhas de barbatana
      for (const [k,len] of [[.55,.26],[0,.3],[-.55,.22]]){ const o = petala3D(f, k===0?0xff8fb0:lilas, side*Math.cos(k)*len*.45, Math.sin(k)*len*.45, 0, .065,len, 0, k*side-side*Math.PI/2); o.scale.z = .028; }
      // asa: membrana recortada com ossinhos, aberta para fora e para trás
      const sh = new THREE.Shape(); sh.moveTo(.08,0); sh.quadraticCurveTo(.2,.35,.02,.66); sh.quadraticCurveTo(-.45,.8,-.92,.56);
      sh.quadraticCurveTo(-.66,.5,-.68,.27); sh.quadraticCurveTo(-.46,.33,-.42,.1); sh.quadraticCurveTo(-.22,.18,-.1,-.04);
      const w = group(body, side*.24,.82,.02); w.userData.backWing=true; w.rotation.set(0, -side*.5, -side*.62, 'ZYX');
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), materialLocal(new THREE.MeshLambertMaterial({ color:pele, side:THREE.DoubleSide }))); m.rotation.y = -Math.PI/2; w.add(m);
      afina(w, [[0,0,.06],[0,.38,.12],[0,.66,.02]], .05,.032, a.c); afina(w, [[0,.66,.02],[0,.73,-.45],[0,.56,-.92]], .032,.012, a.c);
      afina(w, [[0,.66,.02],[0,.5,-.4],[0,.27,-.68]], .022,.008, a.c); afina(w, [[0,.66,.02],[0,.4,-.25],[0,.1,-.42]], .022,.008, a.c);
      cone(w, claro, 0,.74,.05, .03,.1, .35);
    }
    const placa = (p,x,y,z,k,rx=-.4) => { const o = petala3D(p,lilas,x,y,z,.085*k,.19*k,rx); o.scale.x=.04*k; };
    for (let i=0;i<3;i++) placa(head, 0,.44-i*.09,-.1-i*.14, 1-i*.08, -.5-i*.35);
    for (let i=0;i<6;i++) placa(body, 0,.94,zf-.42-i*(zf-zb-.55)/5, 1.05-i*.05);
    for (let i=0;i<4;i++){ const o = ball(body, lilas, 0,.34+i*.11,zf+.04+Math.sin((i+.5)*.8)*.03, .15-Math.abs(i-1.5)*.02,.033,.05); }
    for (const side of [-1,1]) for (let i=0;i<4;i++) ball(body, 0x6a6375, side*.385,.66,zf-.45-i*.19, .016,.034,.05);
    for (const leg of legs){ leg.scale.set(.86,1,.86); ball(leg, claro, 0,-leg.position.y+.09,.045, .14,.11,.165);
      for (const x of [-.075,0,.075]) ball(leg, lilas, x,-leg.position.y+.06,.2, .03,.028,.04); }
    const c = afina(tail, [[0,0,0],[0,-.3,-.42],[.2,-.5,-.72],[.62,-.5,-.62],[.8,-.28,-.3],[.7,.02,-.22],[.55,.08,-.3]], .19,.04, a.c);
    for (let i=1;i<10;i++){ const v = c.getPointAt(i/12); placa(tail, v.x,v.y+.17*(1-i/15),v.z, .75-i*.035); }
    const tip = c.getPointAt(1), ponta = group(tail, tip.x,tip.y,tip.z); ponta.quaternion.setFromUnitVectors(V(0,1,0), c.getTangentAt(1));
    ball(ponta, 0xff8fb0, -.06,.07,0, .085,.085,.04); ball(ponta, 0xff8fb0, .06,.07,0, .085,.085,.04);   // ponta em coração
    cone(ponta, 0xff8fb0, 0,.17,0, .13,.17).scale.z = .32;
  } else if (a.kind==='kitsune'){
    const rubro = 0xd93a3a;
    for (let i=0;i<9;i++){ const t = (i-4)/4, x = t*.95, y = .95-t*t*.6, z = -.45-(i%2)*.12;
      const curva=afina(tail,[[0,0,0],[x*.35,y*.3,-.35],[x*.85,y*.75,z],[x,y,z+.1]],.07,.119,a.c);
      const dir=curva.getTangentAt(1);
      const tip=petala3D(tail,rubro,x,y,z+.1,.13,.362);
      tip.scale.set(.124,.181,.124);
      tip.position.addScaledVector(dir,.022);
      tip.quaternion.setFromUnitVectors(V(0,1,0),dir); }
    for (const side of [-1,1]){ ball(head, rubro, side*.2,.2,.34, .07,.025,.03); for (const dy of [-.06,-.14]) ball(head, rubro, side*.35,dy,.258, .075,.018,.03); }
    ball(head, rubro, 0,.29,.31, .035,.085,.035);
    for (const e of ears) petala3D(e,rubro,0,.248,0,.097,.184);
    for (const leg of legs) ball(leg, rubro, 0,-leg.position.y+.08,.037, .132,.095,.152);
  } else if (a.kind==='alien'){
    const luz = a.sp==='gato' ? 0xff5fd2 : 0x7dffd8;
    const antenna=group(head); antenna.userData.crown=true;
    for (const side of [-1,1]){ afina(antenna, [[side*.12,.34,.05],[side*.2,.62,.05],[side*.34,.74,.12]], .025,.018, a.d); ball(antenna, luz, side*.34,.74,.12, .075); }
    ball(head, 0xffffff, 0,.24,.35, .085,.085,.05); ball(head, a.eye, 0,.24,.395, .055,.063,.03);
    ball(head,0x242037,0,.24,.42,.031,.044,.014);
    ball(head,0xffffff,.011,.258,.432,.012);
    for(const q of [-1,1]) ball(antenna,brilho(luz),q*.34,.74,.126,.067);
    for (let i=0;i<5;i++) for (const side of [-1,1]) ball(body, luz, side*.38,.5+(i%2)*.22,zf-.25-i*(zf-zb-.4)/4, .04,.07,.07);
    for (const side of [-1,1]){ afina(tail, [[0,0,0],[side*.1,.3,-.35],[side*.35,.65,-.4]], .1,.035, a.c); ball(tail, luz, side*.35,.65,-.4, .09); }
  } else if (a.kind==='robo'){
    const escuro = a.d, luz = 0x35e0ff;
    const antenna=group(head); antenna.userData.crown=true;
    afina(antenna, [[0,.34,0],[0,.66,0]], .022,.022, escuro); ball(antenna, 0xff5a5a, 0,.7,0, .07);
    for (const side of [-1,1]){ const t = mesh(new THREE.CylinderGeometry(.12,.12,.08,16), escuro, head, side*.46,0,0); t.rotation.z = Math.PI/2; ball(head, brilho(luz), side*.51,0,0, .045);
      const led=mesh(new THREE.TorusGeometry(.082,.01,6,20),brilho(luz),head,side*.503,0,0);
      led.rotation.y=Math.PI/2;
      for(let i=0;i<3;i++) miniBall(head,escuro,side*(.119+i*.038),.269,.361-i*.012,.009,.021,.013,-side*.22); }
    for (const z of [zf-.35,(zf+zb)/2,zb+.35]){ const t = mesh(new THREE.TorusGeometry(.375,.022,6,28), escuro, body, 0,.55,z); t.scale.x = 1.05; }
    ball(body, luz, 0,.5,zf+.06, .07,.07,.04);
    for (const leg of legs){ ball(leg, escuro, 0,0,0, .135); ball(leg, escuro, 0,-leg.position.y+.08,.037, .135,.1,.155); ball(leg,brilho(luz),0,-leg.position.y+.09,.19,.068,.014,.01); }
    for (let i=0;i<7;i++) ball(tail, i%2?escuro:a.c, 0,i*.13,-.1-i*.09+i*i*.008, .09-i*.004);
    ball(tail, luz, 0,.91,-.34, .07);
  } else if (a.kind==='coelho'){
    for (const [n,e] of ears.entries()){ e.clear(); const side = n?1:-1; const outer=miniBall(e,a.c,side*.06,.34,-.039,.124,.425,.104,-side*.155);
      shapeMini(outer,.91,-.14); outer.rotation.x=-.11;
      miniBall(e,a.d,side*.052,.35,.045,.067,.334,.035,-side*.155).rotation.x=-.11; }
    ball(tail, 0xf4f1ff, 0,-.04,-.12, .22);
    for (let i=0;i<22;i++){ const g = -.3+(i*3%11)*.36, z = zf-.2-i/21*(zf-zb-.4); ball(body, i%3?0xffffff:0xffe27a, Math.cos(g)*.41,.55+Math.sin(g)*.39,z, i%4?.022:.038); }
    for (const side of [-1,1]) ball(head, 0xffe27a, side*.3,.22,.22, .03);
    for (const leg of legs) ball(leg, a.d, 0,-leg.position.y+.08,.05, .135,.095,.18);
  } else {                            // banshee: serpente enrolada, cabeção, bico curtinho e asas de cristal
    const ouro = 0xffb22e, escuro = 0x17806c, mint = 0xc4f7e6, up = .3;
    focinho.forEach(o => o.visible = false); ears.forEach(e => e.visible = false);
    body.children.forEach(o => o.visible = false); legs.forEach(l => l.visible = false);
    const tudo = group(head, 0,up,.08); [...head.children].filter(o => o!==tudo).forEach(o => tudo.add(o));
    tudo.scale.setScalar(.95);
    const hz = zf-.2;
    const n = afina(body, [[0,1.16,hz],[0,.9,hz-.2],[0,.66,hz-.02],[0,.44,hz+.04],[0,.25,hz-.06]], .14,.22, a.c);
    body.children.at(-2).userData.underSuit=true;
    const d = afina(body, [[0,.25,hz-.06],[.36,.22,.02],[.34,.2,-.42],[-.08,.2,-.6],[-.46,.2,-.36],[-.4,.2,.08],[-.04,.14,.22]], .22,.14, a.c);
    const r = afina(body, [[-.34,.3,-.42],[-.5,.56,-.6],[-.42,.9,-.62],[-.17,.98,-.55],[-.12,.8,-.5]], .15,.045, a.c);
    for (let i=0;i<7;i++){ const t = .12+i*.12, v = n.getPointAt(t), rad = .14+.08*t;                 // barriga clarinha em gomos
      ball(body, mint, v.x,v.y,v.z+rad*.66, rad*.74,.05,rad*.52).userData.underSuit=true; }
    for (let i=1;i<10;i++){ const v = d.getPointAt(i/11), rad = .22-.08*i/11; ball(body, i%2?ouro:escuro, v.x,v.y+rad*.9,v.z, i%2?.045:.075,.035,i%2?.045:.075); }
    for (const t of [.2,.45,.68]){ const v = r.getPointAt(t); ball(body, ouro, v.x-.12*(1-t),v.y,v.z, .04); }
    const tip = r.getPointAt(1), fim = group(body, tip.x,tip.y,tip.z);
    for (const [rz,len] of [[2.2,.3],[2.9,.36],[3.6,.3]]){ const o = cone(fim, rz===2.9?0xffd45c:ouro, Math.sin(-rz)*len*.42, Math.cos(rz)*len*.42, 0, .09,len, 0, rz+Math.PI); o.scale.z = .3; }
    petala3D(tudo,ouro,0,-.109,.485,.12,.25,1.84);
    petala3D(tudo,0xf28a1e,0,-.174,.509,.067,.14,2.12);
    for(const q of [-1,1]) miniBall(tudo,mint,q*.177,.213,.315,.06,.015,.021,-q*.3);
    for (const side of [-1,1]){
      ball(tudo, 0xff9db0, side*.3,-.09,.32, .075,.048,.035);
      afina(tudo, [[side*.26,.3,-.02],[side*.55,.34,-.1],[side*.58,.02,-.08],[side*.52,-.22,-.02]], .02,.016, ouro);   // enfeites pendentes
      ball(tudo, 0xffd45c, side*.52,-.25,-.02, .05,.075,.04); ball(tudo, mint, side*.575,.06,-.08, .038);
      for (const [ang,h,cor] of [[.55,.86,0xbafcef],[1.12,.76,0x8fe8ea],[1.68,.58,0xd6c9ff]]){       // asas em leque, viradas para a frente
        const sh = new THREE.Shape(); sh.moveTo(0,0); sh.quadraticCurveTo(.27,h*.62,0,h); sh.quadraticCurveTo(-.2,h*.55,0,0);
        const w = group(body, side*.13,.66,hz-.2); w.userData.backWing=true; w.rotation.set(0, side*.42, -side*ang, 'YZX');
        const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), materialLocal(new THREE.MeshLambertMaterial({ color:cor, emissive:cor, emissiveIntensity:.2, side:THREE.DoubleSide, transparent:true, opacity:.8, depthWrite:false })));
        if (side<0) m.rotation.y = Math.PI; w.add(m);
        ball(w, 0xffffff, 0,h*.94,0, .022);
        for(const t of [.35,.57]) miniLine(w,0xeafffb,.006,[0,h*t,.014],[side*.055,h*(t+.09),.014],[side*.084,h*(t+.19),.008]);
        afina(w, [[0,0,0],[0,h*.5,.01],[0,h*.92,0]], .016,.005, 0xeafffb);
      }
    }
    for (const [x,h,z] of [[-.11,.2,.02],[0,.3,0],[.11,.2,.02]]) ball(tudo, x?ouro:0xffd45c, x*1.3,.4+h*.35,z, .045,h*.45,.035).rotation.z = -x*3;
  }
}
// traços das raças: patas brancas, manta no dorso, barba, rugas e tipos de cauda
function detalhes(a, { body, head, tails, legs, ears, zf, zb }){
  const pe = (leg, c, sx=1) => ball(leg, c, 0,-leg.position.y+.08,.04, .137*sx,.095*sx,.157*sx);
  if (a.york){ head.children[0].material = mat(a.d);                     // cabeça, orelhas e patas douradas
    for (const e of ears) e.children.forEach(o => { if (o.material===mat(a.c)) o.material = mat(a.d); });
    for (const leg of legs){ leg.children.forEach(o => o.material = mat(a.d)); }
    for (const s of [-1,1]){                                             // manto de seda caindo nos lados
      ball(body, a.c, s*.25,.5,(zf+zb)/2, .19,.24,(zf-zb)*.46);
      for (let i=0;i<13;i++){ const z = zf-.2-i/12*(zf-zb-.36);
        miniBall(body,i%3===1?0x9a98a0:a.c,s*(.37+(i%2)*.015),.352,z,.05,.149,.062,s*.14); } }
    for (const s of [-1,1]){ ball(head, a.d, s*.12,-.2,.37, .11,.085,.085);   // bigodinho fofo e costeletas
      ball(head, a.d, s*.34,-.12,.14, .13,.16,.13); }
    for (const s of [-1,0,1]) miniBall(head,a.d,s*.07,.454,.1,.064,.107,.062,-s*.45); }          // topete
  if (a.pinscher){ for (const s of [-1,1]) ball(head, a.d, s*.17,.21,.34, .065,.038,.03);   // sobrancelhas
    for (const leg of legs){ pe(leg, a.d); ball(leg, a.d, 0,-leg.position.y+.16,.045, .12,.09,.11); } }
  if (a.redonda) for (const e of ears){ e.clear(); ball(e, a.c, 0,.09,0, .165,.165,.09); ball(e, a.c===0x1d1b20?0x6a4a5a:0xffb0bf, 0,.085,.065, .095,.095,.04); e.userData.redonda = true; }
  if (a.forte){ body.scale.x = 1.1; for (const leg of legs) leg.scale.set(1.18,1,1.18); }
  if (a.patonas) for (const leg of legs) pe(leg, a.d, 1.35);
  if (a.tufo !== undefined) for (const e of ears){ cone(e, a.tufo, 0,.24,0, .075,.1); cone(e, a.tufo, 0,.33,0, .028,.17); }
  if (a.aneis !== undefined) for (const t of tails) for (const [y,r] of [[.22,.114],[.4,.135],[.56,.11]]){
    const ring=mesh(new THREE.TorusGeometry(r,.018,8,24),a.aneis,t.children[0],0,y,0);
    ring.rotation.x=Math.PI/2;
  }
  if (a.ponta !== undefined) for (const t of tails) ball(t, a.ponta, 0,.62,-.43, .12,.15,.12);
  if (a.magro){ body.scale.x = .76; for (const leg of legs) leg.scale.set(.75,1,.75); }
  if (a.van) for(const q of [-1,1])
    miniBall(head,a.d,q*.179,.284,.176,.166,.114,.124,q*.26);
  if (a.faixa) for (let i=0;i<9;i++) cone(body, a.d, 0,.94,zf-.3-i*(zf-zb-.45)/8, .05,.11, .7);
  if (a.crista){ for (let i=0;i<7;i++) cone(head, a.d, (i%3-1)*.09,.48,-.2+i*.06, .07,.26, -.5);
    for (const leg of legs) ball(leg, a.d, 0,-leg.position.y+.11,.02, .15,.1,.16);
    for (const t of tails) for (let i=0;i<5;i++) ball(t, a.d, 0,.3+i*.06,-.18-i*.05, .1); }
  if (a.cordas) for (let i=0;i<44;i++){ const side = i%2?1:-1, z = zf-.2-(i>>1)/21*(zf-zb-.35); miniBall(body,i%4<2?a.c:a.d,side*(.38+(i%3)*.02),.48+(i%3)*.1,z,.058,.185,.061,side*.22); }
  if (a.narigao) for (const s of [-1,1]) ball(head, 0x3a2b2b, s*.045,-.07,.545, .042,.045,.04);
  if (a.dedos) for (const leg of legs) for (const x of [-.11,-.04,.04,.11]) ball(leg, a.d, x,-leg.position.y+.06,.16, .032);
  if (a.botas !== undefined) for (const leg of legs){ mesh(capsula(.128,.14,4,10), a.botas, leg, 0,-leg.position.y+.2,0); ball(leg, a.botas, 0,-leg.position.y+.08,.037, .137,.095,.157); }
  if (a.pintas !== undefined) for (let i=0;i<26;i++) for (const side of [-1,1]){
    const g = -.52+(i*5%7)*.283, z = zf-.337-i/25*(zf-zb-.674);
    const x=side*Math.cos(g)*.389, y=.55+Math.sin(g)*.37;
    if (a.roseta){ const t = mesh(new THREE.TorusGeometry(.036,.012,6,12), a.pintas, body, x,y,z); t.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(side*Math.cos(g),Math.sin(g),0)); }
    else ball(body, a.pintas, x,y,z, .032); }
  if (a.lagrima) for (const s of [-1,1]){ const m = ball(head, 0x2b2019, s*.13,-.1,.385, .018,.09,.02); m.rotation.z = s*.4; }
  if (a.meias) for (const leg of legs) ball(leg, 0xfdfbf7, 0,-leg.position.y+.09,.037, .135,.11,.155);
  if (a.sela !== undefined) ball(body, a.sela, 0,.72,(zf+zb)/2-.05, .41,.23,(zf-zb)*.32);
  if (a.barba){ for (const s of [-1,1]){ ball(head, a.d, s*.11,-.24,.45, .1,.13,.09); ball(head, a.d, s*.17,.2,.37, .12,.04,.05); } }
  if (a.rugas){ for (const z of [zf-.25,zf-.45,zf-.65]){ const t = mesh(new THREE.TorusGeometry(.372,.025,6,28), a.d, body, 0,.55,z); t.scale.x = 1.05; }
    for (const y of [.22,.28]) ball(head, a.d, 0,y,.32, .15,.015,.04); }
  if (a.rabo) for (const t of tails) t.scale.setScalar(a.rabo);
  if (a.enrola){ tails[0].clear(); afina(tails[0], [[0,0,0],[0,.3,-.18],[0,.48,0],[0,.36,.2],[0,.22,.12]], .12,.07, a.c); }
}
// felinos fantásticos: luzes (material que não escurece), cristais, chamas, folhas e transparência
const brilho = c => materialLocal(new THREE.MeshBasicMaterial({ color:c }));
const ARCO = [0xff6b7a,0xffa94d,0xffe066,0x69db7c,0x4dabf7,0xb197fc];
function magia(a, { rig, body, head, tails, legs, ears, open, zf, zb }){
  const m = a.magia, tail = tails[0];
  const salpica = (cores, n, raio) => cores.forEach((c,k) => { const mt = brilho(c); for (let i=k;i<n;i+=cores.length) for (const side of [-1,1]){
    const g = -.42+(i*5%7)*.294; ball(body, mt, side*Math.cos(g)*.389, .55+Math.sin(g)*.37, zf-.36-i/n*(zf-zb-.72), raio*(1+i%3*.4)); } });
  const patas = f => legs.forEach(l => f(l, -l.position.y));
  if (m==='nebular'){ salpica([0x9fe8ff,0xd7b8ff], 16, .022); for (const e of ears) ball(e, brilho(0x9fe8ff), 0,.24,0, .035); }
  if (m==='cristal'){ for (let i=0;i<7;i++) cone(body, brilho(ARCO[i%6]), (i%3-1)*.15,.96,zf-.3-i*(zf-zb-.45)/6, .06,.24, -.3, (i%3-1)*-.5);
    ball(head, brilho(0xbfefff), 0,.3,.3, .045,.08,.04); }
  if (m==='lava'){ const l = brilho(0xff7a1e); for (let i=0;i<5;i++) for (const side of [-1,1]){
      const z=zf-.37-i*(zf-zb-.74)/4;
      const pts=[-.13,.06,-.02,.16].map((dy,j)=>{
        const y=dy*(i%2?1:-1);
        return [side*.39*Math.sqrt(1-(y/.37)**2),.55+y,z+.082-j*.054];
      });
      miniLine(body,l,.014,...pts); }
    patas((leg,h) => ball(leg, l, 0,h+.14,.02, .128,.018,.128)); }
  if (m==='lua'){ const l = brilho(0xaee6ff); const t = mesh(new THREE.TorusGeometry(.065,.018,6,16,4), l, head, 0,.26,.35); t.rotation.z = 2.4;
    for (const side of [-1,1]) for (const z of [zf-.35,zb+.3]){ const u = mesh(new THREE.TorusGeometry(.11,.016,6,18,4), l, body, side*.38,.6,z); u.rotation.set(0,Math.PI/2,2); } }
  if (m==='galaxia'){ salpica([0x7b4fd0,0xd45fb8], 8, .045); salpica([0xffffff,0xffe27a], 22, .013); }
  if (m==='musgo'){ for (const e of ears) for (const s of [-1,1]) petala3D(e,s<0?0x3f8f3a:0x95cf65,s*.062,.278,0,.056,.198,0,-s*.88);
    for (let i=0;i<9;i++) ball(body, i%2?0x3f8f3a:0x9ccf5f, (i%3-1)*.2,.92,zf-.3-i*(zf-zb-.45)/8, .11,.025,.06).rotation.y = i; }
  if (m==='abismo'){ patas((leg,h) => petala3D(leg, 0x3fc9c0, 0,h+.2,-.14, .08,.2, -1.9));
    petala3D(body, 0x3fc9c0, 0,1,(zf+zb)/2, .1,.34, -.8); for (const s of [-1,1]) ball(head, brilho(0x5dfff0), s*.17,.2,.34, .025); salpica([0x5dfff0], 8, .018); }
  if (m==='sol'){ for (let i=0;i<9;i++){ const t = i*2.4, y = .35+i*.055; petala3D(tail, brilho(i%2?0xff6a1e:0xffc93c), Math.cos(t)*.08,y,-.2-i*.028+Math.sin(t)*.08, .07,.26, -.6, Math.cos(t)*-.4); }
    ball(head, brilho(0xffe066), 0,.27,.34, .055); }
  if (m==='prisma') ARCO.forEach((c,k) => { const mt = brilho(c); const t = mesh(new THREE.TorusGeometry(.375,.028,6,28,Math.PI), mt, body, 0,.55,zf-.22-k*(zf-zb-.4)/5); t.scale.x = 1.05;
    ball(tail, mt, 0,.14+k*.11,-.16-k*.05, .115); });
  const dorso = i => zf-.3-i*(zf-zb-.45)/6;                     // 7 pontos ao longo das costas
  if (m==='draco'){ for (let i=0;i<7;i++) for (const s of [-1,0,1]) ball(body, a.d, s*.2,.92-Math.abs(s)*.08,dorso(i), .08,.035,.09);
    for (const s of [-1,1]) petala3D(head,0xf3e6cf,s*.16,.43,-.02,.073,.24,-.5,-s*.3).userData.crown=true; cone(tail, 0x3a2320, 0,.5,-.36, .12,.26, -.7); }
  if (m==='boreal'){ const gelo = brilho(0xe4f8ff); patas((leg,h) => { for (const s of [-1,0,1]) cone(leg, gelo, s*.1,h+.14,.06-Math.abs(s)*.05, .04,.14, .2, -s*.5); });
    for (let i=0;i<4;i++) ball(head, gelo, (i%2-.5)*.14,-.2-i*.02,.58+i*.08, .025+i*.008);
    for (let i=0;i<7;i+=2) cone(body, gelo, 0,.97,dorso(i), .05,.18, -.3); }
  if (m==='igneo'){ for (let i=0;i<12;i++){ const t = i/12*Math.PI*2; petala3D(head, brilho(i%2?0xff5a1e:0xffc23c), Math.cos(t)*.43,Math.sin(t)*.4,-.12, .09,.32, 0, t-Math.PI/2); }
    petala3D(tail, brilho(0xff8a1e), 0,.52,-.36, .12,.34, -.6); }
  if (m==='celeste'){ for(const s of [-1,1]){
      const wing=group(body,s*.365,.72,0);
      wing.userData.backWing=true;
      wing.rotation.z=-s*.22;
      for(let i=0;i<5;i++){
        const t=.22+.236*i;
        petala3D(wing,i%2?0xffedab:0xfff7db,0,.35*Math.cos(t),-.35*Math.sin(t),.117,.824,-t);
      }
      for(let i=0;i<3;i++) petala3D(wing,0xffda73,s*.077,.16-i*.04,-.055-i*.093,.062,.41,-.25-i*.41);
    }
    const ouro = brilho(0xffcf3a); const t = mesh(new THREE.TorusGeometry(.2,.022,6,24), ouro, head, 0,.66,0); t.rotation.x = Math.PI/2; salpica([0xffcf3a], 10, .028); }
  if (m==='rocha'){ for (let i=0;i<7;i++) for (const s of [-1,1]) mesh(new THREE.DodecahedronGeometry(.14), i%2?0x6d665e:0x9a9288, body, s*.24,.84,dorso(i)).rotation.set(i,s,i*.7);
    for (let i=1;i<7;i+=2) cone(body, brilho(0x7df0e0), 0,1.05,dorso(i), .06,.22, -.3);
    patas((leg,h) => mesh(new THREE.DodecahedronGeometry(.16), 0x6d665e, leg, 0,h+.1,.03)); }
  if (m==='eletro'){ const raio = brilho(0x8fe8ff); for (const [p,y,z] of [[tail,.62,-.4],[body,1.02,(zf+zb)/2],[body,.98,zb+.2]]) {
      const bolt=new THREE.Shape([[0,-.109],[.099,.13],[.014,.106],[.087,.306],[-.104,.048],[-.023,.061]].map(([x,y])=>new THREE.Vector2(x,y)));
      mesh(new THREE.ExtrudeGeometry(bolt,{depth:.023,bevelEnabled:false}),raio,p,0,y,z);
    } }
  if (m==='oceano'){ const n = 0x1f6f8a; asa(body, 0, [[zf-.45,.16],[zf-.7,.62],[zf-.95,.2]], n, .9); patas((leg,h) => petala3D(leg, n, 0,h+.2,-.14, .08,.2, -1.9)); petala3D(tail, n, 0,.5,-.36, .16,.22, -.8); }
  if (m==='flor'){ const flor = (p,x,y,z,c) => { for (let k=0;k<5;k++) ball(p,c,x+Math.cos(k*1.26)*.058,y,z+Math.sin(k*1.26)*.058,.051,.026,.033).rotation.y=-k*1.26; ball(p, 0xffd93d, x,y+.02,z, .03); };
    for (let i=0;i<7;i++) flor(body, (i%3-1)*.22,.93-Math.abs(i%3-1)*.08,dorso(i), ARCO[i%6]); flor(head, .26,.34,.14, 0xff8fb1);
    for (const s of [-1,1]){ const t = mesh(new THREE.TorusGeometry(.378,.018,5,28), 0x4f9a45, body, 0,.55,(zf+zb)/2+s*.2); t.rotation.y = s*.35; } }
  if (m==='sombra'){ const fumo = materialLocal(new THREE.MeshBasicMaterial({ color:0x3b3050, transparent:true, opacity:.4, depthWrite:false }));
    for (let i=0;i<14;i++) ball(body, fumo, (i%2-.5)*.7,.35+(i*5%7)*.1,zf-i*(zf-zb)/13, .13+(i%3)*.04);
    for (let i=0;i<4;i++) ball(tail, fumo, 0,.4+i*.14,-.3-i*.1, .17-i*.025); for (const s of [-1,1]) ball(head, brilho(0xff2e3e), s*.17,.06,.41, .04); }
  if (m==='cosmo'){ salpica([0xffffff,0xffe27a,0x9fd6ff], 30, .015);
    const linha = brilho(0x8fb8ff); for (const s of [-1,1]) for (let i=0;i<3;i++){ const u = mesh(new THREE.BoxGeometry(.01,.012,.24), linha, body, s*.41,.6+(i%2)*.1,dorso(i*2)-.08); u.rotation.x = i%2?.5:-.5; ball(body, brilho(0xffffff), s*.41,.66,dorso(i*2), .032); } }
  if(m==='espectro'||m==='nebular'||m==='galaxia'||m==='sombra'){
    const c=brilho(({espectro:0xd5baff,nebular:0xa4f6ff,galaxia:0xffd9ff,sombra:0xb48fff})[m]);
    for(const q of [-1,1]){
      const x=q*.3;
      ball(head,c,x,.131,.285,.013,.038,.012);
      ball(head,c,x,.131,.285,.033,.012,.012);
    }
  }
  if (m==='espectro' || m==='cristal') rig.traverse(o => { if (!o.isMesh || o.parent===open || o.material.isMeshBasicMaterial || (o.parent===head && o.position.z>.39)) return;
    o.material = o.material.clone(); o.material.userData.exclusivoMini=true; o.material.transparent = true; o.material.opacity = m==='espectro' ? .55 : .72; });
}

export { detalhes, especial, magia };
