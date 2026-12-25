// The town is baked into a few large meshes, so a block cut out of it slices whatever stands on its
// edge. This finds the separate things standing in a mesh, so each is kept or left out whole.
// Pure arrays in and out: positions are world positions, `index` lists triangles.
const GROUND=.06,NEAR=.02;
export function findPieces(pos,index){
 const runs=[],n=index.length;
 const touch=(a,b)=>a[0]<=b[3]+NEAR&&b[0]<=a[3]+NEAR&&a[1]<=b[4]+NEAR&&b[1]<=a[4]+NEAR&&a[2]<=b[5]+NEAR&&b[2]<=a[5]+NEAR;
 const join=(a,b)=>{for(let k=0;k<3;k++){a[k]=Math.min(a[k],b[k]);a[k+3]=Math.max(a[k+3],b[k+3]);}};
 // A solid's faces are written one after another, so neighbours in the list are gathered first.
 // Floors, roads and water lie flat: they belong to the ground and are cut with it.
 let last=null;
 for(let i=0;i+2<n;i+=3){
  const box=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
  for(let v=0;v<3;v++)for(let k=0;k<3;k++){const c=pos[index[i+v]*3+k];if(c<box[k])box[k]=c;if(c>box[k+3])box[k+3]=c;}
  if(box[4]<GROUND){last=null;continue;}
  if(last&&touch(last.box,box)&&i-last.from<72){join(last.box,box);last.tris.push(i);}
  else runs.push(last={box,tris:[i],from:i});
 }
 const parent=runs.map((_,i)=>i),find=i=>{while(parent[i]!==i)i=parent[i]=parent[parent[i]];return i;};
 const order=runs.map((_,i)=>i).sort((a,b)=>runs[a].box[0]-runs[b].box[0]);let open=[];
 for(const i of order){const box=runs[i].box;open=open.filter(j=>runs[j].box[3]+NEAR>=box[0]);for(const j of open)if(touch(runs[j].box,box))parent[find(i)]=find(j);open.push(i);}
 const pieces=new Map();
 runs.forEach((run,i)=>{const root=find(i),p=pieces.get(root);if(p){join(p.box,run.box);p.tris.push(...run.tris);}else pieces.set(root,{box:[...run.box],tris:run.tris});});
 return [...pieces.values()];
}
// How much of a footprint lies on the block. A line has no area, so it is given a little width.
export function shareInside([x0,,z0,x1,,z1],[bx0,bz0,bx1,bz1]){
 const pad=.02,w=Math.min(x1+pad,bx1)-Math.max(x0-pad,bx0),d=Math.min(z1+pad,bz1)-Math.max(z0-pad,bz0);
 return w<=0||d<=0?0:w*d/((x1-x0+pad*2)*(z1-z0+pad*2));
}
// Something longer than the block itself, a wire or a canal wall, runs on past it and is cut.
// A small thing, a goal or a bench, shows any cut at all; only a wide one may lose its last tenth.
export function leftOut(box,block,keep=Math.max(box[3]-box[0],box[5]-box[2])<2?.97:.8){
 const size=block[2]-block[0];
 return box[3]-box[0]<size*.8&&box[5]-box[2]<size*.8&&shareInside(box,block)<keep;
}
// Which pieces go: those the edge would slice, those on the plot of a building that has gone, and
// then whatever was resting on either, so no lamp, laptop or wire is left hanging by itself.
export function goneFrom(pieces,block,{person=null,plots=[]}={}){
 const inPlot=([x0,,z0,x1,,z1],[a,b,c,d])=>{const x=(x0+x1)/2,z=(z0+z1)/2;return x>a&&x<c&&z>b&&z<d;};
 const holds=b=>person&&person[0]>=b[0]&&person[0]<=b[3]&&person[1]>=b[2]&&person[1]<=b[5];
 const gone=new Set(pieces.filter(({box})=>!holds(box)&&(leftOut(box,block)||plots.some(p=>inPlot(box,p)))));
 const under=(a,b)=>b[1]<a[1]-1e-6&&b[4]>=a[1]-.08&&a[0]<=b[3]+.05&&b[0]<=a[3]+.05&&a[2]<=b[5]+.05&&b[2]<=a[5]+.05;
 const rests=pieces.filter(p=>p.box[1]>.12&&!gone.has(p)).map(p=>[p,pieces.filter(q=>q!==p&&under(p.box,q.box))]).filter(([,on])=>on.length);
 for(let again=true;again;){again=false;for(const [p,on] of rests)if(!gone.has(p)&&on.every(q=>gone.has(q))){gone.add(p);again=true;}}
 return gone;
}
