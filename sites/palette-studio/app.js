function hexToRgb(h){ h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function rgbToHex(r, g, b){ return "#" + [r, g, b].map(function(v){ v = Math.max(0, Math.min(255, Math.round(v))); var s = v.toString(16); return s.length === 1 ? "0" + s : s; }).join("").toUpperCase(); }
function mix(a, b, t){ var x = hexToRgb(a), y = hexToRgb(b); return rgbToHex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); }
function lum(h){ var c = hexToRgb(h); return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; }
function textColor(h){ return lum(h) > 150 ? "#111" : "#fff"; }
function buildPalette(base){
  var steps = [
    {name: "Tint 3", hex: mix(base, "#FFFFFF", 0.75)},
    {name: "Tint 1", hex: mix(base, "#FFFFFF", 0.4)},
    {name: "Base", hex: base.toUpperCase()},
    {name: "Shade 1", hex: mix(base, "#000000", 0.35)},
    {name: "Shade 3", hex: mix(base, "#000000", 0.7)}
  ];
  var hsl = rgbToHsl(hexToRgb(base));
  var acc = hslToHex((hsl[0] + 180) % 360, hsl[1], hsl[2]);
  steps.push({name: "Accent", hex: acc});
  return steps;
}
function rgbToHsl(c){
  var r = c[0] / 255, g = c[1] / 255, b = c[2] / 255;
  var max = Math.max(r, g, b), min = Math.min(r, g, b), h = 0, s = 0, l = (max + min) / 2;
  if (max !== min){
    var d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [h, s, l];
}
function hslToHex(h, s, l){
  var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2, rgb = [0, 0, 0];
  if (h < 60){ rgb = [c, x, 0]; } else if (h < 120){ rgb = [x, c, 0]; } else if (h < 180){ rgb = [0, c, x]; }
  else if (h < 240){ rgb = [0, x, c]; } else if (h < 300){ rgb = [x, 0, c]; } else { rgb = [c, 0, x]; }
  return rgbToHex((rgb[0] + m) * 255, (rgb[1] + m) * 255, (rgb[2] + m) * 255);
}
function loadSaved(){ try { return JSON.parse(localStorage.getItem("palette-saved") || "[]"); } catch(e){ return []; } }
function saveSaved(v){ try { localStorage.setItem("palette-saved", JSON.stringify(v)); } catch(e){} }
function copyText(t){ if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).catch(function(){}); }

var baseInput = document.getElementById("baseColor");
var hexInput = document.getElementById("hexInput");
var baseHexEl = document.getElementById("baseHex");
var paletteEl = document.getElementById("palette");
var heroStrip = document.getElementById("heroStrip");
var current = [];
var currentBase = "#FF5938";

