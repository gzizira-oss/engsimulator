// laws that must hold for any input: they do not reuse the formulas written in the tools
const test = require("node:test"), assert = require("node:assert");
const { load } = require("../lib/sources");
const { TOOLS, defaults } = load();
const run = (id, set = {}) => { const t = TOOLS.find(x => x.id === id), r = t.compute(Object.assign(defaults(t), set)); assert.ok(!r.err, r.err); return Object.fromEntries(r.out.map(x => [x[0], x[1]])); };
const close = (a, b, tol = .001) => assert.ok(Math.abs(a - b) <= Math.abs(b) * tol, `${a} is not close to ${b}`);
const PRESSURES = [50, 160, 315], FLOWS = [5, 30, 120];

test("hydraulic cylinder: force follows pressure, speed follows flow", () => {
  close(run("cylinder", { p: 200 })["Extension force"], 2 * run("cylinder", { p: 100 })["Extension force"]);
  close(run("cylinder", { Q: 60 })["Extension speed"], 2 * run("cylinder", { Q: 30 })["Extension speed"]);
});
test("hydraulic cylinder: output power without friction equals pressure times flow", () => {
  for (const p of PRESSURES) for (const Q of FLOWS) {
    const r = run("cylinder", { p, Q, eta: 100 });
    for (const way of ["Extension", "Retraction"]) close(r[way + " force"] * r[way + " speed"] / 1000, p * 1e5 * Q / 60000 / 1000);
  }
});
test("pump and motor never deliver more power than they receive", () => {
  for (const p of PRESSURES) { const r = run("pump-motor", { p }); assert.ok(r["Mechanical output power"] < r["Input power (electric motor)"]); }
});
test("Pascal press: work in equals work out", () => {
  for (const d2 of [40, 100, 250]) { const r = run("pascal", { d2, F1: 300, s1: 120 }); close(r["Force on large piston"] * r["Large piston stroke"] / 1000, 300 * 120 / 1000); }
});
test("pipes: a smaller bore means faster oil and more pressure loss", () => {
  const big = run("pipes", { D: 16 }), small = run("pipes", { D: 8 });
  close(small["Flow velocity"], 4 * big["Flow velocity"]);
  assert.ok(small["Total pressure loss"] > big["Total pressure loss"]);
});
test("pressure, flow and power: losses close the energy balance", () => {
  const r = run("power"); close(r["Hydraulic power"] + r["Pump losses (heat)"], r["Electric motor power"]);
});
test("hose: the proposed bore is at least the minimum", () => {
  for (const Q of FLOWS) { const r = run("hose", { Q }); assert.ok(r["Nominal inner diameter"] >= r["Minimum inner diameter"]); }
});
test("accumulator: isothermal gas keeps pressure times volume constant", () => {
  const r = run("accumulator", { n: 1, V0: 10, p0: 90, p1: 100, p2: 180 });
  close(r["Gas volume at minimum pressure"] * 101.013, 10 * 91.013);
  close(r["Gas volume at maximum pressure"] * 181.013, 10 * 91.013);
});
test("pneumatic cylinder: retraction is weaker than extension", () => {
  const r = run("pneumatic-cylinder"); assert.ok(r["Retraction force"] < r["Extension force"]);
});
test("press: the two-stage pump needs a smaller motor", () => {
  const r = run("press"); assert.ok(r["Electric motor power"] < r["Single-pump motor, same flow and pressure"]);
});
test("dump truck: cylinder force matches virtual work (lifting power = cylinder power)", () => {
  for (const g of [{ m: 12000, c: 1.8, h: .6, a: 2.8, bx: 1.2, by: .5, D: 150, end: 50 }, { m: 30000, c: 2.5, h: 1, a: 4, bx: 1.5, by: .8, D: 200, end: 45 }]) {
    const length = th => Math.hypot(g.a * Math.cos(th) - g.bx, g.a * Math.sin(th) + g.by);
    const height = th => g.c * Math.sin(th) + g.h * Math.cos(th);
    const d = (f, th) => (f(th + 1e-6) - f(th - 1e-6)) / 2e-6;
    let max = 0;
    for (let i = 0; i <= 50; i++) { const th = g.end * i / 50 * Math.PI / 180; max = Math.max(max, g.m * 9.81 * d(height, th) / d(length, th)); }
    const r = run("dump-truck", g), stroke = length(g.end * Math.PI / 180) - length(0);
    close(r["Maximum cylinder force"], max / 1000);
    close(r["Cylinder stroke"], stroke * 1000);
    close(r["Oil volume"], Math.PI * (g.D / 2000) ** 2 * stroke * 1000);
  }
});
test("excavator: boom cylinder force matches virtual work", () => {
  for (const g of [{ a: 35, b: -80, m: 1500, L1: 4.6, L2: 2.5 }, { a: 10, b: -60, m: 3000, L1: 5.5, L2: 3 }]) {
    const rel = g.b * Math.PI / 180, B = [.6, -.6];
    const length = a => Math.hypot(.4 * g.L1 * Math.cos(a) - B[0], .4 * g.L1 * Math.sin(a) - B[1]);
    // potential energy of bucket load, boom and stick, each at its own height
    const energy = a => { const joint = g.L1 * Math.sin(a), tip = joint + g.L2 * Math.sin(a + rel); return 9.81 * (g.m * tip + 180 * g.L1 * joint / 2 + 160 * g.L2 * (joint + tip) / 2); };
    const d = f => { const a = g.a * Math.PI / 180; return (f(a + 1e-6) - f(a - 1e-6)) / 2e-6; };
    close(run("excavator", g)["Boom cylinder force (total)"], d(energy) / d(length) / 1000);
  }
});
test("loan: paying the computed amount every month leaves a zero balance", () => {
  for (const g of [{ P: 200000, i: 5, y: 20 }, { P: 15000, i: 9.5, y: 4 }]) {
    const m = run("loan", g)["Monthly payment"]; let balance = g.P;
    for (let k = 0; k < g.y * 12; k++) balance = balance * (1 + g.i / 1200) - m;
    assert.ok(Math.abs(balance) < g.P * 1e-8, String(balance));
  }
});
test("compound interest: matches a month by month account", () => {
  for (const g of [{ P: 10000, m: 200, i: 7, y: 10 }, { P: 0, m: 500, i: 3, y: 25 }]) {
    let balance = g.P; for (let k = 0; k < g.y * 12; k++) balance = balance * (1 + g.i / 1200) + g.m;
    close(run("compound-interest", g)["Final value"], balance);
  }
});
