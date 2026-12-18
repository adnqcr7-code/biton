const $ = id => document.getElementById(id);
const collection = [
  {id:'moon',name:'Moon jelly',latin:'Aurelia aurita',accent:'#ff8752',glow:'67,125,242',root:110,parts:[
    'Muscles around the bell contract to push water out. When the bell relaxes, water flows back in. The four horseshoe shapes are reproductive organs.',
    'Four folded arms surround the mouth. Tiny beating hairs move food along their surfaces and into the mouth.',
    'A fringe of short tentacles lines the rim. Stinging cells catch plankton drifting through the water.'
  ]},
  {id:'nettle',name:'Sea nettle',latin:'Chrysaora fuscescens',accent:'#ffc577',glow:'197,83,43',root:82.41,parts:[
    'The Pacific sea nettle has a golden, saucer-shaped bell. Its rhythmic contractions propel the animal through coastal waters.',
    'The broad, ruffled arms transfer captured prey to the mouth. They can stretch well beyond the width of the bell.',
    'Long trailing tentacles form a fishing net. Contact triggers microscopic capsules that fire threads into prey.'
  ]},
  {id:'stripe',name:'Purple stripe',latin:'Chrysaora colorata',accent:'#82ffe0',glow:'106,69,207',root:130.81,parts:[
    'Radial purple markings develop on the bell as this jelly matures. The markings stand out against its translucent tissue.',
    'The four oral arms have tightly folded edges. They gather and transport prey, including other jellies.',
    'Eight long tentacles develop around the bell. Young crabs sometimes shelter alongside them.'
  ]}
];
const parts=['Bell','Oral arms','Tentacles'];
const markers=[...$('points').children];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let play=!reduced.matches,model,selected=0,reading=false,part=0,clock=.2,yaw=0,pitch=0,velocity=0;
let pointer,turnTime=0,dirty=true,serial=0;
let audio,gain;
let diving=false,diveTime=0,chapter=0,priorMotion;
const captions=[
  'Look through the bell. The four pink horseshoes are reproductive organs, a clue that you’re looking at a moon jelly.',
  'Watch the sea nettle trail its long tentacles. They catch drifting prey, while the ruffled arms carry it to the mouth.',
  'Follow the purple lines from the crown to the rim. These markings become more distinct as the jelly matures.'
];
function endDive(){
  if(!diving)return;
  diving=false;
  document.body.classList.remove('touring');
  $('tour').hidden=true;
  play=priorMotion;
  pitch=yaw=velocity=0;
  motion();
}
$('stop').onclick=endDive;
$('start').onclick=()=>{
  $('directory').close();
  anatomy(false);
  switchTo(0);
  diving=true;chapter=0;diveTime=0;
  priorMotion=play;play=true;motion();
  $('tourText').textContent=captions[0];
  $('tour').hidden=false;
  document.body.classList.add('touring');
};
function guide(dt){
  diveTime+=dt;
  if(diveTime>=30){endDive();return}
  if(diveTime>=(chapter+1)*10){
    chapter++;
    switchTo(chapter,1,true);
    $('tourText').textContent=captions[chapter];
  }
  $('elapsed').style.transform='scaleX('+diveTime/30+')';
  if(!reduced.matches){
    const progress=diveTime%10/10;
    yaw=progress*2.8;
    pitch=[-.6,.35,-.49][chapter]*Math.sin(progress*Math.PI);
  }
}
const voices=[];
function tune(){
  if(!audio)return;
  voices.forEach((v,i)=>v.frequency.setTargetAtTime(collection[selected].root*[.5,1,1.502,2.003,2.996][i],audio.currentTime,.4));
}
$('sound').onclick=async()=>{
  if(!audio){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio){$('sound').hidden=true;return}
    audio=new Audio();
    gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination);
    for(let i=0;i<5;i++){
      const osc=audio.createOscillator(), amp=audio.createGain(),lfo=audio.createOscillator(),mod=audio.createGain();
      amp.gain.value=.058/(i+1);
      lfo.frequency.value=.065+.032*i;
      mod.gain.value=amp.gain.value*.74;
      lfo.connect(mod).connect(amp.gain);lfo.start();
      osc.connect(amp).connect(gain);osc.start();voices.push(osc);
    }
    // Slow stereo swells behind the tonal layers.
    const buffer=audio.createBuffer(2,audio.sampleRate*6,audio.sampleRate);
    for(let channel=0;channel<2;channel++){
      const out=buffer.getChannelData(channel);
      let value=0;
      for(let j=0;j<out.length;j++){
        value=.985*value+.015*(Math.random()-.5);
        out[j]=value*(.12+.16*Math.sin(Math.PI*j/out.length)**2);
      }
    }
    const water=audio.createBufferSource();
    water.buffer=buffer;water.loop=true;water.connect(gain);water.start();
    tune();
  }
  await audio.resume();
  const on=$('sound').getAttribute('aria-pressed')!=='true';
  gain.gain.setTargetAtTime(on?1:0,audio.currentTime,.22);
  $('sound').setAttribute('aria-pressed',on);
  $('soundText').textContent=on?'Sound on':'Sound off';
};
function motion(){
  $('motion').setAttribute('aria-pressed',play);
  $('motion').setAttribute('aria-label',play?'Pause motion':'Resume motion');
  $('motion').firstElementChild.textContent=play?'':'▷';
  dirty=true;
}
$('motion').onclick=()=>{play=!play;velocity=0;motion()};
reduced.onchange=()=>{play=!reduced.matches;motion()};
motion();

