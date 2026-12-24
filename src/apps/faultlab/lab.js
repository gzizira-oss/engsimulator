/* Graded troubleshooting exercises. Every reading comes from the HydroSim engine run with the hidden fault. */
const LAB_FAULTS = {
  pump: { name: "Worn pump (internal leakage)", part: "pump",
    why: "A worn pump loses part of its flow inside itself, so the cylinder is slow. The pressure needed by the load is still reached and the cylinder holds its position: the valve and the piston seal are not passing oil." },
  relief: { name: "Relief valve set too low (weak spring)", part: "relief",
    why: "The relief valve opens below the pressure the load needs. The whole pump flow returns to tank and the pressure stays low, even with the cylinder stopped." },
  cyl: { name: "Leaking piston seal", part: "cyl",
    why: "Oil passes from one side of the piston to the other. The cylinder is slow, and it drifts under load with the valve centred. A worn pump cannot cause that drift." },
  dcv43: { name: "Directional valve spool stuck in centre", part: "dcv43",
    why: "The spool does not move when the solenoid is energised, so no pressure reaches the cylinder. The pump goes straight to the relief valve at its full setting." }
};
const LAB_CHECKS = [
  ["pExt", "Pump pressure with the extend solenoid on", "bar"],
  ["v", "Cylinder extension speed", "mm/s"],
  ["A", "Pressure at cylinder port A (cap side) while extending", "bar"],
  ["relief", "Flow through the relief valve while extending", "L/min"],
  ["end", "Pump pressure after holding the solenoid for 12 s", "bar"],
  ["drift", "Cylinder movement over 10 s, valve centred under load", "mm"]
];
const LAB_COST = 10, LAB_PENALTY = 30;

function labReadings(fault) {
  const make = (type, id, p = {}) => { const c = newComp(type, 0, 0, id); Object.assign(c.p, p); initState(c); c.fault = type === fault; return c; };
  const comps = [make("pump", "p"), make("relief", "r"), make("tank", "t"), make("dcv43", "v"), make("cyl", "c", { load: 25 })];
  const net = buildNet(comps, [["p.P", "r.P"], ["p.P", "v.P"], ["r.T", "t.T"], ["v.T", "t.T"], ["v.A", "c.A"], ["v.B", "c.B"]]);
  const valve = comps[3], cyl = comps[4], bar = k => net.P[net.map[k]] / BAR;
  let flows;
  const run = (pos, seconds) => { valve.pos = pos; for (let i = 0; i < seconds / .002; i++) flows = step(comps, net, .002); };
  run(-1, 1);
  const r = { pExt: bar("p.P"), v: cyl.s.v * 1000, A: bar("c.A"), relief: -(flows["r.P"] || 0) / LPM };
  const x = cyl.s.x; run(0, 10); r.drift = (cyl.s.x - x) * 1000;
  run(-1, 12); r.end = bar("p.P");
  for (const k in r) r[k] = Math.abs(r[k]) < .05 ? 0 : Math.round(r[k] * 10) / 10;
  return r;
}
function labCase(fault) {
  return { fault, readings: labReadings(fault), healthy: labReadings(null), seen: [], wrong: [], solved: false };
}
const labSymptom = c => c.readings.v === 0 ? "The cylinder does not move when you command it to extend." : "The cylinder extends, but much more slowly than usual.";
const labScore = c => Math.max(0, 100 - LAB_COST * c.seen.length - LAB_PENALTY * c.wrong.length);
function labCheck(c, key) { if (!c.solved && !c.seen.includes(key)) c.seen.push(key); }
function labAnswer(c, fault) {
  if (c.solved) return true;
  if (fault === c.fault) return c.solved = true;
  if (!c.wrong.includes(fault)) c.wrong.push(fault);
  return false;
}
