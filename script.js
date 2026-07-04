const canvas=document.getElementById("gameCanvas");
const ctx=canvas.getContext("2d");

const menu=document.getElementById("menu");
const hud=document.getElementById("hud");
const gameover=document.getElementById("gameover");
const retryBtn=document.getElementById("retryBtn");
const menuBtn=document.getElementById("menuBtn");

const scoreDisplay=document.getElementById("scoreDisplay");
const heartsDisplay=document.getElementById("heartsDisplay");
const bestDisplay=document.getElementById("bestDisplay");
const finalScore=document.getElementById("finalScore");
const finalBest=document.getElementById("finalBest");

let gameState="menu";     // menu | playing | gameover
let mode="easy";
let bestScore=parseInt(localStorage.getItem("bestScore"))||0;
bestDisplay.textContent=bestScore;

let cloudOffset=0;
let hillOffset=0;
let treeOffset=0;
let groundOffset=0;

const game={
 score:0,
 speed:7,
 gravity:0.8,
 hp:3
};

const player={
 x:130,
 y:340,
 width:100,
 height:90,
 velocityY:0,
 jumping:false,
 runTick:0
};

let obstacles=[];   // {type:'chick'|'spike', x,y,width,height,angle}
let coins=[];
let particles=[];   // simple pop effects
let obstacleTimer=0;
let coinTimer=0;

function jump(){
 if(!player.jumping&&gameState==="playing"){
  player.velocityY=-18;
  player.jumping=true;
 }
}

function resetGame(){
 game.score=0;
 game.speed=7;
 game.hp=3;
 obstacles=[];
 coins=[];
 particles=[];
 obstacleTimer=0;
 coinTimer=0;
 player.y=340;
 player.velocityY=0;
 player.jumping=false;
 updateHUD();
}

function updateHUD(){
 scoreDisplay.textContent=Math.floor(game.score);
 heartsDisplay.textContent="❤️".repeat(Math.max(game.hp,0));
}

/* ---------------- update logic ---------------- */

function updatePlayer(){
 if(player.jumping){
  player.velocityY+=game.gravity;
  player.y+=player.velocityY;

  if(player.y>=340){
   player.y=340;
   player.velocityY=0;
   player.jumping=false;
  }
 }
 player.runTick+=0.18;
}

function spawnObstacle(){
 if(Math.random()<0.35 && mode!=="easy"){
  obstacles.push({type:"spike", x:canvas.width, y:230+Math.random()*70, width:44, height:44, angle:0});
 }else{
  obstacles.push({type:"chick", x:canvas.width, y:388, width:42, height:38});
 }
}

function spawnCoin(){
 coins.push({
  x:canvas.width,
  y:260+Math.random()*90,
  radius:15,
  spin:0
 });
}

function autoModeAI(){
 if(mode!=="auto") return;

 for(let obs of obstacles){
  if(obs.x-player.x<190 && obs.x-player.x>40 && !player.jumping){
   jump();
  }
 }
}

function updateObstacles(){
 obstacleTimer++;
 coinTimer++;

 let spawnRate=120;
 if(mode==="normal") spawnRate=90;
 if(mode==="hard") spawnRate=65;
 if(mode==="auto") spawnRate=75;

 if(obstacleTimer>spawnRate){
  spawnObstacle();
  obstacleTimer=0;
 }

 if(coinTimer>180){
  spawnCoin();
  coinTimer=0;
 }

 obstacles.forEach(o=>{
  o.x-=game.speed;
  if(o.type==="spike"){
   o.angle+=0.06;
   o.y+=Math.sin(o.angle)*1.2;
  }
 });
 coins.forEach(c=>{ c.x-=game.speed; c.spin+=0.08; });

 obstacles=obstacles.filter(o=>o.x>-60);
 coins=coins.filter(c=>c.x>-20);

 particles.forEach(p=>{ p.life--; p.y-=1.2; });
 particles=particles.filter(p=>p.life>0);
}

