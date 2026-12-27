// The 3D scene of the home. One kite stays at the origin from the first layer to the last and is
// assembled as the page scrolls (kite-parts.js); each layer brings its own mechanism to it and takes
// it away. Materials and small parts are shared by all of them.
import * as THREE from "three";
import { clamp, ease, kiteParts, lerp, smooth } from "./kite-parts.js";

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const material=(color,metalness=.55,roughness=.34,emissive=0x000000,intensity=0)=>new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:intensity});
const wire=(color,opacity=1)=>new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity});
const shellMetal=material(0x7c8995,.68,.31), lightMetal=material(0xb6c1cb,.68,.29), boltMetal=material(0xc0c8cc,.80,.27);
const graphite=material(0x333e48,.53,.37), darkFace=material(0x17212b,.46,.39), slotMat=material(0x26313a,.37,.46);
const shellWarm=material(0xcf9565,.66,.28,0x9e5126,.12), copperMetal=material(0xc58e61,.75,.26);
const traceMat=material(0xf7b77f,.28,.26,0xd37839,.67), coreMetal=material(0xffae60,.57,.23,0xdf772d,.26);
// Green only means "verified".
const checkMat=material(0x75ceac,.38,.26,0x488e6b,.36);
const sailLight=material(0xf09a62,.08,.62,0xb4552a,.22), sailDark=material(0xb35f35,.10,.62,0x7a3214,.20);
for(const m of [sailLight,sailDark])m.side=THREE.DoubleSide;

function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}
function mesh(parent,geometry,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m}
function lineSegments(parent,pts,mat){const o=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),mat);parent.add(o);return o}
function machinedArc(parent,outer,inner,start,sweep,depth,mat,z=0,bevel=.018){
 const shape=new THREE.Shape(),steps=Math.max(14,Math.ceil(sweep*36));
 for(let n=0;n<=steps;n++){let a=start+sweep*n/steps;let x=Math.cos(a)*outer,y=Math.sin(a)*outer;n===0?shape.moveTo(x,y):shape.lineTo(x,y)}
 for(let n=steps;n>=0;n--){let a=start+sweep*n/steps;shape.lineTo(Math.cos(a)*inner,Math.sin(a)*inner)}
 shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:1,steps:1});
 geo.translate(0,0,-depth/2);
 return mesh(parent,geo,mat,0,0,z);
}
function roundedPlate(parent,w,h,d,mat,x=0,y=0,z=0,r=.04){
 r=Math.min(r,w/4,h/4);
 const a=-w/2,b=-h/2,c=w/2,f=h/2;
 const sh=new THREE.Shape();
 sh.moveTo(a+r,b);sh.lineTo(c-r,b);sh.quadraticCurveTo(c,b,c,b+r);sh.lineTo(c,f-r);sh.quadraticCurveTo(c,f,c-r,f);sh.lineTo(a+r,f);sh.quadraticCurveTo(a,f,a,f-r);sh.lineTo(a,b+r);sh.quadraticCurveTo(a,b,a+r,b);sh.closePath();
 const bevel=Math.min(.014,w*.13,h*.13,d*.38);const geom=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:8,steps:1});geom.translate(0,0,-d/2);
 return mesh(parent,geom,mat,x,y,z);
}
function disc(parent,r,d,mat,x=0,y=0,z=0,segments=36){const m=mesh(parent,new THREE.CylinderGeometry(r,r,d,segments),mat,x,y,z);m.rotation.x=Math.PI/2;return m}
function fastener(parent,x,y,z,r=.022){
 disc(parent,r*1.10,.009,slotMat,x,y,z,20);
 disc(parent,r*.80,.011,boltMetal,x,y,z+.009,20);
 const slot=roundedPlate(parent,r*1.16,r*.25,.004,slotMat,x,y,z+.017,.002);slot.rotation.z=.62;
}
function panelDetails(parent,w,h,z){
 // Corner fasteners are part of the existing chassis, not extra floating parts.
 for(const x of [-1,1])for(const y of [-1,1])fastener(parent,x*w*.445,y*h*.428,z,.012);
}
function gemstone(parent,r,mat){
 // A truncated octahedron: crisp broad facets plus naturally chamfered tips.
 const verts=[];
 for(let zero=0;zero<3;zero++)for(let big=0;big<3;big++){if(big===zero)continue;const small=3-zero-big;for(const a of [-1,1])for(const b of [-1,1]){const p=[0,0,0];p[big]=2*a;p[small]=b;verts.push(V(...p))}}
 const planes=[];
 for(let j=0;j<3;j++)for(const sign of [-1,1]){const n=[0,0,0];n[j]=sign;planes.push({n:V(...n),d:2})}
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])planes.push({n:V(x,y,z),d:3});
 const pos=[],norm=[];const scale=r/Math.sqrt(5);
 for(const pl of planes){const face=verts.filter(p=>Math.abs(p.dot(pl.n)-pl.d)<.001);const center=V();for(const p of face)center.add(p);center.divideScalar(face.length);const n=pl.n.clone().normalize(),u=face[0].clone().sub(center).normalize(),v=n.clone().cross(u).normalize();
  face.sort((a,b)=>{const aa=a.clone().sub(center),bb=b.clone().sub(center);return Math.atan2(aa.dot(v),aa.dot(u))-Math.atan2(bb.dot(v),bb.dot(u))});
  for(let i=1;i<face.length-1;i++)for(const p of [face[0],face[i],face[i+1]]){pos.push(p.x*scale,p.y*scale,p.z*scale);norm.push(n.x,n.y,n.z)}
 }
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(norm,3));
 return mesh(parent,geo,mat);
}
function bar(parent,a,b,w,d,mat,z=.1){const dx=b[0]-a[0],dy=b[1]-a[1];const obj=roundedPlate(parent,Math.hypot(dx,dy),w,d,mat,(a[0]+b[0])/2,(a[1]+b[1])/2,z,Math.min(w*.28,.03));obj.rotation.z=Math.atan2(dy,dx);return obj}
function route(parent,a,b,on=true){const pts=[V(...a),V(...b)],vec=pts[1].clone().sub(pts[0]),mid=pts[0].clone().addScaledVector(vec,.5);
 const cable=mesh(parent,new THREE.CylinderGeometry(on?.010:.008,on?.010:.008,vec.length(),12),on?copperMetal:lightMetal,mid.x,mid.y,mid.z);
 cable.quaternion.setFromUnitVectors(V(0,1,0),vec.normalize());return pts}
