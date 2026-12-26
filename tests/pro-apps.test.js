const test = require("node:test"), assert = require("node:assert");
const { trSolve, trPreset, TR_TUBES } = require("../src/apps/truss/engine");
const { pidRun, pidZieglerNichols, PID_PLANTS } = require("../src/apps/pid/engine");
const { rbForward, rbInverse, rbBlend } = require("../src/apps/robot/engine");
const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) <= tol, `${a} is not ${b}`);

test("truss: triangle matches the method of joints", () => {
  const r = trSolve({ nodes: [[0, 0], [4, 0], [2, 2]], members: [[0, 1], [0, 2], [1, 2]], supports: { 0: "pin", 1: "roller" }, loads: { 2: [0, -10] } }, TR_TUBES[2]);
  near(r.members[0].force, 5); near(r.members[1].force, -5 * Math.SQRT2); near(r.members[2].force, -5 * Math.SQRT2);
  near(r.reactions[0][1], 5); near(r.reactions[1][1], 5); near(r.reactions[0][0], 0);
});
test("truss: every example is stable and in equilibrium", () => {
  for (const name of ["pratt", "howe", "warren", "roof"]) {
    const m = trPreset(name), r = trSolve(m, TR_TUBES[2]);
    assert.ok(!r.error, name + ": " + r.error);
    near(Object.values(r.reactions).reduce((s, x) => s + x[1], 0), -Object.values(m.loads).reduce((s, l) => s + l[1], 0));
  }
});
test("truss: diagonals are in tension in a Pratt bridge and in compression in a Howe bridge", () => {
  for (const [name, sign] of [["pratt", 1], ["howe", -1]]) {
    const m = trPreset(name), r = trSolve(m, TR_TUBES[2]);
    const inner = m.members.map(([i, j], k) => [m.nodes[i], m.nodes[j], r.members[k].force]).filter(([a, b]) => a[0] !== b[0] && a[1] !== b[1] && Math.min(a[0], b[0]) >= 2 && Math.max(a[0], b[0]) <= 10);
    assert.strictEqual(inner.length, 4); for (const [, , f] of inner) assert.strictEqual(Math.sign(f), sign, name);
  }
});
test("truss: a square without a diagonal is reported unstable", () => {
  const r = trSolve({ nodes: [[0, 0], [2, 0], [2, 2], [0, 2]], members: [[0, 1], [1, 2], [2, 3], [3, 0]], supports: { 0: "pin", 1: "roller" }, loads: { 2: [1, 0] } }, TR_TUBES[0]);
  assert.match(r.error, /Unstable/);
});

test("pid: proportional control leaves the textbook offset", () => {
  const r = pidRun({ plant: "motor", kp: 2, ti: 0, td: 0, sp: 60 });
  near(r.error, 60 / (1 + 2 * PID_PLANTS.motor.K), .2);
});
test("pid: integral action removes the offset", () => near(pidRun({ plant: "heater", kp: 2, ti: 15, td: 0 }).error, 0, .5));
test("pid: output stays inside 0 to 100 and anti-windup reduces overshoot", () => {
  const o = { plant: "heater", kp: 6, ti: 8, td: 0, sp: 90 }, a = pidRun(o), b = pidRun({ ...o, windup: false });
  assert.ok(a.u.every(u => u >= 0 && u <= 100)); assert.ok(a.overshoot < b.overshoot);
});
test("pid: Ziegler–Nichols reaction curve rules", () => {
  const z = pidZieglerNichols("heater", "PID"); near(z.kp, 1.2 * 20 / (1.2 * 3)); near(z.ti, 6); near(z.td, 1.5);
  assert.strictEqual(pidZieglerNichols("tank", "PID"), null);
});
test("pid: no process produces NaN with extreme settings", () => {
  for (const plant of Object.keys(PID_PLANTS)) assert.ok(pidRun({ plant, kp: 20, ti: .1, td: 10, noise: 3 }).pv.every(Number.isFinite), plant);
});

test("robot: inverse then forward kinematics returns the target, both elbows", () => {
  for (const elbow of [1, -1]) for (const [x, y, phi] of [[300, 200, -Math.PI / 2], [-200, 350, 0], [450, 50, .3]]) {
    const f = rbForward(rbInverse(x, y, phi, elbow)); near(f.tip[0], x); near(f.tip[1], y); near(Math.cos(f.tool - phi), 1);
  }
});
test("robot: out of reach gives null; moves start and end on the taught angles", () => {
  assert.strictEqual(rbInverse(900, 0, 0, 1), null);
  assert.deepStrictEqual(rbBlend([0, 0, 0], [1, 1, 1], 0), [0, 0, 0]); near(rbBlend([0, 0, 0], [1, 1, 1], 1)[0], 1);
});