function checkCollision(){
 for(let obs of obstacles){
  const px=player.x+18, pw=player.width-46, py=player.y+10, ph=player.height-20;
  if(
   px<obs.x+obs.width &&
   px+pw>obs.x &&
   py<obs.y+obs.height &&
   py+ph>obs.y
  ){
   obstacles=obstacles.filter(o=>o!==obs);
   game.hp--;
   updateHUD();

   if(game.hp<=0){
    endGame();
   }
   break;
  }
 }

 for(let coin of coins){
  let dx=(player.x+45)-coin.x;
  let dy=(player.y+40)-coin.y;
  let dist=Math.sqrt(dx*dx+dy*dy);

  if(dist<42){
   game.score+=25;
   updateHUD();
   particles.push({x:coin.x,y:coin.y,life:20,text:"+25"});
   coins=coins.filter(c=>c!==coin);
   break;
  }
 }
}

function endGame(){
 gameState="gameover";

 if(Math.floor(game.score)>bestScore){
  bestScore=Math.floor(game.score);
  localStorage.setItem("bestScore",bestScore);
 }

 finalScore.textContent=Math.floor(game.score);
 finalBest.textContent=bestScore;
 bestDisplay.textContent=bestScore;

 hud.classList.add("hidden");
 gameover.classList.remove("hidden");
}

/* ---------------- drawing ---------------- */

function drawSky(){
 const g=ctx.createLinearGradient(0,0,0,canvas.height);
 g.addColorStop(0,"#a7ddf9");
 g.addColorStop(1,"#e9f8ff");
 ctx.fillStyle=g;
 ctx.fillRect(0,0,canvas.width,canvas.height);
}

function drawClouds(){
 cloudOffset-=0.4;
 if(cloudOffset<-canvas.width) cloudOffset=0;

 ctx.fillStyle="#ffffff";
 for(let i=0;i<4;i++){
  let x=i*300+(cloudOffset%300);
  drawCloud(x,70+((i%2)*20));
 }
}

function drawCloud(x,y){
 ctx.beginPath();
 ctx.arc(x,y,22,0,Math.PI*2);
 ctx.arc(x+26,y-8,26,0,Math.PI*2);
 ctx.arc(x+54,y,22,0,Math.PI*2);
 ctx.fill();
}

function drawHills(){
 hillOffset-=game.speed*0.12;
 if(hillOffset<-canvas.width) hillOffset=0;

 ctx.fillStyle="#bfe3a8";
 for(let i=0;i<3;i++){
  let x=i*canvas.width+hillOffset;
  ctx.beginPath();
  ctx.moveTo(x-50,430);
  ctx.quadraticCurveTo(x+150,300,x+400,430);
  ctx.quadraticCurveTo(x+650,330,x+900,430);
  ctx.fill();
 }
}

function drawTree(x,y,scale=1){
 ctx.save();
 ctx.translate(x,y);
 ctx.scale(scale,scale);

 ctx.fillStyle="#a9764f";
 ctx.fillRect(-6,0,12,34);

 ctx.fillStyle="#5fae5a";
 ctx.beginPath();
 ctx.arc(0,-10,26,0,Math.PI*2);
 ctx.arc(-20,5,20,0,Math.PI*2);
 ctx.arc(20,5,20,0,Math.PI*2);
 ctx.fill();

 ctx.restore();
}

function drawTrees(){
 treeOffset-=game.speed*0.5;
 if(treeOffset<-360) treeOffset=0;

 for(let i=0;i<6;i++){
  let x=i*360+treeOffset;
  drawTree(x,398,1.1);
 }
}

function drawGround(){
 ctx.fillStyle="#8fce6a";
 ctx.fillRect(0,412,canvas.width,20);

 ctx.fillStyle="#7a5233";
 ctx.fillRect(0,432,canvas.width,108);

 groundOffset-=game.speed;
 if(groundOffset<-40) groundOffset=0;

 ctx.fillStyle="rgba(0,0,0,0.08)";
 for(let x=groundOffset;x<canvas.width;x+=40){
  ctx.fillRect(x,432,20,6);
 }
}