function signal(parent,pts,r=.038){const s=mesh(parent,new THREE.IcosahedronGeometry(r,1),traceMat,...pts[0].toArray());const move=t=>s.position.copy(pts[0]).lerp(pts[1],(t%1+1)%1);move.node=s;return move}
// Studio lighting: large cool softboxes, warm rim, and a procedural reflection
// environment. All reflections are original, self-contained lighting data.
function lights(scene){
 scene.add(new THREE.HemisphereLight(0xcdd9ed,0x1a2027,1.35));
 const key=new THREE.DirectionalLight(0xfff2e6,3.3);key.position.set(-4,6,8);scene.add(key);
 const fill=new THREE.DirectionalLight(0xb8d2f5,1.7);fill.position.set(6,3,4);scene.add(fill);
 const warm=new THREE.DirectionalLight(0xffb47a,2.1);warm.position.set(3,2,-6);scene.add(warm);
 const rim=new THREE.DirectionalLight(0x8db4ff,1.55);rim.position.set(-4,-2,-5);scene.add(rim);
 const w=256,h=128,data=new Uint8Array(w*h*4),d=V();
 const lamps=[{v:V(-.62,.58,.53).normalize(),r:1,g:.94,b:.86,spread:22},{v:V(.7,.38,.60).normalize(),r:.70,g:.84,b:1,spread:34},{v:V(.36,.20,-.91).normalize(),r:1,g:.66,b:.40,spread:38},{v:V(-.68,-.28,-.55).normalize(),r:.57,g:.72,b:1,spread:28}];
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const phi=(x+.5)/w*Math.PI*2,theta=(y+.5)/h*Math.PI;d.set(Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi));let r=.08,g=.095,b=.12;for(const l of lamps){let e=Math.pow(Math.max(0,d.dot(l.v)),l.spread)*.95;r+=l.r*e;g+=l.g*e;b+=l.b*e}let i=(y*w+x)*4;data[i]=Math.min(255,Math.round(r*255));data[i+1]=Math.min(255,Math.round(g*255));data[i+2]=Math.min(255,Math.round(b*255));data[i+3]=255}
 const studio=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);studio.colorSpace=THREE.SRGBColorSpace;studio.mapping=THREE.EquirectangularReflectionMapping;studio.needsUpdate=true;scene.environment=studio;scene.environmentIntensity=1.1;
}

