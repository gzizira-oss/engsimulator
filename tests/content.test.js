const test = require("node:test"), assert = require("node:assert");
const { load, texts, read, list, infoScript } = require("../lib/sources");
const { imagePath, overrides, settings, pages } = require("../lib/content");

test("saved content is valid", () => { settings(); assert.ok(pages().length); overrides(texts(), true); });

test("the dashboard lists every saved field, so saving cannot drop one", () => {
  const yml = read(".pages.yml"), names = new Set([...yml.matchAll(/(?:\{ |- )name: (\w+)/g)].map(m => m[1]));
  const keys = [JSON.parse(read("content/site.json")), ...Object.values(texts()), ...pages(), ...pages().flatMap(p => p.sections)].flatMap(Object.keys);
  assert.deepStrictEqual([...new Set(keys)].filter(k => !names.has(k)), []);
});

test("each simulator file is named after a real simulator", () => {
  const titles = Object.fromEntries(load().ALL().map(x => [x.id, x.title]));
  for (const f of list("content/tools")) { const id = f.replace(".json", ""); assert.strictEqual(texts()[id].name, titles[id], f); }
});

test("empty fields keep the built-in text, filled fields replace it", () => {
  assert.deepStrictEqual(overrides({ a: { description: "  ", details: "", image: "" } }, true), {});
  assert.deepStrictEqual(overrides({ a: { description: "New", details: "More" } }, true), { a: { desc: "New", details: "More" } });
});

test("missing or unsafe images stop the build", () => {
  assert.strictEqual(imagePath("", "x"), "");
  for (const bad of ["/uploads/none.png", "/uploads/../../package.json", "https://example.org/a.png", "/uploads/a.svg"]) assert.throws(() => imagePath(bad, "x"), bad);
});

test("edited text cannot close the script tag", () => assert.ok(!infoScript().includes("</")));