function explain(n){
  part=n%3;
  $('organ').textContent=parts[part];
  $('fact').textContent=collection[selected].parts[part];
  markers.forEach((m,i)=>{m.classList.toggle('active',i===part);m.setAttribute('aria-pressed',i===part)});
}
function anatomy(on){
  reading=on;
  document.body.classList.toggle('reading',on);
  $('explore').setAttribute('aria-expanded',on);
  $('exploreText').textContent=on?'Close anatomy':'Explore anatomy';
  $('explore').firstElementChild.textContent=on?'−':'+';
  $('detail').hidden=!on;
  $('points').hidden=!on||!model;
  pitch=yaw=velocity=0;
  explain(0);dirty=true;
}
$('explore').onclick=()=>anatomy(!reading);
markers.forEach((m,i)=>m.onclick=()=>explain(i));
$('nextPart').onclick=()=>explain(part+1);
$('index').onclick=()=>$('directory').showModal();
$('close').onclick=()=>$('directory').close();
$('directory').onclick=e=>{if(e.target===$('directory')&&e.clientX<$('directory').getBoundingClientRect().left)$('directory').close()};

function switchTo(index,dir=1,guided=false){
  if(!guided)endDive();
  const n=(index+3)%3;
  if(n===selected)return;
  const id=++serial;
  selected=n;
  tune();
  const duration=play&&!reduced.matches?380:0;
  const exit={opacity:0,transform:'translateY('+(-dir*50)+'px)'};
  const enter={opacity:0,transform:'translateY('+(dir*55)+'px)'};
  const nodes=[$('stage'),$('copy')];
  nodes.forEach(el=>el.animate([{},exit],{duration:duration*.55,easing:'ease-in',fill:'forwards'}));
  setTimeout(()=>{
    if(id!==serial)return;
    const item=collection[n];
    model?.select(n);
    $('still').src='/sites/pelagic/'+item.id+'.webp';
    $('name').textContent=item.name;
    $('copy').classList.toggle('long',n===2);
    $('latin').textContent=item.latin;
    $('page').textContent='0'+(n+1);
    $('number').textContent='0'+(n+1)+' / 03';
    $('jelly').setAttribute('aria-label',item.name+'. Drag or use the arrow keys to rotate.');
    document.body.style.setProperty('--accent',item.accent);
    document.body.style.setProperty('--glow',item.glow);
    [...$('rail').children].forEach((b,i)=>b.setAttribute('aria-current',i===n));
    anatomy(reading);
    nodes.forEach(el=>{
      el.getAnimations().forEach(a=>a.cancel());
      el.animate([enter,{opacity:1,transform:'translateY(0)'}],{duration,easing:'cubic-bezier(.19,1,.22,1)'});
    });
  },duration*.55);
}
collection.forEach((item,i)=>{
 const dot=document.createElement('button');
 dot.setAttribute('aria-label',item.name);
 dot.setAttribute('aria-current',i===0);
 dot.onclick=()=>switchTo(i,Math.sign(i-selected));
 $('rail').append(dot);
 const entry=document.createElement('button');
 entry.innerHTML='<img src="/sites/pelagic/'+item.id+'.webp" alt="">'+item.name;
 entry.onclick=()=>{$('directory').close();dot.click()};
 $('entries').append(entry);
});
$('next').onclick=()=>switchTo(selected+1);
$('prev').onclick=()=>switchTo(selected-1,-1);
window.onwheel=e=>{
  if($('directory').open||Math.abs(e.deltaY)<16||performance.now()-turnTime<950)return;
  turnTime=performance.now();
  const d=Math.sign(e.deltaY);
  switchTo(selected+d,d);
};
const canvas=$('jelly');
const clamp=x=>Math.max(-.77,Math.min(.77,x));
canvas.onpointerdown=e=>{
  if(pointer||!model||diving)return;
  canvas.setPointerCapture(e.pointerId);
  pointer={x:e.clientX,y:e.clientY,id:e.pointerId};
  velocity=0;
};
canvas.onpointermove=e=>{
  if(!pointer||pointer.id!==e.pointerId)return;
  const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
  velocity=dx*.009;
  yaw+=velocity;
  pitch=clamp(pitch+dy*.005);
  pointer.x=e.clientX;pointer.y=e.clientY;dirty=true;
};
canvas.onlostpointercapture=()=>pointer=null;
document.addEventListener('keydown',e=>{
  if($('directory').open)return;
  if(e.key==='Escape')endDive();
  if(e.key==='Escape'&&reading)anatomy(false);
  if(!e.key.startsWith('Arrow'))return;
  e.preventDefault();
  const d=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1;
  if(e.target===canvas&&!diving){
    if(['ArrowLeft','ArrowRight'].includes(e.key))yaw+=d*.28;
    else pitch=clamp(pitch+d*.12);
    dirty=true;
  }else switchTo(selected+d,d);
});