// The kite, in its own plane. HUB is where the two spars cross.
const T=[0,1.32], B=[0,-1.5], L=[-1.04,.38], R=[1.04,.38], HUB=[0,.38];
const v=(p,z=0)=>V(p[0],p[1],z);

/** One panel of the sail: a triangle that the wind pushes back. */
function sail(parent,a,b,mat){
 const n=8,pts=[],index=[],row=i=>i*(i+1)/2;
 // Slightly inside the frame, so the bars cover the edge.
 const corners=[HUB,a,b].map(p=>V(p[0]*.985,HUB[1]+(p[1]-HUB[1])*.985));
 for(let i=0;i<=n;i++)for(let j=0;j<=i;j++){const wa=1-i/n,wc=j/n,wb=1-wa-wc,p=V().addScaledVector(corners[0],wa).addScaledVector(corners[1],wb).addScaledVector(corners[2],wc);pts.push(p.x,p.y,-.035-4.2*wa*wb*wc-.22*wb*wc)}
 for(let i=0;i<n;i++)for(let j=0;j<=i;j++){const p=row(i)+j,q=row(i+1)+j;index.push(p,q,q+1);if(j<i)index.push(p,q+1,p+1)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));geo.setIndex(index);
 // Counter-clockwise from the front, whatever the corner order.
 const ab=corners[1].clone().sub(corners[0]),ac=corners[2].clone().sub(corners[0]);
 if(ab.x*ac.y-ab.y*ac.x<0){for(let i=0;i<index.length;i+=3)[index[i],index[i+1]]=[index[i+1],index[i]];geo.setIndex(index)}
 geo.computeVertexNormals();return mesh(parent,geo,mat);
}
function tube(parent,pts,r,mat){return mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,r,8,false),mat)}
function bow(parent,x,y,angle,mat,s=1){
 const g=group(parent,x,y,.02);g.rotation.z=angle;
 for(const side of [-1,1]){
  const sh=new THREE.Shape();sh.moveTo(0,0);sh.lineTo(side*.2*s,.11*s);sh.lineTo(side*.2*s,-.11*s);sh.closePath();
  const geo=new THREE.ExtrudeGeometry(sh,{depth:.022,bevelEnabled:true,bevelSize:.008,bevelThickness:.008,bevelSegments:1});
  mesh(g,geo,mat).rotation.y=side*-.35;
 }
 disc(g,.032*s,.06,lightMetal,0,0,.02,16);return g;
}
// The tail trails away from the portrait; in a tall area it hangs, in a wide one it streams.
const TAILS={
 wide:[[0,-1.5],[.34,-1.78],[.8,-1.72],[1.2,-1.98],[1.68,-1.9],[2.05,-2.16]],
 tall:[[0,-1.5],[.3,-1.8],[.36,-2.14],[.74,-2.4],[.76,-2.76],[1.08,-3.0]],
};
const PORTRAITS={wide:{x:-2.0,y:-.98,r:.86},tall:{x:-.62,y:-2.62,r:.84}};
const ROLL=.2;

