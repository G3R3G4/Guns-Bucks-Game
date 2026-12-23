import './style.css';
import * as THREE from 'three';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#9bb1b8'); scene.fog = new THREE.FogExp2('#a9b9b9', .015);
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, .1, 180); camera.position.set(0, 5.2, 23); camera.lookAt(0, 1, 8);
const renderer = new THREE.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); renderer.setSize(innerWidth, innerHeight); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.12;
scene.add(new THREE.HemisphereLight(0xd9efff,0x3d4440,2));
const sun=new THREE.DirectionalLight(0xffe2bd,3.1); sun.position.set(-15,28,12); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-40;sun.shadow.camera.right=40;sun.shadow.camera.top=40;sun.shadow.camera.bottom=-40; scene.add(sun);
const mat=(c:string,r=.85,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const floorMat=mat('#77786d'), wallMat=mat('#59635e'), sandMat=mat('#817c6c'), darkMat=mat('#293335'), crateMat=mat('#686452'), blueMat=mat('#248dc2'), redMat=mat('#d65642'), skinMat=mat('#b08b6c');
const floor=new THREE.Mesh(new THREE.PlaneGeometry(100,100),floorMat);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
function box(x:number,y:number,z:number,sx:number,sy:number,sz:number,material:THREE.Material,receive=true){const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=receive;scene.add(o);return o;}
// Outpost perimeter and layered cover lanes.
box(0,2,-22,48,4,1,wallMat);box(0,2,22,48,4,1,wallMat);box(-24,2,0,1,4,44,wallMat);box(24,2,0,1,4,44,wallMat);
for(let i=0;i<7;i++){const x=-20+i*6.5;box(x,5,-22,.16,6,.2,mat('#a69c80'));box(x,5,22,.16,6,.2,mat('#a69c80'));}
// central depot blocks, side routes and waist-height cover
box(0,.65,-7,9,1.3,3,sandMat);box(0,.65,7,9,1.3,3,sandMat);
box(-10,1,0,2.2,2,6,crateMat);box(10,1,0,2.2,2,6,crateMat);
box(-17,.8,-8,5,1.6,2,darkMat);box(-17,.8,8,5,1.6,2,darkMat);box(17,.8,-8,5,1.6,2,darkMat);box(17,.8,8,5,1.6,2,darkMat);
for(const [x,z] of [[-5,-15],[5,-15],[-5,15],[5,15]] as number[][]){box(x,.6,z,3.2,1.2,2.4,crateMat);box(x,.22,z,3.4,.18,2.6,mat('#b3945b'));}
// container props
for(const z of [-17,17]){box(0,1.4,z,7,2.8,3,mat('#52645f'));for(let x=-2.5;x<=2.6;x+=1){box(x,1.4,z+Math.sign(z)*1.53,.08,2.65,.04,mat('#718077'));}}
// lamps, warning stripes and scenery silhouettes
for(const x of [-21,21]){box(x,3,0,.22,6,.22,darkMat);const lamp=new THREE.Mesh(new THREE.BoxGeometry(.6,.2,.35),mat('#eab767'));lamp.position.set(x,5.8,0);scene.add(lamp);}
const stripe=mat('#c28c43');for(let i=0;i<8;i++)box(-3+i*.85,.012,0,.32,.02,.5,stripe,false);

interface Actor {group:THREE.Group; team:'blue'|'red'; hp:number; alive:boolean; respawn:number; think:number; speed:number;}
const cover=[
 {x:0,z:-7,hx:4.5,hz:1.5},{x:0,z:7,hx:4.5,hz:1.5},
 {x:-10,z:0,hx:1.1,hz:3},{x:10,z:0,hx:1.1,hz:3},
 {x:-17,z:-8,hx:2.5,hz:1},{x:-17,z:8,hx:2.5,hz:1},{x:17,z:-8,hx:2.5,hz:1},{x:17,z:8,hx:2.5,hz:1},
 {x:0,z:-17,hx:3.5,hz:1.5},{x:0,z:17,hx:3.5,hz:1.5},
 {x:-5,z:-15,hx:1.6,hz:1.2},{x:5,z:-15,hx:1.6,hz:1.2},{x:-5,z:15,hx:1.6,hz:1.2},{x:5,z:15,hx:1.6,hz:1.2},
];
function moveActor(a:Actor,dx:number,dz:number){const p=a.group.position,r=.62;const blocked=(x:number,z:number)=>cover.some(b=>x+r>b.x-b.hx&&x-r<b.x+b.hx&&z+r>b.z-b.hz&&z-r<b.z+b.hz);const nextX=p.x+dx;if(!blocked(nextX,p.z))p.x=nextX;const nextZ=p.z+dz;if(!blocked(p.x,nextZ))p.z=nextZ;}
function makeActor(team:'blue'|'red', x:number,z:number, isPlayer=false):Actor{
 const g=new THREE.Group();g.position.set(x,0,z);const color=team==='blue'?blueMat:redMat;
 const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.48,.7,4,8),mat('#38433f'));torso.position.y=1.18;torso.castShadow=true;g.add(torso);
 const vest=new THREE.Mesh(new THREE.BoxGeometry(.82,.57,.48),color);vest.position.set(0,1.28,0);vest.castShadow=true;g.add(vest);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),skinMat);head.position.y=1.86;head.castShadow=true;g.add(head);
 const helmet=new THREE.Mesh(new THREE.SphereGeometry(.3,12,8,0,Math.PI*2,0,Math.PI/2),mat('#303934'));helmet.position.y=1.96;g.add(helmet);
 const legs=mat('#292e2d');for(const dx of [-.22,.22]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.25,.62,.3),legs);leg.position.set(dx,.42,0);g.add(leg);}
 const gun=new THREE.Mesh(new THREE.BoxGeometry(.14,.16,.88),mat('#1d2424',.4,.55));gun.position.set(.38,1.32,-.45);g.add(gun);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.58,.68,24),new THREE.MeshBasicMaterial({color:team==='blue'?'#5bc6ff':'#ff745e',side:THREE.DoubleSide,transparent:true,opacity:.8}));ring.rotation.x=-Math.PI/2;ring.position.y=.035;g.add(ring);
 scene.add(g);return {group:g,team,hp:100,alive:true,respawn:0,think:Math.random()*2,speed:isPlayer?5.6:2.5};
}
const player=makeActor('blue',0,15,true);const allies=[makeActor('blue',-7,16),makeActor('blue',7,16),makeActor('blue',-13,12)];const enemies=[makeActor('red',-5,-16),makeActor('red',5,-16),makeActor('red',-14,-12),makeActor('red',14,-12)];const bots=[...allies,...enemies];
const raycaster=new THREE.Raycaster(); const clock=new THREE.Clock(); let active=false,locked=false,aiming=false,reloading=false,fireCooldown=0,ammo=30,reserve=90,health=100,blue=0,red=0,matchTime=300,stamina=100,yaw=0,pitch=.18;const keys=new Set<string>();
const $=<T extends HTMLElement>(s:string)=>document.querySelector<T>(s)!;
function toast(msg:string){const e=$('#toast');e.textContent=msg;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),1800)}
function spawn(a:Actor){const blueTeam=a.team==='blue';a.group.position.set((Math.random()-.5)*20,0,blueTeam?14+Math.random()*4:-14-Math.random()*4);a.hp=100;a.alive=true;a.group.visible=true;}
function kill(a:Actor,byPlayer:boolean){a.alive=false;a.group.visible=false;a.respawn=3.4;if(a.team==='red'){blue++;$('#blue-score').textContent=String(blue);$('#objective-count').textContent=`${blue} / 10`;if(byPlayer)toast('ЦЕЛЬ УСТРАНЕНА  +1');}else{red++;$('#red-score').textContent=String(red);}if(blue>=10||red>=10||matchTime<=0)finish();}
function finish(){active=false;document.exitPointerLock?.();$('#menu').classList.add('visible');$('#start').querySelector('span')!.textContent=blue>=red?'ПОБЕДА — ЕЩЁ РАУНД':'ПОВТОРИТЬ ОПЕРАЦИЮ';toast(blue>=red?'ОТРЯД ПОБЕДИЛ':'ОТРЯД УСТУПИЛ');}
function fire(){if(!active||!locked||reloading||fireCooldown>0)return;if(ammo===0){toast('НЕТ ПАТРОНОВ — R ДЛЯ ПЕРЕЗАРЯДКИ');return;}ammo--;fireCooldown=aiming?.16:.22;updateAmmo();const origin=player.group.position.clone().add(new THREE.Vector3(0,1.45,0));const dir=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw));const spread=aiming?.012:.045;dir.x+=(Math.random()-.5)*spread;dir.z+=(Math.random()-.5)*spread;raycaster.set(origin,dir.normalize());raycaster.far=48;const candidates=enemies.filter(e=>e.alive).flatMap(e=>e.group.children.filter(o=>o instanceof THREE.Mesh));const hits=raycaster.intersectObjects(candidates,false);if(hits.length){const target=enemies.find(e=>e.alive&&e.group.children.includes(hits[0].object));if(target){target.hp-=34;const mark=$('#hit-marker');mark.classList.add('show');setTimeout(()=>mark.classList.remove('show'),140);if(target.hp<=0)kill(target,true);}}}
function updateAmmo(){$('#ammo').textContent=String(ammo).padStart(2,'0');$('#reserve').textContent=String(reserve);$('#ammo-track').style.width=`${ammo/30*100}%`;}
function reload(){if(reloading||ammo===30||reserve<=0)return;reloading=true;toast('ПЕРЕЗАРЯДКА');setTimeout(()=>{const n=Math.min(30-ammo,reserve);ammo+=n;reserve-=n;updateAmmo();reloading=false;},1250);}
function begin(){if(active){canvas.requestPointerLock();return;}active=true;blue=0;red=0;matchTime=300;health=100;ammo=30;reserve=90;player.group.position.set(10,0,15);for(const a of bots)spawn(a);$('#blue-score').textContent='0';$('#red-score').textContent='0';$('#objective-count').textContent='0 / 10';$('#clock').textContent='05:00';updateAmmo();$('#menu').classList.remove('visible');canvas.requestPointerLock();}
$('#start').addEventListener('click',begin);$('#pause-badge').addEventListener('click',()=>canvas.requestPointerLock());document.addEventListener('pointerlockchange',()=>{locked=document.pointerLockElement===canvas;if(active&&!locked)$('#pause-badge').classList.add('visible');else $('#pause-badge').classList.remove('visible');});
document.addEventListener('mousemove',e=>{if(locked){yaw-=e.movementX*.0022;pitch=THREE.MathUtils.clamp(pitch-e.movementY*.0015,-.2,.52);}});document.addEventListener('keydown',e=>{keys.add(e.code);if(e.code==='KeyR')reload();if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();});document.addEventListener('keyup',e=>keys.delete(e.code));document.addEventListener('mousedown',e=>{if(e.button===0)fire();if(e.button===2)aiming=true;});document.addEventListener('mouseup',e=>{if(e.button===2)aiming=false;});document.addEventListener('contextmenu',e=>e.preventDefault());
function update(dt:number){fireCooldown=Math.max(0,fireCooldown-dt);if(!active)return;
 if(locked){const forward=new THREE.Vector3(Math.sin(yaw),0,-Math.cos(yaw)),right=new THREE.Vector3(Math.cos(yaw),0,Math.sin(yaw));let move=new THREE.Vector3();if(keys.has('KeyW'))move.add(forward);if(keys.has('KeyS'))move.sub(forward);if(keys.has('KeyD'))move.add(right);if(keys.has('KeyA'))move.sub(right);if(move.lengthSq()>0){move.normalize();const sprint=keys.has('ShiftLeft')&&stamina>0;const speed=player.speed*(sprint?1.55:1);moveActor(player,move.x*speed*dt,move.z*speed*dt);player.group.rotation.y=Math.atan2(move.x,-move.z);stamina=THREE.MathUtils.clamp(stamina+(sprint?-32:19)*dt,0,100);}else stamina=Math.min(100,stamina+18*dt);player.group.position.x=THREE.MathUtils.clamp(player.group.position.x,-21.5,21.5);player.group.position.z=THREE.MathUtils.clamp(player.group.position.z,-20,20);}
 matchTime-=dt;if(matchTime<=0||blue>=10||red>=10){finish();return;}const min=Math.floor(matchTime/60),sec=Math.floor(matchTime%60);$('#clock').textContent=`${min}:${String(sec).padStart(2,'0')}`;
 for(const a of bots){if(!a.alive){a.respawn-=dt;if(a.respawn<=0)spawn(a);continue;}a.think-=dt;if(a.think<=0){a.think=1+Math.random()*1.3;const foes=a.team==='red'?[player,...allies]:enemies;const alive=foes.filter(x=>x.alive);if(alive.length){const target=alive[Math.floor(Math.random()*alive.length)];const dx=target.group.position.x-a.group.position.x,dz=target.group.position.z-a.group.position.z,d=Math.hypot(dx,dz);if(d>7){moveActor(a,dx/d*1.8,dz/d*1.8);}a.group.rotation.y=Math.atan2(dx,-dz);if(d<21&&Math.random()<.47){if(target===player){health-=12;$('#health').textContent=String(Math.max(0,health));$('#health-track').style.width=`${Math.max(0,health)}%`;$('#app').classList.add('damage');setTimeout(()=>$('#app').classList.remove('damage'),160);if(health<=0){health=100;$('#health').textContent='100';$('#health-track').style.width='100%';kill(player,false);setTimeout(()=>spawn(player),3000);toast('ВЫ УСТРАНЕНЫ · ВОЗРОЖДЕНИЕ');}}else if(target.alive&&Math.random()<.16)kill(target,false);}}}}
 const target=new THREE.Vector3(player.group.position.x,1.3,player.group.position.z);const offset=new THREE.Vector3(aiming?1.05:2.8,aiming?2.0:3.25,aiming?5.2:7.8).applyAxisAngle(new THREE.Vector3(0,1,0),yaw);const desired=target.clone().add(offset);camera.position.lerp(desired,1-Math.exp(-dt*8));camera.lookAt(target.clone().add(new THREE.Vector3(Math.sin(yaw)*8, .5-pitch*5,-Math.cos(yaw)*8)));camera.fov=THREE.MathUtils.lerp(camera.fov,aiming?48:62,1-Math.exp(-dt*7));camera.updateProjectionMatrix();
 $('#stamina-track').style.width=`${stamina}%`;$('#compass-dir').textContent=['N','NE','E','SE','S','SW','W','NW'][Math.round(((yaw%(Math.PI*2)+Math.PI*2)%(Math.PI*2))/(Math.PI/4))%8];
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);update(dt);renderer.render(scene,camera);}animate();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;toast('ГРАФИКА ПЕРЕЗАПУСКАЕТСЯ');});




