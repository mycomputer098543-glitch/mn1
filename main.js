import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import RAPIER from '@dimforge/rapier3d-compat';
import './style.css';

gsap.registerPlugin(ScrollTrigger);
const canvas = document.querySelector('#scene');
document.body.appendChild(canvas); // keep the WebGL layer available while the story scrolls
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, alpha:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8));
renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, .1, 100);
camera.position.set(0, .1, 8.8);
const root = new THREE.Group(); scene.add(root);
const hemi = new THREE.HemisphereLight(0xffe6c2, 0x51200b, 2.1); scene.add(hemi);
const key = new THREE.DirectionalLight(0xfff0d7, 4.8); key.position.set(-4,6,6); key.castShadow=true; key.shadow.mapSize.set(1024,1024); scene.add(key);
const fill = new THREE.PointLight(0xff9b37, 80, 18); fill.position.set(4,1,4); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffc45a, 3.5); rim.position.set(2,3,-5); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(2.7,64), new THREE.ShadowMaterial({opacity:.23})); floor.rotation.x=-Math.PI/2; floor.position.y=-1.65; floor.receiveShadow=true; scene.add(floor);

// Procedural micro-pore maps: no external texture dependency.
function makePeelMaps(){
  const size=512, c=document.createElement('canvas'); c.width=c.height=size; const ctx=c.getContext('2d');
  ctx.fillStyle='#e66a16';ctx.fillRect(0,0,size,size);
  for(let i=0;i<18000;i++){const x=Math.random()*size,y=Math.random()*size,r=Math.random()*1.65+.25;ctx.fillStyle=Math.random()>.5?'rgba(255,190,75,.32)':'rgba(105,37,5,.17)';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();}
  const color=new THREE.CanvasTexture(c); color.colorSpace=THREE.SRGBColorSpace; color.wrapS=color.wrapT=THREE.RepeatWrapping; color.repeat.set(2,1.4);
  const n=document.createElement('canvas');n.width=n.height=size;const nx=n.getContext('2d');nx.fillStyle='rgb(128,128,255)';nx.fillRect(0,0,size,size);
  for(let i=0;i<22000;i++){const x=Math.random()*size,y=Math.random()*size,r=Math.random()*2+.3,v=Math.floor(90+Math.random()*90);nx.fillStyle=`rgb(${v},${v},255)`;nx.beginPath();nx.arc(x,y,r,0,Math.PI*2);nx.fill();}
  const normal=new THREE.CanvasTexture(n);normal.wrapS=normal.wrapT=THREE.RepeatWrapping;normal.repeat.copy(color.repeat);return {color,normal};
}
const maps=makePeelMaps();
const peelMat=new THREE.MeshPhysicalMaterial({color:0xff751b,map:maps.color,normalMap:maps.normal,normalScale:new THREE.Vector2(.32,.32),roughness:.46,clearcoat:.28,clearcoatRoughness:.42});
const pithMat=new THREE.MeshStandardMaterial({color:0xf4e7c7,roughness:.95});
const fleshMat=new THREE.MeshPhysicalMaterial({color:0xffa52f,roughness:.3,transmission:.08,thickness:.22,ior:1.36,clearcoat:.18});
const leafMat=new THREE.MeshStandardMaterial({color:0x315d2c,roughness:.78,side:THREE.DoubleSide});

