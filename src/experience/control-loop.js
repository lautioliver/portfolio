import * as THREE from "three";

// The Astro markup is the readable fallback. Only activate the sticky scene
// after the renderer has successfully initialized.
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduced.matches, selectedWork=0, activeChapter=0;
const lang=document.documentElement.lang==='es'?'es':'en';
const pauseBtn=document.getElementById('pause');
const experience=document.getElementById('experience'), mount=document.getElementById('scene'), labelsHost=document.getElementById('labels');
const chapters=[...experience.querySelectorAll('[data-chapter]')], stops=[...document.querySelectorAll('.scroll-stop')], controls=[...experience.querySelectorAll('[data-go]')];
const portrait=document.getElementById('portrait');
const progressBar=document.getElementById('progress'), prevBtn=document.getElementById('prev'), nextBtn=document.getElementById('next');
function go(i){
  i=Math.max(0,Math.min(stops.length-1,i));
  const y=stops[i].getBoundingClientRect().top+window.scrollY;
  window.scrollTo({top:y,behavior:paused||reduced.matches?'auto':'smooth'});
}
function updatePause(){
  pauseBtn.setAttribute('aria-pressed',String(paused));
  pauseBtn.setAttribute('aria-label',paused?(lang==='es'?'Reanudar movimiento':'Resume motion'):(lang==='es'?'Pausar movimiento':'Pause motion'));
  pauseBtn.querySelector('span').textContent=paused?(lang==='es'?'Reanudar':'Resume'):(lang==='es'?'Pausar':'Pause');
  document.documentElement.classList.toggle('motion-paused',paused);
}
function updateWork(){
  experience.querySelectorAll('[data-work]').forEach((b,i)=>{
    b.classList.toggle('selected',i===selectedWork);
    b.setAttribute('aria-pressed',String(i===selectedWork));
  });
}
function attachControls(){
  pauseBtn.addEventListener('click',()=>{paused=!paused;updatePause()});
  reduced.addEventListener?.('change',e=>{paused=e.matches;updatePause()});
  experience.querySelectorAll('[data-work]').forEach(b=>b.addEventListener('click',()=>{selectedWork=Number(b.dataset.work);updateWork()}));
  experience.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{
    const index=stops.findIndex(s=>'#'+s.dataset.anchor===a.getAttribute('href'));
    if(index>=0){e.preventDefault();go(index)}
  }));
  controls.forEach(b=>b.addEventListener('click',()=>go(Number(b.dataset.go))));
  prevBtn.addEventListener('click',()=>go(activeChapter-1));
  nextBtn.addEventListener('click',()=>go(activeChapter+1));
  updatePause();updateWork();
}
// Materials and geometric building blocks shared by all four scenes.
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const material=(color,metalness=.55,roughness=.34,emissive=0x000000,intensity=0)=>new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:intensity});
const steel=material(0x9da3a6,.70,.38);
const charcoal=material(0x333a40,.63,.4);
const black=material(0x181e23,.55,.39);
const silver=material(0xc1c7ce,.72,.24);
const orange=material(0xe9a06b,.28,.34,0xc47534,.37);
const amber=material(0xffd29e,.18,.39,0xd88943,.63);
const mint=material(0x88cba3,.35,.35,0x45a775,.65);
const darkBlue=material(0x42525c,.45,.42);
const wire=(color,opacity=1)=>new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity});
const wires=wire(0x8796ab,.45), signalLine=wire(0xf2af7b,.9), dimLine=wire(0x495777,.43);
function group(parent,x=0,y=0,z=0){const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g}
function mesh(parent,geometry,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,mat);m.position.set(x,y,z);parent.add(m);return m}
function edge(parent,source,color=0x8090a0,opacity=.65){const e=new THREE.LineSegments(new THREE.EdgesGeometry(source.geometry,13),wire(color,opacity));source.add(e);return e}
function box(parent,w,h,d,mat,x=0,y=0,z=0,ed=false){const m=mesh(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z);if(ed)edge(parent,m);return m}
function orb(parent,r,mat,x=0,y=0,z=0,detail=0){return mesh(parent,new THREE.IcosahedronGeometry(r,detail),mat,x,y,z)}
function line(parent,pts,mat=wires){const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),mat);parent.add(o);return o}
function lineSegments(parent,pts,mat=wires){const o=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),mat);parent.add(o);return o}
function ring(parent,r,tube,mat,rx=0,ry=0,rz=0){const m=mesh(parent,new THREE.TorusGeometry(r,tube,12,96),mat);m.rotation.set(rx,ry,rz);return m}
function orbit(parent,r,rotation,color=0x7587a0,opacity=.42,scaleY=1){const pts=[];for(let i=0;i<=108;i++){const t=i/108*Math.PI*2;pts.push(V(r*Math.cos(t),r*scaleY*Math.sin(t),0))}const l=line(parent,pts,wire(color,opacity));l.rotation.set(...rotation);return l}
function frame(parent,size,depth,mat,x=0,y=0,z=0,bar=.15){const f=group(parent,x,y,z),pos=size/2-bar/2;box(f,size,bar,depth,mat,0,pos,0,true);box(f,size,bar,depth,mat,0,-pos,0,true);box(f,bar,size-2*bar,depth,mat,pos,0,0,true);box(f,bar,size-2*bar,depth,mat,-pos,0,0,true);return f}
function pipe(parent,pts,mat,rad=.04,segments=24){const curve=new THREE.CatmullRomCurve3(pts);return mesh(parent,new THREE.TubeGeometry(curve,segments,rad,6,false),mat)}
function pathPts(points){return points.map(p=>V(...p))}
function dust(parent,count,rMin,rMax){let seed=111;const rand=()=>{seed=seed*16807%2147483647;return seed/2147483647};const arr=[];for(let i=0;i<count;i++){const angle=rand()*Math.PI*2,rad=rMin+rand()*(rMax-rMin);arr.push(Math.cos(angle)*rad,(rand()-.5)*4,Math.sin(angle)*rad)}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));const p=new THREE.Points(geo,new THREE.PointsMaterial({color:0x8496a8,size:.045,transparent:true,opacity:.66}));parent.add(p)}
function platform(parent,w,d,mat=black){const g=group(parent);box(g,w,.14,d,mat,0,0,0,true);box(g,w*.82,.045,d*.82,steel,0,.093,0);return g}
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
// Depth-buffered, antialiased CPU renderer for devices without WebGL.
// Draws the exact mesh geometry and material normals, rather than sorting
// entire polygons (which caused seams and intersecting-surface artifacts).
function createSoftwareRenderer(mount){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Canvas no disponible');mount.replaceChildren(canvas);
 let w=1,h=1,frame=null,pixels=null,depth=null;
 const temp=V(),n=V(),matrix=new THREE.Matrix3(),cache=new WeakMap();
 const key=V(-.48,.61,.72).normalize(),fill=V(.73,.32,.58).normalize(),rim=V(.18,.33,-.92).normalize(),view=V(),half=V(),half2=V();
 const srgb=x=>255*Math.pow(Math.min(1,Math.max(0,x)),1/2.2);
 const valid=q=>q&&Number.isFinite(q.z)&&q.z>=-1&&q.z<=1;
 function shade(q,mat,n){
   const c=mat.color||{r:1,g:1,b:1},em=mat.emissive||{r:0,g:0,b:0},emi=(mat.emissiveIntensity||0)*.52;
   if(mat.isMeshBasicMaterial||mat.isLineBasicMaterial||mat.isPointsMaterial){q.r=srgb(c.r);q.g=srgb(c.g);q.b=srgb(c.b);return}
   const m=mat.metalness||0,r=mat.roughness??.5;
   const a=Math.max(0,n.dot(key)),b=Math.max(0,n.dot(fill)),c2=Math.max(0,n.dot(rim));
   const facing=Math.abs(n.dot(view));const f=.26+.76*a+.42*b+.24*c2;
   const gloss=Math.max(3,18*(1-r)+3),spec=(.21+.40*m)*Math.pow(Math.max(0,n.dot(half)),gloss)+(.12+.22*m)*Math.pow(Math.max(0,n.dot(half2)),gloss*.65)+.12*Math.pow(1-Math.min(1,facing),3);
   const sr=spec*(.64*(1-m)+c.r*m),sg=spec*(.72*(1-m)+c.g*m),sb=spec*(.85*(1-m)+c.b*m);
   q.r=srgb(c.r*f+sr+em.r*emi);q.g=srgb(c.g*(f+.035*b)+sg+em.g*emi);q.b=srgb(c.b*(f+.07*b)+sb+em.b*emi);
 }
 function blend(i,z,r,g,b,a,solid){
   if(z>depth[i]+1e-8)return;
   const j=i*4;
   if(solid){depth[i]=z;pixels[j]=r;pixels[j+1]=g;pixels[j+2]=b;pixels[j+3]=255;return;}
   const old=pixels[j+3]/255,alpha=a+old*(1-a);
   if(alpha<=0)return;
   const k=old*(1-a);pixels[j]=(r*a+pixels[j]*k)/alpha;pixels[j+1]=(g*a+pixels[j+1]*k)/alpha;pixels[j+2]=(b*a+pixels[j+2]*k)/alpha;pixels[j+3]=alpha*255;
 }
 function triangle(a,b,c,alpha,solid){
   const den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);
   if(!(den<-.000001))return;
   const x0=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),x1=Math.min(w-1,Math.ceil(Math.max(a.x,b.x,c.x)));
   const y0=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),y1=Math.min(h-1,Math.ceil(Math.max(a.y,b.y,c.y)));
   if(x1<x0||y1<y0)return;
   const ax=(b.y-c.y)/den,ay=(c.x-b.x)/den,bx=(c.y-a.y)/den,by=(a.x-c.x)/den;
   for(let y=y0;y<=y1;y++){
     let wa=ax*(x0+.5-c.x)+ay*(y+.5-c.y),wb=bx*(x0+.5-c.x)+by*(y+.5-c.y),i=y*w+x0;
     for(let x=x0;x<=x1;x++,i++,wa+=ax,wb+=bx){const wc=1-wa-wb;if(wa<-.00001||wb<-.00001||wc<-.00001)continue;const z=a.z*wa+b.z*wb+c.z*wc;if(z>depth[i]+1e-8)continue;blend(i,z,a.r*wa+b.r*wb+c.r*wc,a.g*wa+b.g*wb+c.g*wc,a.b*wa+b.b*wb+c.b*wc,alpha,solid)}
   }
 }
 function hairline(a,b,alpha){
   const dx=b.x-a.x,dy=b.y-a.y,steps=Math.min(2500,Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)))));
   for(let j=0;j<=steps;j++){const t=j/steps,x=Math.floor(a.x+t*dx),y=Math.floor(a.y+t*dy);if(x<0||y<0||x>=w||y>=h)continue;blend(y*w+x,a.z+(b.z-a.z)*t-.0000003,a.r,a.g,a.b,alpha,false)}
 }
 return {
  resize(width,height){const dpr=Math.min(Math.max(1.25,devicePixelRatio||1),1.65,Math.sqrt(1450000/(width*height)));w=Math.max(1,Math.round(width*dpr));h=Math.max(1,Math.round(height*dpr));canvas.width=w;canvas.height=h;frame=ctx.createImageData(w,h);pixels=frame.data;depth=new Float64Array(w*h)},
  render(scene,camera){
   if(!frame)return;pixels.fill(0);depth.fill(Infinity);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
   view.copy(camera.position).normalize();half.copy(key).add(view).normalize();half2.copy(fill).add(view).normalize();
   const transparent=[],lines=[];
   scene.traverseVisible(o=>{
     if(!o.geometry||!o.material||Array.isArray(o.material))return;
     const attr=o.geometry.attributes.position,norm=o.geometry.attributes.normal,mat=o.material,alpha=mat.opacity??1;
     if(!attr||alpha<.008)return;
     let p=cache.get(o);if(!p||p.length!==attr.count){p=Array.from({length:attr.count},()=>({x:0,y:0,z:0,r:0,g:0,b:0}));cache.set(o,p)}
     matrix.getNormalMatrix(o.matrixWorld);
     for(let i=0;i<attr.count;i++){const q=p[i];temp.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld).project(camera);q.x=(temp.x+1)*w*.5;q.y=(1-temp.y)*h*.5;q.z=temp.z;if(norm)n.fromBufferAttribute(norm,i).applyMatrix3(matrix).normalize();else n.copy(view);shade(q,mat,n)}
     if(o.isMesh){const index=o.geometry.index?.array,count=index?index.length:attr.count,solid=alpha>.995;
       for(let i=0;i<count;i+=3){const a=p[index?index[i]:i],b=p[index?index[i+1]:i+1],c=p[index?index[i+2]:i+2];if(!valid(a)||!valid(b)||!valid(c))continue;
        if(solid)triangle(a,b,c,alpha,true);else transparent.push({a,b,c,alpha,z:(a.z+b.z+c.z)/3});
       }
     }else if(o.isLine){const inc=o.isLineSegments?2:1;for(let i=0;i<p.length-1;i+=inc){const a=p[i],b=p[i+1];if(valid(a)&&valid(b))lines.push({a,b,alpha})}}
   });
   transparent.sort((a,b)=>b.z-a.z);for(const t of transparent)triangle(t.a,t.b,t.c,t.alpha,false);
   for(const l of lines)hairline(l.a,l.b,l.alpha);
   ctx.putImageData(frame,0,0);
  }
 };
}
function createRenderer(mount){
 try{
  const r=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});r.setPixelRatio(Math.min(devicePixelRatio,2));r.setClearColor(0,0);r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.05;r.outputColorSpace=THREE.SRGBColorSpace;mount.replaceChildren(r.domElement);
  r.domElement.setAttribute('aria-hidden','true');return {resize:(w,h)=>r.setSize(w,h,false),render:(s,c)=>r.render(s,c),software:false};
 }catch{return {...createSoftwareRenderer(mount),software:true}}
}
// One atom. Every shell shares the same spatial origin.
const R=[3.30,2.71,2.23,1.84,1.51,1.25,1.04,.86];
const layerNames=[
 ['Identidad','Identity'],['Enfoque','Approach'],['Riesgo','Risk'],['Revisión','Review'],['Decisión','Decision'],['Barrilete','Barrilete'],['Sobre mí','About'],['Contacto','Contact']
];
// Spatial callouts identify components, instead of adding decorative badges.
const labelData=[
 [],
 [['Código','Code',[-.70,-.33,.24]],['Verificación','Verification',[.70,-.33,.24]]],
 [['Aviso A','Notice A',[-.62,.73,.27]],['Aviso B','Notice B',[.62,.73,.27]],['Pago único','One payment',[0,-.74,.22]]],
 [['Agente','Agent',[-.70,.60,.30]],['Hallazgo','Finding',[.70,-.48,.30]]],
 [['Regla','Rule',[-.54,-.48,.28]],['Prueba','Test',[.54,-.48,.28]]],
 [['Planificar','Plan',[0,.90,.28],0],['Implementar','Build',[-.63,-.74,.28],1],['Revisar','Review',[.63,-.74,.28],2]],
 [],[]
];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),smooth=(a,b,v)=>ease(clamp((v-a)/(b-a)));
const labels=labelData.map((defs,k)=>defs.map(([es,en,xyz,work])=>{
 const el=document.createElement('span');el.className='atom-label';el.textContent=es;labelsHost.append(el);return {es,en,xyz,work,el};
}));
const origin=V(),dir=V(1.65,1.30,8).normalize(),world=V(),screen=V(), mouse=V(), view=V(), camRight=V(),camUp=V();
let renderer,scene,camera,atom,layerGroups=[],W=1,H=1,p=0,last=0,lastDraw=0,elapsed=0,sceneReady=false,mx=0,my=0,sx=0,sy=0;
const activeLabel=document.getElementById('layer-name'),depthNumber=document.getElementById('depth-number'),depthMeter=document.getElementById('depth-meter');
function shell(parent,n,build){
 const g=group(parent);g.scale.setScalar(R[n]);const geometry=group(g); const pieces=[];
 const add=(obj,direction)=>{pieces.push({obj,rest:obj.position.clone(),direction:direction.clone()});return obj};
 const result=build(geometry,add)||{};const markers=result.markers||[];const update=result.update||(()=>{});
 const guide=n<7?orbit(g,.89,[0,0,0],0x8795a5,1):null;
 const mats=[];
 geometry.traverse(o=>{if(!o.material)return;let m=o.material.clone();o.material=m;mats.push({m,base:m.opacity??1});});
 const obj={g,geometry,guide,pieces,mats,markers,update};layerGroups.push(obj);return obj;
}
// A single precision-machined annular form. The seven shells stay concentric
// and only the active shell and one recessed successor are illuminated.
const shellMetal=material(0x7c8995,.68,.31);
const shellDark=material(0x39444f,.56,.40);
const shellWarm=material(0xcf9565,.66,.28,0x9e5126,.12);
const shellMint=material(0x84c5a6,.36,.39,0x3f8463,.15);
const rimMetal=new THREE.MeshBasicMaterial({color:0x9cabb4});
const coreMetal=material(0xffae60,.57,.23,0xdf772d,.26);
const tau=Math.PI*2;
function machinedArc(parent,outer,inner,start,sweep,depth,mat,z=0,bevel=.018){
 const shape=new THREE.Shape(),steps=Math.max(14,Math.ceil(sweep*36));
 for(let n=0;n<=steps;n++){let a=start+sweep*n/steps;let x=Math.cos(a)*outer,y=Math.sin(a)*outer;n===0?shape.moveTo(x,y):shape.lineTo(x,y)}
 for(let n=steps;n>=0;n--){let a=start+sweep*n/steps;shape.lineTo(Math.cos(a)*inner,Math.sin(a)*inner)}
 shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:3,bevelSize:bevel,bevelThickness:bevel,curveSegments:1,steps:1});
 geo.translate(0,0,-depth/2);
 return mesh(parent,geo,mat,0,0,z);
}
// Engineering primitives. The same brushed metal, inset surface, amber
// signals and green confirmation are used for all seven different mechanisms.
const lightMetal=material(0xb6c1cb,.68,.29);
const graphite=material(0x333e48,.53,.37);
const darkFace=material(0x17212b,.46,.39);
const lineMat=wire(0x8297a6,.67), amberTrace=wire(0xf3ac71,.85);
const checkMat=material(0x75ceac,.38,.26,0x488e6b,.36);
const traceMat=material(0xf7b77f,.28,.26,0xd37839,.67);
const iconDark=material(0x26323a,.17,.44);
function roundedPlate(parent,w,h,d,mat,x=0,y=0,z=0,r=.04){
 r=Math.min(r,w/4,h/4);
 const a=-w/2,b=-h/2,c=w/2,f=h/2;
 const sh=new THREE.Shape();
 sh.moveTo(a+r,b);sh.lineTo(c-r,b);sh.quadraticCurveTo(c,b,c,b+r);sh.lineTo(c,f-r);sh.quadraticCurveTo(c,f,c-r,f);sh.lineTo(a+r,f);sh.quadraticCurveTo(a,f,a,f-r);sh.lineTo(a,b+r);sh.quadraticCurveTo(a,b,a+r,b);sh.closePath();
 const bevel=Math.min(.014,w*.13,h*.13,d*.38);const geom=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:8,steps:1});geom.translate(0,0,-d/2);
 return mesh(parent,geom,mat,x,y,z);
}
const boltMetal=material(0xc0c8cc,.80,.27),copperMetal=material(0xc58e61,.75,.26),slotMat=material(0x26313a,.37,.46);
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
function check(parent,scale=1,z=.18,mat=checkMat){bar(parent,[-.13*scale,-.005*scale],[-.035*scale,-.10*scale],.043*scale,.018,mat,z);bar(parent,[-.035*scale,-.10*scale],[.16*scale,.135*scale],.043*scale,.018,mat,z)}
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
function route(parent,a,b,on=true){const pts=[V(...a),V(...b)],vec=pts[1].clone().sub(pts[0]),mid=pts[0].clone().addScaledVector(vec,.5);
 const cable=mesh(parent,new THREE.CylinderGeometry(on?.010:.008,on?.010:.008,vec.length(),12),on?copperMetal:lightMetal,mid.x,mid.y,mid.z);
 cable.quaternion.setFromUnitVectors(V(0,1,0),vec.normalize());return pts}