function buildKite(root){
 const kite=group(root),parts={};
 const part=name=>{const g=group(kite);parts[name]={g,pieces:[]};return parts[name]};
 const piece=(p,dir)=>{const g=group(p.g);p.pieces.push({g,dir});return g};
 const frame=part('frame');
 for(const [a,b] of [[T,R],[R,B],[B,L],[L,T]]){
  bar(frame.g,a,b,.15,.15,shellMetal,0);bar(frame.g,a,b,.036,.012,graphite,.088);
 }
 for(const [p,warm] of [[T,true],[R,false],[B,true],[L,false]]){
  disc(frame.g,.135,.2,warm?shellWarm:graphite,p[0],p[1],0,40);disc(frame.g,.1,.02,lightMetal,p[0],p[1],.108,40);fastener(frame.g,p[0],p[1],.122,.044);
 }
 const spars=part('spars');
 const spine=piece(spars,V(0,.9,.5));bar(spine,T,B,.075,.07,lightMetal,.03);
 const cross=piece(spars,V(.9,0,.5));bar(cross,L,R,.075,.07,copperMetal,.075);
 const upper=part('upperSail');
 sail(piece(upper,V(-.5,.4,-.7)),T,L,sailLight);sail(piece(upper,V(.5,.4,-.7)),T,R,sailDark);
 const lower=part('lowerSail');
 sail(piece(lower,V(-.5,-.4,-.7)),B,L,sailDark);sail(piece(lower,V(.5,-.4,-.7)),B,R,sailLight);
 const core=gemstone(kite,1,coreMetal);
 return {kite,parts,core};
}
/** Tail, string and portrait ring depend on the shape of the free area, so they are built per shape. */
function buildFlight(root,kite,shape){
 const tail=group(kite),line=group(root),{x,y,r}=PORTRAITS[shape],pts=TAILS[shape].map(p=>v(p,.02));
 const curve=new THREE.CatmullRomCurve3(pts);tube(tail,pts,.022,lightMetal);
 for(let i=0;i<5;i++){const t=.2+i*.195,p=curve.getPoint(t),d=curve.getTangent(t);bow(tail,p.x,p.y,Math.atan2(d.y,d.x)+Math.PI/2,i%2?sailDark:sailLight,1.05-.07*i)}
 const hub=v(HUB,.13).applyAxisAngle(V(0,0,1),ROLL),centre=V(x,y,.1),end=centre.clone().add(hub.clone().sub(centre).setZ(0).normalize().multiplyScalar(r*.98));
 const mid=hub.clone().lerp(end,.55).add(V(.05,-.13,.12));
 tube(line,[hub,mid,end],.013,lightMetal);
 const ring=group(line,x,y,.1);
 machinedArc(ring,r,r*.9,.13,Math.PI-.26,.074,lightMetal);machinedArc(ring,r,r*.9,Math.PI+.13,Math.PI-.26,.074,graphite);
 machinedArc(ring,r*.99,r*.975,.16,Math.PI-.32,.008,copperMetal,.057,.002);machinedArc(ring,r*.99,r*.975,Math.PI+.16,Math.PI-.32,.008,lightMetal,.057,.002);
 disc(line,.05,.05,shellWarm,end.x,end.y,.16,24);
 return {tail,line,centre,r};
}

// ---- Small machines the layers share ----
function check(parent,s=1,z=.18){bar(parent,[-.13*s,-.005*s],[-.035*s,-.10*s],.043*s,.018,checkMat,z);bar(parent,[-.035*s,-.10*s],[.16*s,.135*s],.043*s,.018,checkMat,z)}
function documentNode(parent,x,y,kind='notice',width=.46,height=.40){
 const n=group(parent,x,y,.06);
 roundedPlate(n,width*.97,height*.97,.072,graphite,0,0,-.065,.053);
 const plate=roundedPlate(n,width,height,.13,shellMetal,0,0,0,.055);
 roundedPlate(n,width*.935,height*.91,.017,graphite,0,0,.077,.042);
 roundedPlate(n,width*.84,height*.82,.025,darkFace,0,0,.099,.035);
 panelDetails(n,width,height,.082);
 const z=.151;
 if(kind==='code'){
   bar(n,[-.10,.10],[-.18,0],.027,.014,lightMetal,z);bar(n,[-.18,0],[-.10,-.10],.027,.014,lightMetal,z);
   bar(n,[.10,.10],[.18,0],.027,.014,lightMetal,z);bar(n,[.18,0],[.10,-.10],.027,.014,lightMetal,z);
   bar(n,[.035,.115],[-.035,-.115],.026,.014,traceMat,z);
 }else{
   roundedPlate(n,width*.61,.039,.016,traceMat,0,.095,z,.008);
   roundedPlate(n,width*.54,.030,.015,lightMetal,-width*.035,.005,z,.004);
   roundedPlate(n,width*.39,.026,.015,lightMetal,-width*.105,-.075,z,.004);
 }
 return {n,plate};
}
function checkNode(parent,x,y,w=.46,h=.42){
 const n=group(parent,x,y,.065);roundedPlate(n,w*.97,h*.97,.068,graphite,0,0,-.071,.052);
 const plate=roundedPlate(n,w,h,.15,shellMetal,0,0,0,.055);
 roundedPlate(n,w*.93,h*.91,.017,graphite,0,0,.085,.045);
 roundedPlate(n,w*.82,h*.79,.024,darkFace,0,0,.105,.04);panelDetails(n,w,h,.093);check(n,.90,.16);return {n,plate};
}
function payment(parent,x,y,r=.23){
 const n=group(parent,x,y,.08);
 const disk=disc(n,r,.125,shellWarm,0,0,0,64);
 disc(n,r*.94,.019,lightMetal,0,0,.071,64);
 disc(n,r*.84,.022,copperMetal,0,0,.087,64);
 disc(n,r*.76,.027,graphite,0,0,.102,64);
 const ticks=[];for(let j=0;j<32;j++){const a=j*Math.PI/16;ticks.push(V(Math.cos(a)*r*.87,Math.sin(a)*r*.87,.101),V(Math.cos(a)*r*.94,Math.sin(a)*r*.94,.101))}lineSegments(n,ticks,wire(0x6e573e,.85));
 const mark=roundedPlate(n,r*.65,r*.65,.038,traceMat,0,0,.158,.018);mark.rotation.z=Math.PI/4;
 return {n,disk,mark};
}
function chipNode(parent,x,y){
 const n=group(parent,x,y,.06),plate=roundedPlate(n,.47,.45,.15,shellMetal,0,0,0,.035);
 roundedPlate(n,.30,.28,.025,graphite,0,0,.089,.022);roundedPlate(n,.25,.23,.06,darkFace,0,0,.10,.021);roundedPlate(n,.15,.13,.009,shellMetal,0,0,.144,.012);
 for(const dy of [-.045,0,.045])roundedPlate(n,.105,.008,.007,copperMetal,0,dy,.156,.002);
 panelDetails(n,.47,.45,.086);
 for(let i=0;i<3;i++)for(const s of [-1,1]){roundedPlate(n,.056,.032,.024,copperMetal,s*.18,-.085+i*.085,.105,.005);roundedPlate(n,.032,.056,.024,copperMetal,-.085+i*.085,s*.17,.105,.005)}
 return {n,plate};
}

