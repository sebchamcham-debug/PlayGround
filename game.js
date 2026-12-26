const canvas=document.getElementById('c'),ctx=canvas.getContext('2d');
let W,H,DPR,started=false,mouse={x:0,y:0},yaw=-.35,pitch=-.08;let keys={},touchMove={x:0,y:0};
let battery=100,stage=0,hasGrab=false,gameOver=false,won=false;
const player={x:0,z:11}, objects=[]; 
function resize(){DPR=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px'}addEventListener('resize',resize);resize();
// simple 3D world projection
function project(x,y,z){let dx=x-player.x,dz=z-player.z;let cy=Math.cos(yaw),sy=Math.sin(yaw);let rx=dx*cy-dz*sy,rz=dx*sy+dz*cy;if(rz<.15)return null;let cp=Math.cos(pitch),sp=Math.sin(pitch);let ry=y*cp-rz*sp,rdepth=y*sp+rz*cp;let f=Math.min(W,H)*.78;return {x:W/2+rx*f/rdepth,y:H/2-ry*f/rdepth,s:f/rdepth,rdepth}}
function poly(points,fill,stroke){points=points.filter(Boolean);if(points.length<3)return;ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(let i=1;i<points.length;i++)ctx.lineTo(points[i].x,points[i].y);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
function box(x,y,z,w,h,d,c){let a=project(x-w/2,y-h/2,z-d/2),b=project(x+w/2,y-h/2,z-d/2),cc=project(x+w/2,y+h/2,z-d/2),dd=project(x-w/2,y+h/2,z-d/2);let e=project(x-w/2,y-h/2,z+d/2),f=project(x+w/2,y-h/2,z+d/2),g=project(x+w/2,y+h/2,z+d/2),hh=project(x-w/2,y+h/2,z+d/2);if(!a||!b||!cc||!dd||!e||!f||!g||!hh)return;poly([a,b,cc,dd],c,c+'aa');poly([e,f,g,hh],c,c+'aa');poly([a,b,f,e],shade(c,-18),c+'88');poly([b,cc,g,f],shade(c,-12),c+'88');poly([cc,dd,hh,g],shade(c,-5),c+'88')}
function shade(hex,n){let v=parseInt(hex.slice(1),16),r=(v>>16)+n,g=((v>>8)&255)+n,b=(v&255)+n;return'#'+[r,g,b].map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,'0')).join('')}
function wall(x,z,w,d,c){box(x,1.8,z,w,3.6,d,c)}
function drawCharacter(){// no direct copyrighted character: a flickering maintenance automaton
  let p=project(-2.5,1.2,-10);if(!p)return;let r=p.s*.35;ctx.save();ctx.translate(p.x,p.y);ctx.shadowBlur=20;ctx.shadowColor='#ff3948';ctx.fillStyle='#b9c0b7';ctx.beginPath();ctx.arc(0,-r*.8,r*.55,0,7);ctx.fill();ctx.fillStyle='#202526';ctx.fillRect(-r*.12,-r*.9,r*.24,r*.12);ctx.fillStyle='#d9dfd5';ctx.fillRect(-r*.42,-r*.1,r*.84,r*.9);ctx.fillStyle='#cc3d49';ctx.fillRect(-r*.28,r*.55,r*.56,r*.16);ctx.restore()}
function drawFloor(){// grid and tire marks
 ctx.fillStyle='#101716';ctx.fillRect(0,0,W,H);for(let z=-20;z<25;z+=2){for(let x=-13;x<13;x+=2){let p1=project(x,-1,z),p2=project(x+2,-1,z+2);if(p1&&p2){ctx.fillStyle=((x+z)/2%2)?'#111918':'#151e1d';ctx.fillRect(p1.x,p1.y,(p2.x-p1.x)*1.1,(p2.y-p1.y)*1.1)}}}}
