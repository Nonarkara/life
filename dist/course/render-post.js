// The finishing pass for the 3D world: a retro cel look that matches the painted
// scenes. The frame is quantised to a coarse pixel grid, colour is posterised with
// an ordered dither (the way an old palette-limited screen shaded), unshaded edges
// get a one-pixel ink line, and a little film grain keeps the flat colour alive.
// Night lamps keep a quiet glow. All of it is Three.js's own addons.
// A governor watches frame time and sheds the outline on a slow device, so a cheap
// phone keeps the world moving instead of keeping the effect.
import * as T from 'three';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js';

// ponytail: palette is per-channel levels, not a fixed 16-colour table; swap for a LUT if exact palettes matter.
const Retro={
 uniforms:{tDiffuse:{value:null},grid:{value:new T.Vector2(1,1)},time:{value:0},outline:{value:1},night:{value:0},levels:{value:24}},
 vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D tDiffuse;uniform vec2 grid;uniform float time,outline,levels,night;varying vec2 vUv;
 float b2(vec2 a){return fract(a.x*.5+a.y*a.y*.75);}
 float b4(vec2 a){return b2(.5*a)*.25+b2(a);}
 float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 vec3 at(vec2 g){return texture2D(tDiffuse,(g+.5)/grid).rgb;}
 void main(){
  vec2 g=floor(vUv*grid);vec3 c=at(g);
  float l=luma(c),ink=0.;
  // One unbroken pen line: compare the two sides of a pixel, and ink only the darker side.
  if(outline>.5){
   float r=luma(at(g+vec2(1.,0.))),w=luma(at(g-vec2(1.,0.))),u=luma(at(g+vec2(0.,1.))),d0=luma(at(g-vec2(0.,1.)));
   float ex=abs(r-w),ey=abs(u-d0),mid=ex>ey?(r+w)*.5:(u+d0)*.5;
   ink=smoothstep(.2,.36,max(ex,ey))*step(l,mid);
  }
  // Minimalist architectural print grade: luminous warm paper highlights, cool ink shadows, crisp subtle lines.
  c=pow(c,vec3(.92));c=mix(vec3(luma(c)),c,1.16);c=mix(c,c*vec3(1.04,1.01,.95),.45);
  c=mix(c+(vec3(.14,.23,.27)-c)*.14,c,smoothstep(.08,.55,l));
  // Moonlight: what is not lit by a lamp turns blue, so the warm windows carry the scene.
  float lamp=max(smoothstep(.2,.42,(c.r-c.b)/max(c.r,.01))*smoothstep(.15,.3,l),smoothstep(.62,.8,l));
  c=mix(c,vec3(luma(c))*vec3(.62,.86,1.3)*.78+c*vec3(.18,.24,.34)+vec3(.012,.026,.05),night*(1.-lamp)*.78);
  float d=b4(g)-.5;c=floor(c*(levels-1.)+.5+d*.11)/(levels-1.);
  c=mix(c,vec3(.1,.16,.15),ink*.38);
  c+=(hash(g)-.5)*.008;
  float v=distance(vUv,vec2(.5));c*=1.-smoothstep(.5,.92,v)*.12;
  gl_FragColor=vec4(c,1.);}`
};

// Is this device keeping up? A gap over 400 ms is a pause, a page being read or a one-off load,
// never a frame rate, so it is left out; several in a row are a device that cannot cope. The first
// window (shader compiles) is ignored.
export function paceWatch(window){
 let last=0,spent=0,frames=0,windows=0,stuck=0;
 return (now,pace=1000/30)=>{
  const gap=now-last,known=last>0;last=now;if(!known)return null;
  if(gap>400){if(++stuck<6)return null;stuck=0;return 'slow';}
  stuck=0;
  spent+=gap/pace;if(++frames<window)return null;
  const late=spent/frames;spent=frames=0;return windows++===0?null:late>1.7?'slow':late<1.25?'easy':null;
 };
}
export function createPost(renderer,scene,camera){
 const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4});
 const composer=new EffectComposer(renderer,target);
 const bloom=new UnrealBloomPass(new T.Vector2(1,1),.35,.5,.76);
 const retro=new ShaderPass(Retro);
 const renderPass=new RenderPass(scene,camera);composer.addPass(renderPass);composer.addPass(bloom);composer.addPass(new OutputPass());composer.addPass(retro);
 // Tier 1: everything. Tier 0: no outline and no glow, so colours never jump.
 const watch=paceWatch(90);let tier=1,calm=0;
 let night=false;const apply=()=>{bloom.enabled=tier>=1&&night;retro.uniforms.outline.value=tier>=1?1:0;};
 apply();
 return {
  // The canvas is the pixel grid itself. The browser enlarges it (image-rendering: pixelated), and
  // a cell is a whole number of screen pixels, so every cell is the same size and perfectly sharp.
  // Nothing is drawn finer than it will be seen. `coarse` is how many screen pixels bigger a struggling device makes each cell.
  setSize(w,h,coarse=0){const dpr=devicePixelRatio||1,cell=Math.max(1,Math.round(dpr*0.9))+coarse,gw=Math.ceil(w*dpr/cell),gh=Math.ceil(h*dpr/cell);renderer.setPixelRatio(1);renderer.setSize(gw,gh,false);composer.setPixelRatio(1);composer.setSize(gw,gh);retro.uniforms.grid.value.set(gw,gh);},
  // The eye-level moments build a new scene each time and share this same finish.
  use(nextScene,nextCamera){renderPass.scene=nextScene;renderPass.camera=nextCamera;},
  // Dusk keeps its warm colours: half-mixed moonlight only turns them grey.
  setNight(lit){retro.uniforms.night.value=T.MathUtils.smoothstep(lit,.45,1);if((lit>.5)!==night){night=lit>.5;apply();}},
  // Frame-to-frame time includes the GPU, which is what a slow phone runs out of. `pace` is how often
  // the caller means to paint: the world asks for 30 a second, so 33 ms is on time, not slow. 0 means a still picture: nothing to judge.
  render(pace=1000/30){
   const now=performance.now();retro.uniforms.time.value=now/1000;
   const verdict=pace?watch(now,pace):null;if(verdict==='slow'&&tier>0){tier--;apply();}else if(verdict==='easy'&&tier<1&&++calm>=3){tier++;apply();calm=0;}
   composer.render();
  },
  get tier(){return tier;},
  dispose(){for(const pass of composer.passes)pass.dispose?.();composer.dispose?.();target.dispose();}
 };
}