/**
 * The mechanisms. Each one is visible around its scroll steps [from, to] and its pieces move along
 * their direction while it arrives or leaves. `labels` name its components, in the group's space.
 */
function buildMechanisms(root,lang){
 const list=[];
 const add=(from,to,build,labels=[])=>{
  const g=group(root),pieces=[],move=(obj,dir)=>{pieces.push({obj,rest:obj.position.clone(),dir});return obj};
  const update=build(g,move)||(()=>{});
  list.push({g,from,to,pieces,update,mats:ownMaterials(g),labels:labels.map(([es,en,at,work])=>({text:lang==='es'?es:en,at:V(...at),work}))});
 };
 // Identity: the gimbal that holds the empty frame.
 add(0,0,(g,move)=>{
  const gyro=group(g,0,-.05,0);gyro.rotation.set(1.12,.24,-.1);
  machinedArc(gyro,1.66,1.53,.08,Math.PI-.16,.13,graphite);machinedArc(gyro,1.66,1.53,Math.PI+.08,Math.PI-.16,.13,lightMetal);
  machinedArc(gyro,1.64,1.615,.16,Math.PI-.32,.008,copperMetal,.092,.003);machinedArc(gyro,1.64,1.615,Math.PI+.16,Math.PI-.32,.008,shellMetal,.092,.003);
  move(gyro,V(0,0,1.6));
  const dot=mesh(g,new THREE.IcosahedronGeometry(.06,1),traceMat);
  return t=>{gyro.rotation.y=.24+Math.sin(t*.25)*.16;const a=t*.33+.6;dot.position.set(Math.cos(a)*1.6,Math.sin(a)*1.6-.05,0)};
 });
 // Approach: code crosses the kite along its spar and comes out verified.
 add(1,1,(g,move)=>{
  const code=documentNode(g,-1.04,.38,'code',.60,.60),done=checkNode(g,1.04,.38,.60,.60);
  for(const node of [code,done])node.n.position.z=.2;
  move(code.n,V(-.8,0,.2));move(done.n,V(.8,0,.2));
  const lens=group(g,0,.38,.2);for(const s of [-1,1])roundedPlate(lens,.30,.05,.07,graphite,0,s*.42,0,.015);
  const beam=roundedPlate(lens,.05,.80,.03,traceMat,0,0,0,.01);move(lens,V(0,.9,.2));
  const dot=signal(g,[V(-.72,.38,.2),V(.72,.38,.2)],.05);
  return t=>{beam.position.x=Math.sin(t*1.5)*.26;dot(t*.4+.2)};
 },[['Código','Code',[-1.04,-.10,.3]],['Verificación','Verification',[1.04,-.10,.3]]]);
 // The case, one scene in three steps. The payment stays; what surrounds it changes.
 add(2,4,(g,move)=>{
  const cash=payment(g,0,.38,.37);cash.n.position.z=.26;move(cash.n,V(0,0,.9));
  return t=>{cash.mark.rotation.z=Math.PI/4+Math.sin(t*1.9)*.06};
 });
 // Risk: two notices reach the same payment.
 add(2,2,(g,move)=>{
  const a=documentNode(g,-.98,1.06,'notice',.60,.55),b=documentNode(g,.98,1.06,'notice',.60,.55);
  for(const node of [a,b])node.n.position.z=.24;
  move(a.n,V(-.6,.35,.1));move(b.n,V(.6,.35,.1));
  const one=signal(g,route(g,[-.72,.88,.22],[-.27,.57,.26]),.05),two=signal(g,route(g,[.72,.88,.22],[.27,.57,.26]),.05);
  return t=>{one(t*.55);two(t*.55+.25)};
 },[['Aviso A','Notice A',[-.98,1.50,.3]],['Aviso B','Notice B',[.98,1.50,.3]],['Pago único','One payment',[0,-.22,.3]]]);
 // Review: an agent sweeps the frame and marks a finding.
 add(3,3,(g,move)=>{
  const agent=group(g,-.98,1.06,.24);
  roundedPlate(agent,.46,.46,.18,shellMetal,0,0,0,.06);roundedPlate(agent,.33,.26,.03,darkFace,0,0,.11,.03);
  for(const x of [-.075,.075])mesh(agent,new THREE.IcosahedronGeometry(.046,1),traceMat,x,0,.15);
  move(agent,V(-.6,.35,.1));
  const finding=group(g,.86,-.42,.26);
  roundedPlate(finding,.36,.36,.14,shellWarm,0,0,0,.04).rotation.z=Math.PI/4;
  roundedPlate(finding,.045,.16,.03,darkFace,0,.04,.1,.006);mesh(finding,new THREE.IcosahedronGeometry(.03,1),darkFace,0,-.08,.105);
  move(finding,V(.6,-.2,.2));route(g,[.27,.17,.26],[.66,-.24,.26]);
  const head=group(g,0,0,.46);
  roundedPlate(head,2.26,.09,.08,lightMetal,0,0,0,.016);roundedPlate(head,2.1,.026,.02,traceMat,0,-.062,.03,.004);
  for(const x of [-1.03,1.03]){roundedPlate(head,.14,.13,.09,graphite,x,0,.03,.016);fastener(head,x,0,.09,.024)}
  return (t,out)=>{head.position.y=.05+.78*Math.sin(t*1.1+.9)+out*.5};
 },[['Agente','Agent',[-.98,1.46,.3]],['Hallazgo','Finding',[.86,-.80,.3]]]);
 // Decision: a rule and a test close around the payment.
 add(4,4,(g,move)=>{
  const rule=documentNode(g,-1.0,.38,'notice',.66,.66),proof=checkNode(g,1.0,.38,.66,.66);
  for(const node of [rule,proof])node.n.position.z=.26;
  move(rule.n,V(-.7,0,.1));move(proof.n,V(.7,0,.1));
  const seal=group(g,0,.38,.26);machinedArc(seal,.46,.415,0,Math.PI*1.999,.06,checkMat);
  for(const s of [-1,1]){roundedPlate(g,.24,.17,.08,graphite,s*.56,.38,.2,.02);roundedPlate(g,.2,.036,.02,checkMat,s*.56,.38,.255,.006)}
  return t=>{seal.scale.setScalar(1+Math.sin(t*1.5)*.015)};
 },[['Regla','Rule',[-1.0,-.13,.3]],['Prueba','Test',[1.0,-.13,.3]]]);
 // Barrilete: plan, build and review work on the same kite.
 add(5,5,(g,move)=>{
  const spots=[[0,1.32],[-.98,-.72],[.98,-.72]],starts=[[0,.55],[-.13,.27],[.13,.27]],ends=[[0,1.0],[-.76,-.5],[.76,-.5]];
  const nodes=[documentNode(g,...spots[0],'notice',.47,.45),chipNode(g,...spots[1]),checkNode(g,...spots[2],.47,.45)];
  const signals=ends.map((e,k)=>signal(g,route(g,[...starts[k],.2],[...e,.2],false),.05));
  nodes.forEach(({n},k)=>{n.scale.setScalar(1.3);n.position.z=.24;move(n,V(spots[k][0]*.7,k?-.4:.7,.1))});
  return (t,_,work)=>nodes.forEach(({n,plate},k)=>{
   const on=k===work;n.position.z+=on?.12:0;signals[k].node.visible=on;signals[k](t*.6);
   plate.material.color.setHex(on?0xc08a62:0x667482);plate.material.emissive.setHex(on?0xb46d34:0);plate.material.emissiveIntensity=on?.4:0;
  });
 },[['Planificar','Plan',[.0,1.80,.3],0],['Implementar','Build',[-.98,-1.20,.3],1],['Revisar','Review',[.98,-1.20,.3],2]]);
 return list;
}

