// node scripts/new-tool.js <category> <id> "Title"   creates the files of a new calculator
const fs = require("fs"), path = require("path");
const { ROOT, load } = require("../lib/sources");
const [cat, id, title] = process.argv.slice(2), { CATS, ALL } = load();
if (!CATS[cat] || !/^[a-z0-9-]+$/.test(id || "") || !title) { console.error(`usage: node scripts/new-tool.js <${Object.keys(CATS).join("|")}> <id> "Title"`); process.exit(1); }
if (ALL().some(x => x.id === id)) { console.error("this id already exists"); process.exit(1); }
const write = (f, s) => { fs.mkdirSync(path.dirname(path.join(ROOT, f)), { recursive: true }); fs.writeFileSync(path.join(ROOT, f), s, { flag: "wx" }); console.log("created", f); };
write(`src/tools/${cat}/${id}.js`, `TOOLS.push({ id: ${JSON.stringify(id)}, cat: ${JSON.stringify(cat)}, title: ${JSON.stringify(title)}, desc: "One sentence describing the tool.",
  inputs: [N("x", "Input", "unit", 1, 0, 100)],
  compute(v) { return { out: [["Result", v.x * 2, "unit"]] }; },
  draw(g, v, r) { D.text(g, 400, 210, fmt(r.out[0][1]), INK, 40); } });
`);
write(`content/tools/${id}.json`, JSON.stringify({ name: title, description: "", image: "", imageAlt: "", details: "", principle: "TODO", formula: "TODO", tryThis: "TODO" }, null, 1) + "\n");
console.log(`Now write the calculation, the three texts, and add at least one case with its source to tests/reference/${cat}.json.`);
