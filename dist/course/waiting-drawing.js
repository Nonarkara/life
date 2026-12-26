// The first drawing of this world, kept as the waiting screen.
//
// Life began as a flat pixel island. While the built town is still arriving the player sees that
// drawing, told as what it is, and the town then comes through it in blocks. A quick load never
// shows it: a picture that is gone in a blink reads as a fault.
export const SHOW_AFTER=250,STAY=900,STEP=70;
// What the stage shows at this moment: nothing yet, the drawing, or the town.
export function waitingStage({since,shownAt,now,awaiting}){
 if(shownAt!==null&&now-shownAt<STAY)return 'drawing';
 if(!awaiting)return 'town';
 return shownAt!==null||now-since>=SHOW_AFTER?'drawing':'nothing';
}
// Ordered dither, the oldest way to fade with whole pixels: each step takes one eighth of the blocks.
const ORDER=[0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
export const blocksAt=step=>ORDER.flatMap((rank,i)=>Math.floor(rank/8)===step?[[i%8,Math.floor(i/8)]]:[]);
// Take a copy of the drawing before the town covers it; the returned function lets it go.
export function liftDrawing(original){
 if(!original.width||!original.clientWidth)return null;
 const sheet=document.createElement('canvas');sheet.width=original.width;sheet.height=original.height;sheet.className='waiting-drawing';sheet.setAttribute('aria-hidden','true');
 Object.assign(sheet.style,{left:original.offsetLeft+'px',top:original.offsetTop+'px',width:original.clientWidth+'px',height:original.clientHeight+'px'});
 const pen=sheet.getContext('2d');pen.drawImage(original,0,0);
 const cell=Math.max(2,Math.round(8*original.width/original.clientWidth));
 return town=>{
  town.after(sheet);pen.globalCompositeOperation='destination-out';let step=0;
  const next=()=>{
   if(step===8||!sheet.isConnected){sheet.remove();return;}
   const tile=document.createElement('canvas');tile.width=tile.height=cell*8;const dots=tile.getContext('2d');
   for(const [x,y] of blocksAt(step))dots.fillRect(x*cell,y*cell,cell,cell);
   pen.fillStyle=pen.createPattern(tile,'repeat');pen.fillRect(0,0,sheet.width,sheet.height);
   step++;setTimeout(next,STEP);
  };
  requestAnimationFrame(()=>requestAnimationFrame(next));
 };
}
