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
