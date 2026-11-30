const canvas= document.getElementById("gameCanvas");
const ctx= canvas.getContext("2d");

const tilesize=18;
const cols=canvas.width/tilesize;
const rows=canvas.height/tilesize;

const lcdbg="#9bbc0f";
const lcdgrid="#8bac0f";
const lcdmid="#306230";
const lcddark="#0f380f";

let snake=[
  {x:8,y:8},
  {x:7,y:8},
  {x:6,y:8},
  {x:5,y:8}
];
let dir={x:1,y:0};
let food={x:12,y:8};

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

drawgrid();
drawfood();
drawsnake();
