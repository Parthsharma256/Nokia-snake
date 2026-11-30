const canvas= document.getElementById("gameCanvas");
const ctx= canvas.getContext("2d");

const scoretext=document.getElementById("scoretext");
const metatext=document.getElementById("metatext");
const pausebutton=document.getElementById("pausebutton");

const tilesize=18;
const cols=canvas.width/tilesize;
const rows=canvas.height/tilesize;

const lcdbg="#9bbc0f";
const lcdgrid="#8bac0f";
const lcdmid="#306230";
const lcddark="#0f380f";

const foodpoints=10;

let speedlvl=5;
let gamestate="playing";

let snake=[
  {x:8,y:8},
  {x:7,y:8},
  {x:6,y:8},
  {x:5,y:8}
];
let dir={x:1,y:0};
let inputqueue=[];
let food={x:12,y:8};
let score=0;
let lasttick=0;

function tickdelay(){
  return Math.max(58,225-(speedlvl-1)*19);
}

function isonsnake(x,y){
  return snake.some((s)=>s.x===x && s.y===y);
}
function randomfreecell(){
  const free=[];
  for (let y=0; y<rows; y++){
    for (let x=0; x<cols; x++){
      if (isonsnake(x,y)) continue;
      if (food && food.x===x && food.y===y) continue;
      free.push({x:x,y:y});
    }
  }
  if (!free.length) return {x:0,y:0};
  return free[Math.floor(Math.random()*free.length)];
}

function updatehud(){
  scoretext.textContent=String(score).padStart(4,"0");
  metatext.textContent="CLS L"+speedlvl;
}

function queuedir(nx,ny){
  if (gamestate!=="playing") return;
  const last=inputqueue.length?inputqueue[inputqueue.length-1]:dir;
  if (last.x+nx===0 && last.y+ny===0) return;
  if (last.x===nx && last.y===ny) return;
  if (inputqueue.length<2){
    inputqueue.push({x:nx,y:ny});
  }
}

function handleok(){
  if (gamestate==="playing"){
    gamestate="paused";
    pausebutton.textContent=">";
  } else if (gamestate==="paused"){
    gamestate="playing";
    lasttick=performance.now();
    pausebutton.textContent="II";
  } else if (gamestate==="gameover"){
    const cy=Math.floor(rows/2);
    snake=[{x:8,y:cy},{x:7,y:cy},{x:6,y:cy},{x:5,y:cy}];
    dir={x:1,y:0};
    inputqueue=[];
    score=0;
    food=randomfreecell();
    gamestate="playing";
    lasttick=performance.now();
    updatehud();
  }
}

function stepgame(){
  if (inputqueue.length){
    dir=inputqueue.shift();
  }

  let nx=snake[0].x+dir.x;
  let ny=snake[0].y+dir.y;

  if (nx<0) nx=cols-1;
  if (nx>=cols) nx=0;
  if (ny<0) ny=rows-1;
  if (ny>=rows) ny=0;

  const eatingfood=(nx===food.x && ny===food.y);
  const bodycheck=eatingfood ? snake : snake.slice(0,-1);

  if (bodycheck.some((s)=>s.x===nx && s.y===ny)){
    gamestate="gameover";
    return;
  }

  snake.unshift({x:nx,y:ny});

  if (eatingfood){
    score+=foodpoints;
    food=randomfreecell();
  } else {
    snake.pop();
  }

  updatehud();
}

function drawgrid(){
  ctx.fillStyle=lcdbg;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle=lcdgrid;
  ctx.lineWidth=1;
  for (let x=0; x<=cols; x++){
    ctx.beginPath();
    ctx.moveTo(x*tilesize,0);
    ctx.lineTo(x*tilesize,canvas.height);
    ctx.stroke();
  }
  for (let y=0; y<=rows; y++){
    ctx.beginPath();
    ctx.moveTo(0,y*tilesize);
    ctx.lineTo(canvas.width,y*tilesize);
    ctx.stroke();
  }
}

