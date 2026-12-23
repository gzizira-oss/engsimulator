// one place that knows which source files make up the calculators, and in which order
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const list = d => fs.readdirSync(path.join(ROOT, d)).sort();

function toolFiles() {
  const files = {};
  for (const cat of list("src/tools")) {
    if (cat === "_shared" || cat.endsWith(".json")) continue;
    for (const f of list("src/tools/" + cat)) {
      const id = f.replace(/\.js$/, "");
      if (files[id]) throw new Error(`two tool files are named ${f}`);
      files[id] = `src/tools/${cat}/${f}`;
    }
  }
  const order = JSON.parse(read("src/tools/order.json"));
  return [...order.filter(id => files[id]), ...Object.keys(files).filter(id => !order.includes(id))].map(id => files[id]);
}
const calculatorFiles = () => ["src/core/core.js", ...list("src/tools/_shared").sort((a, b) => parseInt(a) - parseInt(b)).map(f => "src/tools/_shared/" + f), ...toolFiles()];
const texts = () => Object.fromEntries(list("content/tools").map(f => [f.replace(".json", ""), JSON.parse(read("content/tools/" + f))]));
const infoScript = () => "const INFO = " + JSON.stringify(Object.fromEntries(Object.entries(texts()).map(([id, t]) => [id, [t.principle, t.formula, t.tryThis]]))) + ";";

// loads tools and catalogue data without a browser
function load() {
  const appjs = read("src/core/app.js"), head = appjs.split("const icon =")[0] + appjs.match(/^const defaults = .*$/m)[0];
  const code = calculatorFiles().map(read).join("\n") + "\n" + head + "\n" + infoScript() + "\nreturn { TOOLS, CATS, ALL, ICONS, BLURB, INFO, defaults, fmt };";
  return new Function("document", "window", code)({ querySelector: () => null }, {});
}
module.exports = { ROOT, read, list, toolFiles, calculatorFiles, texts, infoScript, load };
