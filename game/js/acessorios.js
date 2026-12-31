import { instanciar } from './lotes.js';
import * as THREE from 'three';
import { V, ball, box, cyl, group, mesh } from './base.js';
import { afina, cone, furMat, liberarGeometrias } from './formas.js';

//=== [CHAPEUS] 7.2 — moldes compartilhados, em coordenadas locais da cabeça ===
const hatForms = new Map();
function hatForm(id){
  if(hatForms.has(id)) return hatForms.get(id);
  const g=new THREE.Group(), cream=0xfff3db, gold=0xffbc48;
  // Perfis de revolução. A deformação permite curvar abas e dobrar o tecido.
  function profile(points,color,bend){
    const geo=new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),48);
    const p=geo.attributes.position;
    if(bend){
      for(let i=0;i<p.count;i++) p.setXYZ(i,...bend(p.getX(i),p.getY(i),p.getZ(i)));
      geo.computeVertexNormals();
    }
    return mesh(geo,color,g);
  }
  function cord(pts,r,col){
    const path=new THREE.CatmullRomCurve3(pts.map(v=>V(...v)));
    return mesh(new THREE.TubeGeometry(path,24,r,6,false),col,g);
  }
  function star(x,y,z,size,col){
    const shape=new THREE.Shape();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5,r=size*(i%2?.47:1);
      shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);
    }
    shape.closePath();
    mesh(new THREE.ExtrudeGeometry(shape,{depth:.009,bevelSegments:2,bevelSize:.005,bevelThickness:.004}),col,g,x,y,z);
  }
  if(id==='cap'){
    const blue=0x3768bd, navy=0x27396c;
    profile([[0,-.02],[.32,-.02],[.351,0],[.35,.085],[.33,.16],[.29,.22],[.22,.28],[.13,.313],[0,.33]],blue);
    // A aba fica no lado oposto ao focinho (+Z).
    const bill=(x,y,z)=>[x*.91,y+.04-.58*x*x,z*.84-.386];
    profile([[0,-.033],[.337,-.033],[.357,-.021],[.36,0],[.347,.014],[0,.014]],navy,bill);
    profile([[0,.012],[.346,.012],[.354,.022],[.339,.037],[0,.037]],0x5899eb,bill);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      cord([[.348,.055],[.334,.15],[.29,.22],[.22,.28],[.13,.313],[0,.33]].map(([r,y])=>[r*Math.sin(a),y,r*Math.cos(a)]),.006,navy);
    }
    ball(g,0xff725d,0,.33,0,.049,.032,.049);
    ball(g,navy,0,.056,.347,.134,.1,.018);
    box(g,0xff725d,.285,.052,.035,0,.039,.366);
    for(let i=-2;i<=2;i++) ball(g,navy,i*.043,.04,.385,.011);
    star(0,.164,-.336,.082,cream);
  } else if(id==='stripe'){
    const fabric=(obj,key)=>{obj.userData.knit=key;return obj};
    const rows=[[.313,.04],[.321,.11],[.313,.17],[.296,.224],[.265,.276],[.22,.323],[.156,.36],[0,.397]];
    for(let i=1;i<rows.length;i++) fabric(profile(rows.slice(i-1,i+1),cream),i%2?'color':'second');
    fabric(cyl(g,cream,.346,.345,.13,0,.045,0),'color');
    for(let i=0;i<28;i++){
      const a=i*Math.PI/14;
      fabric(ball(g,cream,.341*Math.sin(a),.046,.341*Math.cos(a),.012,.051,.012),'color');
    }
    fabric(ball(g,cream,0,.426,0,.095),'second');
    for(let i=0;i<7;i++)fabric(ball(g,cream,.064*Math.sin(i*.898),.432,.064*Math.cos(i*.898),.045),'second');
    box(g,0xffdc9f,.098,.074,.023,.091,.05,.337).rotation.y=.26;
    ball(g,0x985d50,.093,.05,.354,.018);
  } else if(id==='cowboy'){
    const curve=(x,y,z)=>[x*1.17,y+1.1*x*x-.10*z*z,z*.94];
    profile([[0,-.016],[.429,-.016],[.45,-.006],[.453,.014],[.444,.033],[.42,.04],[0,.04]],0xb5632e,curve);
    profile([[.435,.03],[.45,.019],[.452,.034],[.444,.043],[.427,.043]],0xffbc68,curve);
    profile([[0,.01],[.327,.01],[.31,.12],[.29,.28],[.26,.345],[.216,.363],[.14,.338],[0,.282]],0xd28642,
      (x,y,z)=>[x,y+.055*Math.min(1,y*4)*Math.cos(z*10),z*.93]);
    profile([[.326,.08],[.329,.09],[.317,.164],[.305,.17]],0x6e3628).scale.z=.934;
    ball(g,0x82513b,0,.135,.301,.104,.104,.028);star(0,.135,.33,.087,gold);
    for(const s of [-1,1])ball(g,gold,s*.15,.124,.268,.02);
  } else if(id==='pumpkin'){
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      ball(g,i%2?0xfa821d:0xff9529,Math.sin(a)*.195,.167,Math.cos(a)*.195,.126,.214,.186).rotation.y=a;
    }
    ball(g,0xe6731d,0,.15,0,.254,.214,.254);
    cord([[0,.32,0],[0,.43,0],[.075,.49,-.02]],.045,0x6d7d32);
    ball(g,0x8db544,-.087,.398,.035,.123,.031,.066).rotation.z=-.38;
    for(const s of [-1,1]){
      ball(g,0x492439,s*.123,.216,.344,.037,.047,.027);
      ball(g,cream,s*.123-.01,.232,.368,.011);
      ball(g,0xff5960,s*.176,.155,.32,.041,.018,.018);
    }
    cord([[-.063,.168,.373],[0,.13,.385],[.063,.168,.373]],.013,0x492439);
  } else if(id==='santa'){
    profile([[0,0],[.327,0],[.32,.13],[.285,.237],[.224,.331],[.161,.409],[.102,.454],[.063,.474],[0,.48]],0xd92743,
      (x,y,z)=>[x+.245*(y/.48)**3,y,z]);
    afina(g,[[.15,.368,0],[.278,.409,0],[.377,.355,.018],[.435,.218,.056]],.112,.034,0xd92743);
    cyl(g,cream,.355,.358,.121,0,.045,0);
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10;
      ball(g,cream,Math.sin(a)*.327,.048,Math.cos(a)*.327,.068,.079,.068);
    }
    ball(g,cream,.438,.196,.063,.105);
    for(const s of [-1,1])ball(g,0x308457,-.115+s*.055,.086,.359,.068,.029,.023).rotation.z=s*.55;
    ball(g,0xd72141,-.11,.064,.39,.039);
  }
  hatForms.set(id,g);return g;
}
function setHat(n,choice){
  const id=choice?.id, bird=n.a.sp==='ave';
  if(!id && !n.hat) return;
  if(n.hat?.name!==id){
    if(n.hat){
      n.hat.removeFromParent();
      n.hat.traverse(o=>{if(o.isInstancedMesh) o.dispose();});
      for(const m of Object.values(n.knit||{})) m.dispose();
      for(const [o,y] of n.covered){o.visible=true;o.position.y=y}
      n.hat=null;n.knit=null;
    }
    n.hatHeight=1.55;
    if(id){
      const anchor=n.skull.parent, hat=n.hat=hatForm(id).clone();
      hat.name=id;
      const scale=bird?.76:n.a.kind==='coelho'?.83:n.a.bigEar>1?.9:1;
      hat.scale.set(scale,scale,scale*.94);
      hat.position.set(0,bird?.24:n.a.fluffy||n.a.mane||n.a.curls?.357:.329,n.a.kind==='drake'?.117:.044);
      hat.rotation.x=.065;
      n.covered=[];
      for(const o of anchor.children){
        if(!o.visible || !(o.isMesh||o.userData.crown)) continue;
        const {x,y}=o.position;
        if(n.a.magia==='celeste' && y===.66){n.covered.push([o,y]);o.position.y=1.04;}
        else if((bird && y>.31) || (!bird && y>.34 && Math.abs(x)<.2) || o.userData.crown){
          n.covered.push([o,y]);o.visible=false;
        }
      }
      if(id==='stripe'){
        n.knit={color:new THREE.MeshLambertMaterial(),second:new THREE.MeshLambertMaterial()};
        hat.traverse(o=>{if(o.userData.knit) o.material=n.knit[o.userData.knit]});
      }
      instanciar(hat);
      anchor.add(hat);
      n.hatHeight=(bird?1.78:n.a.kind==='banshee'?2.34:2.05)+(id==='stripe'||id==='santa'?.08:0);
    }
    if(n.tag && n.tag.position.y<2.8) n.tag.position.y=n.hatHeight;
  }
  if(n.knit){
    n.knit.color.color.set(choice.color||'#e96790');
    n.knit.second.color.set(choice.second||'#ffe6ae');
  }
}

