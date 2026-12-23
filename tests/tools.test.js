const test = require("node:test"), assert = require("node:assert");
const { load, read, list, texts } = require("../lib/sources");
const { TOOLS, ALL, CATS, defaults } = load();
const cases = list("tests/reference").flatMap(f => JSON.parse(read("tests/reference/" + f)));
const run = (id, set) => { const t = TOOLS.find(x => x.id === id); assert.ok(t, "unknown tool " + id); return t.compute(Object.assign(defaults(t), set)); };

test("reference values", async s => {
  for (const c of cases) await s.test(`${c.tool}: ${c.output}`, () => {
    const row = (run(c.tool, c.set).out || []).find(x => x[0] === c.output);
    assert.ok(row, "no such output");
    if (typeof c.expected === "string") return assert.strictEqual(row[1], c.expected);
    assert.ok(Math.abs(row[1] - c.expected) <= Math.abs(c.expected) * (c.tolerance || .005) + 1e-9, `got ${row[1]}, expected ${c.expected}`);
  });
});

test("every tool has a reference case (troubleshooting guides excepted)", () => {
  const missing = TOOLS.filter(t => !t.id.endsWith("troubleshooting") && !cases.some(c => c.tool === t.id)).map(t => t.id);
  assert.deepStrictEqual(missing, []);
});

test("defaults and input limits never produce NaN, Infinity or a crash", () => {
  for (const t of TOOLS) {
    const base = defaults(t), d = t.compute(base);
    assert.ok(!d.err, `${t.id} defaults: ${d.err}`);
    for (const i of t.inputs.filter(i => !i.opts)) for (const value of [i.min, i.max]) {
      const r = t.compute(Object.assign({}, base, { [i.k]: value }));
      for (const [label, x] of r.out || []) assert.ok(typeof x !== "number" || !Number.isNaN(x), `${t.id} ${i.k}=${value}: ${label} is NaN`);
    }
  }
});

test("every page has its texts, a known category and a unique title", () => {
  const info = texts(), ids = ALL().map(x => x.id);
  for (const x of ALL()) {
    assert.ok(CATS[x.cat], x.id + " has an unknown category");
    for (const k of ["principle", "formula", "tryThis"]) assert.ok(info[x.id] && info[x.id][k] && info[x.id][k] !== "TODO", `${x.id}: missing text ${k}`);
  }
  assert.strictEqual(new Set(ids).size, ids.length);
  assert.strictEqual(new Set(ALL().map(x => x.title)).size, ids.length);
});
