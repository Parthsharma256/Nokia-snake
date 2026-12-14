const canvas= document.getElementById("gameCanvas");
const ctx= canvas.getContext("2d");

const scoretext=document.getElementById("scoretext");
const metatext=document.getElementById("metatext");
const bonuswrap=document.getElementById("bonuswrap");
const bonusfill=document.getElementById("bonusfill");
const mutebutton=document.getElementById("mutebutton");
const pausebutton=document.getElementById("pausebutton");
const fsbutton=document.getElementById("fsbutton");

const tilesize=18;
const cols=canvas.width/tilesize;
const rows=canvas.height/tilesize;

const lcdbg="#9bbc0f";
const lcdgrid="#8bac0f";
const lcdmid="#306230";
const lcddark="#0f380f";

const foodpoints=10;
const bonuspoints=50;
const bonusinterval=5;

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
let bonus=null;
let appleseaten=0;
let score=0;
let newhigh=false;
let walls=[];
let bulges=[];

let lasttick=0;
let deathticks=0;
let animtick=0;
let sfx=null;
let muted=false;
let touchstart=null;

function gethighkey(id){
  return "nokia_snake_hi_"+id;
}
const memscores={};
function gethighscore(id){
  try {
  return Number(localStorage.getItem(gethighkey(id))||memscores[id] ||0);
} catch (e){
    return memscores[id]||0;
  }}
function savehighscore(id,val){
  memscores[id] = val;
  try{
  localStorage.setItem(gethighkey(id),String(val));
} catch (e){}
}

function tickdelay(){
  return Math.max(58,225-(speedlvl-1)*19);
}

