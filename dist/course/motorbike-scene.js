import {start, stops, streetArtist, walkable} from './motorbike-art.js';

const directions = {ArrowLeft:'west', ArrowRight:'east', ArrowUp:'north', ArrowDown:'south'};
const deltas = {west:[-1,0], east:[1,0], north:[0,-1], south:[0,1]};

export function motorbikeScene({description, labels, choice, reduced, inspect}) {
  const scene = document.createElement('div');
  scene.className = 'motorbike-scene';
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 144;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',description);
  const paint = streetArtist(canvas);
  const focus = document.createElement('div');
  focus.className = 'motorbike-controls';
  focus.setAttribute('role','group');
  focus.setAttribute('aria-label',description);
  scene.append(canvas,focus);
  const status = document.createElement('span');
  status.className = 'motorbike-status';
  status.setAttribute('role','status');
  scene.append(status);
  const destinations = {bike:{x:choice==='wait'?133:stops.bike.x,y:96},
    clinic:{x:stops.clinic.x,y:96},work:{x:146,y:96}};
  const memoryStop=choice==='sell'?'work':choice==='wait'?'bike':null;
  let actor = memoryStop
    ? {...destinations[memoryStop],direction:'east',stride:0,braced:choice==='wait'}
    : {...start};
  let active=memoryStop,frame;
  const draw = () => paint(actor,active,choice,!!choice);
  const cancel = () => {
    cancelAnimationFrame(frame);
    frame = undefined;
  };
  const finish = id => {
    active = id;
    actor.braced = choice==='wait' && id==='bike';
    actor.stride = 0;
    draw();
    if (inspect) status.textContent = inspect(id);
  };
  function walkTo(id) {
    cancel();
    const target = destinations[id];
    if(memoryStop===id&&!reduced&&actor.x===target.x&&actor.y===target.y)actor={...start};
    const direction = target.x>=actor.x ? 'east' : 'west';
    if (reduced || document.hidden) {
      actor = {...target,direction,stride:0};
      finish(id);
      return;
    }
    actor.braced = false;
    active = id;
    let previous = -Infinity;
    const step = time => {
      if (!scene.isConnected || !scene.getClientRects().length || document.hidden) return;
      if (time-previous>=42) {
        previous = time;
        // Return to the pavement before crossing the shop fronts.
        if (actor.y!==96) actor.y += Math.sign(96-actor.y)*Math.min(9,Math.abs(96-actor.y));
        else actor.x += Math.sign(target.x-actor.x)*Math.min(14,Math.abs(target.x-actor.x));
        actor.direction = direction;
        actor.stride = actor.stride===1 ? 2 : 1;
        draw();
      }
      if (actor.x===target.x && actor.y===target.y) finish(id);
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  }
  const targets = memoryStop ? [memoryStop] : ['bike','clinic'];
  for (const id of targets) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.streetStop = id;
    button.textContent = labels[id];
    button.addEventListener('click',() => walkTo(id));
    focus.append(button);
  }
  focus.addEventListener('keydown',event => {
    const direction = directions[event.key];
    if (!direction || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    cancel();
    const [dx,dy] = deltas[direction];
    const x = actor.x + dx*4, y = actor.y + dy*4;
    if (!walkable(x,y)) return;
    actor = {x,y,direction,stride:reduced?0:actor.stride===1?2:1};
    const nearby = targets.find(id => Math.hypot(x-destinations[id].x,y-destinations[id].y)<11);
    if (nearby && nearby!==active) finish(nearby);
    else { active = nearby; draw(); }
  });
  draw();
  return scene;
}
