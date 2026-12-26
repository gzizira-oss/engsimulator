// opens every built page in Chromium: no script error, no broken link, no sideways scroll on a phone
const fs = require("fs"), path = require("path"), assert = require("node:assert"), { pathToFileURL } = require("url");
const { chromium } = require("playwright");
const DIST = path.join(__dirname, "../../dist"), SITE = path.join(DIST, "site");
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage(), problems = [];
  page.on("pageerror", e => problems.push(`${page.url()}: ${e.message}`));
  const files = fs.readdirSync(SITE).filter(f => f.endsWith(".html"));
  assert.ok(files.length > 100, "the website was not built: " + files.length + " pages");
  const check = async url => {
    await page.setViewportSize({ width: 390, height: 800 }); await page.goto(url); await page.waitForTimeout(80);
    if (await page.evaluate(() => document.documentElement.scrollWidth > 390)) problems.push("sideways scroll: " + url);
    if (/\bNaN\b|\bundefined\b/.test(await page.innerText("main"))) problems.push("NaN or undefined shown: " + url);
  };
  for (const f of files) {
    await check(pathToFileURL(path.join(SITE, f)).href);
    for (const href of await page.$$eval("a[href]", l => l.map(a => a.getAttribute("href")))) {
      const target = href.replace(/^\//, "").split(/[#?]/)[0];
      if (target && !/^https?:/.test(href) && !fs.existsSync(path.join(SITE, target))) problems.push(`broken link in ${f}: ${href}`);
    }
  }
  const single = pathToFileURL(path.join(DIST, "EngSimulator.html")).href;
  await check(single);
  const ids = await page.$$eval("#sections .card", l => [...new Set(l.map(a => a.hash.slice(1)))]);
  for (const id of ids) await check(single + "#" + id);
  await page.setViewportSize({ width: 1280, height: 900 });
  for (const app of ["hydrosim", "pneusim", "electrosim"]) {
    await page.goto(pathToFileURL(path.join(SITE, "apps", app + ".html")).href);
    await page.selectOption("#example", { index: 1 }); await page.click("#run"); await page.waitForTimeout(500);
  }
  await page.goto(pathToFileURL(path.join(SITE, "apps", "faultlab.html")).href);
  await page.click("[data-check=drift]");
  for (const f of ["pump", "relief", "cyl", "dcv43"]) if (await page.isEnabled(`[data-fault=${f}]`)) await page.click(`[data-fault=${f}]`);
  assert.match(await page.innerText("#result"), /Correct/);
  await page.goto(pathToFileURL(path.join(SITE, "apps", "plc.html")).href);
  await page.hover("[data-push='I0.0']"); await page.mouse.down(); await page.waitForTimeout(200); await page.mouse.up(); await page.waitForTimeout(100);
  assert.ok(await page.$("[data-lamp='Q0.0'].on"), "motor did not latch");
  await page.selectOption("#example", "Traffic light"); await page.locator("[data-r='0'][data-o]").dispatchEvent("pointerdown"); await page.selectOption("#kind", "CTU"); await page.click("[data-do=addr]"); await page.click("[data-do=addc]"); await page.click("[data-do=addb]"); await page.click("[data-do=delc]");
  await page.goto(pathToFileURL(path.join(SITE, "apps", "circuit.html")).href);
  await page.click(".part[aria-label^=Switch]"); await page.click("[data-do=toggle]");
  assert.match(await page.innerText("#meter"), /Current/);
  assert.ok(await page.$(".flow"), "no current after closing the switch");
  await page.click("[data-tool=resistor]"); await page.locator(".slot[data-a='0,4'][data-b='1,4']").dispatchEvent("click");
  assert.ok(await page.$("#val"));
  await page.goto(pathToFileURL(path.join(SITE, "apps", "logic.html")).href);
  await page.click("#parts [data-add=NOT]"); await page.click("[data-do=delete]");
  await page.click("[data-node='1']"); await page.click("[data-node='2']");
  assert.strictEqual(await page.locator(".node.OUT.on").count(), 1);
  assert.strictEqual(await page.locator("#table tr").count(), 5);
  await page.goto(pathToFileURL(path.join(SITE, "apps", "gearbox.html")).href);
  assert.match(await page.innerText("#readings"), /9\.00 : 1/);
  await page.selectOption("#preset", "Three stage gearbox"); await page.click("[data-do=remove]"); await page.fill("[data-s='0'][data-g='1']", "28"); await page.press("[data-s='0'][data-g='1']", "Tab");
  assert.match(await page.innerText("#readings"), /6\.00 : 1/);
  const open = name => page.goto(pathToFileURL(path.join(SITE, "apps", name + ".html")).href);
  await open("engine"); await page.fill("#angle", "360"); assert.match(await page.innerText("#stroke"), /Power/i);
  await open("scope"); await page.selectOption("#mode", "xy"); assert.match(await page.innerText("#readings"), /2\.12 V/);
  await open("orbit"); await page.click("#clear"); await page.click("[data-factor='1']"); assert.match(await page.innerText("#readings"), /Circular orbit/);
  await open("truss"); assert.match(await page.innerText("#status"), /within its limit/); await page.fill("#load", "100"); await page.selectOption("#tube", "0"); assert.match(await page.innerText("#status"), /Overloaded/); await page.selectOption("#preset", "blank"); for (const [x, y] of [[0, 0], [4, 0], [4, 0], [2, 2], [2, 2], [0, 0]]) await page.click(`.hit[data-x='${x}'][data-y='${y}']`); assert.match(await page.innerText("#status"), /supports/);
  await open("pid"); await page.click("[data-zn=PID]"); assert.strictEqual(await page.inputValue("#ti"), "6"); await page.selectOption("#plant", "tank"); assert.ok(await page.isDisabled("[data-zn=P]"));
  await open("robot"); await page.click("#teach"); await page.click("#cell", { position: { x: 120, y: 80 } }); await page.click("#teach"); await page.selectOption("#speed", "300"); await page.click("#play"); await page.waitForTimeout(900); assert.strictEqual(await page.locator("#list li").count(), 2);
  await open("cnc"); assert.match(await page.innerText("#status"), /correct/); await page.selectOption("#preset", "slot"); await page.click("#run"); await page.fill("#code", "G1 X5"); assert.match(await page.innerText("#status"), /feed/);
  await open("titration"); await page.click("#one"); assert.match(await page.innerText("#vb-v"), /1\.00/); await page.check("#curve"); assert.match(await page.innerText("#readings"), /25\.00 mL/);
  await open("ecology"); await page.fill("#vac", "80"); assert.match(await page.innerText("#status"), /cannot grow/); await page.selectOption("#mode", "lv"); assert.match(await page.innerText("#readings"), /Balance point/);
  await open("traffic"); await page.check("#light"); await page.waitForTimeout(300); assert.match(await page.innerText("#readings"), /cars\/km/);
  await open("waves"); await page.selectOption("#preset", "slit2"); await page.waitForTimeout(400);
  await browser.close();
  assert.deepStrictEqual(problems, []);
  console.log(`browser check passed: ${files.length} pages, ${ids.length} tools in the single file, 3 builders, 1 exercise app, PLC, circuit, logic, gear, engine, scope, orbit, wave, truss, PID, robot, CNC, titration, ecology and traffic simulators`);
})().catch(e => { console.error(e.message); process.exit(1); });