/** Own copies of the materials of a group, so that it can fade alone. */
function ownMaterials(g){
 const mats=[];
 g.traverse(o=>{if(o.material){o.material=o.material.clone();mats.push({m:o.material,base:o.material.opacity})}});
 return mats;
}
function fade(g,mats,opacity){
 g.visible=opacity>.012;if(!g.visible)return;
 for(const {m,base} of mats){m.opacity=base*opacity;const see=m.opacity<.995;if(m.transparent!==see){m.transparent=see;m.needsUpdate=true}m.depthWrite=!see}
}

// Where the camera looks at each scroll step: centre and half size of what must fit, and its angles.
const POSES=[
 {x:0,y:-.05,w:1.70,h:1.62,az:.34,el:.16},
 {x:0,y:-.06,w:1.40,h:1.60,az:-.24,el:.10},
 {x:0,y:.12,w:1.40,h:1.76,az:.22,el:.12},
 {x:0,y:.05,w:1.40,h:1.70,az:-.30,el:.10},
 {x:0,y:-.06,w:1.42,h:1.60,az:.14,el:.08},
 {x:0,y:.14,w:1.42,h:1.86,az:-.22,el:.10},
];
const FLIGHT={wide:{x:-.22,y:-.36,w:2.78,h:1.84,az:.10,el:.05},tall:{x:.04,y:-1.04,w:1.50,h:2.56,az:.10,el:.05}};

