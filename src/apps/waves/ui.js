const q = s => document.querySelector(s), el = q("#tank"), c = el.getContext("2d");
const tank = wvTank(el.width, el.height), image = c.createImageData(el.width, el.height);
let running = true;
function draw() {
  const d = image.data;
  for (let i = 0; i < tank.now.length; i++) {
    const v = Math.max(-1, Math.min(1, tank.now[i] * 2.2)), up = Math.max(0, v), down = Math.max(0, -v), j = i * 4;
    if (tank.wall[i]) { d[j] = 219; d[j + 1] = 231; d[j + 2] = 255; }
    else { d[j] = 6 + 30 * up + 190 * down; d[j + 1] = 12 + 220 * up + 40 * down; d[j + 2] = 30 + 225 * up + 110 * down; }
    d[j + 3] = 255;
  }
  c.putImageData(image, 0, 0);
}
function frame() {
  if (running) for (let i = 0; i < 3; i++) wvStep(tank, +q("#wl").value);
  draw(); q("#wl-v").textContent = q("#wl").value; requestAnimationFrame(frame);
}
const load = () => wvPreset(tank, q("#preset").value);
el.addEventListener("pointerdown", e => {
  const r = el.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) * el.width / r.width), y = Math.floor((e.clientY - r.top) * el.height / r.height);
  if (x > 1 && y > 1 && x < el.width - 2 && y < el.height - 2) tank.sources.push([x, y]);
});
q("#preset").addEventListener("change", load);
q("#reset").addEventListener("click", load);
q("#run").addEventListener("click", e => { running = !running; e.target.textContent = running ? "⏸ Pause" : "▶ Run"; });
load(); requestAnimationFrame(frame);