function render(){
  var base = baseInput.value.toUpperCase();
  currentBase = base;
  baseHexEl.textContent = base;
  if (document.activeElement !== hexInput) hexInput.value = base;
  current = buildPalette(base);

  /* the whole page re-floods in the new palette */
  var root = document.documentElement.style;
  root.setProperty("--tint3", current[0].hex);
  root.setProperty("--tint1", current[1].hex);
  root.setProperty("--base", current[2].hex);
  root.setProperty("--shade1", current[3].hex);
  root.setProperty("--shade3", current[4].hex);
  root.setProperty("--accent", current[5].hex);
  root.setProperty("--on-base", textColor(base));

  var hue = Math.round(rgbToHsl(hexToRgb(base))[0]);
  document.getElementById("accentBase").textContent = base + " · " + hue + "°";
  document.getElementById("accentReadout").textContent = current[5].hex + " · " + ((hue + 180) % 360) + "°";

  heroStrip.innerHTML = current.map(function(s){ return '<i style="background:' + s.hex + '"></i>'; }).join("");

  paletteEl.innerHTML = "";
  current.forEach(function(s){
    var b = document.createElement("button");
    b.type = "button"; b.className = "sw";
    b.style.background = s.hex; b.style.color = textColor(s.hex);
    b.setAttribute("aria-label", "Copy " + s.name + " " + s.hex);
    b.innerHTML = '<span class="sw-name">' + s.name + '</span><span class="sw-hex">' + s.hex + "</span>";
    b.addEventListener("click", function(){
      copyText(s.hex);
      var el = b.querySelector(".sw-hex");
      el.textContent = "Copied";
      setTimeout(function(){ el.textContent = s.hex; }, 900);
    });
    paletteEl.appendChild(b);
  });
  scrub();
}
function renderSaved(){
  var saved = loadSaved();
  var list = document.getElementById("savedList");
  document.getElementById("savedEmpty").style.display = saved.length ? "none" : "block";
  list.innerHTML = "";
  saved.forEach(function(p, i){
    var d = document.createElement("div");
    d.className = "saved-card";
    d.innerHTML = '<div class="strip">' + p.colors.map(function(c){ return '<i style="background:' + c + '"></i>'; }).join("") + '</div><div class="meta"><span>' + p.base + ' · ' + p.colors.length + ' colors</span><button type="button">Load</button><button type="button" data-del="' + i + '">Delete</button></div>';
    d.querySelectorAll("button")[0].addEventListener("click", function(){ baseInput.value = p.base; render(); window.scrollTo({top: 0, behavior: "smooth"}); });
    d.querySelectorAll("button")[1].addEventListener("click", function(){ var s = loadSaved(); s.splice(i, 1); saveSaved(s); renderSaved(); });
    list.appendChild(d);
  });
}
baseInput.addEventListener("input", render);
hexInput.addEventListener("change", function(){
  var v = hexInput.value.trim();
  if (/^#?[0-9a-fA-F]{6}$/.test(v)){ baseInput.value = v.charAt(0) === "#" ? v : "#" + v; render(); }
  else hexInput.value = baseInput.value;
});
document.getElementById("randomBtn").addEventListener("click", function(){
  var h = "#" + Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0").toUpperCase();
  baseInput.value = h; render();
});
document.getElementById("saveBtn").addEventListener("click", function(){
  var saved = loadSaved();
  saved.unshift({base: baseInput.value.toUpperCase(), colors: current.map(function(s){ return s.hex; })});
  saveSaved(saved.slice(0, 12));
  renderSaved();
  var btn = document.getElementById("saveBtn");
  btn.textContent = "Saved ✓";
  setTimeout(function(){ btn.textContent = "Save this palette"; }, 1200);
});
document.getElementById("cssBtn").addEventListener("click", function(){
  var css = ":root {\n" + current.map(function(s, i){ return "  --color-" + (i + 1) + ": " + s.hex + "; /* " + s.name + " */"; }).join("\n") + "\n}";
  copyText(css);
  var btn = document.getElementById("cssBtn");
  btn.textContent = "Copied as CSS";
  setTimeout(function(){ btn.textContent = "Copy as CSS"; }, 1200);
});

/* ---------- scroll scrub : colour itself is the story ---------- */
function chapterProgress(id){
  var el = document.getElementById(id);
  var r = el.getBoundingClientRect();
  var total = el.offsetHeight - window.innerHeight;
  if (total <= 0) return 0;
  return Math.max(0, Math.min(1, -r.top / total));
}
var tintStage = document.getElementById("tintStage");
var shadeStage = document.getElementById("shadeStage");
var accentPanel = document.getElementById("accentPanel");
function scrub(){
  var pT = chapterProgress("chTint");
  var tintHex = mix(currentBase, "#FFFFFF", pT * 0.75);
  tintStage.style.background = tintHex;
  document.getElementById("tintReadout").textContent = tintHex;
  document.getElementById("tintPct").textContent = "+ " + Math.round(pT * 75) + "% WHITE";
  document.getElementById("tintBar").style.left = (pT * 100) + "%";

  var pS = chapterProgress("chShade");
  var shadeHex = mix(currentBase, "#000000", pS * 0.7);
  shadeStage.style.background = shadeHex;
  document.getElementById("shadeReadout").textContent = shadeHex;
  document.getElementById("shadePct").textContent = "+ " + Math.round(pS * 70) + "% BLACK";
  document.getElementById("shadeBar").style.left = (pS * 100) + "%";

  var pA = chapterProgress("chAccent");
  var eased = pA * pA * (3 - 2 * pA);
  accentPanel.style.width = (eased * 50) + "%";
}
var ticking = false;
window.addEventListener("scroll", function(){
  if (!ticking){ ticking = true; requestAnimationFrame(function(){ scrub(); ticking = false; }); }
}, {passive: true});
window.addEventListener("resize", scrub);

render();
renderSaved();