function drawBear(x,y,scale,body,inner,earOut,bounce=0){
 ctx.save();
 ctx.translate(x,y+bounce);
 ctx.scale(scale,scale);

 // shadow
 ctx.fillStyle="rgba(0,0,0,0.15)";
 ctx.beginPath();
 ctx.ellipse(40,92,32,8,0,0,Math.PI*2);
 ctx.fill();

 // back ears
 ctx.fillStyle=earOut;
 ctx.beginPath();
 ctx.arc(18,8,15,0,Math.PI*2);
 ctx.arc(62,8,15,0,Math.PI*2);
 ctx.fill();
 ctx.fillStyle=inner;
 ctx.beginPath();
 ctx.arc(18,8,8,0,Math.PI*2);
 ctx.arc(62,8,8,0,Math.PI*2);
 ctx.fill();

 // body
 ctx.fillStyle=body;
 ctx.beginPath();
 ctx.ellipse(40,62,34,30,0,0,Math.PI*2);
 ctx.fill();

 // belly
 ctx.fillStyle=inner;
 ctx.beginPath();
 ctx.ellipse(40,68,20,18,0,0,Math.PI*2);
 ctx.fill();

 // head
 ctx.fillStyle=body;
 ctx.beginPath();
 ctx.arc(40,20,26,0,Math.PI*2);
 ctx.fill();

 // face patch
 ctx.fillStyle=inner;
 ctx.beginPath();
 ctx.ellipse(40,26,15,12,0,0,Math.PI*2);
 ctx.fill();

 // blush
 ctx.fillStyle="rgba(255,150,160,0.55)";
 ctx.beginPath();
 ctx.ellipse(24,24,6,4,0,0,Math.PI*2);
 ctx.ellipse(56,24,6,4,0,0,Math.PI*2);
 ctx.fill();

 // eyes
 ctx.fillStyle="#3a2a1e";
 ctx.beginPath();
 ctx.arc(32,18,3,0,Math.PI*2);
 ctx.arc(48,18,3,0,Math.PI*2);
 ctx.fill();

 // nose
 ctx.fillStyle="#3a2a1e";
 ctx.beginPath();
 ctx.ellipse(40,25,4,3,0,0,Math.PI*2);
 ctx.fill();

 // arms
 ctx.fillStyle=body;
 ctx.beginPath();
 ctx.ellipse(10,58,10,14,0.3,0,Math.PI*2);
 ctx.ellipse(70,58,10,14,-0.3,0,Math.PI*2);
 ctx.fill();

 // feet
 ctx.beginPath();
 ctx.ellipse(24,90,12,9,0,0,Math.PI*2);
 ctx.ellipse(56,90,12,9,0,0,Math.PI*2);
 ctx.fill();

 ctx.restore();
}

function drawPlayer(){
 let bounce=0;
 if(gameState==="playing"&&!player.jumping){
  bounce=Math.sin(player.runTick)*4;
 }
 if(gameState==="menu"){
  bounce=Math.sin(Date.now()*0.003)*3;
 }

 drawBear(player.x,player.y,0.95,"#a9764f","#f3e4c8","#8a5c3a",bounce);
 drawBear(player.x+58,player.y+18,0.62,"#fbf3e2","#ffffff","#f3e4c8",bounce*1.3);
}

function drawChick(obs){
 ctx.save();
 ctx.translate(obs.x+obs.width/2,obs.y+obs.height/2);

 ctx.fillStyle="rgba(0,0,0,0.15)";
 ctx.beginPath();
 ctx.ellipse(0,20,16,5,0,0,Math.PI*2);
 ctx.fill();

 ctx.fillStyle="#ffd94a";
 ctx.beginPath();
 ctx.arc(0,0,18,0,Math.PI*2);
 ctx.fill();

 ctx.fillStyle="#ffb636";
 ctx.beginPath();
 ctx.moveTo(14,2);
 ctx.lineTo(26,6);
 ctx.lineTo(14,10);
 ctx.fill();

 ctx.fillStyle="#3a2a1e";
 ctx.beginPath();
 ctx.arc(6,-4,2.4,0,Math.PI*2);
 ctx.fill();

 ctx.strokeStyle="#ffb636";
 ctx.lineWidth=3;
 ctx.beginPath();
 ctx.moveTo(-10,16);
 ctx.lineTo(-10,22);
 ctx.moveTo(4,16);
 ctx.lineTo(4,22);
 ctx.stroke();

 ctx.restore();
}

