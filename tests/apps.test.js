// runs the three circuit builders' engines on their own example circuits
const test = require("node:test"), assert = require("node:assert");
const { read } = require("../lib/sources");
const lib = (f, names) => new Function(read(f).replace(/if \(typeof module.*$/m, "") + `\nreturn {${names}}`)();
const H = require("../src/apps/hydraulic/engine.js"), P = require("../src/apps/pneumatic/engine.js");
const X = lib("src/apps/electro/elec.js", "newElec, electroStep, EEXAMPLES");
const between = (src, from, to) => src.slice(src.indexOf(from), src.indexOf(to, src.indexOf(from)));
const HEX = new Function("newComp", between(read("src/apps/hydraulic/ui.js"), "function make(", "init();") + ";return EXAMPLES")(H.newComp);
const PEX = new Function("newComp", between(read("src/apps/pneumatic/ui.js"), "function make(", "function init()") + "return EXAMPLES")(P.newComp);

function hydraulic(name, plan) {
  const d = HEX[name](); d.comps.forEach(H.initState);
  const net = H.buildNet(d.comps, d.lines), valve = d.comps.find(c => c.type === "dcv43" || c.type === "dcv42"), cyl = d.comps.filter(c => c.type === "cyl");
  return plan.map(([pos, seconds]) => { valve.pos = pos; for (let i = 0; i < seconds / .002; i++) H.step(d.comps, net, .002); return cyl.map(c => c.s.x * 1000); });
}
test("hydraulic sequence valve: cylinder 1 finishes before cylinder 2, both retract", () => {
  const [a, b, c, d] = hydraulic("sequence", [[-1, 2], [-1, 2], [-1, 4], [1, 6]]);
  assert.ok(a[0] > 0 && a[1] < 1, "cylinder 2 moved too early");
  assert.ok(b[0] > 499);
  assert.ok(c.every(x => x > 499));
  assert.ok(d.every(x => x < 1));
});
test("hydraulic counterbalance: a closed centre holds the load", () => {
  const [a, , c] = hydraulic("counterbalance", [[-1, 1.5], [0, 1], [0, 3]]);
  assert.ok(Math.abs(c[0] - a[0]) < 2, `load drifted from ${a[0]} to ${c[0]}`);
});

function order(comps, seconds, advance) {
  const tag = P.tags(comps), seen = new Proxy({}, { get: (o, k) => k in o ? o[k] : "-" }), events = [];
  for (let i = 0; i < seconds * 100; i++) {
    advance(i / 100);
    for (const c of comps) { if (!tag[c.id]) continue; const s = c.s.x >= .999 ? "+" : c.s.x <= .001 ? "-" : null; if (s && seen[c.id] !== s) { events.push(tag[c.id] + s); seen[c.id] = s; } }
  }
  return events.join(" ");
}
function pneumatic(name, seconds, script) {
  const d = PEX[name](); let mem = {};
  return order(d.comps, seconds, t => { script(d.comps, t); mem = P.step(d.comps, d.lines, mem, .01); });
}
const press = (i, until) => (c, t) => { c[i].s.on = t < until; };
test("pneumatic sequence A+ B+ A- B-", () => assert.strictEqual(pneumatic("sequence", 8, press(5, .2)), "A+ B+ A- B-"));
test("pneumatic two-hand control needs both buttons", () => {
  assert.strictEqual(pneumatic("and", 4, press(1, 3)), "");
  assert.strictEqual(pneumatic("and", 4, (c, t) => { c[1].s.on = c[2].s.on = t < 2; }), "A+ A-");
});

function electro(name, seconds, buttons, fault) {
  const d = X.EEXAMPLES[name][1](), comps = d.comps.map((c, i) => { const n = P.newComp(c.type, c.x, c.y, "c" + (i + 1)); Object.assign(n.p, c.p); return n; }), state = X.newElec();
  let mem = {};
  return order(comps, seconds, t => { mem = X.electroStep(P, comps, d.lines, mem, d.rungs, state, buttons(t), d.preset, fault, .01).mem; });
}
const start = t => ({ S1: t < .1 });
test("electro-pneumatic A+ B+ A- B-", () => assert.strictEqual(electro("seq1", 8, start), "A+ B+ A- B-"));
test("electro-pneumatic cascade A+ B+ B- A-", () => assert.strictEqual(electro("cascade", 8, start), "A+ B+ B- A-"));
test("latching relay holds until stop", () => {
  assert.strictEqual(electro("latch", 4, start), "A+");
  assert.strictEqual(electro("latch", 4, t => ({ S1: t < .1, S2: t > 2 && t < 2.1 })), "A+ A-");
});
test("a dead sensor stops the sequence", () => assert.strictEqual(electro("seq1", 8, start, "A1"), "A+"));

const circuit = (comps, lines, seconds, start = 0) => { comps.forEach(H.initState); comps.forEach(c => { if (c.type === "cyl") c.s.x = start; }); const net = H.buildNet(comps, lines); let flows; for (let i = 0; i < seconds / .002; i++) flows = H.step(comps, net, .002); return { net, flows, bar: k => net.P[net.map[k]] / H.BAR }; };
const part = (type, id, p = {}) => { const c = H.newComp(type, 0, 0, id); Object.assign(c.p, p); return c; };
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} is not close to ${b}`);

test("oil viscosity passes through the ISO VG 46 points and falls with temperature", () => {
  near(H.viscosity(40), 46, 1e-6); near(H.viscosity(100), 6.8, 1e-6);
  assert.ok(H.viscosity(20) > H.viscosity(40) && H.viscosity(60) > H.viscosity(80));
});
test("pump curve: delivered flow falls with pressure and with hot oil", () => {
  const run = p => { const r = circuit([part("pump", "a", p), part("relief", "b"), part("tank", "t")], [["a.P", "b.P"], ["b.T", "t.T"]], 2); return { q: r.flows["a.P"] / H.LPM, p: r.bar("a.P") }; };
  near(run({}).q, 30, 1e-9);
  const cold = run({ etav: 90 }), warm = run({ etav: 90, temp: 70 });
  near(cold.q, 30 - 30 * .1 * cold.p / 200, 1e-6);
  near(warm.q, 30 - 30 * .1 * warm.p / 200 * H.viscosity(40) / H.viscosity(70), 1e-6);
});
test("piston leakage with both ports closed: pressures meet at load / rod area", () => {
  const r = circuit([part("cyl", "c", { leak: 1, load: 10 })], [], 40, .25);
  const rod = Math.PI * .036 ** 2 / 4;
  near(r.bar("c.A"), 10000 / rod / 1e5, 1); near(r.bar("c.B"), 10000 / rod / 1e5, 1);
});

const LAB = new Function("H", "const { newComp, initState, buildNet, step, BAR, LPM } = H;\n" + read("src/apps/faultlab/lab.js") + "\nreturn { LAB_FAULTS, LAB_CHECKS, labCase, labSymptom, labScore, labCheck, labAnswer };")(H);
test("troubleshooting lab: every fault has its own set of readings", () => {
  const cases = Object.keys(LAB.LAB_FAULTS).map(LAB.labCase);
  for (const c of cases) assert.notDeepStrictEqual(c.readings, c.healthy);
  assert.strictEqual(new Set(cases.map(c => JSON.stringify(c.readings))).size, cases.length);
});
test("troubleshooting lab: two faults share each symptom and one check separates them", () => {
  const [pump, relief, seal, spool] = ["pump", "relief", "cyl", "dcv43"].map(f => LAB.labCase(f).readings);
  assert.ok(pump.v > 0 && seal.v > 0 && relief.v === 0 && spool.v === 0);
  assert.ok(pump.drift === 0 && seal.drift < -5);
  assert.ok(relief.pExt < 70 && spool.pExt > 140);
});
test("troubleshooting lab: score falls with measurements and wrong answers", () => {
  const c = LAB.labCase("cyl");
  LAB.labCheck(c, "drift"); LAB.labCheck(c, "drift");
  assert.strictEqual(LAB.labScore(c), 90);
  assert.strictEqual(LAB.labAnswer(c, "pump"), false);
  assert.strictEqual(LAB.labAnswer(c, "cyl"), true);
  LAB.labCheck(c, "v");
  assert.strictEqual(LAB.labScore(c), 60);
});

const PLC = new Function("module", read("src/apps/plc/engine.js") + "\nreturn module.exports;")({});
const plc = name => { const s = PLC.plcState(), rungs = PLC.PLC_EXAMPLES[name], inp = {}; return { s, inp, run(t = .05) { for (let i = 0; i < Math.round(t / .05); i++) PLC.plcScan(rungs, s, inp, .05); return s.bit; } }; };
test("PLC: the start button seals in until stop", () => {
  const p = plc("Motor start / stop");
  p.inp["I0.0"] = true; assert.strictEqual(p.run()["Q0.0"], true);
  p.inp["I0.0"] = false; assert.strictEqual(p.run()["Q0.0"], true);
  p.inp["I0.1"] = true; assert.strictEqual(p.run()["Q0.0"], false);
});
test("PLC: on-delay timer waits its preset and resets when the input drops", () => {
  const p = plc("Delayed start"); p.inp["I0.0"] = true;
  assert.ok(!p.run(2.9)["Q0.0"]); assert.ok(p.run(.2)["Q0.0"]);
  p.inp["I0.0"] = false; assert.ok(!p.run()["Q0.0"]); assert.strictEqual(p.s.acc.T0, 0);
});
test("PLC: counter counts edges, not scans, and resets", () => {
  const p = plc("Parts counter");
  for (let i = 0; i < 5; i++) { p.inp["I0.0"] = true; p.run(.5); p.inp["I0.0"] = false; p.run(.1); }
  assert.strictEqual(p.s.acc.C0, 5); assert.ok(p.s.bit["Q0.0"]);
  p.inp["I0.1"] = true; p.run(.1); assert.strictEqual(p.s.acc.C0, 0); assert.ok(!p.s.bit["Q0.0"]);
});
test("PLC: traffic light shows exactly one lamp while running", () => {
  const p = plc("Traffic light"); p.inp["I0.0"] = true; const seen = new Set();
  for (let i = 0; i < 400; i++) { const b = p.run(); const on = ["Q0.0", "Q0.1", "Q0.2"].filter(k => b[k]); if (i > 2) assert.ok(on.length <= 1); on.forEach(k => seen.add(k)); }
  assert.strictEqual(seen.size, 3);
});

const DC = new Function("module", read("src/apps/circuit/engine.js") + "\nreturn module.exports;")({});
const flowing = (parts, type) => DC.dcSolve(parts).filter((_, i) => parts[i].type === type);
test("circuit: open switch stops the current, closed switch obeys Ohm's law", () => {
  const parts = DC.DC_EXAMPLES["Lamp and switch"].map(p => ({ ...p }));
  near(flowing(parts, "lamp")[0].i, 0, 1e-6);
  parts.find(p => p.type === "switch").closed = true;
  near(Math.abs(flowing(parts, "lamp")[0].i), 12 / (48 + .1), 1e-3);
});
test("circuit: series resistors add and parallel lamps share the battery current", () => {
  near(Math.abs(flowing(DC.DC_EXAMPLES["Series resistors"], "resistor")[1].i), 12 / 300.1, 1e-4);
  const par = DC.DC_EXAMPLES["Parallel lamps"].map(p => ({ ...p, closed: true }));
  const [a, b] = flowing(par, "lamp"), battery = flowing(par, "battery")[0];
  near(battery.i, Math.abs(a.i) + Math.abs(b.i), 1e-6); near(battery.i, 12 / 24.1, 1e-3);
});
test("circuit: power from the battery equals the power used", () => {
  const parts = DC.DC_EXAMPLES["Parallel lamps"].map(p => ({ ...p, closed: true })), r = DC.dcSolve(parts);
  const used = parts.reduce((s, p, i) => s + (p.type === "battery" ? r[i].i ** 2 * .1 : r[i].p), 0);
  near(used, 12 * r[parts.findIndex(p => p.type === "battery")].i, 1e-3);
});

const LG = new Function("module", read("src/apps/logic/engine.js") + "\nreturn module.exports;")({});
test("logic: half and full adder truth tables add their inputs", () => {
  for (const name of ["Half adder", "Full adder"]) {
    const c = LG.LG_EXAMPLES[name];
    for (const row of LG.lgTable(c.nodes, c.wires)) assert.strictEqual(row.out[0] + 2 * row.out[1], row.in.filter(Boolean).length, name);
  }
});
test("logic: the SR latch remembers the last pulse and has no truth table", () => {
  const c = JSON.parse(JSON.stringify(LG.LG_EXAMPLES["SR latch"])), values = {};
  const pulse = i => { c.nodes[i].on = true; LG.lgSolve(c.nodes, c.wires, values); c.nodes[i].on = false; return LG.lgSolve(c.nodes, c.wires, values); };
  pulse(0); assert.deepStrictEqual([values[5], values[6]], [false, true]);
  const r = pulse(1); assert.deepStrictEqual([values[5], values[6]], [true, false]); assert.ok(r.stable);
  assert.strictEqual(LG.lgTable(c.nodes, c.wires), null);
});
const GT = new Function("module", read("src/apps/gears/engine.js") + "\nreturn module.exports;")({});
test("gear train: ratio, direction, torque and power balance", () => {
  const g = GT.gearTrain([[15, 45], [18, 54]], 1500, 20, 100);
  near(g.ratio, 9, 1e-9); near(g.rpm, 1500 / 9, 1e-9); near(g.torque, 180, 1e-9); near(g.powerOut, g.powerIn, 1e-6);
  const lossy = GT.gearTrain([[20, 40]], 1000, 10, 90);
  assert.ok(lossy.rpm < 0); near(lossy.powerOut / lossy.powerIn, .9, 1e-9);
});

const load = file => new Function("module", read(file) + "\nreturn module.exports;")({});
test("engine: strokes, valves and compression pressure", () => {
  const E = load("src/apps/engine/engine.js");
  assert.deepStrictEqual([90, 270, 450, 630].map(a => E.engState(a, 9).name), ["Intake", "Compression", "Power", "Exhaust"]);
  near(E.engTravel(0), 0, 1e-12); near(E.engTravel(180), 1, 1e-12); near(E.engState(359.999, 9).pressure, 9 ** 1.4, .01);
  near(E.engEfficiency(9), .5848, 1e-4);
});
test("oscilloscope: RMS and peak to peak agree with the sampled signal", () => {
  const S = load("src/apps/scope/engine.js");
  for (const wave of ["sine", "square", "triangle", "saw"]) {
    const s = { wave, f: 100, a: 3, phase: 30, offset: 1 }, v = Array.from({ length: 20000 }, (_, i) => S.scValue(s, i / 20000 * .01)), m = S.scMeasure(s);
    near(Math.sqrt(v.reduce((q, x) => q + x * x, 0) / v.length), m.rms, .01); near(Math.max(...v) - Math.min(...v), m.vpp, .01);
  }
});
test("orbit: circular speed keeps the radius, energy is conserved, escape is detected", () => {
  const O = load("src/apps/orbit/engine.js"), p = { x: 160, y: 0, vx: 0, vy: -O.orbCircular(160) }, e = O.orbEnergy(p);
  assert.strictEqual(O.orbKind(p), "Circular orbit");
  for (let i = 0; i < 300; i++) assert.ok(O.orbStep(p, .016));
  near(Math.hypot(p.x, p.y), 160, .5); near(O.orbEnergy(p) / e, 1, 1e-4);
  assert.strictEqual(O.orbKind({ x: 160, y: 0, vx: 0, vy: 1.01 * O.orbEscape(160) }), "Escapes");
  assert.strictEqual(O.orbKind({ x: 160, y: 0, vx: 0, vy: .2 * O.orbCircular(160) }), "Falls into the star");
});
test("waves: a disturbance travels, stays bounded and is stopped by a wall", () => {
  const W = load("src/apps/waves/engine.js"), k = W.wvTank(120, 80);
  W.wvPreset(k, "one"); for (let i = 0; i < 40; i++) W.wvStep(k, 16);
  assert.ok(Math.abs(k.now[40 * 120 + 70]) > 1e-3, "wave did not arrive"); assert.ok(Math.abs(k.now[40 * 120 + 110]) < 1e-3, "wave arrived too early");
  for (let i = 0; i < 2000; i++) W.wvStep(k, 16);
  assert.ok(k.now.every(v => Math.abs(v) < 5));
  W.wvPreset(k, "slit1"); for (let y = 0; y < 80; y++) k.wall[y * 120 + 70] = k.wall[y * 120 + 71] = 1;
  for (let i = 0; i < 400; i++) W.wvStep(k, 16);
  assert.ok(k.now[40 * 120 + 90] === 0);
});
