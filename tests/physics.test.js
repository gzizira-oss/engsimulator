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
