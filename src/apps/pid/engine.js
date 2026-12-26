/* PID control loop on three standard processes, simulated with a fixed time step. Signals are in %. */
const PID_PLANTS = {
  heater: { name: "Temperature (slow, with delay)", K: 1.2, T: 20, L: 3, time: 150 },
  motor: { name: "Motor speed (fast, short delay)", K: 1, T: 2, L: .2, time: 20 },
  tank: { name: "Tank level (integrating)", K: .12, T: 0, L: 1, time: 120 }
};
// ideal form: out = Kp (e + (1/Ti) ∫e dt - Td dPV/dt), derivative on the measurement with a first order filter
function pidRun(o) {
  const p = PID_PLANTS[o.plant], dt = Math.min(.05, p.L / 4), n = Math.round(p.time / dt), delay = Array(Math.round(p.L / dt)).fill(0);
  const { kp, ti, td, sp = 60, disturbance = 0, noise = 0, windup = true } = o;
  let pv = 0, integral = 0, lastPv = 0, dFilt = 0, seed = 7;
  const out = { t: [], pv: [], u: [], sp, dt }, every = Math.max(1, Math.floor(n / 600));
  let iae = 0, peak = 0, lastOutside = 0;
  for (let i = 0; i <= n; i++) {
    const t = i * dt;
    seed = (seed * 16807) % 2147483647;
    const measured = pv + noise * (seed / 2147483647 - .5) * 2, e = sp - measured;
    const rate = (measured - lastPv) / dt; lastPv = measured;
    dFilt += (rate - dFilt) * (td > 0 ? Math.min(1, dt / Math.max(dt, td / 10)) : 1);
    const gainI = ti > 0 ? kp / ti : 0;
    const unclamped = kp * e + integral + gainI * e * dt - kp * td * (i ? dFilt : 0), u = Math.max(0, Math.min(100, unclamped));
    if (!windup || u === unclamped || (u === 100 && e < 0) || (u === 0 && e > 0)) integral += gainI * e * dt;
    delay.push(u); const applied = delay.shift() + (t >= p.time / 2 ? disturbance : 0);
    pv += dt * (p.T ? (p.K * applied - pv) / p.T : p.K * (applied - 40 * (t > 0)));
    if (!p.T) pv = Math.max(0, pv);
    if (t < p.time / 2) {
      iae += Math.abs(sp - pv) * dt; peak = Math.max(peak, pv);
      if (Math.abs(sp - pv) > .02 * sp) lastOutside = t;
    }
    if (i % every === 0) { out.t.push(t); out.pv.push(pv); out.u.push(u); }
  }
  out.overshoot = Math.max(0, (peak - sp) / sp * 100);
  out.settling = lastOutside < p.time / 2 - 1 ? lastOutside : null;
  out.error = sp - out.pv[Math.floor(out.pv.length / 2) - 1];
  out.iae = iae;
  return out;
}
/* Ziegler–Nichols open loop (reaction curve) rules for a first order plus dead time process. */
function pidZieglerNichols(plant, type) {
  const p = PID_PLANTS[plant];
  if (!p.T) return null;
  const a = p.T / (p.K * p.L);
  return type === "P" ? { kp: a, ti: 0, td: 0 } : type === "PI" ? { kp: .9 * a, ti: p.L / .3, td: 0 } : { kp: 1.2 * a, ti: 2 * p.L, td: .5 * p.L };
}
if (typeof module !== "undefined") module.exports = { PID_PLANTS, pidRun, pidZieglerNichols };