function signal(parent,pts,r=.038){const s=orb(parent,r,traceMat,...pts[0].toArray(),1);const move=t=>s.position.copy(pts[0]).lerp(pts[1],(t%1+1)%1);move.node=s;return move}
function squareFrame(parent,size,thick,depth,mat){
 const q=group(parent),h=size/2-thick/2;
 roundedPlate(q,size,thick,depth,mat,0,h,0,.026);roundedPlate(q,size,thick,depth,mat,0,-h,0,.026);
 roundedPlate(q,thick,size-2*thick,depth,mat,h,0,0,.026);roundedPlate(q,thick,size-2*thick,depth,mat,-h,0,0,.026);
 if(size>1){for(const v of [-1,1]){roundedPlate(q,size*.73,.018,.009,graphite,0,v*h,depth*.5+.012,.005);roundedPlate(q,.018,size*.73,.009,graphite,v*h,0,depth*.5+.012,.005)}for(const x of [-h,h])for(const y of [-h,h])fastener(q,x,y,depth*.5+.013,.034)}
 return q;
}
function makeAtom(){
 const root=group(scene);
 shell(root,0,(g,add)=>{
   // Outer gimbal: recognizable original industrial atom, reduced to two
   // substantial intersecting pieces and a single warm nucleus.
   const cage=squareFrame(g,1.37,.16,.16,shellMetal);cage.rotation.set(.16,-.18,Math.PI/4);add(cage,V(0,0,.52));
   const gyro=group(g);gyro.rotation.set(.83,.30,-.1);
   machinedArc(gyro,1.02,.92,.08,Math.PI-.16,.10,graphite);
   machinedArc(gyro,1.02,.92,Math.PI+.08,Math.PI-.16,.10,lightMetal);
 machinedArc(gyro,1.006,.986,.16,Math.PI-.32,.007,copperMetal,.074,.003);
 machinedArc(gyro,1.006,.986,Math.PI+.16,Math.PI-.32,.007,shellMetal,.074,.003);
   add(gyro,V(0,0,-.52));
   for(let i=0;i<4;i++){
     const a=Math.PI/4+i*Math.PI/2,bracket=group(g,Math.cos(a)*.88,Math.sin(a)*.88,.05);
     roundedPlate(bracket,.22,.18,.19,i===0?shellWarm:graphite,0,0,0,.025);
 roundedPlate(bracket,.153,.118,.012,lightMetal,0,0,.109,.017);fastener(bracket,0,0,.12,.037);bracket.rotation.z=a;
     add(bracket,V(Math.cos(a)*.52,Math.sin(a)*.52,.15));
   }
   const path=group(g);path.rotation.set(.2,-.36,.10);
   orbit(path,1.12,[0,0,0],0x8f9fac,.32);
   const particle=orb(path,.042,amber,1.12,0,0,1);
   return {update(t){const a=t*.33;particle.position.set(Math.cos(a)*1.12,Math.sin(a)*1.12,0);gyro.rotation.y=.30+Math.sin(t*.25)*.19;cage.rotation.z=Math.PI/4+Math.sin(t*.18)*.08}};
 });
 shell(root,1,(g,add)=>{
   // A code object passes through a verification instrument and yields a
   // checked result. The fixture is a mechanism, not another orbit ring.
   const chassis=group(g,0,0,-.10);for(const sign of [-1,1])roundedPlate(chassis,.28,.15,.10,graphite,sign*.43,0,0,.025);
   const left=documentNode(g,-.69,0,'code',.46,.49);
   const right=checkNode(g,.69,0,.46,.49);
   add(left.n,V(-.65,0,.11));add(right.n,V(.65,0,.11));
   const lens=group(g,0,0,.07);
   const frame=squareFrame(lens,.72,.085,.12,lightMetal);frame.rotation.z=Math.PI/4;
   const beam=roundedPlate(lens,.043,.53,.022,traceMat,0,0,.14,.008);
   add(lens,V(0,.45,-.14));
   const dot=signal(g,route(g,[-.43,0,.17],[.43,0,.17]));
   return {update(t){beam.position.x=Math.sin(t*1.5)*.19;dot(t*.6)}};
 });
 shell(root,2,(g,add)=>{
   // Two independently animated notices converge on a single payment unit.
   const left=documentNode(g,-.62,.36,'notice',.49,.46),right=documentNode(g,.62,.36,'notice',.49,.46);
   add(left.n,V(-.55,.32,.04));add(right.n,V(.55,.32,.04));
   const cash=payment(g,0,-.39,.265);add(cash.n,V(0,-.48,.02));
   const A=route(g,[-.50,.08,.08],[0,-.13,.14]),B=route(g,[.50,.08,.08],[0,-.13,.14]);
   const a=signal(g,A,.04),b=signal(g,B,.04);
   // A compact shared terminal visibly makes the conflict a single unit.
   roundedPlate(g,.36,.12,.10,graphite,0,-.10,-.03,.02);
   return {update(t){a(t*.72);b(t*.72+.10);cash.mark.rotation.z=Math.PI/4+Math.sin(t*1.9)*.06}};
 });
 shell(root,3,(g,add)=>{
   // The same payment becomes an inspected object, held inside a scanner
   // with a moving read head and a distinct amber finding.
   const plate=roundedPlate(g,1.24,1.20,.11,graphite,0,0,-.14,.09);
 roundedPlate(g,1.10,1.06,.022,darkFace,0,0,-.063,.065);
 for(const x of [-.55,.55])for(const y of [-.53,.53])fastener(g,x,y,-.06,.025);
 const engrave=[];for(let j=-4;j<=4;j++){const y=j*.105;for(const sign of [-1,1])engrave.push(V(sign*.44,y,-.042),V(sign*(j===0?.36:.40),y,-.042))}lineSegments(g,engrave,wire(0x75828c,.68));
 const corners=group(g,0,0,-.02);
   for(const x of [-.59,.59])for(const y of [-.57,.57]){
     bar(corners,[x,y],[x-Math.sign(x)*.25,y],.033,.036,lightMetal,0);
     bar(corners,[x,y],[x,y-Math.sign(y)*.25],.033,.036,lightMetal,0);
   }
   const cash=payment(g,0,-.08,.26);
   const agent=group(g,-.77,.39,.16);
   roundedPlate(agent,.32,.32,.16,shellMetal,0,0,0,.045);roundedPlate(agent,.22,.18,.026,darkFace,0,0,.10,.02);
   for(const x of [-.05,.05])orb(agent,.033,traceMat,x,0,.13,1);
   add(agent,V(-.50,.18,.13));
   const finding=group(g,.72,-.20,.15);
   const warn=roundedPlate(finding,.29,.29,.13,shellWarm,0,0,0,.032);warn.rotation.z=Math.PI/4;
   roundedPlate(finding,.035,.13,.03,darkFace,0,.035,.095,.005);orb(finding,.024,darkFace,0,-.063,.098,1);
   add(finding,V(.52,-.15,.16));
   const head=group(g,0,.32,.22);
   roundedPlate(head,1.13,.067,.08,lightMetal,0,0,0,.012);
   roundedPlate(head,1.02,.020,.018,traceMat,0,-.045,.048,.003);
 for(const x of [-.50,.50]){roundedPlate(head,.11,.09,.065,graphite,x,0,.037,.012);fastener(head,x,0,.08,.018)}
   add(head,V(0,.58,.1));
   route(g,[.28,-.08,.12],[.57,-.20,.15]);
   return {update(t,out){head.position.y=.40*Math.sin(t*1.75)+out*.56;cash.mark.rotation.z=Math.PI/4}};
 });
 shell(root,4,(g,add)=>{
   // A mechanical interlock pairs a human rule and an automated test.
   const l=group(g,-.53,0,.05);roundedPlate(l,.59,.63,.18,shellMetal,0,0,0,.055);
   roundedPlate(l,.53,.56,.014,graphite,0,0,.106,.049);roundedPlate(l,.47,.51,.031,darkFace,0,0,.13,.045);panelDetails(l,.59,.63,.109);
   for(const y of [.12,0,-.12]){roundedPlate(l,.31,.031,.016,lightMetal,0,y,.177,.006);orb(l,.025,y===.12?traceMat:lightMetal,-.18,y,.18,1)}
   const r=checkNode(g,.53,0,.59,.63);r.n.position.z=.05;
   add(l,V(-.55,0,.08));add(r.n,V(.55,0,.08));
   const connector=group(g,0,0,-.035);
   roundedPlate(connector,.64,.21,.11,graphite,0,0,0,.025);roundedPlate(connector,.44,.044,.025,checkMat,0,0,.075,.008);
 for(const y of [-.072,.072])roundedPlate(connector,.52,.022,.027,boltMetal,0,y,.068,.004);
   const latch=group(g,0,0,.12);roundedPlate(latch,.16,.28,.10,lightMetal,0,0,0,.02);roundedPlate(latch,.068,.13,.02,checkMat,0,0,.07,.007);
   const dot=signal(connector,[V(-.17,0,.10),V(.17,0,.10)],.028);
   return {update(t){dot(t*.45);latch.position.y=Math.sin(t*1.5)*.035}};
 });
 shell(root,5,(g,add)=>{
   // Barrilete orchestration: different tools around a coordinated kite.
   const positions=[[0,.55],[-.60,-.42],[.60,-.42]],nodes=[],signals=[];
   // Three clean radial signal traces. No decorative orbit spaghetti.
   for(const [x,y] of positions)signals.push(signal(g,route(g,[0,0,-.04],[x*.78,y*.78,-.04],false),.034));
   const kite=group(g,0,0,.05);const shape=new THREE.Shape();shape.moveTo(0,.26);shape.lineTo(.19,0);shape.lineTo(0,-.32);shape.lineTo(-.19,0);shape.closePath();
   const kg=new THREE.ExtrudeGeometry(shape,{depth:.095,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:3,steps:1});kg.translate(0,0,-.046);
   mesh(kite,kg,shellWarm);bar(kite,[0,.20],[0,-.24],.018,.015,traceMat,.067);
   const plan=documentNode(g,0,.55,'notice',.46,.40);nodes.push(plan);
   const chip=group(g,-.60,-.42,.06),chipPlate=roundedPlate(chip,.47,.45,.15,shellMetal,0,0,0,.035);
   roundedPlate(chip,.30,.28,.025,graphite,0,0,.089,.022);
 roundedPlate(chip,.25,.23,.06,darkFace,0,0,.10,.021);
 roundedPlate(chip,.15,.13,.009,shellMetal,0,0,.144,.012);
 for(const y of [-.045,0,.045])roundedPlate(chip,.105,.008,.007,copperMetal,0,y,.156,.002);
 panelDetails(chip,.47,.45,.086);
   for(let z=0;z<3;z++)for(const sign of [-1,1]){roundedPlate(chip,.056,.032,.024,copperMetal,sign*.18,-.085+z*.085,.105,.005);roundedPlate(chip,.032,.056,.024,copperMetal,-.085+z*.085,sign*.17,.105,.005)}
   nodes.push({n:chip,plate:chipPlate});
   nodes.push(checkNode(g,.60,-.42,.47,.45));
   nodes.forEach((node,k)=>add(node.n,V(positions[k][0]*.75,positions[k][1]*.75,.08)));
   return {markers:nodes.map(n=>n.plate),update(t,out){kite.rotation.y=Math.sin(t*.82)*.20;signals.forEach((f,k)=>{f.node.visible=k===selectedWork;f(t*.6+k/3)});nodes.forEach((node,k)=>{node.n.position.z=.06+(selectedWork===k?.10:0)+out*.08})}};
 });
 shell(root,6,(g,add)=>{
   // Portrait: the only fully circular frame, unobstructed and personal.
   const portraitCage=group(g);
   machinedArc(portraitCage,.78,.70,.13,Math.PI-.26,.074,lightMetal);
   machinedArc(portraitCage,.78,.70,Math.PI+.13,Math.PI-.26,.074,graphite);
 machinedArc(portraitCage,.775,.762,.16,Math.PI-.32,.008,copperMetal,.057,.002);
 machinedArc(portraitCage,.775,.762,Math.PI+.16,Math.PI-.32,.008,lightMetal,.057,.002);
   add(portraitCage,V(0,0,.3));
   const halo=orbit(g,.95,[.50,-.10,.1],0xbbad9d,.48);
   const node=orb(g,.045,traceMat,.92,0,0,1);
   return {update(t){node.position.set(.95*Math.cos(t*.28),.95*Math.sin(t*.28),0)}};
 });
 shell(root,7,(g)=>{
   const gem=gemstone(g,.78,coreMetal);gem.rotation.set(.40,.30,.1);
   return {update(t){gem.rotation.y=t*.23;gem.rotation.z=.28}};
 });
 return root;
}
function progress(){const a=stops[0].getBoundingClientRect().top,b=stops[1].getBoundingClientRect().top;return clamp(-a/Math.max(b-a,1),0,7)}
function changeActive(i){
 activeChapter=i;
 chapters.forEach((el,k)=>{el.classList.toggle('active',k===i);el.inert=k!==i;el.setAttribute('aria-hidden',String(k!==i))});
 controls.forEach((el,k)=>{el.classList.toggle('current',k===i);if(k===i)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});
 prevBtn.disabled=i===0;nextBtn.disabled=i===7;
}
try{
 scene=new THREE.Scene();lights(scene);camera=new THREE.PerspectiveCamera(42,1,.006,120);renderer=createRenderer(mount);atom=makeAtom();sceneReady=true;
 document.documentElement.classList.add('control-loop-ready');
 changeActive(0);attachControls();
}catch(e){document.documentElement.classList.remove('control-loop-ready');console.warn('Control Loop: using static content',e)}
function resize(){W=experience.clientWidth;H=experience.clientHeight;if(sceneReady&&W&&H)renderer.resize(W,H)}
if(sceneReady){new ResizeObserver(resize).observe(experience);resize();}
mount.addEventListener('pointermove',e=>{const b=mount.getBoundingClientRect();mx=(e.clientX-b.left)/b.width-.5;my=(e.clientY-b.top)/b.height-.5});
mount.addEventListener('pointerleave',()=>{mx=my=0});
function project(pos){screen.copy(pos).project(camera);return{x:(screen.x+1)*W/2,y:(1-screen.y)*H/2,z:screen.z}}
function frameUpdate(now){
 requestAnimationFrame(frameUpdate);if(document.hidden||!sceneReady||!W||!H||experience.getBoundingClientRect().bottom<=0)return;
 if(now-lastDraw<(sceneReady&&renderer.software?33:16))return;
 const dt=lastDraw?Math.min((now-lastDraw)/1000,.065):.016;lastDraw=now;
 const target=progress();p=paused||reduced.matches?target:lerp(p,target,1-Math.exp(-dt*10));if(Math.abs(p-target)<.0005)p=target;
 if(!paused)elapsed+=dt;
 const i=Math.min(7,Math.floor(p)),j=Math.min(7,i+1),t=ease(p-i),current=Math.round(p),aspect=W/H;
 if(current!==activeChapter||!chapters[current].classList.contains('active'))changeActive(current);
 activeLabel.textContent=layerNames[current][lang==='es'?0:1];
 depthNumber.textContent=String(current+1).padStart(2,'0');
 progressBar.style.height=(target/7*100).toFixed(1)+'%';depthMeter.style.width=(target/7*100).toFixed(1)+'%';
 const short=H<650,mobile=W<680,centerY=short?.31:.35;
 const fraction=Math.min(short?.44:.535,aspect*(mobile?.72:.78));
 const rad=Math.exp(lerp(Math.log(R[i]),Math.log(R[j]),t));
 if(sceneReady){
   sx=lerp(sx,mx,.08);sy=lerp(sy,my,.08);
   const len=rad/(Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))*fraction);
   view.copy(dir);const a=.12*Math.sin(p*.62)+.055*(paused?0:sx);
   view.applyAxisAngle(V(0,1,0),a);view.y+=.04*(paused?0:sy);view.normalize();
   // Perspective dolly, not a scale animation or pan to another world.
   camera.position.copy(view).multiplyScalar(len);camera.lookAt(origin);camera.aspect=aspect;camera.updateProjectionMatrix();
   camera.projectionMatrix.elements[9]=-(1-2*centerY);
   camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();camera.updateMatrixWorld(true);
   atom.rotation.set(.12+sy*.05+Math.sin(elapsed*.24)*.035,-.19+sx*.045,-.05);
   layerGroups.forEach((layer,k)=>{
     const isCore=k===7;
     const out=isCore?0:smooth(k+.14,k+.76,p);
     // Only one highlighted shell and its immediate successor are visible.
     // More distant inner layers are fully hidden, never piled together.
     const incoming=k===0?1:smooth(k-.70,k-.09,p);
     const preview=k===0?0:smooth(k-1.35,k-1,p)*.17*(1-incoming)*(1-out);
     const opacity=isCore?Math.max(1-smooth(.25,.99,p),smooth(6.25,7,p)):incoming*(1-out);
     layer.g.visible=opacity>.012||preview>.012;
     layer.geometry.visible=opacity>.012;
     if(layer.guide){layer.guide.visible=preview>.012;layer.guide.material.opacity=preview;layer.guide.material.transparent=true;layer.guide.material.depthWrite=false}
     if(!layer.g.visible)return;
     layer.g.scale.setScalar(R[k]*(1+out*.055));
     layer.g.position.z=isCore?0:-Math.max(0,k-p)*.10*R[k];
     if(isCore)layer.g.rotation.set(.12,elapsed*.10,.14);
     else layer.g.rotation.set(.012*Math.sin(k),.012*Math.cos(k),k===0?elapsed*.035+out*.21:Math.sin(elapsed*.27+k)*.014+out*.13);
     for(const piece of layer.pieces)piece.obj.position.copy(piece.rest).addScaledVector(piece.direction,out);
     layer.update(elapsed,out);
     for(const {m,base} of layer.mats){
       m.opacity=base*opacity;
       const transparent=m.opacity<.995;
       if(m.transparent!==transparent){m.transparent=transparent;m.needsUpdate=true}
       m.depthWrite=!transparent;
     }
     if(k===5)layer.markers.forEach((m,z)=>{
       const active=z===selectedWork;
       m.material.color.setHex(active?0xa2856f:0x667482);
       m.material.emissive.setHex(active?0xb46d34:0x000000);
       m.material.emissiveIntensity=active?.4:0;
     });
   });
   scene.updateMatrixWorld(true);
   try { renderer.render(scene,camera); } catch (error) {
     sceneReady=false;document.documentElement.classList.remove('control-loop-ready');
     chapters.forEach(el=>{el.inert=false;el.removeAttribute('aria-hidden');el.removeAttribute('style')});
     portrait.removeAttribute('aria-hidden');portrait.removeAttribute('style');
     console.warn('Control Loop: using static content',error);return;
   }
 }
 const center=sceneReady?project(origin):{x:W*.5,y:H*centerY};
 // Text is a readable billboard anchored below the selected shell, advancing with the camera.
 for(let k=0;k<8;k++){
   const el=chapters[k],d=p-k,weight=paused?(k===current?1:0):ease(clamp(1-Math.abs(d)/.69));
   el.style.visibility=weight>.005?'visible':'hidden';el.style.opacity=String(weight);if(weight<=.005)continue;
   const height=el.offsetHeight||185,width=el.offsetWidth||Math.min(W*.84,720);
   const bottomMargin=short?45:61;
   const top=clamp(center.y+H*fraction*.52+H*.012-d*H*.13,short?H*.49:H*.55,Math.max(short?H*.49:H*.55,H-bottomMargin-height));
   el.style.transform='translate3d('+((W-width)/2).toFixed(1)+'px,'+top.toFixed(1)+'px,0)';
   el.querySelectorAll('.phrase').forEach((span,q)=>{span.style.transform='translateY('+(-d*(8+q*4)).toFixed(1)+'px)'});
 }
 const photoWeight=ease(clamp(1-Math.abs(p-6)/.63));
 if(photoWeight>.01){const size=Math.min(W*.44,H*fraction*.70,260);
   portrait.style.visibility='visible';portrait.style.opacity=String(photoWeight);portrait.style.width=size+'px';
   portrait.style.transform='translate3d('+(center.x-size*.5).toFixed(1)+'px,'+(center.y-size*.5).toFixed(1)+'px,0) scale('+(0.82+.18*photoWeight).toFixed(3)+')';
   portrait.setAttribute('aria-hidden',String(current!==6));
 }else{portrait.style.visibility='hidden';portrait.style.opacity='0';portrait.setAttribute('aria-hidden','true')}
 for(let k=0;k<8;k++)for(const l of labels[k]){
   const weight=sceneReady?ease(clamp(1-Math.abs(p-k)/.46)):0;
   if(weight<.015||!layerGroups[k]?.g.visible||(l.work!==undefined&&selectedWork!==l.work)){l.el.style.display='none';continue}
   // Labels follow points in world space, not fixed screen coordinates.
   world.set(...l.xyz).applyMatrix4(layerGroups[k].g.matrixWorld);
   const pt=project(world);const x=clamp(pt.x, mobile?56:95,W-(mobile?56:95)),y=pt.y;
   if(y<70||y>center.y+H*fraction*.59||pt.z< -1||pt.z>1){l.el.style.display='none';continue}
   l.el.textContent=l[lang];l.el.style.display='flex';l.el.style.opacity=String(weight*(l.work===undefined||l.work===selectedWork?1:.62));l.el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-50%)';
 }
}
if(sceneReady)requestAnimationFrame(frameUpdate);