function mandarinGeometry(radius=1.34, detail=100){
  const geo=new THREE.SphereGeometry(radius,detail,Math.floor(detail*.72));
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);const v=new THREE.Vector3(x,y,z);const lat=Math.asin(THREE.MathUtils.clamp(y/radius,-1,1));
    const lobes=Math.cos(Math.atan2(z,x)*10+0.3)*.025;
    const pole=Math.pow(Math.abs(Math.sin(lat)),8)*-.12;
    const wav=(Math.sin(x*31+z*27)*Math.cos(y*37))*0.008;
    const r=radius+lobes+pole+wav;
    v.normalize().multiplyScalar(r);pos.setXYZ(i,v.x,v.y,v.z);
  }
  geo.computeVertexNormals();return geo;
}
const fruit=new THREE.Group();root.add(fruit);
const body=new THREE.Mesh(mandarinGeometry(),peelMat);body.castShadow=true;body.receiveShadow=true;fruit.add(body);
// Small indented stem scar and top calyx.
const scar=new THREE.Mesh(new THREE.CircleGeometry(.13,32),new THREE.MeshStandardMaterial({color:0x9d4810,roughness:1}));scar.rotation.x=-Math.PI/2;scar.position.y=1.31;fruit.add(scar);
const stem=new THREE.Mesh(new THREE.CylinderGeometry(.045,.065,.15,12),new THREE.MeshStandardMaterial({color:0x65411d,roughness:.9}));stem.position.y=1.38;fruit.add(stem);
for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const petal=new THREE.Mesh(new THREE.SphereGeometry(.11,12,8),new THREE.MeshStandardMaterial({color:0x54702b,roughness:1}));petal.scale.set(1.2,.25,.55);petal.position.set(Math.cos(a)*.12,1.31,Math.sin(a)*.12);petal.rotation.y=-a;fruit.add(petal);}
// A curved leaf, built as a procedural grid with a central raised vein.
function createLeaf(){const verts=[],uv=[],idx=[];const rows=24,cols=12;for(let i=0;i<=rows;i++){const t=i/rows;for(let j=0;j<=cols;j++){const s=j/cols*2-1;const width=Math.sin(Math.PI*t)*.34;verts.push((t-.5)*1.25,s*width,Math.sin(t*Math.PI)*.11*(1-s*s)+Math.abs(s)*.025);uv.push(t,j/cols);if(i<rows&&j<cols){const a=i*(cols+1)+j,b=a+cols+1;idx.push(a,b,a+1,b,b+1,a+1);}}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,leafMat);m.position.set(.55,1.23,-.1);m.rotation.set(.2,.3,-.5);m.castShadow=true;return m;}
const leaf=createLeaf();fruit.add(leaf);

// Exploded fruit: a pith shell and eight translucent edible wedges, arranged radially.
const anatomy=new THREE.Group();scene.add(anatomy);anatomy.visible=false;anatomy.position.set(0,-.05,0);
const pith=new THREE.Mesh(new THREE.SphereGeometry(1.02,48,32),new THREE.MeshStandardMaterial({color:0xf1dfb8,roughness:.9,side:THREE.BackSide}));pith.scale.set(1,1.04,1);anatomy.add(pith);
const segments=[];
for(let i=0;i<10;i++){
  const a=i*Math.PI*2/10;const wedge=new THREE.Mesh(new THREE.SphereGeometry(.76,28,22, a+.045, Math.PI*2/10-.09, .12, Math.PI-.24),fleshMat.clone());
  wedge.scale.set(.72,1.12,.78);wedge.position.set(Math.cos(a)*.18,0,Math.sin(a)*.18);wedge.rotation.y=-a;wedge.castShadow=true;anatomy.add(wedge);segments.push({mesh:wedge,base:wedge.position.clone(),angle:a});
}
const outerShell=new THREE.Mesh(mandarinGeometry(1.35,80),peelMat);outerShell.material=peelMat.clone();outerShell.material.side=THREE.DoubleSide;outerShell.scale.set(1,1.02,1);anatomy.add(outerShell);
const exploded={value:0};
function setExplode(v){exploded.value=v;fruit.visible=v<.98;anatomy.visible=v>.01;outerShell.position.y=v*.35;outerShell.scale.setScalar(1+v*.13);pith.scale.set(1+v*.1,1.04+v*.1,1+v*.1);segments.forEach((s)=>{const d=v*.88;s.mesh.position.set(s.base.x+Math.cos(s.angle)*d,s.base.y+(Math.sin(s.angle*3)*.08*v),s.base.z+Math.sin(s.angle)*d);});}

// Decorative floating peel flecks.
const flecks=new THREE.Group();scene.add(flecks);for(let i=0;i<26;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.018+Math.random()*.025,8,6),new THREE.MeshBasicMaterial({color:i%3?0xffd37a:0xfff0c8}));m.position.set((Math.random()-.5)*5,(Math.random()-.5)*4,(Math.random()-.5)*2);flecks.add(m);}