function playaudio(freq,duration,vol){
  if (muted) return;
  try{
    if (!sfx){
      sfx=new(window.AudioContext||window.webkitAudioContext)();
    }
    if (sfx.state==="suspended") sfx.resume();
    const osc=sfx.createOscillator();
    const gain=sfx.createGain();
    osc.type="square";
    osc.frequency.setValueAtTime(freq,sfx.currentTime);
    gain.gain.setValueAtTime(vol||0.09,sfx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001,sfx.currentTime+duration);
    osc.connect(gain);
    gain.connect(sfx.destination);
    osc.start();
    osc.stop(sfx.currentTime+duration);
  } catch(e){}
}
function soundeat(){
  playaudio(880,0.045,0.08);
  setTimeout(()=>playaudio(1180,0.05,0.08),40);
}
function soundbonusspawn(){
  playaudio(660,0.05,0.07);
  setTimeout(()=>playaudio(880,0.05,0.07),60);
}
function soundbonuseat(){
  playaudio(784,0.06,0.09);
  setTimeout(()=>playaudio(1046,0.06,0.09),65);
  setTimeout(()=>playaudio(1318,0.11,0.09),130);
}
function soundcrash(){
  playaudio(220,0.12,0.12);
  setTimeout(()=>playaudio(150,0.14,0.12),130);
  setTimeout(()=>playaudio(95,0.24,0.12),280);
}
function soundstart(){
  const notes=[659,587,370,415,554,494,293,330];
  notes.forEach((n,i)=>{
    setTimeout(()=>playaudio(n,0.055,0.06),i*60);
  });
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
function randomfreecell(avoidbonus){
  const free=[];
  for (let y=0; y<rows; y++){
    for (let x=0; x<cols; x++){
      if (iswall(x,y) || isonsnake(x,y)) continue;
      if (avoidbonus && bonus && bonus.x===x && bonus.y===y) continue;
      if (!avoidbonus && food && food.x===x && food.y===y) continue;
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
  if (bonus && gamestate==="playing"){
    bonuswrap.classList.add("show");
    const pct=Math.max(0,(bonus.ttl/bonus.maxttl)*100);
    bonusfill.style.width=pct+"%";
  } else {
    bonuswrap.classList.remove("show");
  }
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
  appleseaten=0;
  score=0;
  newhigh=false;
  bonus=null;
  bulges=[];
  food=randomfreecell(true);
  gamestate="playing";
  lasttick=performance.now();
  pausebutton.textContent="II";
  soundstart();
  updatehud();
}

function queuedir(nx,ny){
  if (gamestate==="title"){
    if (ny!==0){
      menurow=(menurow+1)%2;
      playaudio(520,0.035,0.06);
    } else if (nx!==0){
      if (menurow===0){
        modeidx=(modeidx+nx+modes.length)%modes.length;
      } else {
        speedlvl=Math.max(1,Math.min(9,speedlvl+nx));
      }
      playaudio(680,0.035,0.06);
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
    playaudio(440,0.05,0.07);
  } else if (gamestate==="paused"){
    gamestate="playing";
    lasttick=performance.now();
    pausebutton.textContent="II";
    playaudio(660,0.05,0.07);
  } else if (gamestate==="gameover"){
    gamestate="title";
    playaudio(540,0.05,0.07);
    updatehud();
  }
}

function triggerdeath(){
  gamestate="dying";
  deathticks=0;
  const m=modes[modeidx];
  if (score>gethighscore(m.id)){
    savehighscore(m.id,score);
    newhigh=true;
  }
  soundcrash();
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
  const eatingbonus=(bonus && nx===bonus.x && ny===bonus.y);
  const bodycheck=eatingfood ? snake : snake.slice(0,-1);

  if (bodycheck.some((s)=>s.x===nx && s.y===ny)){
    triggerdeath();
    return;
  }

  snake.unshift({x:nx,y:ny});

  if (eatingfood){
    appleseaten++;
    score+=foodpoints;
    bulges.push(0);
    soundeat();
    food=randomfreecell(true);
    if (appleseaten%bonusinterval===0 && !bonus){
      const bpos=randomfreecell(false);
      const maxttl=Math.max(24,42-speedlvl*2);
      bonus={x:bpos.x,y:bpos.y,ttl:maxttl,maxttl:maxttl};
      soundbonusspawn();
    }
  } else {
    snake.pop();
  }

  if (eatingbonus){
    score+=bonuspoints;
    bulges.push(0);
    bonus=null;
    soundbonuseat();
  }

  bulges=bulges.map((idx)=>idx+1).filter((idx)=>idx<snake.length-1);

  if (bonus){
    bonus.ttl--;
    if (bonus.ttl<=0){
      bonus=null;
    }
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

function drawbonus(){
  if (!bonus) return;
  if (bonus.ttl<10 && animtick%8<4) return;
  const px=bonus.x*tilesize;
  const py=bonus.y*tilesize;
  ctx.fillStyle=lcddark;
  ctx.fillRect(px+3,py+4,tilesize-6,tilesize-8);
  ctx.fillRect(px+5,py+2,tilesize-10,tilesize-4);
  ctx.fillStyle=lcdbg;
  ctx.fillRect(px+6,py+6,2,2);
  ctx.fillRect(px+tilesize-8,py+6,2,2);
}

function drawsnake(){
  if (gamestate==="dying" && Math.floor(deathticks/4)%2===0) return;

  for (let i=snake.length-1; i>=0; i--){
    const seg=snake[i];
    const px=seg.x*tilesize;
    const py=seg.y*tilesize;
    const ishead=(i===0);
    const istail=(i===snake.length-1);
    const hasbulge=bulges.includes(i);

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
    } else if (hasbulge){
      ctx.fillRect(px+1,py+1,tilesize-2,tilesize-2);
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
   requestAnimationFrame(gameloop);
  animtick++;
  if (gamestate==="title"){
    drawtitle();
  } else {
    if (gamestate==="playing" && now-lasttick>=tickdelay()){
      lasttick=now;
      stepgame();
    } else if (gamestate==="dying"){
      deathticks++;
      if (deathticks>34){
        gamestate="gameover";
      }
    }

    drawgrid();
    drawwalls();
    drawfood();
    drawbonus();
    drawsnake();

    if (gamestate==="paused"){
      drawoverlay("PAUSED","SCORE: "+score,"TAP OK TO RESUME");
    } else if (gamestate==="gameover"){
      const line1=newhigh ? "NEW HIGH: "+score+"!" : "SCORE: "+score;
      drawoverlay("GAME OVER",line1,"TAP OK FOR MENU");
    }
  }
}

window.addEventListener("keydown",(e)=>{
  if (e.key==="ArrowUp"||e.key==="w"||e.key==="W"){e.preventDefault();queuedir(0,-1);}
  else if (e.key==="ArrowDown"||e.key==="s"||e.key==="S"){e.preventDefault();queuedir(0,1);}
  else if (e.key==="ArrowLeft"||e.key==="a"||e.key==="A"){e.preventDefault();queuedir(-1,0);}
  else if (e.key==="ArrowRight"||e.key==="d"||e.key==="D"){e.preventDefault();queuedir(1,0);}
  else if (e.key===" "||e.key==="Enter"){e.preventDefault();handleok();}
  else if (e.key==="p"||e.key==="P"){if(gamestate==="playing"||gamestate==="paused") handleok();}
  else if (e.key==="m"||e.key==="M"){mutebutton.click();}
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

canvas.addEventListener("touchstart",(e)=>{
  const t=e.touches[0];
  touchstart={x:t.clientX,y:t.clientY};
},{passive:true});

canvas.addEventListener("touchend",(e)=>{
  if (!touchstart) return;
  const t=e.changedTouches[0];
  const dx=t.clientX-touchstart.x;
  const dy=t.clientY-touchstart.y;
  touchstart=null;
  if (Math.max(Math.abs(dx),Math.abs(dy))<22){
    if (gamestate==="title"||gamestate==="gameover") handleok();
    return;
  }
  if (Math.abs(dx)>Math.abs(dy)){
    queuedir(dx>0?1:-1,0);
  } else {
    queuedir(0,dy>0?1:-1);
  }
});

mutebutton.addEventListener("click",()=>{
  muted=!muted;
  mutebutton.textContent=muted?"OFF":"SFX";
  mutebutton.classList.toggle("muted",muted);
});

pausebutton.addEventListener("click",()=>{
  if (gamestate==="playing"||gamestate==="paused") handleok();
});

fsbutton.addEventListener("click",()=>{
  if (!document.fullscreenElement){
    document.documentElement.requestFullscreen().catch(()=>{});
  } else {
    document.exitFullscreen().catch(()=>{});
  }
});
window.focus();
window.addEventListener("pointerdown",() => window.focus());

updatehud();
requestAnimationFrame(gameloop);
