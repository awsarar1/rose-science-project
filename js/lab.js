import * as T from 'three';
import { OrbitControls } from '../assets/vendor/OrbitControls.js';
import { makePot, makeCan, makeFlower, makeDrops } from '../assets/models/garden.js';

const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const noop=()=>{};
function makeRenderer(){
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context)return null;
  return new T.WebGLRenderer({canvas,context,alpha:true,antialias:true,powerPreference:'low-power'});
}
export function potDrawing({height=8,count=5,cut=false,measure=false,soilReady=true,seedReady=true,foodReady=false}={}){
  const n=Math.ceil(count), top=69-height*3.3;
  const leaves=Array.from({length:n},(_,i)=>{
    const y=66-(i+1)*(66-top)/Math.max(1,n), side=i%2===0?1:-1;
    return '<path fill="'+(i%2?'#619735':'#90ba47')+'" d="M75 '+y+'q'+(12*side)+' -15 '+(26*side)+' -12q'+(-4*side)+' 15 '+(-26*side)+' 12Z"/>';
  }).join('');
  const roots=cut&&seedReady&&height>0?Array.from({length:9},(_,i)=>{
    const x=45+i*7;
    return '<path fill="none" stroke="#eed6a1" stroke-width="1.25" d="M75 74 Q'+x+' 87 '+x+' '+(87+height*1.4)+'m0 -9 l'+(i%2?7:-6)+' 6"/>';
  }).join(''):'';
  const stem=height&&seedReady?'<path fill="none" stroke="#53762d" stroke-width="3.3" d="M75 75Q72 '+(top+12)+' 76 '+(top-2)+'"/>'+leaves:'';
  const ruler=measure?'<rect x="129" y="25" width="10" height="56" rx="2" fill="#f7cc83"/><path d="M129 30h5m-5 7h4m-4 7h5m-5 7h4m-4 7h5m-5 7h4m-4 7h5m-5 7h4" stroke="#865e37"/>':'';
  return '<svg viewBox="0 0 150 132" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><ellipse cx="75" cy="119" rx="52" ry="8" fill="#35261d44"/><path d="M29 81H121L109 114Q75 126 41 114Z" fill="'+(cut?'#583520':'#b95f35')+'"/><ellipse cx="75" cy="80" rx="48" ry="12" fill="#d88652"/><ellipse cx="75" cy="78" rx="41" ry="8" fill="'+(soilReady?'#523623':'#915132')+'"/>'+(seedReady&&!height?'<ellipse cx="75" cy="77" rx="5" ry="2.5" fill="#d8a75b"/>':'')+roots+(foodReady&&cut?'<path d="M92 94q9 4 13-4" stroke="#f4c84c" stroke-width="3" fill="none"/><path d="m98 99 6-2 1 6z" fill="#fff2d0"/>':'')+stem+ruler+'</svg>';
}
function fallback(host,mode){
  let state={};
  const settings=[{},{}];
  const paint=()=>{const p=state.plants??[{height:7,count:5},{height:11,count:8}];host.innerHTML='<div class="flat-plants">'+p.map((item,index)=>'<div style="visibility:'+(settings[index].visible===false?'hidden':'visible')+'">'+potDrawing({...state,...item,...settings[index],foodReady:index===1&&state.foodReady})+'</div>').join('')+'</div>'+(mode==='lab'?'<span class="flat-badge">عرض ثنائي الأبعاد</span>':'');};
  paint();
  return {is3d:false,set(next){state={...state,...next};paint();},preparePot(index,next){settings[index]=next;paint();},effect(name){if(!reduce)host.animate([{opacity:.74},{opacity:1}],{duration:name==='water'?900:450});},rotate:noop,zoom:noop,reset:noop};
}
export function createWorld(host,mode){
  let renderer;
  try{
    renderer=makeRenderer();
  }catch{
    return fallback(host,mode);
  }
  if(!renderer)return fallback(host,mode);
  const isLab=mode==='lab';
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(38,1,.1,60);
  const position=mode==='closing'?[0,4.1,10.4]:[0,4.5,10.4];
  const target=new T.Vector3(0,1.52,0);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.target.copy(target);camera.position.set(...position);
  controls.enablePan=false;controls.enableDamping=true;controls.minDistance=5.2;controls.maxDistance=16;
  controls.minPolarAngle=.45;controls.maxPolarAngle=1.56;controls.enabled=isLab;controls.update();controls.saveState();
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.32;
  renderer.domElement.setAttribute('aria-label',isLab?'مجسم الإصيصين. اسحبي لتدوير المشهد واستخدمي أزرار التقريب.':'مجسم نباتين في دفيئة');
  renderer.domElement.setAttribute('role','img');
  host.replaceChildren(renderer.domElement);
  const ambient=new T.HemisphereLight('#f8f6cc','#8d6747',2.0);scene.add(ambient);
  const sunlight=new T.DirectionalLight('#ffdf91',2.7);sunlight.position.set(-3.6,7,5);sunlight.castShadow=true;
  sunlight.shadow.mapSize.set(1024,1024);sunlight.shadow.normalBias=.03;
  Object.assign(sunlight.shadow.camera,{left:-5,right:5,top:5,bottom:-5});scene.add(sunlight);
  const rim=new T.DirectionalLight('#d2f8b0',1.0);rim.position.set(4,4,-3);scene.add(rim);
  const base=new T.Mesh(new T.PlaneGeometry(12,7),new T.ShadowMaterial({opacity:.34}));
  base.rotation.x=-Math.PI/2;base.position.y=-.015;base.receiveShadow=true;scene.add(base);
  const arrangement=new T.Group();scene.add(arrangement);
  if(mode==='closing'){arrangement.position.x=-1.15;arrangement.position.y=-.16;}
  const pots=[makePot(0),makePot(1)];
  const potSettings=[{},{}];
  pots.forEach((pot,i)=>{pot.group.position.x=i?1.56:-1.56;arrangement.add(pot.group);});
  const can=makeCan();can.position.set(-3.04,.32,.19);can.rotation.y=.18;can.castShadow=true;arrangement.add(can);
  const drops=makeDrops();for(const drop of drops){drop.visible=false;arrangement.add(drop);}
  if(mode==='closing'){
    for(let i=0;i<14;i++){
      const flower=makeFlower(['#f5d654','#f685a2','#fdc276'][i%3]);
      flower.position.set(-4.1+i*.34,0,1.4+Math.sin(i*13)*.44);
      flower.scale.setScalar(.55+(i%4)*.2);arrangement.add(flower);
    }
  }
  let state={plants:[{height:7,count:5},{height:11,count:8}],week:6,foodReady:true};
  const progress=state.plants.map(item=>({...item}));
  let dirty=true;
  controls.addEventListener('change',()=>{dirty=true;});
  function set(next,animate=true){
    dirty=true;
    state={...state,...next};
    state.plants.forEach((item,i)=>{
      if(animate&&!reduce&&window.gsap)window.gsap.to(progress[i],{...item,duration:.63,overwrite:true,ease:'power2.out'});
      else Object.assign(progress[i],item);
    });
  }
  set(state,false);
  let effectState=null;
  function effect(name,index=0){effectState={name,index,started:performance.now()};}
  let onscreen=false;
  const observer=new IntersectionObserver(([entry])=>{onscreen=entry.isIntersecting;});
  observer.observe(host);
  const resize=()=>{
    const {clientWidth:w,clientHeight:h}=host;
    if(!w||!h)return;
    camera.aspect=w/h;
    camera.fov=camera.aspect<1.19?Math.min(62,38+22*(1.19-camera.aspect)):38;
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);
    dirty=true;
  };
  new ResizeObserver(resize).observe(host);resize();
  let lost=false;
  const controller={is3d:true,set,effect,preparePot(i,settings){potSettings[i]=settings;pots[i].group.visible=settings.visible;},rotate(angle){
    if(lost)return;
    const relative=camera.position.clone().sub(controls.target);
    relative.applyAxisAngle(new T.Vector3(0,1,0),angle);
    camera.position.copy(relative.add(controls.target));controls.update();
  },zoom(factor){
    if(lost)return;
    const relative=camera.position.clone().sub(controls.target);
    relative.setLength(T.MathUtils.clamp(relative.length()*factor,controls.minDistance,controls.maxDistance));
    camera.position.copy(relative.add(controls.target));controls.update();
  },reset(){if(!lost)controls.reset();}};
  renderer.domElement.addEventListener('webglcontextlost',event=>{
    event.preventDefault();lost=true;observer.disconnect();renderer.setAnimationLoop(null);
    const flat=fallback(host,mode);flat.set(state);
    potSettings.forEach((settings,index)=>flat.preparePot(index,settings));
    Object.assign(controller,flat);
    host.dispatchEvent(new Event('flat-mode'));
  });
  let previousFrame=-Infinity;
  renderer.setAnimationLoop(time=>{
    if(!onscreen||document.hidden||lost)return;
    if(reduce&&!dirty&&!effectState)return;
    if(time-previousFrame<29)return;
    previousFrame=time;
    const t=time/1000;
    const elapsed=effectState?(performance.now()-effectState.started)/1000:0;
    const active=effectState&&elapsed<1.5;
    const watering=active&&effectState.name==='water';
    const x=effectState?.index?1.56:-1.56;
    can.position.set(watering?x-.74:-3.04,watering?2.25:.32,.19);
    can.rotation.z=watering?-.38*Math.sin(Math.PI*elapsed/1.5):0;
    drops.forEach((drop,i)=>{
      drop.visible=Boolean(watering);
      if(watering){
        const p=(elapsed*1.75+i*.124)%1;
        drop.position.set(x-.15+p*.17+Math.sin(i*39)*.11,2.51-p*1.33,.2+Math.cos(i*22)*.12);
      }
    });
    sunlight.intensity=active&&effectState.name==='light'?2.7+2.1*Math.sin(Math.PI*elapsed/1.5):2.7;
    pots.forEach((pot,i)=>{
      const planted=active&&effectState.name==='seed'&&effectState.index===i;
      pot.update({...state,...progress[i],...potSettings[i]});
      pot.seed.position.y=planted?1.21+Math.max(0,.85*(1-elapsed/.65)):1.21;
      pot.growth.rotation.z=reduce?0:Math.sin(t*1.55+i)*.037;
    });
    dirty=false;
    if(effectState&&!active)effectState=null;
    controls.update();renderer.render(scene,camera);
  });
  return controller;
}