function draw(){ctx.setTransform(DPR,0,0,DPR,0,0);drawFloor();
 // room shell
 wall(0,-18,26,.5,'#1a2422');wall(-13,-3,.5,30,'#202a28');wall(13,-3,.5,30,'#202a28');wall(0,12,26,.5,'#19211f');
 // ceiling beams
 for(let x=-12;x<=12;x+=4)box(x,3.3,-3,.18,.18,30,'#26312f');
 // factory props
 box(-8,.2,-7,4,2.4,2,'#4a4e42');box(-8,1.55,-7,3.2,.35,.2,'#9b3a3e');box(8,.2,-8,5,2.2,3,'#263434');
 for(let i=0;i<6;i++)box(-10+i*4,1.1,-15,.18,2.2,.18,'#59645f');
 // door
 box(0,1.2,-17.5,5,3.4,.25,stage>=2?'#527269':'#6a262c');
 // switch
 let swx=-9.5,swz=-13.5;if(stage===0)box(swx,1,-13.5,.25,1.1,.25,'#cf3d49');
 // target tube
 box(9,.8,2,2.8,1.6,2.8,stage>=1?'#3d7776':'#393f3d');
 // hand grips
 if(hasGrab){box(9,1.8,2,.35,2.8,.35,'#8ce1dc')}
 drawCharacter();
 // atmospheric fog / vignette
 let g=ctx.createRadialGradient(W/2,H/2,H*.12,W/2,H/2,H*.8);g.addColorStop(.25,'#0000');g.addColorStop(.75,'#03060655');g.addColorStop(1,'#020303d9');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 // scanlines
 ctx.fillStyle='#aaffff08';for(let y=(performance.now()/35)%4;y<H;y+=4)ctx.fillRect(0,y,W,1);
}
function interact(){if(gameOver||won)return;
 if(stage===0&&Math.abs(player.x+9.5)<3&&Math.abs(player.z+13.5)<3){stage=1;document.getElementById('obj').textContent="Récupérer le module plasma"}
 else if(stage===1&&Math.abs(player.x-9)<4&&Math.abs(player.z-2)<4){hasGrab=true;stage=2;document.getElementById('obj').textContent="Activer la porte de sortie"}
 else if(stage===2&&Math.abs(player.z+17.5)<3){won=true;document.getElementById('obj').textContent="SECTOR ZERO TERMINÉ";document.getElementById('prompt').textContent="SECTOR ZERO — TERMINÉ";document.getElementById('prompt').classList.add('show')}}
function loop(t){if(started&&!gameOver&&!won){let speed=.075*(keys.Shift?1.7:1);let forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)+touchMove.y*-1;let strafe=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touchMove.x;let dx=Math.sin(yaw)*forward+Math.cos(yaw)*strafe,dz=Math.cos(yaw)*forward-Math.sin(yaw)*strafe;player.x+=dx*speed;player.z+=dz*speed;player.x=Math.max(-11.5,Math.min(11.5,player.x));player.z=Math.max(-16,Math.min(10.5,player.z));battery-=.008;document.getElementById('batteryFill').style.width=Math.max(0,battery)+'%';if(battery<=0)gameOver=true}
 // prompt checks
 let show=(stage===0&&Math.abs(player.x+9.5)<3&&Math.abs(player.z+13.5)<3)||(stage===1&&Math.abs(player.x-9)<4&&Math.abs(player.z-2)<4)||(stage===2&&Math.abs(player.z+17.5)<3);document.getElementById('prompt').classList.toggle('show',show&&!won&&!gameOver);draw();requestAnimationFrame(loop)}
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'||e.code==='Space')interact()});addEventListener('keyup',e=>keys[e.code]=false);addEventListener('mousemove',e=>{if(started&&document.pointerLockElement===canvas){yaw+=e.movementX*.002;pitch=Math.max(-.25,Math.min(.15,pitch-e.movementY*.001))}});canvas.addEventListener('click',()=>{if(started&&matchMedia('(pointer:fine)').matches)canvas.requestPointerLock()});
function start(){started=true;document.getElementById('cover').classList.add('hide');if(matchMedia('(pointer:fine)').matches)canvas.requestPointerLock()}document.getElementById('start').addEventListener('click',start);document.getElementById('interact').addEventListener('click',interact);
// touch joystick
const joy=document.getElementById('joystick'),stick=document.getElementById('stick');let joyId=null;joy.addEventListener('touchstart',e=>{joyId=e.changedTouches[0].identifier},{passive:true});joy.addEventListener('touchmove',e=>{for(const t of e.changedTouches)if(t.identifier===joyId){let r=joy.getBoundingRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,x=(t.clientX-cx)/45,y=(t.clientY-cy)/45;x=Math.max(-1,Math.min(1,x));y=Math.max(-1,Math.min(1,y));touchMove={x,y};stick.style.transform=`translate(${x*28}px,${y*28}px)`}} ,{passive:true});addEventListener('touchend',()=>{touchMove={x:0,y:0};stick.style.transform='';joyId=null});
// swipe look
let lx=0,ly=0;canvas.addEventListener('touchstart',e=>{lx=e.touches[0].clientX;ly=e.touches[0].clientY},{passive:true});canvas.addEventListener('touchmove',e=>{let t=e.touches[0];yaw+=(t.clientX-lx)*.004;pitch=Math.max(-.25,Math.min(.15,pitch-(t.clientY-ly)*.002));lx=t.clientX;ly=t.clientY},{passive:true});
requestAnimationFrame(loop);