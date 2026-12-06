import * as T from 'three';

const vector = (x,y,z) => new T.Vector3(x,y,z);
const tone = (color, options={}) => new T.MeshStandardMaterial({color, roughness:.82, ...options});
const seeded = (seed) => () => {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
function grain(colors, soil=false) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const c=canvas.getContext('2d'), rand=seeded(212);
  c.fillStyle=colors[0];c.fillRect(0,0,256,256);
  for(let i=0;i<(soil?6300:8200);i++){
    c.fillStyle=colors[1+Math.floor(rand()*(colors.length-1))];
    c.globalAlpha=.15+rand()*.48;
    const size=soil?1+rand()*5:1+rand()*2;
    c.fillRect(rand()*256,rand()*256,size,soil?size*.7:1+rand()*2);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
const clay=tone('#fff6e2',{map:grain(['#b7542c','#d87b4b','#793d2b','#ee9560'])});
const earth=tone('#ffffff',{map:grain(['#39261a','#5d3c22','#8d643c','#1c1510','#a78556'],true)});
const root=tone('#efe0ac');
const stalk=tone('#638632');
const vein=tone('#b7d56b');
const yellow=tone('#efbc43');
const shell=tone('#f9e9cd');
const pebble=new T.IcosahedronGeometry(1,0);
const sphere=new T.SphereGeometry(1,16,12);
const rimProfile=[[0,.02],[.78,.02],[.86,.08],[1.04,1.06],[1.15,1.07],[1.17,1.30],[1.09,1.35],[.98,1.31],[.94,1.08],[.71,.16],[0,.16]];
const dirtProfile=[[0,.12],[.72,.12],[.95,1.13],[.89,1.18],[.55,1.20],[0,1.18]];
function lathe(profile, mat, sliced=false) {
  const angle=sliced?.92:0;
  return mesh(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64,angle,Math.PI*2-angle*2),mat);
}
function mesh(geometry, material) {
  const m=new T.Mesh(geometry,material);
  m.castShadow=true;m.receiveShadow=true;
  return m;
}
function tube(points, radius, mat) {
  return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vector(...p))),16,radius,6,false),mat);
}
function leafShape(){
  const positions=[],uv=[],indices=[];
  for(let i=0;i<=18;i++){
    const t=i/18, width=.31*Math.pow(Math.sin(Math.PI*t),.83)*(.76+.27*t);
    for(let j=0;j<=8;j++){
      const v=j/4-1;
      positions.push(t,.32*t+.09*Math.sin(Math.PI*t)-.17*t*t-.15*v*v*Math.sin(Math.PI*t),v*width);
      uv.push(t,j/8);
      if(i&&j){const a=i*9+j;indices.push(a,a-1,a-10,a,a-10,a-9);}
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
const leafGeometry=leafShape();
function leafMaterial(base,highlight) {
  const cvs=document.createElement('canvas');cvs.width=256;cvs.height=128;
  const ctx=cvs.getContext('2d'), grad=ctx.createLinearGradient(0,0,256,128);
  grad.addColorStop(0,base);grad.addColorStop(.65,highlight);grad.addColorStop(1,base);
  ctx.fillStyle=grad;ctx.fillRect(0,0,256,128);
  ctx.strokeStyle='#d9ec8d7b';ctx.lineWidth=2;
  for(let i=25;i<205;i+=24){
    ctx.beginPath();ctx.moveTo(i,64);ctx.quadraticCurveTo(i+24,50,i+43,4);ctx.moveTo(i,64);ctx.quadraticCurveTo(i+24,80,i+43,124);ctx.stroke();
  }
  const map=new T.CanvasTexture(cvs);map.colorSpace=T.SRGBColorSpace;
  return tone('#ffffff',{side:T.DoubleSide,map,roughness:.57});
}
const leaves=[leafMaterial('#466c21','#8cbb3c'),leafMaterial('#2e6428','#78ac32'),leafMaterial('#366622','#91b73c')];
function createLeaf(index) {
  const group=new T.Group();
  group.add(mesh(leafGeometry,leaves[index%3]),tube([[0,0,0],[.32,.16,0],[.65,.19,0],[.99,.152,0]],.009,vein));
  return group;
}
function scraps(){
  const group=new T.Group();
  for(let i=0;i<3;i++){
    const peel=tube([[0,0,0],[.12,-.03,.07],[.24,.03,.14],[.34,.16,.16]],.045,yellow);
    peel.rotation.y=i*2.12;group.add(peel);
  }
  for(let i=0;i<4;i++){
    const fragment=mesh(pebble,shell);fragment.scale.set(.07,.035,.09);
    fragment.position.set(.32+i*.075,.014+Math.sin(i)*.03,Math.cos(i*2)*.12);fragment.rotation.set(i, i, i);group.add(fragment);
  }
  return group;
}
export function makePot(index){
  const rand=seeded(43+index);
  const group=new T.Group();
  const saucer=lathe([[0,0],[.8,0],[.96,.08],[.98,.16],[.92,.18],[.78,.1],[0,.1]],clay);
  const exterior=lathe(rimProfile,clay), interior=lathe(rimProfile,clay,true);
  const soil=lathe(dirtProfile,earth), soilCut=lathe(dirtProfile,earth,true);
  const cutPanel=new T.Group();
  const crossSection=new T.Shape();
  crossSection.moveTo(-.58,.17);crossSection.lineTo(.58,.17);crossSection.lineTo(.72,1.08);
  crossSection.quadraticCurveTo(.04,1.27,-.72,1.08);crossSection.closePath();
  const cutGeometry=new T.ShapeGeometry(crossSection);
  const uv=cutGeometry.attributes.uv;
  for(let vertex=0;vertex<uv.count;vertex++)uv.setXY(vertex,(uv.getX(vertex)+.73)/1.46,uv.getY(vertex)/1.2);
  const face=mesh(cutGeometry,earth);
  face.position.z=.27;face.castShadow=false;
  cutPanel.add(face);
  for(const side of [-1,1]){
    const shape=new T.Shape();
    shape.moveTo(0,.14);shape.lineTo(.70,.14);shape.lineTo(.92,1.15);shape.lineTo(0,1.18);shape.closePath();
    const panel=mesh(new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:'#60422b',map:earth.map,side:T.DoubleSide}));
    panel.rotation.y=side>0?-.84:Math.PI+.84;
    cutPanel.add(panel);
  }
  const flecks=new T.Group();
  const fleckMaterials=['#604128','#8d6946','#3b291b','#a58452'].map(color=>tone(color));
  const grainInstances=fleckMaterials.map(material=>new T.InstancedMesh(pebble,material,32));
  const positioner=new T.Object3D();
  for(let i=0;i<128;i++){
    const a=rand()*Math.PI*2,r=Math.sqrt(rand())*.89;
    const scale=.018+rand()*.033;
    positioner.position.set(Math.sin(a)*r,1.19+rand()*.026,Math.cos(a)*r);
    positioner.scale.set(scale,scale*.55,scale);
    positioner.rotation.y=a;
    positioner.updateMatrix();
    grainInstances[i%4].setMatrixAt(Math.floor(i/4),positioner.matrix);
  }
  grainInstances.forEach(grain=>{grain.receiveShadow=true;flecks.add(grain);});
  const roots=new T.Group();
  roots.position.set(0,1.17,.29);
  function rootPath(start,end,depth,radius){
    const mid=[(start[0]+end[0])/2+(rand()-.5)*.17,(start[1]+end[1])/2,(start[2]+end[2])/2+(rand()-.4)*.12];
    roots.add(tube([start,mid,end],radius,root));
    if(depth){
      rootPath(mid,[end[0]+(rand()-.5)*.26,end[1]-.09,end[2]+.075],depth-1,radius*.57);
      rootPath(mid,[(mid[0]+end[0])*.5+(rand()-.5)*.38,end[1]+.035,end[2]-.08],depth-1,radius*.47);
    }
  }
  for(let i=0;i<8;i++)rootPath([0,0,0],[(i-3.5)*.14,-.67-rand()*.26,.26+rand()*.25],2,.011);
  const growth=new T.Group();growth.position.y=1.19;
  const stem=tube([[0,0,0],[.058,.65,-.018],[-.05,1.42,.02],[.09,2.45,0]],.036,stalk);
  growth.add(stem);
  const foliage=Array.from({length:11},(_,i)=>{
    const leaf=createLeaf(i);
    const y=.55+i*.173;
    leaf.position.set(Math.sin(y*3)*.04,y,0);
    leaf.rotation.set((i%2?1:-1)*(.28+i%3*.14),i*2.37+.6,.1+i%3*.13);
    growth.add(leaf);return leaf;
  });
  const seed=mesh(sphere,tone('#b68142'));seed.scale.set(.105,.055,.08);seed.position.set(.04,1.21,0);
  const food=scraps();food.position.set(index?.29:-.24,1.20,.29);
  const buried=scraps();buried.position.set(-.26,.69,.61);buried.scale.setScalar(.74);
  const ruler=new T.Group();ruler.position.set(index?1.34:-1.32,1.17,.28);
  const stick=mesh(new T.BoxGeometry(.21,2.94,.07),tone('#ecc17c'));stick.position.y=1.44;ruler.add(stick);
  const marking=document.createElement('canvas');marking.width=128;marking.height=1024;
  const mark=marking.getContext('2d');mark.font='bold 30px sans-serif';mark.fillStyle='#4f3015';mark.textAlign='right';
  for(let i=0;i<=15;i++){
    const y=994-i*63;
    mark.fillRect(3,y,i%2===0?56:26,4);
    if(i%2===0)mark.fillText(i,118,y+8);
  }
  const markTex=new T.CanvasTexture(marking);markTex.colorSpace=T.SRGBColorSpace;
  const ticks=mesh(new T.PlaneGeometry(.205,2.91),new T.MeshBasicMaterial({map:markTex,transparent:true}));
  ticks.position.set(0,1.44,.039);ruler.add(ticks);
  group.add(saucer,exterior,interior,soil,soilCut,cutPanel,flecks,roots,growth,seed,food,buried,ruler);
  function update({height=0,count=0,week=0,cut=false,measure=false,soilReady=true,seedReady=true,foodReady=true}){
    exterior.visible=!cut;interior.visible=cut;
    soil.visible=soilReady&&!cut;soilCut.visible=soilReady&&cut;cutPanel.visible=soilReady&&cut;
    flecks.visible=soilReady&&!cut;
    roots.visible=cut&&seedReady&&week>0;roots.scale.setScalar(.13+.12*week);
    seed.visible=seedReady&&week<1;
    food.visible=Boolean(index&&foodReady&&!cut&&week<3);
    buried.visible=Boolean(index&&foodReady&&cut&&week<7);
    food.scale.setScalar(Math.max(.15,1-week*.25));
    buried.scale.setScalar(Math.max(.14,.74-week*.105));
    growth.visible=height>0&&seedReady;
    growth.scale.set(.70+height*.031,height*.179/2.45,.72+height*.030);
    foliage.forEach((leaf,i)=>{
      const amount=Math.max(0,Math.min(1,count-i));
      leaf.visible=amount>.005;
      const highest=i===Math.max(0,Math.ceil(count)-1);
      leaf.position.y=.29+(i+1)*2.10/Math.max(1,count);
      leaf.rotation.z=highest?.43:.10+i%3*.13;
      leaf.scale.setScalar((.48+(i%4)*.09+week*.043)*Math.max(.025,amount));
    });
    ruler.visible=measure;
  }
  return {group,update,seed,food,growth};
}
export function makeCan(){
  const can=new T.Group(), green=tone('#5d894f',{metalness:.27,roughness:.42});
  const body=mesh(new T.CylinderGeometry(.31,.38,.52,32),green);
  can.add(body);
  const handle=mesh(new T.TorusGeometry(.27,.035,8,36),green);handle.position.set(-.36,.1,0);can.add(handle);
  can.add(tube([[.23,-.04,0],[.47,.08,0],[.65,.31,0]],.05,green));
  const nozzle=mesh(new T.CylinderGeometry(.11,.08,.1,24),green);nozzle.rotation.z=-1;nozzle.position.set(.68,.32,0);can.add(nozzle);
  return can;
}
export function makeFlower(color){
  const group=new T.Group(), petal=tone(color);
  const stem=tube([[0,0,0],[.03,.26,.01],[0,.55,0]],.025,stalk);group.add(stem);
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3, part=mesh(sphere,petal);
    part.position.set(.15*Math.cos(a),.55+.15*Math.sin(a),0);part.scale.set(.115,.075,.055);part.rotation.z=a;group.add(part);
  }
  const disk=mesh(sphere,yellow);disk.scale.setScalar(.096);disk.position.set(0,.55,.045);group.add(disk);return group;
}
export function makeDrops(){
  const water=tone('#8addff',{metalness:.15,roughness:.22});
  return Array.from({length:24},()=>{const drop=mesh(sphere,water);drop.scale.set(.034,.075,.033);return drop;});
}
