// Depth-buffered, antialiased CPU renderer for devices without WebGL. Loaded only there.
// It draws the same mesh geometry and material normals as the WebGL scene, rather than sorting
// entire polygons (which caused seams and intersecting-surface artifacts).
import { Matrix3, Vector3 } from "three";

const V=(x=0,y=0,z=0)=>new Vector3(x,y,z);
export function createSoftwareRenderer(mount){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('no 2D canvas');mount.replaceChildren(canvas);
 let w=1,h=1,frame=null,pixels=null,depth=null;
 const temp=V(),n=V(),matrix=new Matrix3(),cache=new WeakMap();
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
