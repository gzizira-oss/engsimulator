/* Two-body motion around a fixed star, in screen units. */
const ORB_GM = 4e6, ORB_STAR = 26;
const orbCircular = r => Math.sqrt(ORB_GM / r), orbEscape = r => Math.sqrt(2 * ORB_GM / r);
const orbEnergy = p => (p.vx ** 2 + p.vy ** 2) / 2 - ORB_GM / Math.hypot(p.x, p.y);
/* velocity Verlet with sub-steps; returns false when the body hits the star */
function orbStep(p, dt) {
  for (let t = 0; t < dt - 1e-12; t += .001) {
    const h = Math.min(.001, dt - t), acc = () => { const k = -ORB_GM / Math.hypot(p.x, p.y) ** 3; return [k * p.x, k * p.y]; };
    const [ax, ay] = acc();
    p.x += p.vx * h + ax * h * h / 2; p.y += p.vy * h + ay * h * h / 2;
    const [bx, by] = acc();
    p.vx += (ax + bx) * h / 2; p.vy += (ay + by) * h / 2;
    if (Math.hypot(p.x, p.y) < ORB_STAR) return false;
  }
  return true;
}
function orbKind(p) {
  const r = Math.hypot(p.x, p.y), e = orbEnergy(p);
  if (e >= 0) return "Escapes";
  const a = -ORB_GM / (2 * e), h = p.x * p.vy - p.y * p.vx, ecc = Math.sqrt(Math.max(0, 1 - h * h / (ORB_GM * a)));
  if (a * (1 - ecc) < ORB_STAR) return "Falls into the star";
  return ecc < .03 ? "Circular orbit" : "Elliptical orbit";
}
if (typeof module !== "undefined") module.exports = { orbStep, orbKind, orbEnergy, orbCircular, orbEscape, ORB_GM };