function drawfood(){
  const px=food.x*tilesize;
  const py=food.y*tilesize;
  const s=tilesize/3;
  ctx.fillStyle=lcddark;
  ctx.fillRect(px+s,py+1,s,s);
  ctx.fillRect(px+1,py+s,s,s);
  ctx.fillRect(px+s*2-1,py+s,s,s);
  ctx.fillRect(px+s,py+s*2-1,s,s);
}

function drawsnake(){
  for (let i=snake.length-1; i>=0; i--){
    const seg=snake[i];
    const px=seg.x*tilesize;
    const py=seg.y*tilesize;
    const ishead=(i===0);
    const istail=(i===snake.length-1);

    ctx.fillStyle=lcddark;
    if (ishead){
      ctx.fillRect(px+1,py+1,tilesize-2,tilesize-2);
      ctx.fillStyle=lcdbg;
      if (dir.x===1){
        ctx.fillRect(px+11,py+4,3,3);
        ctx.fillRect(px+11,py+11,3,3);
      } else if (dir.x===-1){
        ctx.fillRect(px+4,py+4,3,3);
        ctx.fillRect(px+4,py+11,3,3);
      } else if (dir.y===-1){
        ctx.fillRect(px+4,py+4,3,3);
        ctx.fillRect(px+11,py+4,3,3);
      } else {
        ctx.fillRect(px+4,py+11,3,3);
        ctx.fillRect(px+11,py+11,3,3);
      }
    } else if (istail){
      ctx.fillRect(px+4,py+4,tilesize-8,tilesize-8);
    } else {
      ctx.fillRect(px+2,py+2,tilesize-4,tilesize-4);
      ctx.fillStyle=lcdmid;
      ctx.fillRect(px+6,py+6,tilesize-12,tilesize-12);
    }
  }
}

function drawoverlay(title,sub1,sub2){
  ctx.fillStyle="rgba(155,188,15,0.88)";
  ctx.fillRect(28,74,canvas.width-56,140);
  ctx.strokeStyle=lcddark;
  ctx.lineWidth=3;
  ctx.strokeRect(28,74,canvas.width-56,140);

  ctx.fillStyle=lcddark;
  ctx.textAlign="center";
  ctx.font="bold 15px 'Press Start 2P',monospace";
  ctx.fillText(title,canvas.width/2,118);
  ctx.font="9px 'Press Start 2P',monospace";
  ctx.fillText(sub1,canvas.width/2,152);
  ctx.fillText(sub2,canvas.width/2,184);
}

function gameloop(now){
  if (gamestate==="playing" && now-lasttick>=tickdelay()){
    lasttick=now;
    stepgame();
  }

  drawgrid();
  drawfood();
  drawsnake();

  if (gamestate==="paused"){
    drawoverlay("PAUSED","SCORE: "+score,"TAP OK TO RESUME");
  } else if (gamestate==="gameover"){
    drawoverlay("GAME OVER","SCORE: "+score,"TAP OK TO RETRY");
  }
  requestAnimationFrame(gameloop);
}

window.addEventListener("keydown",(e)=>{
  if (e.key==="ArrowUp"||e.key==="w"||e.key==="W"){e.preventDefault();queuedir(0,-1);}
  else if (e.key==="ArrowDown"||e.key==="s"||e.key==="S"){e.preventDefault();queuedir(0,1);}
  else if (e.key==="ArrowLeft"||e.key==="a"||e.key==="A"){e.preventDefault();queuedir(-1,0);}
  else if (e.key==="ArrowRight"||e.key==="d"||e.key==="D"){e.preventDefault();queuedir(1,0);}
  else if (e.key===" "||e.key==="Enter"){e.preventDefault();handleok();}
});

function bindpad(id,fn){
  const el=document.getElementById(id);
  el.addEventListener("touchstart",(e)=>{e.preventDefault();fn();});
  el.addEventListener("mousedown",(e)=>{e.preventDefault();fn();});
}
bindpad("up",()=>queuedir(0,-1));
bindpad("down",()=>queuedir(0,1));
bindpad("left",()=>queuedir(-1,0));
bindpad("right",()=>queuedir(1,0));
bindpad("okbtn",handleok);

updatehud();
requestAnimationFrame(gameloop);
