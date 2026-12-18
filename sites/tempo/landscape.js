// Paint a seeded print once per scene. The reflected ridges share the sky's pixels.
const palettes=[
 ['Rose dusk','#262448','#954963','#fe8061','#ffbf79','#fff2bb','#ba5658','#863c54','#542743','#321d37','#19152b'],
 ['Blue hour','#080f31','#254689','#768bc2','#e7a9bc','#fff7e5','#5f649a','#38467b','#202e5c','#161d43','#090f29'],
 ['Pine valley','#082633','#166069','#74a590','#ffe197','#fffada','#548982','#2a6668','#18474c','#10313a','#081b24']
];
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
canvas.width=1800; canvas.height=1100;
let sceneIndex=0;
function paint(){
 const p=palettes[sceneIndex];
 let seed=391+sceneIndex;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 const sky=ctx.createLinearGradient(0,0,0,760);
 [0,.46,.84,1].forEach((n,i)=>sky.addColorStop(n,p[i+1]));
 ctx.fillStyle=sky;ctx.fillRect(0,0,1800,1100);
 for(let i=0;i<500;i++){
   ctx.fillStyle='rgba(255,250,220,'+rand()*.65+')';
   ctx.fillRect(rand()*1800,rand()*385,2,2);
 }
 const narrow=innerWidth<innerHeight;
 const sun=narrow?771:sceneIndex===1?1390:420;
 ctx.fillStyle=p[5];ctx.shadowBlur=105;ctx.shadowColor=p[4];
 ctx.beginPath();ctx.arc(sun,narrow?561:490,narrow?39:sceneIndex===1?47:85,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
 for(let i=0;i<130;i++){
   ctx.fillStyle='#fff5da12';ctx.fillRect(rand()*1800,340+rand()*340,rand()*250,rand()*3);
 }
 function pine(x,y,h){
   ctx.fillRect(x-h*.012,y-h,h*.024,h);
   for(let j=1;j<=24;j++){
     const a=j/26,w=h*(.03+.15*a);
     ctx.beginPath();ctx.moveTo(x,y-h+h*a-h*.14);
     ctx.lineTo(x+w*rand(),y-h+h*a);ctx.lineTo(x-w*rand(),y-h+h*a);ctx.fill();
   }
 }
 function ridge(points,color,trees){
   ctx.fillStyle=color;
   let n=0;
   for(let x=0;x<1800;x++){
     const u=x/150,i=Math.floor(u);
     n=n*.96+(rand()-.5)*5;
     const y=points[i]+(points[i+1]-points[i])*(u-i)+n+Math.sin(x/19)*5;
     ctx.fillRect(x,y,1,1100-y);
     if(trees&&rand()<9/trees)pine(x,y+4,trees*(.28+rand()));
   }
 }
 ridge([450,390,480,570,530,620,655,583,496,540,440,399,480],p[6],0);
 ridge([365,430,518,550,644,666,705,657,610,524,480,540,450],p[7],0);
 ridge([547,490,566,641,682,750,775,728,683,613,590,484,380],p[8],15);
 ridge([481,586,650,712,749,788,810,815,741,682,630,604,538],p[9],37);
 for(let y=760;y<1100;y++){
   const offset=Math.round((rand()-.5)*(10+(y-760)*.28));
   ctx.drawImage(canvas,0,1519-y,1800,1,offset,y,1800,1);
   ctx.fillStyle='rgba(22,17,39,'+(.21+rand()*.19)+')';ctx.fillRect(0,y,1800,1);
 }
 for(let i=0;i<2000;i++){
   ctx.fillStyle='#ffecce24';ctx.fillRect(rand()*1800,760+rand()*340,rand()*54,1);
 }
 ridge([635,703,846,922,980,1031,1089,1085,1030,918,828,784,649],p[10],70);
 for(let i=0;i<80;i++){
   const x=rand()*550;
   pine(i%2?x:1800-x,880+x*.38,(.5+rand())*(480-x*.81));
 }
 const fade=ctx.createLinearGradient(0,480,0,1100);
 fade.addColorStop(0,'#120b2200');fade.addColorStop(.57,'#120b2266');fade.addColorStop(1,'#100a1fee');
 ctx.fillStyle=fade;ctx.fillRect(0,0,1800,1100);
 const pixels=ctx.getImageData(0,0,1800,1100),data=pixels.data;
 for(let i=0;i<data.length;i+=4){
   const grain=(rand()-.5)*18;
   for(let c=0;c<3;c++)data[i+c]+=grain;
 }
 ctx.putImageData(pixels,0,0);
 document.querySelector('#scene span').textContent=p[0];
}
document.querySelector('#scene').onclick=()=>{sceneIndex=(sceneIndex+1)%palettes.length;paint()};
paint();
matchMedia('(orientation: portrait)').addEventListener('change',paint);
