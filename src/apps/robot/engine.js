/* Planar arm with three joints: upper arm, forearm and wrist. Angles in radians, lengths in mm, y upwards. */
const RB_LINKS = [300, 250, 90];
function rbForward(angles, L = RB_LINKS) {
  const pts = [[0, 0]]; let a = 0, x = 0, y = 0;
  angles.forEach((q, i) => { a += q; x += L[i] * Math.cos(a); y += L[i] * Math.sin(a); pts.push([x, y]); });
  return { points: pts, tip: [x, y], tool: a };
}
/* joint angles that put the tool tip at (x, y) with the tool pointing at phi; null when out of reach */
function rbInverse(x, y, phi, elbow = 1, L = RB_LINKS) {
  const [a, b, c] = L, wx = x - c * Math.cos(phi), wy = y - c * Math.sin(phi);
  const cos2 = (wx * wx + wy * wy - a * a - b * b) / (2 * a * b);
  if (cos2 > 1 + 1e-9 || cos2 < -1 - 1e-9) return null;
  const q2 = elbow * Math.acos(Math.max(-1, Math.min(1, cos2)));
  const q1 = Math.atan2(wy, wx) - Math.atan2(b * Math.sin(q2), a + b * Math.cos(q2));
  const wrap = v => Math.atan2(Math.sin(v), Math.cos(v));
  return [wrap(q1), q2, wrap(phi - q1 - q2)];
}
// smooth joint move: zero speed at both ends
const rbBlend = (from, to, s) => { const k = s * s * (3 - 2 * s); return from.map((v, i) => v + Math.atan2(Math.sin(to[i] - v), Math.cos(to[i] - v)) * k); };
if (typeof module !== "undefined") module.exports = { RB_LINKS, rbForward, rbInverse, rbBlend };
