import { LEVELS, paddedScore, overlaps } from './levels.js';

const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const ui = { score:document.querySelector('#score'), high:document.querySelector('#highScore'), level:document.querySelector('#level'), lives:document.querySelector('#lives') };
const overlays = { start:document.querySelector('#startOverlay'), message:document.querySelector('#messageOverlay') };
const keys = new Set();
let sound = true, audio, running = false, last = 0, score = 0, highScore = Number(localStorage.getItem('chuckie-high')) || 24500, lives = 3, levelIndex = 0, invincible = 0;
let world, player;

const palette={cream:'#f4e8c8',yellow:'#f4ca47',red:'#d84b32',green:'#27563e',dark:'#13271b',wood:'#8a4b31',woodLight:'#bc7047',white:'#fff8dc'};
function resetLevel(){
  const source=LEVELS[levelIndex%LEVELS.length];
  world={ platforms:source.platforms, ladders:source.ladders, eggs:source.eggs.map(([x,y])=>({x,y,w:18,h:25,taken:false})), grain:source.grain.map(([x,y])=>({x,y,w:22,h:20,taken:false})), hens:source.hens.map(([x,y,dir])=>({x,y,w:30,h:27,dir,speed:55+levelIndex*7})) };
  player={x:45,y:480,w:25,h:38,vx:0,vy:0,onGround:false,climbing:false,facing:1}; invincible=1.5;
}
function updateUi(){ui.score.textContent=paddedScore(score);ui.high.textContent=paddedScore(highScore);ui.level.textContent=String(levelIndex+1).padStart(2,'0');ui.lives.innerHTML=Array.from({length:lives},()=>'<i class="life"></i>').join('');}
function startGame(){score=0;lives=3;levelIndex=0;running=true;overlays.start.classList.add('hidden');overlays.message.classList.add('hidden');resetLevel();updateUi();beep(300,.08);last=performance.now();requestAnimationFrame(loop)}
function beep(freq=440,duration=.05){if(!sound)return;audio??=new (window.AudioContext||window.webkitAudioContext)();const o=audio.createOscillator(),g=audio.createGain();o.type='square';o.frequency.value=freq;g.gain.setValueAtTime(.035,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}
function nearestLadder(){return world.ladders.find(([x,y,h])=>player.x+player.w>x-10&&player.x<x+30&&player.y+player.h>y-h&&player.y<y+10)}
function platformAt(x,y){return world.platforms.find(([px,py,pw])=>x>px&&x<px+pw&&Math.abs(y-py)<13)}
function update(dt){
  invincible=Math.max(0,invincible-dt);const left=keys.has('ArrowLeft')||keys.has('KeyA'),right=keys.has('ArrowRight')||keys.has('KeyD'),up=keys.has('ArrowUp')||keys.has('KeyW'),down=keys.has('ArrowDown')||keys.has('KeyS');
  player.vx=(right-left)*155;if(player.vx)player.facing=Math.sign(player.vx);
  const ladder=nearestLadder();player.climbing=!!ladder&&(up||down||player.climbing&&player.y+player.h<ladder[1]+5&&player.y>ladder[1]-ladder[2]-10);
  if(player.climbing){player.vy=(down-up)*115;player.x+=(ladder[0]-player.x)*Math.min(1,dt*8)} else player.vy+=680*dt;
  if((keys.has('Space'))&&player.onGround){player.vy=-310;player.onGround=false;keys.delete('Space');beep(260,.05)}
  const oldBottom=player.y+player.h;player.x+=player.vx*dt;player.y+=player.vy*dt;player.x=Math.max(30,Math.min(905,player.x));player.onGround=false;
  if(!player.climbing&&player.vy>=0){for(const [x,y,w] of world.platforms){if(player.x+player.w>x&&player.x<x+w&&oldBottom<=y+4&&player.y+player.h>=y){player.y=y-player.h;player.vy=0;player.onGround=true;break}}}
  if(player.y>570)hitPlayer();
  for(const item of [...world.eggs,...world.grain])if(!item.taken&&overlaps(player,item,3)){item.taken=true;const isEgg=world.eggs.includes(item);score+=isEgg?200:100;beep(isEgg?720:510,.07)}
  for(const hen of world.hens){hen.x+=hen.dir*hen.speed*dt;const support=platformAt(hen.x+(hen.dir>0?hen.w+5:-5),hen.y+hen.h);if(!support||hen.x<35||hen.x>895)hen.dir*=-1;if(invincible<=0&&overlaps(player,hen,5))hitPlayer()}
  if(world.eggs.every(e=>e.taken)){score+=1000;levelIndex++;resetLevel();beep(880,.18)}
  highScore=Math.max(highScore,score);localStorage.setItem('chuckie-high',highScore);updateUi();
}
function hitPlayer(){if(invincible>0)return;lives--;beep(95,.25);if(lives<=0){running=false;document.querySelector('#messageTitle').innerHTML='THE HENS WIN<br><em>THIS ROUND</em>';document.querySelector('#messageText').textContent=`You scored ${paddedScore(score)} points. Dust yourself off and have another go.`;overlays.message.classList.remove('hidden')}else resetLevel();updateUi()}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function drawBackground(){
  rect(0,0,960,560,palette.dark);ctx.globalAlpha=.13;for(let x=-80;x<1000;x+=120){ctx.fillStyle='#91a872';ctx.beginPath();ctx.moveTo(x,560);ctx.lineTo(x+240,0);ctx.lineTo(x+280,0);ctx.lineTo(x+40,560);ctx.fill()}ctx.globalAlpha=1;
  rect(0,0,960,7,palette.red);ctx.fillStyle='rgba(0,0,0,.15)';for(let i=0;i<80;i++)rect((i*83)%960,(i*47)%560,2,2,'rgba(240,220,170,.15)');
}
function drawWorld(){
  for(const [x,y,w] of world.platforms){rect(x,y,w,9,palette.woodLight);rect(x,y+9,w,8,palette.wood);for(let p=x+10;p<x+w;p+=42){ctx.strokeStyle='#4f3023';ctx.beginPath();ctx.moveTo(p,y+2);ctx.lineTo(p+20,y+14);ctx.stroke()}}
  ctx.lineWidth=5;ctx.strokeStyle=palette.yellow;for(const [x,y,h] of world.ladders){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-h);ctx.moveTo(x+22,y);ctx.lineTo(x+22,y-h);for(let yy=y-8;yy>y-h;yy-=17){ctx.moveTo(x,yy);ctx.lineTo(x+22,yy)}ctx.stroke()}
  for(const e of world.eggs)if(!e.taken){ctx.fillStyle=palette.cream;ctx.beginPath();ctx.ellipse(e.x+9,e.y+13,8,12,0,0,Math.PI*2);ctx.fill();rect(e.x+5,e.y+14,4,3,'#d9b975')}
  for(const g of world.grain)if(!g.taken){ctx.strokeStyle=palette.yellow;ctx.lineWidth=3;for(let i=0;i<4;i++){ctx.beginPath();ctx.moveTo(g.x+10,g.y+20);ctx.lineTo(g.x+3+i*5,g.y+4+(i%2)*5);ctx.stroke()}}
  for(const h of world.hens)drawHen(h);
}
function drawHen(h){ctx.save();ctx.translate(h.x+(h.dir<0?h.w:0),h.y);ctx.scale(h.dir,1);rect(4,7,22,17,palette.cream);rect(19,2,8,10,palette.cream);rect(25,8,7,5,palette.yellow);rect(20,0,4,4,palette.red);rect(9,21,3,7,palette.yellow);rect(20,21,3,7,palette.yellow);rect(21,5,2,2,palette.dark);ctx.restore()}
function drawPlayer(){ctx.save();ctx.globalAlpha=invincible>0&&Math.floor(invincible*12)%2?.35:1;ctx.translate(player.x+(player.facing<0?player.w:0),player.y);ctx.scale(player.facing,1);rect(5,2,16,12,palette.yellow);rect(3,6,21,8,palette.red);rect(8,14,13,15,palette.cream);rect(4,28,8,10,palette.woodLight);rect(17,28,7,10,palette.woodLight);rect(18,17,9,5,palette.cream);rect(17,6,2,2,palette.dark);ctx.restore()}
function draw(){drawBackground();drawWorld();drawPlayer()}
function loop(now){if(!running)return;const dt=Math.min(.032,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop)}

addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!running&&overlays.start&&!overlays.start.classList.contains('hidden'))startGame()});addEventListener('keyup',e=>keys.delete(e.code));
document.querySelector('#startBtn').addEventListener('click',startGame);document.querySelector('#restartBtn').addEventListener('click',startGame);
document.querySelector('#soundBtn').addEventListener('click',e=>{sound=!sound;e.currentTarget.textContent=sound?'♪':'×';e.currentTarget.setAttribute('aria-pressed',String(sound))});
const help=document.querySelector('#helpDialog');document.querySelector('#helpBtn').onclick=()=>help.showModal();document.querySelector('#closeHelp').onclick=()=>help.close();help.addEventListener('click',e=>{if(e.target===help)help.close()});
resetLevel();updateUi();draw();
