const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);

/* ---- pinned story: noise resolves into momentum ---- */
const canvas=$('#signal'),ctx=canvas.getContext('2d');
let W=0,H=0,DPR=1,progress=0,target=0;
// deterministic scatter
let seed=42;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
const dots=Array.from({length:170},(_,i)=>({t:i/169,sx:rnd(),sy:rnd(),r:.8+rnd()*2.2,ph:rnd()*6.28}));
const curveY=t=>1-Math.pow(t,1.9)*.78-.06; // normalized, 1=bottom
function resize(){DPR=Math.min(devicePixelRatio||1,2);W=canvas.clientWidth;H=canvas.clientHeight;canvas.width=W*DPR;canvas.height=H*DPR;ctx.setTransform(DPR,0,0,DPR,0,0)}
addEventListener('resize',resize);resize();

const stages=$$('.stage'),lede=$('#lede'),eyebrow=$('#eyebrowText');
const LEDES=['Every dashboard shouting. No decision made.','NxtGen separates the signal from the static.','One clear call. Momentum you can measure.'];
const EYEBROWS=['Live signals · 12,408 today','Filtering · 214 real signals','Next best action · double down on referrals'];
let stageIdx=-1;
function setStage(i){
  if(i===stageIdx)return;stageIdx=i;
  stages.forEach((s,j)=>{s.style.transition='opacity .55s ease,transform .55s cubic-bezier(.2,.7,.2,1)';s.classList.toggle('is-on',j===i)});
  lede.textContent=LEDES[i];eyebrow.textContent=EYEBROWS[i];
  $$('.chapters span').forEach((c,j)=>c.classList.toggle('is-on',j===i));
  $('#heroActions').classList.toggle('show',i===2);
  $('#scrollCue').style.opacity=i===2?0:1;
}
function draw(now){
  const p=smooth(clamp(progress));
  ctx.clearRect(0,0,W,H);
  const phone=W<700;
  const x0=phone?W*.04:W*.34,x1=phone?W*.96:W*.79,yTop=phone?H*.50:H*.18,yBot=phone?H*.74:H*.86;
  const X=t=>lerp(x0,x1,t),Y=t=>lerp(yTop,yBot,curveY(t));
  // grid
  ctx.strokeStyle='rgba(242,244,239,.055)';ctx.lineWidth=1;
  for(let i=0;i<=6;i++){const x=lerp(x0,x1,i/6);ctx.beginPath();ctx.moveTo(x,yTop-30);ctx.lineTo(x,yBot+24);ctx.stroke()}
  for(let i=0;i<=4;i++){const y=lerp(yTop,yBot,i/4);ctx.beginPath();ctx.moveTo(x0,y);ctx.lineTo(x1,y);ctx.stroke()}
  // noisy polyline, fades as signal resolves
  if(p<.92){ctx.beginPath();let s=7;const r2=()=>{s=(s*1103515245+12345)%2147483648;return s/2147483648};
    for(let i=0;i<=90;i++){const t=i/90,x=X(t),y=lerp(yTop,yBot,.55)+(r2()-.5)*(yBot-yTop)*.62*(1-p*.75);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
    ctx.strokeStyle=`rgba(154,163,173,${.34*(1-p)})`;ctx.lineWidth=1.4;ctx.stroke()}
  // dots converge onto curve
  for(const d of dots){
    const wob=Math.sin(now/900+d.ph)*7*(1-p);
    const x=lerp(lerp(x0,x1,d.sx),X(d.t),p),y=lerp(lerp(yTop,yBot,d.sy),Y(d.t),p)+wob;
    const on=p>.55&&d.t<p;
    ctx.beginPath();ctx.arc(x,y,on?d.r+.7:d.r,0,6.29);
    ctx.fillStyle=on?`rgba(200,255,61,${.35+.6*p})`:`rgba(190,198,208,${.16+.3*(1-p)})`;ctx.fill();
  }
  // momentum curve draws in
  if(p>.08){
    const upto=clamp((p-.08)/.85);
    const grad=ctx.createLinearGradient(x0,0,x1,0);grad.addColorStop(0,'rgba(200,255,61,.25)');grad.addColorStop(1,'#c8ff3d');
    ctx.beginPath();
    for(let i=0;i<=100;i++){const t=upto*i/100;i?ctx.lineTo(X(t),Y(t)):ctx.moveTo(X(t),Y(t))}
    ctx.strokeStyle=grad;ctx.lineWidth=phone?3.5:5;ctx.lineCap='round';
    ctx.shadowColor='rgba(200,255,61,.55)';ctx.shadowBlur=22*p;ctx.stroke();ctx.shadowBlur=0;
    // area under curve
    ctx.lineTo(X(upto),yBot+24);ctx.lineTo(X(0),yBot+24);ctx.closePath();
    const ag=ctx.createLinearGradient(0,yTop,0,yBot);ag.addColorStop(0,'rgba(200,255,61,.16)');ag.addColorStop(1,'rgba(200,255,61,0)');
    ctx.fillStyle=ag;ctx.fill();
    // head dot + label
    const hx=X(upto),hy=Y(upto);
    ctx.beginPath();ctx.arc(hx,hy,7,0,6.29);ctx.fillStyle='#c8ff3d';ctx.fill();
    ctx.beginPath();ctx.arc(hx,hy,14+4*Math.sin(now/350),0,6.29);ctx.strokeStyle='rgba(200,255,61,.45)';ctx.lineWidth=1.5;ctx.stroke();
    if(p>.72){ctx.font='700 15px "JetBrains Mono",monospace';ctx.fillStyle='#c8ff3d';ctx.textAlign='right';
      ctx.fillText('+34% velocity',Math.min(hx,W-24),hy-26)}
  }
}
function onScroll(){
  const story=$('#story'),r=story.getBoundingClientRect();
  target=clamp(-r.top/(story.offsetHeight-innerHeight));
}
addEventListener('scroll',onScroll,{passive:true});onScroll();
(function loop(now){
  progress+=(target-progress)*.12;
  if(Math.abs(target-progress)<.0004)progress=target;
  const p=progress;
  setStage(p<.34?0:p<.7?1:2);
  $('#railFill').style.width=(p*100)+'%';
  $('#mConfidence').textContent=Math.round(lerp(23,94,smooth(p)))+'%';
  $('#mActivation').textContent=lerp(61.2,84.6,smooth(p)).toFixed(1)+'%';
  $('#mVelocity').textContent='+'+Math.round(lerp(4,34,smooth(p)))+'%';
  if(p<1||target<1||progress>0)draw(now||0);
  requestAnimationFrame(loop);
})(0);

/* ---- reveal ---- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('visible');io.unobserve(e.target)}}),{threshold:.14});
$$('.reveal').forEach(el=>io.observe(el));

/* ---- decision lab ---- */
const SCEN={
  referrals:{pipe:530,cac:-45,act:19,risk:'Low',curve:1.9,verdict:'Double down. Referral cohorts are compounding.'},
  paid:{pipe:210,cac:-62,act:6,risk:'Medium',curve:1.2,verdict:'Cut and reallocate. Paid clicks are not activating.'},
  onboarding:{pipe:380,cac:-22,act:34,risk:'Low',curve:2.4,verdict:'Ship it now. One step is costing you activation.'},
  pricing:{pipe:460,cac:-8,act:-9,risk:'High',curve:1.5,verdict:'Test small. Revenue up, activation pays for it.'}
};
let scenario='referrals';
function fmtPipe(v){return (v>=0?'+$':'−$')+Math.abs(Math.round(v))+'k'}
function runLab(){
  const s=SCEN[scenario],b=+$('#budget').value,h=+$('#horizon').value;
  $('#budgetOut').textContent=b+'%';$('#horizonOut').textContent=h+' days';
  $('#budget').style.setProperty('--fill',b+'%');
  $('#horizon').style.setProperty('--fill',((h-30)/150*100)+'%');
  const k=(b/100)*(h/90);
  $('#labPipeline').textContent=fmtPipe(s.pipe*k);
  $('#labCac').textContent=(s.cac*k>0?'+':'−')+Math.abs(Math.round(s.cac*k))+'%';
  $('#labActivation').textContent=(61.2+s.act*k).toFixed(1)+'%';
  $('#labRisk').textContent=b>75&&s.risk!=='Low'?'High':s.risk;
  $('#verdict').textContent=b<10?'Too small to read. Shift more budget to see a signal.':s.verdict;
  // chart path
  const pts=[];for(let i=0;i<=24;i++){const t=i/24;
    const lift=Math.pow(t,s.curve)*150*clamp(k*1.4,.06,1.25);
    pts.push([t*560,196-lift-Math.sin(t*9)*4*(1-k)])}
  const d='M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' L');
  $('#labLine').setAttribute('d',d);
  $('#labArea').setAttribute('d',d+' L560 220 L0 220 Z');
  const last=pts[pts.length-1],dot=$('#labDot');
  dot.setAttribute('cx',Math.min(last[0],548));dot.setAttribute('cy',Math.max(last[1],14));
}
$$('.scenario').forEach(btn=>btn.addEventListener('click',()=>{
  $$('.scenario').forEach(b=>b.classList.toggle('is-on',b===btn));
  scenario=btn.dataset.scenario;runLab();
}));
['budget','horizon'].forEach(id=>$('#'+id).addEventListener('input',runLab));
runLab();

/* ---- billing toggle (preserved) ---- */
$$('.billing-btn').forEach(btn=>btn.addEventListener('click',()=>{
  $$('.billing-btn').forEach(b=>b.classList.toggle('is-on',b===btn));
  $$('.amount').forEach(a=>a.textContent=a.dataset[btn.dataset.period]);
  $$('.period').forEach(p=>p.textContent=btn.dataset.period==='annual'?'/ seat / mo, billed yearly':'/ seat / mo');
}));
