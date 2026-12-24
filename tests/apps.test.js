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