// GSAP scroll choreography drives the same real 3D scene.
const scrollState={rotate:0,explode:0,scale:1,camX:0};
gsap.to(scrollState,{rotate:Math.PI*2.1,scale:.84,camX:-.25,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:1}});
gsap.to(scrollState,{explode:1,ease:'none',scrollTrigger:{trigger:'.anatomy',start:'top 70%',end:'bottom 65%',scrub:1.1}});
gsap.to(canvas,{autoAlpha:0,ease:'none',scrollTrigger:{trigger:'.intro',start:'top 85%',end:'top 35%',scrub:true}});
gsap.fromTo(canvas,{autoAlpha:0},{autoAlpha:1,ease:'none',scrollTrigger:{trigger:'.anatomy',start:'top 85%',end:'top 35%',scrub:true}});
gsap.to(canvas,{autoAlpha:0,ease:'none',scrollTrigger:{trigger:'.peel',start:'top 85%',end:'top 35%',scrub:true}});
gsap.to('.scroll-progress span',{width:'100%',ease:'none',scrollTrigger:{trigger:'body',start:'top top',end:'bottom bottom',scrub:.2}});
gsap.from('.intro h2',{y:70,opacity:0,duration:1,ease:'power3.out',scrollTrigger:{trigger:'.intro',start:'top 70%'}});
gsap.from('.fact-grid article',{y:45,opacity:0,stagger:.12,duration:.8,ease:'power2.out',scrollTrigger:{trigger:'.fact-grid',start:'top 78%'}});

let physicsWorld=null, physicsBodies=[], physicsMeshes=[];
async function initPhysics(){await RAPIER.init();physicsWorld=new RAPIER.World({x:0,y:-9.81,z:0});physicsWorld.timestep=1/60;const ground=physicsWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(0,-1.6,0));physicsWorld.createCollider(RAPIER.ColliderDesc.cuboid(8,.1,8),ground);}
initPhysics().catch(()=>{});
function tossFruit(){if(!physicsWorld)return;const mesh=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),new THREE.MeshStandardMaterial({color:0xff8b1e,roughness:.55}));scene.add(mesh);const x=(Math.random()-.5)*1.5;const body=physicsWorld.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,2.2,0).setLinvel((Math.random()-.5)*1.6,1.8,(Math.random()-.5)*1.2).setAngvel({x:2,y:3,z:1}).setAngularDamping(.45));physicsWorld.createCollider(RAPIER.ColliderDesc.ball(.22).setRestitution(.52).setFriction(.72),body);physicsBodies.push(body);physicsMeshes.push(mesh);if(physicsBodies.length>24){physicsWorld.removeRigidBody(physicsBodies.shift());scene.remove(physicsMeshes.shift());}}
document.querySelector('#dropBtn').addEventListener('click',tossFruit);

function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);}
const ro=new ResizeObserver(resize);ro.observe(canvas);resize();
const clock=new THREE.Clock();
function animate(){requestAnimationFrame(animate);const t=clock.getElapsedTime();fruit.rotation.y=.2+scrollState.rotate+t*.12;fruit.rotation.z=Math.sin(t*.45)*.045;fruit.scale.setScalar(scrollState.scale);fruit.position.x=scrollState.camX;setExplode(scrollState.explode);anatomy.rotation.y=t*.05;flecks.rotation.y=t*.025;flecks.children.forEach((m,i)=>{m.position.y+=Math.sin(t+i)*.0008;m.rotation.x=t*.15;});if(physicsWorld){physicsWorld.step();physicsBodies.forEach((b,i)=>{const p=b.translation(),q=b.rotation();physicsMeshes[i].position.set(p.x,p.y,p.z);physicsMeshes[i].quaternion.set(q.x,q.y,q.z,q.w);});}renderer.render(scene,camera);}
animate();
window.addEventListener('load',()=>ScrollTrigger.refresh());