const dust=$('dust').getContext('2d');
const specks=Array.from({length:1100},()=>[Math.random(),Math.random(),Math.random()**3]);
function resize(){
  model?.resize();
  dust.canvas.width=innerWidth;dust.canvas.height=innerHeight;dirty=true;
}
function plankton(t){
  dust.clearRect(0,0,innerWidth,innerHeight);
  dust.fillStyle='#b2dfff';
  for(const [x,y,z] of specks){
    dust.globalAlpha=.1+z*.52*(.55+.45*Math.sin(t*.74+x*523));
    const r=.3+z*1.4;
    dust.fillRect(x*innerWidth+Math.sin(y*42+t*.22)*z*20,((y+1-t*(z+.1)*.005)%1+1)%1*innerHeight,r,r);
  }
}
let last=performance.now();
function animate(now){
  const dt=(now-last)/1000;
  const elapsed=Math.min(.065,dt);
  last=now;
  if(play&&!$('directory').open){
    if(diving)guide(dt);
    if(!diving||!reduced.matches)clock+=elapsed;
    if(!pointer){yaw+=velocity*elapsed*45;velocity*=Math.exp(-elapsed*5)}
    dirty=true;
  }
  if(dirty){
    plankton(clock);
    model?.draw(clock,yaw,pitch,1,0,reading?markers:null);
    dirty=false;
  }
  requestAnimationFrame(animate);
}
function fallback(){
  model=null;
  canvas.hidden=true;$('still').hidden=false;$('hint').hidden=true;$('points').hidden=true;
}
document.addEventListener('visibilitychange',()=>{
  last=performance.now();
  if(audio&&$('sound').getAttribute('aria-pressed')==='true'){
    if(document.hidden)audio.suspend();else audio.resume();
  }
});
window.addEventListener('resize',resize);
canvas.addEventListener('webglcontextlost',fallback);
resize();
requestAnimationFrame(animate);
try{
  const {ocean}=await import('./ocean.js');
  model=ocean(canvas);
  model.select(selected);
  resize();
  $('still').hidden=true;
  $('points').hidden=!reading;
}catch(error){console.warn('Using illustrated view',error);fallback()}
