/* 2D wave equation on a grid (ripple tank), with absorbing borders. */
const WV_C = 0.5;
function wvTank(w, h) { return { w, h, now: new Float32Array(w * h), old: new Float32Array(w * h), wall: new Uint8Array(w * h), sources: [], t: 0 }; }
function wvStep(k, wavelength) {
  const { w, h, now, old, wall } = k, c2 = WV_C ** 2, omega = 2 * Math.PI * WV_C / wavelength, edge = 14;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (wall[i]) { old[i] = 0; continue; }
    const d = Math.min(x, y, w - 1 - x, h - 1 - y), damp = d < edge ? .002 + .12 * (1 - d / edge) ** 2 : .002;
    old[i] = now[i] + (now[i] - old[i]) * (1 - damp) + c2 * (now[i - 1] + now[i + 1] + now[i - w] + now[i + w] - 4 * now[i]);
  }
  k.t++;
  for (const [x, y] of k.sources) old[y * w + x] = Math.sin(omega * k.t);
  k.now = old; k.old = now;
}
/* presets: two sources, or a plane wave meeting a wall with one or two slits */
function wvPreset(k, name) {
  k.now.fill(0); k.old.fill(0); k.wall.fill(0); k.t = 0; k.sources = [];
  const mid = k.h >> 1;
  if (name === "one") k.sources = [[k.w >> 1, mid]];
  else if (name === "two") k.sources = [[40, mid - 20], [40, mid + 20]];
  else {
    for (let y = 2; y < k.h - 2; y += 1) k.sources.push([20, y]);
    const slits = name === "slit1" ? [mid] : [mid - 16, mid + 16];
    for (let y = 0; y < k.h; y++) if (!slits.some(s => Math.abs(y - s) <= 4)) k.wall[y * k.w + 70] = k.wall[y * k.w + 71] = 1;
  }
}
if (typeof module !== "undefined") module.exports = { wvTank, wvStep, wvPreset };
