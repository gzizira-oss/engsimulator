/* A small G-code reader for 3-axis milling: G0 G1 G2 G3 (I J), G90 G91, M3 M5 M30. Units mm, F in mm/min. */
const CN_RAPID = 5000;
function cnParse(code) {
  const moves = [], pos = { x: 0, y: 0, z: 5 };
  let mode = null, absolute = true, feed = 0, spindle = false, length = 0, cutting = 0, minutes = 0;
  const lines = String(code).split("\n");
  for (let n = 0; n < lines.length; n++) {
    const line = lines[n].replace(/\(.*?\)|;.*$/g, "").toUpperCase().replace(/\s+/g, ""), bad = m => ({ error: `Line ${n + 1}: ${m}`, moves });
    if (!line || line === "%") continue;
    const words = line.match(/[A-Z][-+]?(\d+\.?\d*|\.\d+)/g) || [];
    if (words.join("") !== line) return bad("cannot read this line.");
    const v = {}; let stop = false;
    for (const w of words) {
      const k = w[0], num = +w.slice(1);
      if (k === "G") {
        if (num >= 0 && num <= 3 && Number.isInteger(num)) mode = num;
        else if (num === 90) absolute = true; else if (num === 91) absolute = false;
        else if (![17, 21, 54].includes(num)) return bad(`G${num} is not supported.`);
      } else if (k === "M") {
        if (num === 3) spindle = true; else if (num === 5) spindle = false; else if (num === 30 || num === 2) stop = true; else if (![6, 8, 9].includes(num)) return bad(`M${num} is not supported.`);
      } else if ("XYZIJF".includes(k)) v[k] = num;
      else if (!"STN".includes(k)) return bad(`word ${k} is not supported.`);
    }
    if (v.F !== undefined) feed = v.F;
    if (["X", "Y", "Z", "I", "J"].some(k => v[k] !== undefined)) {
      if (mode === null) return bad("give G0, G1, G2 or G3 before the coordinates.");
      const to = {};
      for (const [a, k] of [["x", "X"], ["y", "Y"], ["z", "Z"]]) to[a] = v[k] === undefined ? pos[a] : absolute ? v[k] : pos[a] + v[k];
      if (mode && !(feed > 0)) return bad("set a feed rate F before cutting.");
      let points = [{ ...pos }, to];
      if (mode > 1) {
        if (v.I === undefined && v.J === undefined) return bad("an arc needs I and/or J (centre from the start point).");
        const cx = pos.x + (v.I || 0), cy = pos.y + (v.J || 0), r = Math.hypot(pos.x - cx, pos.y - cy);
        if (r === 0 || Math.abs(Math.hypot(to.x - cx, to.y - cy) - r) > .05) return bad("the end point is not on the circle.");
        const a0 = Math.atan2(pos.y - cy, pos.x - cx); let sweep = Math.atan2(to.y - cy, to.x - cx) - a0;
        if (mode === 2) { if (sweep >= -1e-9) sweep -= 2 * Math.PI; } else if (sweep <= 1e-9) sweep += 2 * Math.PI;
        const steps = Math.ceil(Math.abs(sweep) / .1);
        points = Array.from({ length: steps + 1 }, (_, i) => ({ x: cx + r * Math.cos(a0 + sweep * i / steps), y: cy + r * Math.sin(a0 + sweep * i / steps), z: pos.z + (to.z - pos.z) * i / steps }));
        points[steps] = to;
      }
      const d = mode > 1 ? Math.hypot(Math.hypot(v.I || 0, v.J || 0) * cnSweep(points, pos, v), to.z - pos.z) : Math.hypot(to.x - pos.x, to.y - pos.y, to.z - pos.z);
      length += d; if (mode) cutting += d;
      minutes += d / (mode ? feed : CN_RAPID);
      moves.push({ rapid: mode === 0, line: n + 1, points, spindle, feed: mode ? feed : CN_RAPID });
      Object.assign(pos, to);
    }
    if (stop) break;
  }
  const warnings = [];
  if (moves.some(m => m.rapid && m.points.some((p, i) => i && p.z < 0 && (p.x !== m.points[i - 1].x || p.y !== m.points[i - 1].y)))) warnings.push("A rapid move (G0) travels sideways inside the material: on a real machine this breaks the tool.");
  if (moves.some(m => !m.spindle && !m.rapid && m.points.some(p => p.z < 0))) warnings.push("Cutting with the spindle stopped: add M3.");
  return { moves, length, cutting, minutes, warnings };
}
function cnSweep(points, start, v) {
  const cx = start.x + (v.I || 0), cy = start.y + (v.J || 0);
  return points.slice(1).reduce((s, p, i) => { let d = Math.atan2(p.y - cy, p.x - cx) - Math.atan2(points[i].y - cy, points[i].x - cx); d = Math.atan2(Math.sin(d), Math.cos(d)); return s + Math.abs(d); }, 0);
}
const CN_PRESETS = {
  square: "G90 G21\nM3 S8000\nG0 X20 Y20 Z5\nG1 Z-2 F200\nG1 X80 F600\nG1 Y60\nG1 X20\nG1 Y20\nG0 Z5\nM5\nM30",
  slot: "G90 G21\nM3 S9000\nG0 X25 Y40 Z5\nG1 Z-3 F200\nG2 X75 Y40 I25 J0 F500\nG2 X25 Y40 I-25 J0\nG1 X75\nG0 Z5\nM5\nM30",
  letter: "(letter E)\nG90 G21\nM3 S8000\nG0 X65 Y65 Z5\nG1 Z-2 F200\nG1 X35 F600\nG1 Y15\nG1 X65\nG0 Z5\nG0 X35 Y40\nG1 Z-2 F200\nG1 X58 F600\nG0 Z5\nM5\nM30"
};
if (typeof module !== "undefined") module.exports = { cnParse, CN_PRESETS };
