const SC_WAVES = { sine: "Sine", square: "Square", triangle: "Triangle", saw: "Sawtooth", off: "Off" };
/* signal = {wave, f (Hz), a (peak V), phase (°), offset (V)} */
function scValue(s, t) {
  if (s.wave === "off") return 0;
  const x = ((s.f * t + s.phase / 360) % 1 + 1) % 1;
  const y = s.wave === "sine" ? Math.sin(2 * Math.PI * x) : s.wave === "square" ? (x < .5 ? 1 : -1) : s.wave === "triangle" ? (x < .25 ? 4 * x : x < .75 ? 2 - 4 * x : 4 * x - 4) : 2 * ((x + .5) % 1) - 1;
  return s.offset + s.a * y;
}
function scMeasure(s) {
  if (s.wave === "off") return { vpp: 0, rms: 0, mean: 0, period: 0 };
  const ac = s.wave === "sine" ? s.a / Math.SQRT2 : s.wave === "square" ? s.a : s.a / Math.sqrt(3);
  return { vpp: 2 * s.a, rms: Math.hypot(s.offset, ac), mean: s.offset, period: 1 / s.f };
}
if (typeof module !== "undefined") module.exports = { scValue, scMeasure };
