const q = s => document.querySelector(s), el = q("#cell"), g = el.getContext("2d");
const SCALE = .55, OX = 400, OY = 390, X = x => OX + x * SCALE, Y = y => OY - y * SCALE, RAD = Math.PI / 180;
let angles = rbInverse(380, 180, 0, -1), target = [380, 180], program = [], play = null, trace = [], reachable = true;
const phi = () => +q("#phi").value * RAD, elbow = () => +q("#elbow").value;
function solve() {
  const s = rbInverse(target[0], target[1], phi(), elbow()); reachable = !!s;
  if (s) angles = s;
}
function sliders() { ["j1", "j2", "j3"].forEach((id, i) => { q("#" + id).value = Math.round(angles[i] / RAD); q(`#${id}-v`).textContent = Math.round(angles[i] / RAD); }); q("#phi-v").textContent = q("#phi").value; }
function arm(a, colour, width) {
  const { points } = rbForward(a);
  g.strokeStyle = colour; g.lineCap = "round"; g.lineJoin = "round";
  points.slice(1).forEach((p, i) => { g.strokeStyle = i === 2 && colour !== "#6b7398" ? "#f2b134" : colour; g.lineWidth = width - i * width / 4; g.beginPath(); g.moveTo(X(points[i][0]), Y(points[i][1])); g.lineTo(X(p[0]), Y(p[1])); g.stroke(); });
  points.slice(0, 3).forEach(p => { g.fillStyle = "#070a18"; g.strokeStyle = "#dbe7ff"; g.lineWidth = 3; g.beginPath(); g.arc(X(p[0]), Y(p[1]), 8, 0, 7); g.fill(); g.stroke(); });
}
function draw() {
  g.clearRect(0, 0, 800, 480);
  g.strokeStyle = "#1b254d"; g.lineWidth = 1;
  for (let x = -700; x <= 700; x += 100) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), 480); g.stroke(); }
  for (let y = -100; y <= 700; y += 100) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(800, Y(y)); g.stroke(); }
  g.setLineDash([5, 5]); g.strokeStyle = "#3a4a8a";
  [RB_LINKS[0] + RB_LINKS[1], RB_LINKS[0] - RB_LINKS[1]].forEach(r => { g.beginPath(); g.arc(OX, OY, r * SCALE, 0, 7); g.stroke(); }); g.setLineDash([]);
  g.fillStyle = "#1a2450"; g.fillRect(OX - 30, OY, 60, 24);
  if (trace.length > 1) { g.strokeStyle = "#3ddc97"; g.lineWidth = 2; g.beginPath(); trace.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); }
  program.forEach((p, i) => { g.fillStyle = "#f2b134"; g.beginPath(); g.arc(X(p.tip[0]), Y(p.tip[1]), 5, 0, 7); g.fill(); g.font = "13px system-ui"; g.fillText("P" + (i + 1), X(p.tip[0]) + 8, Y(p.tip[1]) - 8); });
  arm(angles, "#22c7ff", 20);
  if (!play) { g.strokeStyle = reachable ? "#f2b134" : "#ff5d73"; g.lineWidth = 2; const [x, y] = [X(target[0]), Y(target[1])]; g.beginPath(); g.arc(x, y, 10, 0, 7); g.moveTo(x - 16, y); g.lineTo(x + 16, y); g.moveTo(x, y - 16); g.lineTo(x, y + 16); g.stroke(); }
  const { tip, tool } = rbForward(angles), singular = Math.abs(Math.sin(angles[1])) < .12;
  q("#status").textContent = !reachable ? "Out of reach: the target is outside the work envelope." : singular ? "Near a singularity: the arm is almost straight or folded." : "Target reached.";
  q("#status").className = !reachable ? "bad" : singular ? "warn" : "good";
  q("#readings").innerHTML = [["Tool X", Math.round(tip[0]) + " mm"], ["Tool Y", Math.round(tip[1]) + " mm"], ["Tool angle", Math.round(Math.atan2(Math.sin(tool), Math.cos(tool)) / RAD) + " °"], ["Reach used", Math.min(100, Math.round(Math.hypot(...rbForward(angles).points[2]) / (RB_LINKS[0] + RB_LINKS[1]) * 100)) + " %"]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
  q("#list").innerHTML = program.map((p, i) => `<li>P${i + 1}: X ${Math.round(p.tip[0])}, Y ${Math.round(p.tip[1])}</li>`).join("");
  sliders();
}
function step(now) {
  if (!play) return;
  play.start = play.start || now;
  const s = Math.min(1, (now - play.start) / +q("#speed").value);
  angles = rbBlend(play.from, program[play.i].angles, s); trace.push(rbForward(angles).tip); draw();
  if (s === 1) { play.from = angles; play.start = 0; if (++play.i === program.length) { target = program[program.length - 1].tip; play = null; reachable = true; return draw(); } }
  requestAnimationFrame(step);
}
function point(e) {
  const r = el.getBoundingClientRect();
  target = [((e.clientX - r.left) * el.width / r.width - OX) / SCALE, (OY - (e.clientY - r.top) * el.height / r.height) / SCALE];
  play = null; solve(); draw();
}
el.addEventListener("pointerdown", e => { el.setPointerCapture(e.pointerId); point(e); });
el.addEventListener("pointermove", e => { if (el.hasPointerCapture(e.pointerId)) point(e); });
["j1", "j2", "j3"].forEach((id, i) => q("#" + id).addEventListener("input", () => {
  play = null; angles = angles.slice(); angles[i] = +q("#" + id).value * RAD;
  const f = rbForward(angles); target = f.tip; reachable = true; q("#phi").value = Math.round(Math.atan2(Math.sin(f.tool), Math.cos(f.tool)) / RAD); draw();
}));
["phi", "elbow"].forEach(id => q("#" + id).addEventListener("input", () => { play = null; solve(); draw(); }));
q("#teach").addEventListener("click", () => { program.push({ angles: angles.slice(), tip: rbForward(angles).tip }); draw(); });
q("#play").addEventListener("click", () => { if (!program.length) return; trace = []; play = { i: 0, from: angles.slice(), start: 0 }; requestAnimationFrame(step); });
q("#wipe").addEventListener("click", () => { program = []; trace = []; play = null; draw(); });
draw();