//=== [OCULOS] 7.3 — peças compartilhadas, com o centro entre os olhos ===
const eyeForms=new Map();
function eyeForm(id,style=0){
  const key=id+style;
  if(eyeForms.has(key)) return eyeForms.get(key);
  const g=new THREE.Group(), gold=0xffb935, ink=0x31283f, white=0xfffcf4;
  // Os pontos da armação usam a mesma curvatura das lentes.
  const point=(x,y,z=0)=>V(x,y,z-.48*x*x);
  function line(coords,r,col,closed=false){
    const curve=new THREE.CatmullRomCurve3(coords.map(v=>point(...v)),closed);
    return mesh(new THREE.TubeGeometry(curve,closed?64:24,r,8,closed),col,g);
  }
  function panel(coords,col,opacity=1,gradient=null){
    const path=new THREE.CatmullRomCurve3(coords.map(([x,y])=>V(x,y,0)),true);
    // Dividir as faces largas antes de curvar para que o meio não atravesse os olhos.
    const outline=path.getPoints(64).map(p=>new THREE.Vector2(p.x,p.y));
    const vertices=[];
    function triangle(a,b,c){
      const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
      const longest=Math.max(ab,bc,ca);
      if(longest<.012){vertices.push(a.x,a.y,0,b.x,b.y,0,c.x,c.y,0);return}
      if(longest===bc) [a,b,c]=[b,c,a];
      else if(longest===ca) [a,b,c]=[c,a,b];
      const mid=a.clone().lerp(b,.5);
      triangle(a,mid,c);triangle(mid,b,c);
    }
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(outline,[])) triangle(outline[a],outline[b],outline[c]);
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    const pos=geo.attributes.position,colors=[];
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i);
      pos.setZ(i,-.48*x*x);
      if(gradient) colors.push(...new THREE.Color(gradient[0]).lerp(new THREE.Color(gradient[1]),THREE.MathUtils.clamp(.5+y*4,0,1)).toArray());
    }
    if(gradient) geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const m=mesh(geo,new THREE.MeshLambertMaterial({color:col,vertexColors:!!gradient,side:THREE.DoubleSide,transparent:opacity<1,opacity,depthWrite:opacity===1}),g);
    m.castShadow=false;
  }
  const oval=(cx,rx,ry)=>Array.from({length:24},(_,i)=>[cx+rx*Math.cos(i*Math.PI/12),ry*Math.sin(i*Math.PI/12)]);
  function arm(s,col,r=.014){
    line([[s*.304,.032],[s*.386,.045,-.04],[s*.456,.047,-.21],[s*.451,.015,-.405],[s*.424,-.055,-.467]],r,col);
  }
  function glint(x,y){
    line([[x-.034,y-.029,.015],[x,y+.009,.015],[x+.019,y+.026,.015]],.009,white);
    const p=point(x+.045,y+.005,.014);ball(g,white,p.x,p.y,p.z,.012);
  }
  if(id==='glasses'||id==='monocle'){
    const mono=id==='monocle',rim=mono?gold:ink;
    for(const s of mono?[1]:[-1,1]){
      const x=.17*s;
      const pts=style===1&&!mono?[[.092,.123],[.132,.093],[.132,-.083],[.098,-.119],[-.098,-.119],[-.132,-.083],[-.132,.093],[-.092,.123]].map(([u,y])=>[x+u,y]):oval(x,.139,.139);
      panel(pts,mono?0x77e2ff:0x96e4ff,.19);
      line(pts,mono?.019:.016,rim,true);glint(x-.055,.068);
      if(!mono){
        arm(s,ink);
        ball(g,gold,s*.309,.034,-.031,.019);
      }
    }
    if(mono){
      line([[.28,-.087],[.34,-.213,-.055],[.417,-.235,-.15],[.463,-.103,-.265],[.43,.01,-.39]],.009,0xe79926);
      for(let i=0;i<6;i++){
        const t=i/5;
        ball(g,gold,.298+.14*t,-.13-.114*Math.sin(t*2.64),-.071-.207*t,.015);
      }
      ball(g,0x13b79e,.391,-.254,-.204,.031,.044,.025);
    } else line([[-.041,.029],[0,.056],[.041,.029]],.015,ink);
  } else if(id==='juliete'){
    for(const s of [-1,1]){
      const lens=[[.036,.046],[.114,.085],[.328,.119],[.302,.027],[.203,-.071],[.095,-.082]].map(([x,y])=>[s*x,y]);
      panel(lens,0xffffff,1,[0xff703b,0x7827cd]);line(lens,.015,ink,true);
      line([[s*.042,.053,.012],[s*.155,.095,.012],[s*.323,.125,.012]],.011,0x151328);
      glint(s*.205,.042);arm(s,ink,.022);
      ball(g,0xffbd34,s*.35,.06,-.072,.033,.015,.019);
    }
    line([[-.057,.022],[0,.052],[.057,.022]],.022,ink);
  } else if(id==='ski'){
    const outline=[[-.34,.12],[-.20,.163],[0,.156],[.20,.163],[.34,.12],[.357,.022],[.316,-.092],[.149,-.134],[.063,-.089],[0,-.025],[-.063,-.089],[-.149,-.134],[-.316,-.092],[-.357,.022]];
    for(const s of [-1,1]){
      arm(s,0x332565,.062);
      box(g,0xac8aff,.065,.125,.09,s*.427,.05,-.191).rotation.y=-s*.48;
    }
    panel(outline,0xffffff,1,[0x462dc2,0x33edfa]);
    line(outline,.033,0x31245a,true);
    line(outline.map(([x,y])=>[x,y,.029]),.012,0xbca8ff,true);
    glint(-.213,.071);glint(.183,.071);
    line([[-.115,.106,.022],[0,.113,.022],[.077,.107,.022]],.006,0xb8ffff);
  } else if(id==='blindfold'){
    const cloth=[[-.35,.112],[-.19,.143],[0,.126],[.19,.149],[.35,.117],[.388,0],[.347,-.114],[.16,-.118],[0,-.046],[-.16,-.118],[-.347,-.114],[-.388,0]];
    panel(cloth,white);line(cloth,.017,0xeadff1,true);
    for(const s of [-1,1]){
      line([[s*.33,.006,-.023],[s*.435,.01,-.16],[s*.435,.01,-.4],[s*.285,.015,-.69],[0,.014,-.84]],.085,white);
      line([[s*.357,.059,.013],[s*.283,.035,.013],[s*.193,.031,.013]],.008,0xded7eb);
      line([[s*.362,-.064,.014],[s*.29,-.044,.014],[s*.221,-.049,.014]],.006,0xece1ee);
    }
    ball(g,white,.45,.018,-.39,.096);
    for(const s of [-1,1]){
      const tie=ball(g,white,.54,s*.095,-.417,.072,.155,.053);tie.rotation.z=-s*.71;
    }
  }
  eyeForms.set(key,g);return g;
}
function setEyes(n,choice){
  const key=choice?choice.id+':'+(choice.style||0):'';
  if((n.eyewear?.name||'')===key)return;
  n.eyewear?.removeFromParent();n.eyewear=null;
  // Ocultar o conjunto de olhos só sob os modelos opacos. As animações continuam por baixo.
  if(!n.eyeLayer && choice){
    n.eyeLayer=group(n.open.parent);
    n.eyeLayer.add(n.open,n.sleep,n.happy);
  }
  if(n.eyeLayer) n.eyeLayer.visible=!['blindfold','juliete','ski'].includes(choice?.id);
  if(!choice)return;
  const bird=n.a.sp==='ave', frame=n.eyewear=eyeForm(choice.id,choice.style).clone();
  frame.name=key;
  frame.scale.set(bird?.805:1,bird?.81:1,bird?.76:1);
  frame.position.set(0,.052,bird?.361:n.a.kind==='drake'?.506:.47);
  n.skull.parent.add(frame);
}
//=== [ROUPINHAS] 7.4 — cada peça acompanha o osso que a sustenta ===
const clothGlass=new THREE.MeshPhongMaterial({specular:0xaac9dd,shininess:54,color:0xaaf9ff,transparent:true,opacity:.65,depthWrite:false,side:THREE.DoubleSide});
const clothPearl=new THREE.MeshPhongMaterial({specular:0x574052,shininess:25,color:0xffedf9,transparent:true,opacity:.78,depthWrite:false,side:THREE.DoubleSide});
function undress(n){
  const old=n.outfit;
  if(!old) return;
  for(const parent of old.parts){
    parent.removeFromParent();
    liberarGeometrias(parent);
  }
  for(const o of old.hidden) o.visible=true;
  if(old.raised!=null && n.hat)n.hat.position.y=old.raised;
  old.dye?.dispose();old.glow?.dispose();n.outfit=null;
}
function suitMotion(n,t){
  const fit=n.outfit;
  if(!fit) return;
  if(fit.glow){
    const power=.5+.5*Math.sin(t*5);
    fit.glow.color.setRGB(1,.46+.54*power,.025+.24*power);
    fit.light.scale.setScalar(.068+.022*power);
  }
  for(const w of fit.wings) w.rotation.y=w.userData.side*(.38+.17*Math.sin(t*(n.walking?9:4)));
}
function setSuit(n,choice){
  const id=choice?.id, style=choice?.style||0;
  const key=id+':'+style+':'+!!n.hat;
  if(n.outfit?.key===key){
    if(n.outfit.dye)n.outfit.dye.color.set(choice.color||'#e96790');
    return;
  }
  undress(n);
  const bird=n.a.sp==='ave', snake=n.a.kind==='banshee', dragon=n.a.kind==='drake';
  const head=n.skull.parent, zf=.5+((n.a.long||1)-1)*.25;
  const fur=id==='fur', fairy=id==='fairy', santa=id==='xmas';
  const rain=id==='hero'&&style===0, fly=id==='hero'&&style===1, mage=id==='hero'&&style===2;
  const tall=!n.hat && (santa||fly||fur);
  n.labelHeight=Math.max(n.hatHeight||1.55,tall?(snake?2.37:bird?1.88:2.12):1.55);
  if(n.tag && n.tag.position.y<2.8)n.tag.position.y=n.labelHeight;
  if(!choice)return;
  const fit=n.outfit={key,parts:[],hidden:[],wings:[]};
  const mount=(parent,...xyz)=>{const p=group(parent,...xyz);fit.parts.push(p);return p};
  const hide=o=>{if(o.visible){fit.hidden.push(o);o.visible=false}};
  const white=0xfff6e3,gold=0xffbd43,silver=0xcddafa,navy=0x202454;
  const colors=fur?[0xa96640,0x6c7b95,0xfff4db]:fairy?[0x322941,0xfa75b5,0x5797ef]:[0xffbb13,0x145846,navy];
  const base=id==='vest'?(fit.dye=new THREE.MeshLambertMaterial({color:choice.color||'#e96790'})):santa?0xc91e3c:colors[style];
  const trim=mage?silver:rain?0x287bba:fly?0xa7eb4c:fairy?[0xd6b6ff,0xffdae6,0xb9f7ff][style]:fur?[0xf0c192,0xcedbea,0xe4c4a4][style]:white;
  const fabric=fur?furMat(base):base;
  // Esconder detalhes de pelagem sob a roupa. Preservar asas, caudas e a espiral da Banshee.
  for(const o of n.body.children){
    if((fairy||fly) && o.userData.backWing) hide(o);
    if(snake ? o.userData.underSuit : o.isMesh && o.position.z<zf+.11) hide(o);
  }
  // Só ocultar peças naturais que disputam o mesmo encaixe. As asas das aves continuam articuladas.
  if(fur || rain || santa || fly){
    for(const o of head.children){
      if(o.userData.crown || (o.isMesh && (bird ? o.position.y>.31 :
        o.position.y>.34 && Math.abs(o.position.x)<.2 && !(n.a.magia==='celeste'&&o.geometry.type==='TorusGeometry')))) hide(o);
    }
  }
  const body=mount(n.body,0,snake?.68:bird?.51:.54,snake?zf-.21:bird?-.014:0);
  if(snake){body.rotation.x=-Math.PI/2;body.scale.set(.66,.73,.71)}
  else if(bird){body.scale.set(.86,.87,.71);body.rotation.x=-.11}
  else{body.position.z=zf-.37-(.5+((n.a.long||1)-1)*.8)/2;body.scale.z=(1.24+((n.a.long||1)-1)*.8)/1.24}
  // Anéis elípticos da gola até a barra.
  function cloth(rows,material,pleat=0){
    const xyz=[],tri=[],uv=[],steps=48;
    for(let j=0;j<rows.length;j++){
      const [z,rx,ry,dy=0]=rows[j];
      for(let i=0;i<=steps;i++){
        const a=i*2*Math.PI/steps, wave=pleat*Math.cos(a*12),x=Math.sin(a),y=Math.cos(a);
        xyz.push(x*(rx+wave),dy+y*(ry+wave),z+wave*.7);uv.push(i/steps,j/(rows.length-1));
        if(j&&i){const b=j*(steps+1)+i;tri.push(b-steps-2,b-steps-1,b,b-steps-2,b,b-1)}
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(tri);geo.computeVertexNormals();return mesh(geo,material,body);
  }
  function seam(parent,pts,r,col){
    return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),18,r,6),col,parent);
  }
  function star(parent,x,y,z,r,col){
    const shape=new THREE.Shape();
    for(let i=0;i<10;i++){const a=i*Math.PI/5,b=i%2?r*.45:r;shape[i?'lineTo':'moveTo'](Math.sin(a)*b,Math.cos(a)*b)}
    shape.closePath();return mesh(new THREE.ExtrudeGeometry(shape,{depth:.012,bevelThickness:.003,bevelSize:.003,bevelSegments:1}),col,parent,x,y,z);
  }
  cloth([[.73,.001,.001,-.07],[.70,.16,.16,-.05],[.63,.266,.282,-.035],[.47,.375,.365],[.29,.436,.414],[-.26,.436,.414],[-.45,.388,.36],[-.59,.25,.24],[-.655,.01,.01]],fabric);
  cloth([[.65,.252,.27,-.04],[.64,.278,.294,-.04],[.57,.331,.332,-.022],[.56,.328,.326,-.022]],trim);
  cloth([[-.325,.437,.416],[-.392,.42,.4]],trim);
  const chest=group(body,0,snake?-.426:-.084,snake?.19:.729);
  if(snake){chest.rotation.x=Math.PI/2;chest.scale.setScalar(1.25)}
  if(id==='vest'){
    for(const s of [-1,1]){
      const panel=box(body,base,.048,.188,.26,s*.428,-.012,.019);
      panel.rotation.z=s*.05;
      box(body,white,.052,.027,.261,s*.431,.052,.019);
      ball(body,gold,s*.459,.004,.02,.012,.022,.022);
    }
    for(const y of [-.09,0,.09])ball(chest,gold,0,y,-.01,.028,.028,.019);
  }
  if(fairy||mage||rain){
    const width=fairy?.63:.51;
    cloth([[-.04,.443,.426],[-.28,width-.063,.437,.02],[-.53,width,.44,.033],[-.68,width-.02,.40,.044],[-.68,.19,.18]],base,fairy?.032:0);
    cloth([[-.58,width+.008,.447,.034],[-.66,width,.427,.04],[-.68,width-.035,.40,.04]],trim,fairy?.032:0);
    cloth([[.034,.449,.43],[-.055,.45,.43]],mage?gold:trim);
  }
  if(fairy||fly){
    for(const s of [-1,1]){
      const w=group(body,s*.126,.356,dragon?-.22:-.145);w.userData.side=s;fit.wings.push(w);
      if(snake){w.rotation.x=Math.PI/2;w.position.set(s*.17,.31,.17)}
      const scale=(fly?.72:1)*(snake?1.36:dragon?1.12:1);
      w.scale.setScalar(scale);
      for(const [x,y,r,col] of [[.37,.36,.51,clothGlass],[.39,.055,.38,clothPearl]]){
        const feather=ball(w,col,s*x,y,0,r,.172,.052);
        feather.rotation.z=s*(y>.2?.77:.12);
        seam(w,[[0,0,.02],[s*x,y,.055],[s*x*1.83,y*1.84,.018]],.009,trim);
        ball(w,white,s*x*1.62,y*1.65,.049,.026);
      }
    }
  }
  if(fairy){
    for(const s of [-1,1])ball(chest,trim,s*.094,.018,.009,.103,.073,.046).rotation.z=s*.34;
    star(chest,0,.012,.062,.071,gold);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;ball(body,white,.62*Math.sin(a),.038+.453*Math.cos(a),-.487,.026);
    }
  }
  const face=mount(head);if(bird)face.scale.setScalar(.76);
  if(santa){
    cloth([[.068,.45,.43],[-.084,.45,.43]],0x432a34);
    box(body,gold,.18,.043,.146,0,.431,0);box(body,0x523635,.101,.043,.068,0,.446,0);
    for(const s of [-1,1])ball(body,gold,s*.434,0,0,.029,.047,.047);
    for(const y of [-.067,.048])ball(chest,white,0,y,0,.044);
    const noseZ=bird?(n.a.ave==='papaleguas'?.78:.57):snake?.574:dragon?.57:n.a.sp==='gato'?(n.a.flat?.412:.46):.545;
    ball(face,0x874328,0,bird?-.15:snake?-.12:-.075,noseZ,.092,.079,.087);
    ball(face,0xffccad,-.028,bird?-.126:snake?-.096:-.051,noseZ+.078,.017);
    if(!n.hat)for(const s of [-1,1]){
      const branch=(pts,r)=>{seam(face,pts,r,0x864529);ball(face,0x864529,...pts.at(-1),r)};
      branch([[s*.145,.33,.076],[s*.194,.535,.073],[s*.35,.665,.05],[s*.40,.795,.04]],.036);
      branch([[s*.203,.54,.073],[s*.174,.665,.07],[s*.187,.749,.055]],.029);
      branch([[s*.336,.657,.05],[s*.444,.676,.04],[s*.499,.714,.04]],.028);
    }
  }
  if(fur||rain){
    if(n.hat){fit.raised=n.hat.position.y;n.hat.position.y+=bird?.043:.065;}
    for(const ear of n.ears) hide(ear);
    const hood=group(face,0,0,-.016);

    // Capuz aberto ao redor do rosto.
    const geo=new THREE.SphereGeometry(1,36,20,0,Math.PI*2,0,2.04);
    const m=mesh(geo,fabric,hood);m.rotation.x=-Math.PI/2;m.scale.set(.527,.477,.494);
    const piping=mesh(new THREE.TorusGeometry(.453,.036,8,40),trim,hood,0,0,.213);
    piping.scale.y=.936;
    if(fur && style===2)for(let i=0;i<20;i++){
      const a=i*Math.PI/10;ball(hood,fabric,Math.sin(a)*.464,Math.cos(a)*.432,.194,.073);
    }
    if(fur && !n.hat)for(const s of [-1,1]){
      if(style===1){
        cone(hood,base,s*.34,.44,-.02,.158,.399,0,-s*.28);
        cone(hood,trim,s*.34,.441,.064,.09,.25,0,-s*.28);
      }else{
        const ear=group(hood,s*.375,style===2?.203:.364,0);ear.rotation.z=s*(style===2?1.04:.35);
        ball(ear,fabric,0,0,0,.142,style===2?.214:.144,.09);
        ball(ear,trim,0,0,.066,.09,style===2?.155:.091,.039);
      }
    }
    if(fur&&style===2)for(let i=0;i<20;i++){
      const a=i*Math.PI*.4;ball(body,fabric,Math.sin(a)*.411,.39*Math.cos(a),-.33+.21*(i%4),.092);
    }
  }
  if(!snake && (rain||fur||santa)){
    for(const leg of n.legs){
      const boot=mount(leg,0,-leg.position.y,0);
      const color=rain?0x266bd3:fur?fabric:base;
      if(bird)boot.scale.set(.71,.73,.83);
      cyl(boot,color,.152,.148,fur?.32:.184,0,fur?.19:.125,0);
      ball(boot,color,0,.08,.039,.155,.095,.182);
      cyl(boot,trim,.164,.163,.052,0,fur?.314:.207,0);
      if(rain)ball(boot,0x163b82,0,.022,.039,.158,.029,.181);
    }
  }
  if(rain){
    ball(chest,0x359ee9,0,-.016,.021,.081,.081,.046);
    cone(chest,0x359ee9,0,.066,.019,.078,.136);
    ball(chest,white,-.028,.006,.064,.014);
  }
  if(fly){
    for(const s of [-1,1]){
      const end=n.hat?[s*.433,.51,.23]:[s*.245,.636,.204];
      seam(face,[[s*(n.hat?.303:.118),n.hat?.21:.32,.21],[s*(n.hat?.407:.153),n.hat?.36:.517,.204],end],.018,0x16362d);
      ball(face,0xffdb47,...end,.052);
    }
    fit.glow=new THREE.MeshBasicMaterial({color:0xffea57});
    mesh(new THREE.TorusGeometry(.103,.019,8,24),gold,chest,0,0,.008);
    fit.light=ball(chest,fit.glow,0,0,.024,.09);
    for(const s of [-1,1])ball(body,fit.glow,s*.436,0,.05,.027,.05,.122);
  }
  if(mage){
    // Forro prateado na abertura do manto e costura dourada ao longo da barra.
    cloth([[-.641,.518,.432,.04],[-.691,.535,.451,.046],[-.706,.48,.406,.046],[-.688,.22,.195]],silver,.008);
    cloth([[-.607,.519,.445,.04],[-.631,.522,.442,.04]],gold);
    for(const s of [-1,1]){
      ball(body,navy,s*.284,.245,.325,.138,.326,.19).rotation.z=-s*.44;
      ball(body,silver,s*.34,.413,.367,.076,.148,.114).rotation.z=-s*.44;
      for(let i=0;i<3;i++){
        const y=.06+i*.065;
        const emblem=star(body,s*(.51-i*.036),y,-.49+i*.177,.057,gold);
        emblem.rotation.y=s*Math.PI/2;
      }
      seam(body,[[s*.313,.177,.463],[s*.226,.011,.665],[0,-.077,.757]],.01,gold);
    }
    star(chest,0,0,.047,.105,gold);
    seam(chest,[[.042,.011,.04],[.112,.06,.01],[.172,.146,-.029]],.017,silver);
  }
  for(const p of fit.parts) instanciar(p);
  suitMotion(n,0);
}

function setAccessories(n,wear){
  // Desfazer o capuz antes de atualizar o chapéu para restaurar a crista na ordem certa.
  if(n.outfit && n.hat?.name!==wear?.hat?.id)undress(n);
  setHat(n,wear?.hat);setEyes(n,wear?.eyes);setSuit(n,wear?.suit);
}

export { eyeForm, hatForm, setAccessories, suitMotion };
