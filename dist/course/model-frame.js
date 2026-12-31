// How the model sits on the screen. Pure geometry, no three.js.
//
// The town is a model on a table, and a model is only a model when its edges can be seen. So the
// camera never crops it: a square block of the town is cut out, and the camera stands exactly far
// enough away for the whole block, roofs included, to fit the part of the screen nothing covers.
// The block grows with the life: one room at birth, the lane, then the streets a grown person uses.
export const BOARD={x0:-5.6,z0:-5.6,x1:18.6,z1:18.6};
const BOARD_SIZE=BOARD.x1-BOARD.x0;
export const WHOLE={x:(BOARD.x0+BOARD.x1)/2,z:(BOARD.z0+BOARD.z1)/2,size:BOARD_SIZE};
// [from age, block on a wide screen, block on a phone], in board units of 1.55 m. The steps are where
// childhood itself changes place: the room, the lane, school, then work.
const REACH=[[0,6.6,5.6],[5,11.5,9.4],[12,12,9.4],[20,14,9.4]];
export const reachAt=(age,phone=false)=>REACH.findLast(([from])=>age>=from)[phone?2:1];
// Where the daily rounds of each age happen. The block rests here and only slides when the person
// would otherwise walk off its edge, so the model stays still while the life moves.
const HEART=[[0,5,5.1],[5,7.4,5.6],[12,7.6,5.2],[20,8,6.2]];
const EDGE=1.5,PLOT={x:[2.5,7.3],z:[2.5,7.3]},ANNEX=[-13.2,36];
export function blockFor(age,focus,{phone=false,size=reachAt(age,phone)}={}){
 const [,hx,hz]=HEART.findLast(([from])=>age>=from),slack=Math.max(0,size/2-EDGE);
 // A home or an office beyond the first town stands on boards bolted to either side of it.
 const away=focus.x<BOARD.x0||focus.x>BOARD.x1,[lo,hi]=away?ANNEX:[BOARD.x0,BOARD.x1];
 // A phone holds home and school but not a working day's rounds, so from twenty the block keeps the person near its middle.
 const give=away||phone&&age>=20?Math.min(slack,.8):slack;
 const hold=(rest,at,lo,hi)=>Math.max(lo+size/2,Math.min(hi-size/2,Math.max(at-give,Math.min(at+give,rest))));
 const at={x:hold(hx,focus.x,lo,hi),z:hold(hz,focus.z,BOARD.z0,BOARD.z1)};
 // The family's plot is either all on the block or its house is not shown, so near home the block leans over to hold it.
 if(!away&&age>=5){const half=size/2,lean=(c,a,b)=>Math.max(b-half,Math.min(a+half,c)),x=lean(at.x,...PLOT.x),z=lean(at.z,...PLOT.z);if(size>=5&&Math.abs(focus.x-x)<=slack&&Math.abs(focus.z-z)<=slack){at.x=x;at.z=z;}}
 return {...at,size};
}
// The largest clear rectangle of the canvas once the panels lying over it are taken away.
export function clearArea(canvas,panels,gap=12){
 const w=canvas.right-canvas.left,h=canvas.bottom-canvas.top;let area={x0:0,y0:0,x1:w,y1:h};
 for(const p of panels){
  const x0=p.left-canvas.left-gap,x1=p.right-canvas.left+gap,y0=p.top-canvas.top-gap,y1=p.bottom-canvas.top+gap;
  if(x1<=area.x0||x0>=area.x1||y1<=area.y0||y0>=area.y1)continue;
  const cuts=[{...area,x1:x0},{...area,x0:x1},{...area,y1:y0},{...area,y0:y1}],size=a=>Math.max(0,Math.min(a.x1-a.x0,(a.y1-a.y0)*1.15))**2;
  const best=cuts.reduce((a,b)=>size(b)>size(a)?b:a);
  if(size(best)>w*h*.12)area=best;
 }
 return area;
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export function viewAxes(view){
 const l=Math.hypot(...view),n=view.map(v=>v/l),k=Math.hypot(n[2],n[0]),r=[n[2]/k,0,-n[0]/k];
 return {n,r,u:[n[1]*r[2]-n[2]*r[1],n[2]*r[0]-n[0]*r[2],n[0]*r[1]-n[1]*r[0]]};
}
// Stand the camera so that every point lands inside `area`, touching it on the tighter side.
// Returns the point it looks at and its distance. The lens is a perspective one, so near corners
// spread; a few rounds of measuring and correcting settle it to well under a pixel.
export function fitCamera(points,axes,area,{width,height,fov,margin=.03}){
 const {n,r,u}=axes,flat=points.map(p=>[dot(p,r),dot(p,u),dot(p,n)]);
 const pad=Math.min(width,height)*margin,W=Math.max(1,area.x1-area.x0-pad*2),H=Math.max(1,area.y1-area.y0-pad*2);
 const mid=(area.x0+area.x1)/2-width/2,rise=height/2-(area.y0+area.y1)/2,tan=Math.tan(fov*Math.PI/360);
 const range=(i)=>{let lo=Infinity,hi=-Infinity;for(const p of flat){lo=Math.min(lo,p[i]);hi=Math.max(hi,p[i]);}return [lo,hi];};
 const [r0,r1]=range(0),[u0,u1]=range(1),[n0,n1]=range(2),depth=(n0+n1)/2;
 let unit=Math.max((r1-r0)/W,(u1-u0)/H),cr=(r0+r1)/2-mid*unit,cu=(u0+u1)/2-rise*unit,dist=0;
 for(let i=0;i<8;i++){
  dist=unit*height/(2*tan);let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;
  for(const p of flat){const k=dist/Math.max(1,dist-(p[2]-depth))/unit,x=(p[0]-cr)*k,y=(p[1]-cu)*k;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y);}
  cr+=((a+b)/2-mid)*unit;cu+=((c+d)/2-rise)*unit;
  unit*=Math.max((b-a)/W,(d-c)/H);
 }
 dist=unit*height/(2*tan);
 return {target:[0,1,2].map(i=>r[i]*cr+u[i]*cu+n[i]*depth),dist,unit};
}
// The outline of the block's contents: from any number of points keep the furthest in each of
// sixteen directions on the picture, which is all a fit needs.
export function outline(axes){
 const dirs=Array.from({length:16},(_,i)=>{const a=i/16*Math.PI*2,c=Math.cos(a),s=Math.sin(a);return axes.r.map((v,k)=>v*c+axes.u[k]*s);}),best=dirs.map(()=>-Infinity),kept=dirs.map(()=>null);
 return {add(x,y,z){for(let i=0;i<16;i++){const q=dirs[i],v=q[0]*x+q[1]*y+q[2]*z;if(v>best[i]){best[i]=v;kept[i]=[x,y,z];}}},points:()=>kept.filter(Boolean)};
}

