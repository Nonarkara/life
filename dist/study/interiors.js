import {INTERIORS,wallEdges} from '../course/interior-layout.js';
import {begin,configureLife,newLife} from '../course/sim.js';
import {drawWorld} from '../course/world.js';
import {routine,routineContext} from '../course/routines.js';

const $=id=>document.getElementById(id);
const building=$('building'),zone=$('zone'),moment=$('moment'),zoom=$('zoom');
const canvas=$('plan'),world=$('interior-world');
const scenes={
 home:{age:12,moments:[['Street threshold',46.3],['Family breakfast',3]]},
 school:{age:15,moments:[['Classroom entrance',17.61],['At the desk',24]]}
};
const life=begin(configureLife(newLife(107504),{region:'yaowarat',sex:'male',class:'middle_class',birthYear:1975}));
const options=(control,rows)=>control.replaceChildren(...rows.map(([label,value])=>new Option(label,value)));

function paintPlan(room,selection){
 const [, ,rw,rd]=room.bounds;
 const {width,height}=canvas.getBoundingClientRect();
 const dpr=Math.min(devicePixelRatio||1,2),w=Math.round(width*dpr),h=Math.round(height*dpr);
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const c=canvas.getContext('2d');
 c.setTransform(dpr,0,0,dpr,0,0);
 const scale=Math.min((width-34)/rw,(height-48)/(rd+0.9))*(zoom.getAttribute('aria-pressed')==='true'?1.35:1);
 const center=selection?.bounds??room.bounds;
 c.fillStyle='#e8e1d2';c.fillRect(0,0,width,height);
 c.save();c.beginPath();c.rect(6,6,width-12,height-35);c.clip();
 c.translate(width/2,height/2-15);c.scale(scale,scale);
 c.translate(-center[0]-center[2]/2,-center[1]-center[3]/2);
 const rect=([x,z,w,d],colour)=>{c.fillStyle=colour;c.fillRect(x,z,w,d);};
 rect(room.bounds,'#f3efe3');
 if(selection)rect(selection.bounds,'#e8c690');
 for(const f of room.furniture)rect(f,'#978571');
 for(const wall of wallEdges(room))rect(wall,'#213936');
 c.strokeStyle='#8d4c09';c.lineWidth=4/scale;c.setLineDash([.08,.06]);c.beginPath();
 for(const [i,[x,z]] of room.path.entries())i?c.lineTo(x,z):c.moveTo(x,z);
 c.stroke();c.setLineDash([]);
 c.fillStyle='#8d4c09';c.beginPath();c.arc(...room.door,.055,0,Math.PI*2);c.fill();
 c.restore();
 c.fillStyle='#213936';c.font='14px Jost, system-ui';c.fillText(selection?.label??room.label,12,height-12);
 canvas.setAttribute('aria-label',room.label+' ground floor. Door at the marked threshold. '+(selection?.label??'Full layout'));
}

function draw(){
 const id=building.value,room=INTERIORS[id],preset=scenes[id];
 const selected=zone.value===''?null:Number(zone.value),time=Number(moment.value);
 const state={...life,age:preset.age};
 const activity=routine('player',state.age,time,'balance',routineContext(state,state.age));
 $('activity').textContent=activity.action;
 world.setAttribute('aria-label',room.label+' cutaway. '+activity.action);
 paintPlan(room,room.zones[selected]);
 drawWorld(world,state,state.age,time,'world',{animating:false,interiorInspection:{id,zone:selected}});
}
function chooseBuilding(){
 const id=building.value;
 options(zone,[['Whole floor',''],...INTERIORS[id].zones.map((room,index)=>[room.label,index])]);
 options(moment,scenes[id].moments);
 draw();
}
building.onchange=chooseBuilding;
zone.onchange=moment.onchange=draw;
zoom.onclick=()=>{zoom.setAttribute('aria-pressed',String(zoom.getAttribute('aria-pressed')!=='true'));draw();};
window.addEventListener('resize',draw);
window.addEventListener('life-stage-art',draw);
chooseBuilding();
