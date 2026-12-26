const q = s => document.querySelector(s), el = q("#road"), g = el.getContext("2d"), hist = q("#history"), h = hist.getContext("2d");
const CELLS = 200; let road, running = true, recent = [], clock = 0;
const v = id => +q("#" + id).value;
const reset = () => { road = tfRoad(CELLS, v("cars")); recent = []; h.clearRect(0, 0, 800, 260); };
const red = () => q("#light").checked && road.t % (2 * v("cycle")) >= v("cycle");
const hue = s => `hsl(${s / Math.max(1, v("vmax")) * 130},85%,58%)`;
function tick() {
  const isRed = red();
  tfStep(road, v("vmax"), v("brake") / 100, isRed ? CELLS / 2 : null);
  recent.push(road.cars.reduce((s, c) => s + c.v, 0)); if (recent.length > 60) recent.shift();
  h.drawImage(hist, 0, -2); h.clearRect(0, 258, 800, 2);
  road.cars.forEach(c => { h.fillStyle = hue(c.v); h.fillRect(c.x * 4, 258, 4, 2); });
}
function draw() {
  g.clearRect(0, 0, 800, 90);
  g.fillStyle = "#18213f"; g.fillRect(0, 30, 800, 34);
  road.cars.forEach(c => { g.fillStyle = hue(c.v); g.fillRect(c.x * 4, 40, 4, 14); });
  if (q("#light").checked) { g.fillStyle = red() ? "#ff5d73" : "#3ddc97"; g.beginPath(); g.arc(402, 16, 9, 0, 7); g.fill(); }
  ["cars", "vmax", "brake", "cycle"].forEach(id => q(`#${id}-v`).textContent = q("#" + id).value);
  q("#kmh").textContent = Math.round(v("vmax") * TF_CELL * 3.6);
  const flow = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length / CELLS : 0;
  q("#readings").innerHTML = [["Density", (road.cars.length / (CELLS * TF_CELL / 1000)).toFixed(0) + " cars/km"], ["Mean speed", Math.round(tfSpeed(road) * TF_CELL * 3.6) + " km/h"], ["Flow", Math.round(flow * 3600) + " cars/h"], ["Stopped cars", road.cars.filter(c => !c.v).length]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
}
function frame(now) { if (running && now - clock > 90) { clock = now; tick(); draw(); } requestAnimationFrame(frame); }
q("#cars").addEventListener("input", () => { reset(); draw(); });
["#vmax", "#brake", "#cycle", "#light"].forEach(s => q(s).addEventListener("input", draw));
q("#run").addEventListener("click", e => { running = !running; e.target.textContent = running ? "⏸ Pause" : "▶ Run"; });
q("#reset").addEventListener("click", () => { reset(); draw(); });
reset(); for (let i = 0; i < 130; i++) tick(); draw(); requestAnimationFrame(frame);