// Where a point of the model lands on the picture once the camera stands at `fit`.
export function project(points,{n,r,u},fit,{width,height}){
 return points.map(p=>{const q=[p[0]-fit.target[0],p[1]-fit.target[1],p[2]-fit.target[2]],k=fit.dist/Math.max(1,fit.dist-dot(q,n))/fit.unit;return [width/2+dot(q,r)*k,height/2-dot(q,u)*k];});
}
// A phone stage is taller than the isometric diamond. Fitting the whole diamond
// leaves empty bands above and below. Come closer until the town fills the
// clear height; the sides may crop, the middle of the block stays in view.
export function fillTallArea(fit,points,axes,area,lens){
 const shown=project(points,axes,fit,lens);if(!shown.length)return fit;
 let top=Infinity,low=-Infinity;for(const [,y] of shown){top=Math.min(top,y);low=Math.max(low,y);}
 const areaH=Math.max(1,area.y1-area.y0),modelH=low-top;
 if(!(modelH>0)||modelH>=areaH*.82)return fit;
 const scale=(areaH*.9)/modelH;
 return {...fit,dist:fit.dist/scale,unit:fit.unit/scale};
}
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
export function hull(points){
 const p=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),half=list=>{const h=[];for(const q of list){while(h.length>1&&cross(h.at(-2),h.at(-1),q)<=0)h.pop();h.push(q);}h.pop();return h;};
 return p.length<3?p:[...half(p),...half(p.reverse())];
}
// Separating axes: a convex outline and an upright rectangle are apart when one edge of either divides them.
export function touches(outline,box){
 const b=[[box.x0,box.y0],[box.x1,box.y0],[box.x1,box.y1],[box.x0,box.y1]],axes=[[1,0],[0,1],...outline.map((p,i)=>{const q=outline[(i+1)%outline.length];return [q[1]-p[1],p[0]-q[0]];})];
 const span=(pts,a)=>{const d=pts.map(p=>p[0]*a[0]+p[1]*a[1]);return [Math.min(...d),Math.max(...d)];};
 return axes.every(a=>{const [l,h]=span(outline,a),[m,k]=span(b,a);return l<k&&m<h;});
}
// The model is a diamond, so the corners of the picture are empty anyway. A card that fits one of them
// takes nothing from the model: the camera moves aside only as far as the outline needs to clear it.
// Beside a standing column (the plan, an open record) it takes the middle of what is left, so it neither leans on
// the column nor moves when the column grows by a line.
export function fitBeside(points,axes,canvas,panels,{gap=16,centred=false,...lens}){
 const w=canvas.right-canvas.left,h=canvas.bottom-canvas.top,whole={x0:0,y0:0,x1:w,y1:h},clear=clearArea(canvas,panels);
 const boxes=panels.map(p=>({x0:p.left-canvas.left-gap,x1:p.right-canvas.left+gap,y0:p.top-canvas.top-gap,y1:p.bottom-canvas.top+gap})).filter(b=>b.x1>0&&b.x0<w&&b.y1>0&&b.y0<h);
 for(let i=centred&&boxes.length?16:0;i<=16;i++){
  const area=Object.fromEntries(Object.keys(whole).map(k=>[k,whole[k]+(clear[k]-whole[k])*i/16])),fit=fitCamera(points,axes,area,lens);
  if(i===16||!boxes.length)return fit;
  const shape=hull(project(points,axes,fit,lens));if(!boxes.some(b=>touches(shape,b)))return fit;
 }
}
