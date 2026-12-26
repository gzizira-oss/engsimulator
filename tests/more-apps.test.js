const test = require("node:test"), assert = require("node:assert");
const { cnParse, CN_PRESETS } = require("../src/apps/cnc/engine");
const { tiPH, tiEquivalence } = require("../src/apps/titration/engine");
const { ecSIR, ecLV, ecHerd } = require("../src/apps/ecology/engine");
const { tfRoad, tfStep, tfSpeed } = require("../src/apps/traffic/engine");
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test("cnc: straight cut length and time", () => {
  const r = cnParse("M3\nG1 X30 Y40 F600");
  near(r.length, 50); near(r.minutes, 50 / 600);
});
test("cnc: quarter and full circles, both directions", () => {
  near(cnParse("G0 X10 Y0 Z0\nG3 X0 Y10 I-10 J0 F100").cutting, 5 * Math.PI, .01);
  near(cnParse("G0 X10 Y0 Z0\nG2 X0 Y10 I-10 J0 F100").cutting, 15 * Math.PI, .02);
  near(cnParse("G0 X10 Y0 Z0\nG2 X10 Y0 I-10 J0 F100").cutting, 20 * Math.PI, .02);
});
test("cnc: errors name the line; dangerous programs warn; examples are clean", () => {
  assert.match(cnParse("G0 X1\nG1 X5").error, /Line 2.*feed/);
  assert.match(cnParse("G5 X1").error, /G5/);
  assert.match(cnParse("hello").error, /Line 1/);
  assert.match(cnParse("G0 Z-2\nG0 X10").warnings[0], /rapid/i);
  for (const code of Object.values(CN_PRESETS)) { const r = cnParse(code); assert.ok(!r.error, r.error); assert.deepStrictEqual(r.warnings, []); }
});

const strong = { acid: "hcl", ca: .1, va: 25, cb: .1 }, weak = { ...strong, acid: "acetic" };
test("titration: strong acid starts at pH 1 and is neutral at equivalence", () => {
  near(tiEquivalence(strong), 25); near(tiPH(strong, 0), 1, .001); near(tiPH(strong, 25), 7, .001);
});
test("titration: weak acid gives pH = pKa at half equivalence and a basic end point", () => {
  near(tiPH(weak, 12.5), 4.76, .01); near(tiPH(weak, 25), 8.73, .02); near(tiPH(weak, 0), 2.88, .02);
});

test("epidemic: the population is conserved and herd immunity stops it", () => {
  const r = ecSIR({ r0: 3, period: 7, vaccinated: 0 });
  for (const [s, i, x] of r) near(s + i + x, 1, 1e-9);
  near(ecHerd(3), 2 / 3);
  const protectedRun = ecSIR({ r0: 3, period: 7, vaccinated: .7 });
  assert.ok(Math.max(...protectedRun.map(x => x[1])) <= .001 + 1e-9);
});
test("epidemic: final size matches the SIR relation", () => {
  const last = ecSIR({ r0: 2, period: 5, vaccinated: 0, start: 1e-6, days: 600 }).at(-1);
  near(last[2], 1 - Math.exp(-2 * last[2]), .001);
});
test("ecology: the Lotka–Volterra invariant stays constant", () => {
  const p = { a: .6, b: .025, c: .8, d: .02, x: 40, y: 9 }, V = ([x, y]) => p.d * x - p.c * Math.log(x) + p.b * y - p.a * Math.log(y);
  for (const row of ecLV(p)) near(V(row), V([40, 9]), 1e-4);
});

test("traffic: without random braking the flow is min(density × vmax, 1 − density)", () => {
  for (const n of [10, 30, 60, 90]) {
    const road = tfRoad(120, n);
    for (let i = 0; i < 400; i++) tfStep(road, 5, 0);
    road.moved = 0; for (let i = 0; i < 100; i++) tfStep(road, 5, 0);
    near(road.moved / 100 / 120, Math.min(n / 120 * 5, 1 - n / 120), .02);
  }
});
test("traffic: cars never overlap, none is lost, and a red light stops them", () => {
  let seed = 1; const road = tfRoad(100, 40, () => (seed = seed * 16807 % 2147483647) / 2147483647);
  for (let i = 0; i < 300; i++) { tfStep(road, 5, .3); assert.strictEqual(new Set(road.cars.map(c => c.x)).size, 40); }
  for (let i = 0; i < 300; i++) tfStep(road, 5, 0, 50);
  near(tfSpeed(road), 0);
});
