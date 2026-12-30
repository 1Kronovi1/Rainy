import * as THREE from 'three';
import { ball, cyl, group, hitbox, mesh, miniBall, miniLine, olhosPet, scene, shapeMini } from './base.js';

function makeBird(a){
  const root = group(scene), rig = group(root), body = group(rig), head = group(rig, 0,.92,.25);
  root.userData.id = 'animal';
  const k = a.ave, legH = a.legs||1, hip = .34*legH, pele = k==='pavao'||k==='calopsita' ? 0xa89890 : k==='papaleguas' ? 0x8a8f9c : 0xe8a07a;
  const corDe = { calopsita:0xf7dc55, periquito:0xf5e25a, agapornis:0xe2543c, gould:0xd8342c }[k] ?? a.c;   // cor da cabeça
  const torso = ball(body, a.c, 0,.52,-.02, .34,.34,.43); torso.rotation.x = -.18; torso.castShadow = true;
  const peito = ball(body, k==='gould'?0x7a3fb0 : k==='pavao'?0x1c4fc4 : a.d, 0,.5,.15, .27,.29,.27);
  const skull = ball(head, corDe, 0,0,0, .34,.32,.31);
  shapeMini(skull,.87,.057);
  shapeMini(torso,.89,.04);
  shapeMini(peito,.96,.035);
  peito.position.z=.171;
  const legs = [];
  for (const x of [-.14,.14]){ const leg = group(rig, x,hip,0); leg.userData.front = true;
    cyl(leg, pele, .036,.029,hip-.04, 0,-(hip-.04)/2,0);
    ball(leg,pele,0,-hip+.042,0,.052,.039,.061);
    ball(leg,a.c,0,-.016,0,.092,.114,.099);
    for (const t of [-.6,0,.6]) ball(leg, pele, Math.sin(t)*.09,-hip+.03,Math.cos(t)*.09, .03,.028,.085).rotation.y = t;
    ball(leg, pele, 0,-hip+.03,-.07, .028,.025,.06); legs.push(leg); }
  // bico
  const bl = k==='papaleguas' ? .34 : k==='pavao' ? .2 : k==='agapornis' ? .15 : .17, br = k==='agapornis' ? .12 : k==='papaleguas' ? .075 : .085;
  // Duas metades arredondadas, com a ponta mais curva nos psitacídeos.
  const curvo=['agapornis','calopsita','periquito'].includes(k);
  const baseBico = new THREE.Color(a.bico).multiplyScalar(.62).getHex();
  for(const upper of [false,true]){
    const len=bl*(upper?1:curvo?.61:.84);
    const m=ball(head,upper?a.bico:baseBico,0,-.08,.275,1);
    const geo=m.geometry=new THREE.SphereGeometry(1,16,12);
    const v=geo.attributes.position;
    for(let i=0;i<v.count;i++){
      const t=(v.getZ(i)+1)*.5, w=br*(1.25-.88*t);
      const curva=(curvo?.091:.024)*t*t;
      const y=v.getY(i);
      v.setXYZ(i,v.getX(i)*w*(upper?1:.86),
        (upper?Math.max(-.09,y)*w:Math.min(.09,y)*w*.62-.009)-curva,t*len+.005);
    }
    geo.computeVertexNormals();
  }
  if(curvo) for(const s of [-1,1]) ball(head,baseBico,s*br*.37,-.023,.321,.009,.006,.012);
  for(const s of [-1,1]){
    if(k!=='mandarim'&&k!=='calopsita') miniBall(head,0xff9db0,s*.236,-.08,.202,.073,.049,.035,s*.16);
    if(k!=='pavao') miniBall(head,new THREE.Color(corDe).multiplyScalar(.45).getHex(),s*.15,.181,.232,.039,.012,.016,-s*.18);
  }
  const tongue = ball(head, 0xff6f8d, 0,-.17,.34, .04,.02,.07); tongue.visible = false;
  const open = group(head), happy = group(head), sleep = group(head), tears = [];
  for (const s of [-1,1]){
    ball(open, k==='periquito'?0xf4f4f4:0x3a2418, s*.135,.05,.262, .083,.095,.055);
    ball(open, olhosPet, s*.138,.05,.298, .064,.078,.03);
    ball(open, 0xffffff, s*.138+.024,.083,.322, .029); ball(open, 0xffffff, s*.138-.022,.018,.325, .013);
    for (const [g,flip] of [[happy,0],[sleep,Math.PI]]) mesh(new THREE.TorusGeometry(.068,.015,6,16,Math.PI), 0x2b2026, g, s*.14,.04,.32).rotation.z = flip;
    tears.push(ball(head, 0x8fd4ff, s*.16,-.05,.31, .03,.047,.025));
  }
  // asas (abrem quando anda, pula ou brinca)
  const wc = { periquito:0x6cbd45, gould:0x2f9a46, mandarim:0x8f929e, pavao:0x2a7f9e, papaleguas:0x6b4e36, canario:0xeabf1e }[k] ?? a.c, wings = [];
  for (const s of [-1,1]){ const w = group(body, s*.31,.66,.02); w.userData.s = s; wings.push(w);
    const wing=ball(w,wc,s*.02,-.14,-.08,.075,.19,.29);
    shapeMini(wing,.9,-.12);
    wing.rotation.x=-.35;
    for(let i=0;i<3;i++){
      const tone=new THREE.Color(wc).multiplyScalar(.69+i*.11).getHex();
      const feather=ball(w,tone,s*.038,-.13-i*.075,-.29-i*.045,.05,.065,.182);
      feather.rotation.x=-.26-i*.08;
      if(!['mandarim','periquito','calopsita'].includes(k))
        miniBall(w,wc,s*.072,-.115-i*.048,-.12-i*.025,.032,.05,.143).rotation.x=-.34;
    }
    if (k==='calopsita') ball(w, 0xfbfaf6, s*.075,-.1,-.02, .03,.09,.17).rotation.x = -.35;
    if (k==='periquito') for (let i=0;i<4;i++) ball(w, 0x23301f, s*.09,-.04-i*.065,-.06-i*.035, .014,.017,.13).rotation.x = -.6;
    if (k==='mandarim'){ ball(w, 0xe07a2c, s*.06,-.22,.02, .045,.1,.2).rotation.x = -.35; for (let i=0;i<5;i++) ball(w, 0xffffff, s*.105,-.2-(i%2)*.05,.14-i*.07, .016); } }
  // cauda
  const tail = group(body, 0,.55,-.38), pena = (c,x,y,z,l,rz=0,w=.06) => { const m = ball(tail, c, x,y,z, w,.028,l); m.rotation.y = rz; return m; };
  const tc = { periquito:0x2f6fd0, gould:0x24202c, mandarim:0x2b2a30, pavao:0x1f7f62, agapornis:0x2f7fb8, papaleguas:0x3c3340 }[k] ?? a.c;
  if (k==='papaleguas'){ for (const s of [-1,0,1]){ const m = pena(tc, s*.08,.3,-.28-Math.abs(s)*.02, .48, s*.1); m.rotation.x = .8;
      const p = pena(0x3a6fb0, s*.11,.58,-.55, .11, s*.14, .055); p.rotation.x = .8; } }
  else { const l = k==='calopsita'||k==='periquito' ? .38 : k==='agapornis' ? .17 : .25;
    for (const s of [-1,0,1]) pena(tc, s*.07,-.03,-l*.8, l, -s*.14).rotation.x = -.18;
    if (k==='mandarim') for (let i=0;i<3;i++) ball(tail, 0xffffff, 0,-.04-i*.022,-.13-i*.1, .14,.016,.022); }
  // cada espécie
  const crown=group(head);
  crown.userData.crown=true;
  const crista = (c,n,h,curva) => {
    for(let i=0;i<n;i++){
      const t=i-(n-1)/2;
      const m=miniBall(crown,c,t*.036,.28+h*.45-Math.abs(t)*.018,-.04-i*.021,.038,h*.56,.035,-t*.23);
      shapeMini(m,.96,.47);
      m.rotation.x=-curva-i*.12;
    }
  };
  if (k==='calopsita'){ crista(0xf7dc55, 4, .34, .3); for (const s of [-1,1]) ball(head, 0xf2782e, s*.244,-.071,.192, .084,.08,.046).rotation.y=s*.76; }
  if (k==='periquito'){ for (let i=0;i<4;i++){ const z = -.05-i*.06, f = Math.sqrt(1-(z/.31)**2); const t = mesh(new THREE.TorusGeometry(.342,.009,5,32,Math.PI), 0x23301f, head, 0,0,z); t.scale.set(f,f*.945,1); }
    for (const s of [-1,1]){ ball(head, 0x4b4fd0, s*.21,-.17,.2, .045,.065,.04); ball(head, 0x1c1418, s*.07,-.22,.245, .025); } }
  if (k==='canario') crista(0xfff0a0, 2, .09, .5);
  if (k==='agapornis'){ ball(body, 0xf2782e, 0,.64,.2, .22,.17,.2); for (const s of [-1,1]) mesh(new THREE.TorusGeometry(.098,.018,6,20), 0xfaf8f2, head, s*.135,.05,.29); }
  if (k==='mandarim'){ for (const s of [-1,1]){ ball(head, 0xe07a2c, s*.25,-.06,.16, .09,.1,.09); ball(head, 0x1c1418, s*.14,-.07,.29, .018,.085,.02); }
    for(let i=0;i<4;i++){
      const y=.614-i*.057, w=.158-i*.012, pts=[];
      for(let j=-4;j<=4;j++){
        const x=w*j/4, dy=y-.018*(1-(j/4)**2);
        const z=.171+.27*Math.sqrt(1-(x/.27)**2-((dy-.5)/.29)**2);
        pts.push([x,dy,z+.005]);
      }
      miniLine(body,0x36313a,.009,...pts);
    } }
  if (k==='gould'){ ball(head, 0x1c1418, 0,-.14,.12, .25,.19,.2); ball(head, 0xd8342c, 0,.06,.095, .28,.24,.204);
    const t = mesh(new THREE.TorusGeometry(.25,.03,6,28), 0x58c4e8, head, 0,-.04,-.07); t.scale.y = 1.2;
    ball(body, 0xf6d53a, 0,.34,.125, .273,.2,.306); }
  if (k==='papaleguas'){ for(let i=0;i<5;i++){
      const m=ball(crown,i%2?0x2f5f9a:0x3c3340,(i%3-1)*.05,.35-i*.012,.06-i*.075,.051,.148,.045);
      shapeMini(m,.95,.43); m.rotation.x=-.45-i*.2;
    }
    for (const s of [-1,1]){ ball(head, 0x58a8e0, s*.25,.04,.13, .08,.075,.11); ball(head, 0xe8603a, s*.27,.02,.02, .06,.05,.08); }
    for (let i=0;i<14;i++) ball(body, i%3?0x4a3626:0xe9dcc4, Math.sin(i*2.1)*.27,.76-Math.abs(Math.sin(i*2.1))*.1,.16-i*.035, .025,.02,.07); }
  if (k==='pavao'){ for (const s of [-1,0,1]){ cyl(crown, 0x2a9d7c, .012,.012,.18, s*.08,.39,-.03).rotation.z = -s*.35; ball(crown, 0x35c4d0, s*.12,.49,-.03, .045,.058,.038).rotation.z=-s*.35; }
    for (const s of [-1,1]) ball(head, 0xfbfaf6, s*.19,.14,.24, .075,.022,.02);
    const leque = group(body, 0,.55,-.34); leque.rotation.x = -.22;
    for (const [n,r] of [[11,1.02],[8,.68]]) for (let i=0;i<n;i++){ const t = -1.6+i*3.2/(n-1), x = Math.sin(t)*r, y = Math.cos(t)*r, z = r>.8?-.05:.02;
      const f = ball(leque, i%2?0x23875f:0x1a936f, x*.55,y*.55,z, .127,r*.55,.028); shapeMini(f,.94,-.5); f.rotation.z = -t; f.castShadow = true;
      ball(leque, 0xd9b23c, x,y,z+.02, .14,.17,.02).rotation.z = -t; ball(leque, 0x1fa6c4, x,y,z+.035, .09,.11,.02).rotation.z = -t; ball(leque, 0x1b2470, x,y-.01,z+.05, .05,.065,.02).rotation.z = -t; } }
  if(!crown.children.length) head.remove(crown);
  hitbox(root, 1.2,1.8,1.7, .9);
  root.scale.setScalar((a.size||1)*.78);
  const lift = hip-.2;
  return { a, name:a.fixo, root, rig, head, skull, body, open, happy, sleep, tears, tails:[tail], legs, ears:[], wings, tongue, lift, L:1, curLift:lift, walking:false, hopping:false, eating:null, mood:'sad', joy:0, wet:true, nextSound:1, phase:Math.random()*9 };
}

export { makeBird };