function drawSpike(obs){
 ctx.save();
 ctx.translate(obs.x+obs.width/2,obs.y+obs.height/2);

 ctx.fillStyle="#5aa7e0";
 for(let i=0;i<8;i++){
  let a=(Math.PI*2/8)*i+obs.angle;
  ctx.beginPath();
  ctx.moveTo(Math.cos(a)*14,Math.sin(a)*14);
  ctx.lineTo(Math.cos(a)*24,Math.sin(a)*24);
  ctx.lineWidth=6;
  ctx.strokeStyle="#5aa7e0";
  ctx.stroke();
 }

 ctx.beginPath();
 ctx.arc(0,0,16,0,Math.PI*2);
 ctx.fill();

 ctx.fillStyle="#2c4d70";
 ctx.beginPath();
 ctx.arc(-5,-2,2.2,0,Math.PI*2);
 ctx.arc(5,-2,2.2,0,Math.PI*2);
 ctx.fill();

 ctx.restore();
}

function drawObstacles(){
 obstacles.forEach(o=>{
  if(o.type==="chick") drawChick(o);
  else drawSpike(o);
 });
}

function drawCoins(){
 coins.forEach(c=>{
  ctx.save();
  ctx.translate(c.x,c.y);
  ctx.scale(Math.cos(c.spin)*0.4+0.6,1);

  ctx.fillStyle="#ffd94a";
  ctx.beginPath();
  ctx.arc(0,0,c.radius,0,Math.PI*2);
  ctx.fill();

  ctx.fillStyle="#ffef9e";
  ctx.beginPath();
  ctx.arc(-4,-4,c.radius*0.4,0,Math.PI*2);
  ctx.fill();

  ctx.strokeStyle="#e0a92f";
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.arc(0,0,c.radius-2,0,Math.PI*2);
  ctx.stroke();

  ctx.restore();
 });
}

function drawParticles(){
 ctx.fillStyle="#e0a92f";
 ctx.font="bold 16px Arial";
 particles.forEach(p=>{
  ctx.globalAlpha=Math.max(p.life/20,0);
  ctx.fillText(p.text,p.x-12,p.y);
 });
 ctx.globalAlpha=1;
}

/* ---------------- main loop ---------------- */

function update(){
 if(gameState==="playing"){
  autoModeAI();
  updatePlayer();
  updateObstacles();
  checkCollision();

  game.score+=0.05;
  game.speed+=0.0005;
  scoreDisplay.textContent=Math.floor(game.score);
 }
}

function render(){
 drawSky();
 drawClouds();
 drawHills();
 drawTrees();
 drawGround();
 drawObstacles();
 drawCoins();
 drawPlayer();
 drawParticles();
}

function loop(){
 update();
 render();
 requestAnimationFrame(loop);
}

/* ---------------- events ---------------- */

document.querySelectorAll(".mode-btn").forEach(btn=>{
 btn.addEventListener("click",()=>{
  mode=btn.dataset.mode;
  resetGame();
  gameState="playing";
  menu.classList.add("hidden");
  gameover.classList.add("hidden");
  hud.classList.remove("hidden");
 });
});

retryBtn.addEventListener("click",()=>{
 resetGame();
 gameState="playing";
 gameover.classList.add("hidden");
 hud.classList.remove("hidden");
});

menuBtn.addEventListener("click",()=>{
 gameState="menu";
 gameover.classList.add("hidden");
 hud.classList.add("hidden");
 menu.classList.remove("hidden");
});

document.addEventListener("keydown",e=>{
 if(e.code==="Space"){
  e.preventDefault();
  jump();
 }
});

canvas.addEventListener("touchstart",e=>{
 e.preventDefault();
 jump();
});

loop();
