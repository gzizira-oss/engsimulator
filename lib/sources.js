// one place that knows which source files make up the calculators, and in which order
const fs = require("fs"), path = require("path");
const content = require("./content");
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
// "<" is escaped so that no text can close the script tag it is embedded in
const data = o => JSON.stringify(o).replace(/</g, "\\u003c");
const infoScript = ({ images } = {}) => { const t = texts(); return "const INFO = " + data(Object.fromEntries(Object.entries(t).map(([id, x]) => [id, [x.principle, x.formula, x.tryThis]]))) + ";\nconst OVERRIDES = " + data(content.overrides(t, images)) + ";"; };

// loads tools and catalogue data without a browser
function load(options) {
  const appjs = read("src/core/app.js"), head = appjs.split("const icon =")[0] + appjs.match(/^const defaults = .*$/m)[0];
  const code = calculatorFiles().map(read).join("\n") + "\n" + infoScript(options) + "\n" + head + "\nreturn { TOOLS, CATS, ALL, ICONS, BLURB, INFO, defaults, fmt };";
  return new Function("document", "window", code)({ querySelector: () => null }, {});
}
module.exports = { ROOT, read, list, toolFiles, calculatorFiles, texts, infoScript, load };