export function initToolModel(host){
  let current=0, icon='🪴', display;
  const select=(i,symbol)=>{
    current=i;icon=symbol;
    if(display)display(i);
    else host.textContent=symbol;
  };
  const start=new IntersectionObserver(([entry],observer)=>{
    if(!entry.isIntersecting)return;
    observer.disconnect();
    let renderer;
    try{renderer=makeRenderer();}catch{return;}
    if(!renderer)return;
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(36,1,.1,25);
    camera.position.set(2.6,2.15,3.35);camera.lookAt(0,.46,0);
    scene.add(new T.HemisphereLight('#fff3c9','#b8cfa7',2.1));
    const light=new T.DirectionalLight('#fff0bb',2.1);light.position.set(1,3,4);scene.add(light);
    const pedestal=new T.Group();scene.add(pedestal);
    const figure=(geometry,color)=>new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.63}));
    const pots=new T.Group();
    for(const x of [-.6,.6]){
      const pot=makePot(0);pot.group.scale.setScalar(.51);pot.group.position.x=x;
      pot.update({soilReady:false,seedReady:false});pots.add(pot.group);
    }
    const dirt=new T.Group(), seeds=new T.Group();
    for(let i=0;i<23;i++){
      const part=figure(new T.IcosahedronGeometry(.17,0),['#795732','#604028','#8d6545'][i%3]);
      const radius=.62*Math.sqrt(i/23),angle=i*2.4;
      part.position.set(radius*Math.sin(angle),.22*(1-radius),radius*Math.cos(angle));dirt.add(part);
      if(i<8){
        const seed=figure(new T.SphereGeometry(.11,16,12),i%2?'#ae7639':'#c99954');
        seed.scale.set(1.3,.57,.79);seed.position.set(.38*Math.sin(angle),.1,.38*Math.cos(angle));seed.rotation.y=angle;seeds.add(seed);
      }
    }
    const water=makeCan();water.position.y=.35;
    const peel=new T.Group();
    for(let i=0;i<3;i++){
      const segment=figure(new T.TorusGeometry(.30,.065,9,18,2.6),'#e9bb37');
      segment.rotation.set(.4,1.4*i,-.82);segment.position.set(.16*i-.16,.28,0);peel.add(segment);
    }
    const shells=new T.Group();
    for(let i=0;i<3;i++){
      const shell=figure(new T.SphereGeometry(.29,24,15,0,Math.PI*2,0,Math.PI*.53),'#f4dcb3');
      shell.material.side=T.DoubleSide;shell.scale.y=1.4;shell.rotation.z=Math.PI-i*.36;shell.position.set(i*.3-.3,.3,Math.sin(i)*.24);shells.add(shell);
    }
    const ruler=new T.Group(), rulerBody=figure(new T.BoxGeometry(1.25,.24,.07),'#e9bf6c');
    rulerBody.position.y=.45;ruler.add(rulerBody);
    for(let i=0;i<11;i++){
      const tick=figure(new T.BoxGeometry(.02,i%2?.07:.14,.01),'#614735');
      tick.position.set(i*.106-.53,.53,.038);ruler.add(tick);
    }
    ruler.rotation.z=.45;
    const sun=new T.Group(), sunCore=figure(new T.SphereGeometry(.31,24,20),'#f2b936');
    sunCore.position.y=.44;sun.add(sunCore);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4, ray=figure(new T.ConeGeometry(.075,.26,16),'#eaa831');
      ray.position.set(Math.sin(a)*.51,.44+Math.cos(a)*.51,0);ray.rotation.z=-a;sun.add(ray);
    }
    const models=[pots,dirt,seeds,water,peel,shells,ruler,sun];
    let dirty=true;
    display=(i)=>{pedestal.clear();pedestal.add(models[i]);dirty=true;};
    renderer.setSize(108,86);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    camera.aspect=108/86;camera.updateProjectionMatrix();
    host.replaceChildren(renderer.domElement);display(current);
    let visible=false;
    const watch=new IntersectionObserver(([item])=>visible=item.isIntersecting);
    watch.observe(host);
    let last=-Infinity;
    renderer.setAnimationLoop(time=>{
      if(visible&&!document.hidden&&(!reduce||dirty)&&time-last>=32){
        last=time;
        pedestal.rotation.y=reduce?.22:time*.00064;
        renderer.render(scene,camera);
        dirty=false;
      }
    });
    renderer.domElement.addEventListener('webglcontextlost',()=>{
      renderer.setAnimationLoop(null);watch.disconnect();display=undefined;host.textContent=icon;
    });
  },{rootMargin:'150px'});
  start.observe(host);
  return select;
}
