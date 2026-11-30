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

const modes=[
  {id:"classic",label:"CLASSIC",short:"CLS",desc:"Wrap edges"},
  {id:"box",label:"BOX",short:"BOX",desc:"Solid walls"},
  {id:"maze",label:"MAZE",short:"MAZ",desc:"Pixel rails"}
];

let modeidx=0;
let speedlvl=5;
let menurow=0;
let gamestate="title";

let snake=[];
let dir={x:1,y:0};
let inputqueue=[];
let food={x:12,y:8};
let score=0;
let newhigh=false;
let walls=[];

let lasttick=0;
let animtick=0;

function gethighkey(id){
  return "nokia_snake_hi_"+id;
}
function gethighscore(id){
  return Number(localStorage.getItem(gethighkey(id))||0);
}
function savehighscore(id,val){
  localStorage.setItem(gethighkey(id),String(val));
}
function tickdelay(){
  return Math.max(58,225-(speedlvl-1)*19);
}

function buildwalls(modeid){
  walls=[];
  if (modeid==="maze"){
    for (let x=4; x<cols-4; x++){
      if (x===9 || x===10) continue;
      walls.push({x:x,y:4});
      walls.push({x:x,y:rows-5});
    }
    for (let y=6; y<rows-6; y++){
      walls.push({x:4,y:y});
      walls.push({x:cols-5,y:y});
    }
  }
}
function iswall(x,y){
  return walls.some((w)=>w.x===x && w.y===y);
}
function isonsnake(x,y){
  return snake.some((s)=>s.x===x && s.y===y);
}
function randomfreecell(){
  const free=[];
  for (let y=0; y<rows; y++){
    for (let x=0; x<cols; x++){
      if (iswall(x,y) || isonsnake(x,y)) continue;
      if (food && food.x===x && food.y===y) continue;
      free.push({x:x,y:y});
    }
  }
  if (!free.length) return {x:0,y:0};
  return free[Math.floor(Math.random()*free.length)];
}

function updatehud(){
  const m=modes[modeidx];
  scoretext.textContent=String(score).padStart(4,"0");
  metatext.textContent=m.short+" L"+speedlvl;
}

function startgame(){
  const m=modes[modeidx];
  buildwalls(m.id);
  const cy=Math.floor(rows/2);
  snake=[
    {x:8,y:cy},
    {x:7,y:cy},
    {x:6,y:cy},
    {x:5,y:cy}
  ];
  dir={x:1,y:0};
  inputqueue=[];
  score=0;
  newhigh=false;
  food=randomfreecell();
  gamestate="playing";
  lasttick=performance.now();
  pausebutton.textContent="II";
  updatehud();
}

function queuedir(nx,ny){
  if (gamestate==="title"){
    if (ny!==0){
      menurow=(menurow+1)%2;
    } else if (nx!==0){
      if (menurow===0){
        modeidx=(modeidx+nx+modes.length)%modes.length;
      } else {
        speedlvl=Math.max(1,Math.min(9,speedlvl+nx));
      }
      updatehud();
    }
    return;
  }
  if (gamestate!=="playing") return;
  const last=inputqueue.length?inputqueue[inputqueue.length-1]:dir;
  if (last.x+nx===0 && last.y+ny===0) return;
  if (last.x===nx && last.y===ny) return;
  if (inputqueue.length<2){
    inputqueue.push({x:nx,y:ny});
  }
}

function handleok(){
  if (gamestate==="title"){
    startgame();
  } else if (gamestate==="playing"){
    gamestate="paused";
    pausebutton.textContent=">";
  } else if (gamestate==="paused"){
    gamestate="playing";
    lasttick=performance.now();
    pausebutton.textContent="II";
  } else if (gamestate==="gameover"){
    gamestate="title";
    updatehud();
  }
}

function triggerdeath(){
  gamestate="gameover";
  const m=modes[modeidx];
  if (score>gethighscore(m.id)){
    savehighscore(m.id,score);
    newhigh=true;
  }
  updatehud();
}

function stepgame(){
  if (inputqueue.length){
    dir=inputqueue.shift();
  }

  let nx=snake[0].x+dir.x;
  let ny=snake[0].y+dir.y;
  const modeid=modes[modeidx].id;

  if (modeid==="box"){
    if (nx<0 || nx>=cols || ny<0 || ny>=rows){
      triggerdeath();
      return;
    }
  } else {
    if (nx<0) nx=cols-1;
    if (nx>=cols) nx=0;
    if (ny<0) ny=rows-1;
    if (ny>=rows) ny=0;
  }

  if (iswall(nx,ny)){
    triggerdeath();
    return;
  }

  const eatingfood=(nx===food.x && ny===food.y);
  const bodycheck=eatingfood ? snake : snake.slice(0,-1);

  if (bodycheck.some((s)=>s.x===nx && s.y===ny)){
    triggerdeath();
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

function drawwalls(){
  if (modes[modeidx].id==="box"){
    ctx.strokeStyle=lcddark;
    ctx.lineWidth=4;
    ctx.strokeRect(2,2,canvas.width-4,canvas.height-4);
  }
  ctx.fillStyle=lcddark;
  for (const w of walls){
    ctx.fillRect(w.x*tilesize+1,w.y*tilesize+1,tilesize-2,tilesize-2);
    ctx.fillStyle=lcdbg;
    ctx.fillRect(w.x*tilesize+5,w.y*tilesize+5,tilesize-10,tilesize-10);
    ctx.fillStyle=lcddark;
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

function drawtitle(){
  ctx.fillStyle=lcdbg;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle=lcddark;
  ctx.lineWidth=3;
  ctx.strokeRect(8,8,canvas.width-16,canvas.height-16);

  ctx.fillStyle=lcddark;
  ctx.textAlign="center";
  ctx.font="bold 20px 'Press Start 2P',monospace";
  ctx.fillText("SNAKE II",canvas.width/2,58);

  ctx.font="9px 'Press Start 2P',monospace";
  const m=modes[modeidx];
  const hi=gethighscore(m.id);

  ctx.fillText((menurow===0?"> ":"  ")+"MODE: "+m.label+(menurow===0?" <":"  "),canvas.width/2,112);
  ctx.fillStyle=lcdmid;
  ctx.fillText(m.desc,canvas.width/2,132);

  ctx.fillStyle=lcddark;
  ctx.fillText((menurow===1?"> ":"  ")+"SPEED: "+speedlvl+"/9"+(menurow===1?" <":"  "),canvas.width/2,168);

  ctx.fillText("BEST: "+String(hi).padStart(4,"0"),canvas.width/2,208);

  if (animtick%44<28){
    ctx.fillText("PRESS OK / SPACE",canvas.width/2,250);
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
  animtick++;
  if (gamestate==="title"){
    drawtitle();
  } else {
    if (gamestate==="playing" && now-lasttick>=tickdelay()){
      lasttick=now;
      stepgame();
    }

    drawgrid();
    drawwalls();
    drawfood();
    drawsnake();

    if (gamestate==="paused"){
      drawoverlay("PAUSED","SCORE: "+score,"TAP OK TO RESUME");
    } else if (gamestate==="gameover"){
      const line1=newhigh ? "NEW HIGH: "+score+"!" : "SCORE: "+score;
      drawoverlay("GAME OVER",line1,"TAP OK FOR MENU");
    }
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
