// builds dist/EngSimulator.html (offline, one file) and dist/site/ (one page per tool)
const fs = require("fs"), path = require("path");
const { ROOT, read, calculatorFiles, infoScript } = require("../lib/sources");
const { load } = require("../lib/sources");
const { settings } = require("../lib/content");
const buildSite = require("./site");
const DIST = path.join(ROOT, "dist");
const fill = (template, values) => template.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in values)) throw new Error("unknown placeholder " + m); return values[k]; });
const trim = s => s.replace(/\n$/, "");

const APPS = {
  cnc: ["cnc", ["src/apps/cnc/engine.js", "src/apps/cnc/ui.js"]],
  titration: ["titration", ["src/apps/titration/engine.js", "src/apps/titration/ui.js"]],
  ecology: ["ecology", ["src/apps/ecology/engine.js", "src/apps/ecology/ui.js"]],
  traffic: ["traffic", ["src/apps/traffic/engine.js", "src/apps/traffic/ui.js"]],
  truss: ["truss", ["src/apps/truss/engine.js", "src/apps/truss/ui.js"]],
  pid: ["pid", ["src/apps/pid/engine.js", "src/apps/pid/ui.js"]],
  robot: ["robot", ["src/apps/robot/engine.js", "src/apps/robot/ui.js"]],
  waves: ["waves", ["src/apps/waves/engine.js", "src/apps/waves/ui.js"]],
  orbit: ["orbit", ["src/apps/orbit/engine.js", "src/apps/orbit/ui.js"]],
  scope: ["scope", ["src/apps/scope/engine.js", "src/apps/scope/ui.js"]],
  engine: ["engine", ["src/apps/engine/engine.js", "src/apps/engine/ui.js"]],
  logic: ["logic", ["src/apps/logic/engine.js", "src/apps/logic/ui.js"]],
  gearbox: ["gears", ["src/apps/gears/engine.js", "src/apps/gears/ui.js"]],
  plc: ["plc", ["src/apps/plc/engine.js", "src/apps/plc/ui.js"]],
  circuit: ["circuit", ["src/apps/circuit/engine.js", "src/apps/circuit/ui.js"]],
  faultlab: ["faultlab", ["src/apps/hydraulic/engine.js", "src/apps/faultlab/lab.js", "src/apps/faultlab/ui.js"]],
  hydrosim: ["hydraulic", ["src/apps/hydraulic/engine.js", "src/apps/hydraulic/ui.js"]],
  pneusim: ["pneumatic", ["src/apps/pneumatic/engine.js", "src/apps/pneumatic/ui.js"]],
  electrosim: ["electro", ["src/apps/pneumatic/engine.js", "src/apps/electro/elec.js", "src/apps/electro/eui.js", "src/apps/pneumatic/ui.js"]]
};
const apps = {};
for (const [id, [name, scripts]] of Object.entries(APPS)) {
  const prefix = id === "electrosim" ? "\nwindow.ELECTRO=true;\n" : "\n";
  apps[id] = fill(trim(read(`src/apps/${name}/template.html`)), { CSS: trim(read(`src/styles/app-${name}.css`)), SCRIPT: prefix + scripts.map(read).join("\n") });
}
const script = [...calculatorFiles().map(read), infoScript(), ...["pro-ui.js", "app.js", "fx.js"].map(f => read("src/core/" + f))].join("\n");
const embed = html => JSON.stringify(html).replace(/<\//g, "<\\/");
const s = settings(), esc = t => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const single = fill(trim(read("src/site/shell.html")), {
  SUBJECTS: Object.entries(load().CATS).map(([k, n]) => `<a href="#cat-${k}">${esc(n)}</a>`).join("\n"), HERO: esc(s.heroText), HOMEHEADING: esc(s.homeHeading), HOMETEXT: esc(s.homeText),
  CSS: trim(read("src/styles/main.css")),
  APPS: `window.CNCSIM=${embed(apps.cnc)};window.TITRASIM=${embed(apps.titration)};window.ECOSIM=${embed(apps.ecology)};window.TRAFFICSIM=${embed(apps.traffic)};window.TRUSSSIM=${embed(apps.truss)};window.PIDSIM=${embed(apps.pid)};window.ROBOTSIM=${embed(apps.robot)};window.ENGINESIM=${embed(apps.engine)};window.SCOPESIM=${embed(apps.scope)};window.ORBITSIM=${embed(apps.orbit)};window.WAVESIM=${embed(apps.waves)};window.LOGICSIM=${embed(apps.logic)};window.GEARSIM=${embed(apps.gearbox)};window.PLCSIM=${embed(apps.plc)};window.CIRCUITSIM=${embed(apps.circuit)};window.FAULTLAB=${embed(apps.faultlab)};window.HYDROSIM=${embed(apps.hydrosim)};window.PNEUSIM=${embed(apps.pneusim)};window.ELECTROSIM=${embed(apps.electrosim)};`,
  SCRIPT: script
});
fs.rmSync(DIST, { recursive: true, force: true }); fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, "EngSimulator.html"), single);
// the website also shows uploaded images; the single offline file keeps the drawn thumbnails
const siteScript = script.replace(infoScript(), () => infoScript({ images: true }));
buildSite({ single, apps, script: siteScript, base: process.argv[2] || process.env.SITE_URL, out: path.join(DIST, "site") });
