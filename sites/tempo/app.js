var deadline;
var MODES = {focus: 25 * 60, short: 5 * 60, long: 15 * 60};
var LABELS = {focus: "Focus", short: "Short break", long: "Long break"};
var mode = "focus";
var remaining = MODES.focus;
var running = false;
var timer = null;

function todayKey(){ return new Date().toISOString().slice(0, 10); }
function loadStats(){
  try { return JSON.parse(localStorage.getItem("tempo-stats") || "{}"); } catch(e){ return {}; }
}
function saveStats(s){ try { localStorage.setItem("tempo-stats", JSON.stringify(s)); } catch(e){} }
var stats = loadStats();
if (!stats.days) stats.days = {};
if (!stats.total) stats.total = 0;

var timeEl = document.getElementById("time");
var startBtn = document.getElementById("startBtn");

function fmt(s){ var m = Math.floor(s / 60), sec = s % 60; return (m < 10 ? "0" : "") + m + ":" + (sec < 10 ? "0" : "") + sec; }
function render(){
  timeEl.textContent = fmt(remaining);
  startBtn.classList.toggle('running',running);
  document.querySelectorAll('.mode').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  startBtn.textContent = running ? "Pause" : (remaining < MODES[mode] ? "Resume" : "Start " + LABELS[mode].toLowerCase());
  document.title = fmt(remaining) + " · Tempo — " + LABELS[mode];
}
function renderStats(){
  var today = stats.days[todayKey()] || 0;
  document.getElementById("statToday").textContent = today;
  document.getElementById("statTotal").textContent = stats.total;
  var streak = 0, d = new Date();
  while (stats.days[d.toISOString().slice(0, 10)]) { streak++; d.setDate(d.getDate() - 1); }
  document.getElementById("statStreak").textContent = streak;
  var dots = document.getElementById("dots");
  dots.innerHTML = "";
  var done = today % 4;
  for (var i = 0; i < 4; i++){ var dot = document.createElement("i"); if (i < done) dot.className = "done"; dots.appendChild(dot); }
}
function setMode(m){
  mode = m; remaining = MODES[m]; stopTimer();
  document.querySelectorAll(".mode").forEach(function(b){ b.classList.toggle("on", b.dataset.mode === m); });
  render();
}
function stopTimer(){ running = false; if (timer){ clearInterval(timer); timer = null; } }
function tick(){
  remaining=Math.max(0,Math.ceil((deadline-Date.now())/1000));
  if (remaining <= 0){
    stopTimer();
    if (mode === "focus"){
      stats.total++;
      stats.days[todayKey()] = (stats.days[todayKey()] || 0) + 1;
      saveStats(stats);
      renderStats();
      var done = stats.days[todayKey()] % 4;
      setMode(done === 0 ? "long" : "short");
    } else {
      setMode("focus");
    }
    render();
    return;
  }
  render();
}
startBtn.addEventListener("click", function(){
  if (running){ tick(); stopTimer(); render(); return; }
  running = true;
  deadline=Date.now()+remaining*1000;
  timer = setInterval(tick, 500);
  render();
});
document.getElementById("resetBtn").addEventListener("click", function(){ stopTimer(); remaining = MODES[mode]; render(); });
document.querySelectorAll(".mode").forEach(function(b){ b.addEventListener("click", function(){ if(mode!==b.dataset.mode)setMode(b.dataset.mode); }); });
render();
renderStats();
const dialog=document.querySelector('dialog');
document.querySelector('#stats').onclick=()=>dialog.showModal();
document.querySelector('#close').onclick=()=>dialog.close();
const sound=document.querySelector('#sound');
let audio;
sound.onclick=async()=>{
  if(!audio){
    audio=new AudioContext();
    const noise=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate);
    const samples=noise.getChannelData(0);
    let previous=0;
    for(let i=0;i<samples.length;i++){
      previous=(previous+.025*(Math.random()*2-1))*.991;
      samples[i]=previous*(.47-.34*Math.cos(2*Math.PI*i/samples.length));
    }
    const source=audio.createBufferSource();
    source.buffer=noise;source.loop=true;source.connect(audio.destination);source.start();
  }
  const on=sound.getAttribute('aria-pressed')==='false';
  await (on?audio.resume():audio.suspend());
  sound.setAttribute('aria-pressed',on);
  sound.querySelector('span').textContent=on?'Sound on':'Sound off';
};