/** How far the camera must go for a box to fit an area; the smallest is the largest picture. */
const fit=(box,area)=>Math.max(box.h/area.h,box.w/area.w);

export async function createView({mount,labels,lang}){
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,60);lights(scene);
 const renderer=await createRenderer(mount);
 const root=group(scene),{kite,parts,core}=buildKite(root),flights={};
 for(const shape of ['wide','tall']){const f=buildFlight(root,kite,shape);flights[shape]={...f,tailMats:ownMaterials(f.tail),lineMats:ownMaterials(f.line)}}
 for(const p of Object.values(parts))p.mats=ownMaterials(p.g);
 const mechanisms=buildMechanisms(root,lang);
 for(const m of mechanisms)for(const label of m.labels){
  label.el=document.createElement('span');label.el.className='atom-label';label.el.textContent=label.text;labels.append(label.el);
 }
 const tan=Math.tan(THREE.MathUtils.degToRad(camera.fov/2)),target=V(),dir=V(),screen=V(),right=V();
 let sx=0,sy=0;

 function pose(step,{regions,H}){
  const r=regions[step],shape=fit(FLIGHT.tall,r)<fit(FLIGHT.wide,r)?'tall':'wide',p=step===regions.length-1?FLIGHT[shape]:POSES[step];
  // Distance at which the box fits the free area, and where its centre goes on the screen.
  return {...p,shape,dist:fit(p,r)*H/tan+.3,cx:r.x+r.w/2,cy:r.y+r.h/2,top:r.y,left:r.x,edge:r.x+r.w};
 }
 function project(pos,W,H){screen.copy(pos).project(camera);return {x:(screen.x+1)*W/2,y:(1-screen.y)*H/2}}

 function render(state){
  const {p,time,selectedWork,regions,W,H,pointer}=state,last=regions.length-1;
  const i=Math.min(last-1,Math.floor(p)),a=pose(i,state),b=pose(i+1,state),t=ease(clamp((p-i-.12)/.76)),mix=k=>lerp(a[k],b[k],t);
  sx=lerp(sx,pointer.x,.08);sy=lerp(sy,pointer.y,.08);
  // Between layers the camera dives towards the kite and comes back out; inside the case it only turns.
  // With the text beside the scene everything moves less, so that nothing crosses the text or the menu.
  const beside=regions[0].x>40,dive=i>=2&&i<4?.05:beside?.06:.2,spread=beside?.35:1;
  const dist=Math.exp(lerp(Math.log(a.dist),Math.log(b.dist),t))*(1-dive*Math.sin(Math.PI*t)),az=mix('az')+sx*.16,el=mix('el')+sy*.10;
  target.set(mix('x'),mix('y'),0);dir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
  camera.position.copy(target).addScaledVector(dir,dist);camera.lookAt(target);camera.aspect=W/H;camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[8]=1-2*mix('cx')/W;camera.projectionMatrix.elements[9]=2*mix('cy')/H-1;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);

  const have=kiteParts(p),flying=have.tail,{shape}=pose(last,state);
  root.rotation.set(Math.sin(time*.24)*.03,Math.sin(time*.31)*.05,0);
  kite.rotation.z=ROLL*flying+Math.sin(time*.7)*.012*flying;kite.position.y=Math.sin(time*.9)*.02*flying;
  for(const [name,part] of Object.entries(parts)){
   fade(part.g,part.mats,have[name]);
   for(const {g,dir:d} of part.pieces)g.position.copy(d).multiplyScalar(1-have[name]);
  }
  for(const [name,f] of Object.entries(flights)){
   const on=name===shape;fade(f.tail,f.tailMats,on?have.tail:0);fade(f.line,f.lineMats,on?have.line:0);
   // The tail swings from the lower corner of the kite.
   const swing=(1-have.tail)*.7+Math.sin(time*1.1)*.03;f.tail.rotation.z=swing;f.tail.position.set(B[1]*Math.sin(swing),B[1]-B[1]*Math.cos(swing),0);
  }
  // The nucleus of the first layer becomes the knot where the spars cross.
  core.scale.setScalar(lerp(.34,.13,have.spars));core.position.set(0,lerp(0,HUB[1],have.spars),lerp(0,.12,have.spars));core.rotation.set(.40,.30+time*.1,.1);

  for(const m of mechanisms){
   const weight=smooth(m.from-.72,m.from-.12,p)*(1-smooth(m.to+.12,m.to+.72,p));
   fade(m.g,m.mats,m.from===0?1-smooth(.12,.72,p):weight);m.weight=weight;if(!m.g.visible)continue;
   const out=1-(m.from===0?1-smooth(.12,.72,p):weight);
   for(const {obj,rest,dir:d} of m.pieces)obj.position.copy(rest).addScaledVector(d,out*spread);
   m.update(time,out,selectedWork);
  }
  scene.updateMatrixWorld(true);renderer.render(scene,camera);

  const top=mix('top'),left=mix('left'),edge=mix('edge');
  for(const m of mechanisms)for(const {el:tag,at,work} of m.labels){
   const weight=clamp((m.weight-.55)/.45);
   if(!m.g.visible||weight<=0||(work!==undefined&&work!==selectedWork)){tag.style.display='none';continue}
   // The labels are monospaced: 7.2 px per character plus the dot and the padding.
   const half=(tag.textContent.length*7.2+36)/2,q=project(screen.copy(at).applyMatrix4(m.g.matrixWorld),W,H);
   tag.style.display='flex';tag.style.opacity=weight.toFixed(3);
   tag.style.transform=`translate3d(${clamp(q.x,left+half,edge-half).toFixed(1)}px,${Math.max(q.y,top+14).toFixed(1)}px,0) translate(-50%,-50%)`;
  }
  const f=flights[shape],middle=f.centre.clone().applyMatrix4(root.matrixWorld),c=project(middle,W,H);
  right.setFromMatrixColumn(camera.matrixWorld,0).multiplyScalar(f.r*.89).add(middle);
  const e=project(right,W,H);
  return {x:c.x,y:c.y,size:2*Math.hypot(e.x-c.x,e.y-c.y)};
 }
 return {render,software:renderer.software,resize:(w,h)=>renderer.resize(w,h)};
}

async function createRenderer(mount){
 const canvas=document.createElement('canvas');
 // Asked here so that a device without WebGL goes to the software path without console errors.
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
 if(context)try{
  const r=new THREE.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  r.setPixelRatio(Math.min(devicePixelRatio,2));r.setClearColor(0,0);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;
  mount.replaceChildren(canvas);
  return {resize:(w,h)=>r.setSize(w,h,false),render:(s,c)=>r.render(s,c),software:false};
 }catch{/* falls through to the software renderer */}
 const {createSoftwareRenderer}=await import('./software-renderer.js');
 return {...createSoftwareRenderer(mount),software:true};
}
