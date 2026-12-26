const q = s => document.querySelector(s), el = q("#plot"), g = el.getContext("2d");
let added = 0;
const setup = () => ({ acid: q("#acid").value, ca: +q("#ca").value, va: +q("#va").value, cb: +q("#cb").value });
function draw() {
  const s = setup(), eq = tiEquivalence(s), max = Math.min(100, Math.ceil(eq * 2 / 5) * 5);
  added = Math.min(added, max); q("#vb").max = max; q("#vb").value = added;
  const pH = tiPH(s, added), ind = TI_INDICATORS[q("#ind").value], f = Math.max(0, Math.min(1, (pH - ind.lo) / (ind.hi - ind.lo)));
  const colour = `rgb(${ind.a.map((v, i) => Math.round(v + (ind.b[i] - v) * f)).join(",")})`;
  const X = v => 330 + v / max * 440, Y = p => 420 - p / 14 * 390;
  g.clearRect(0, 0, 800, 460); g.font = "12px system-ui"; g.lineWidth = 1;
  g.strokeStyle = "#26315e"; g.fillStyle = "#8d9ac4"; g.textAlign = "right";
  for (let p = 0; p <= 14; p += 2) { g.beginPath(); g.moveTo(330, Y(p)); g.lineTo(770, Y(p)); g.stroke(); g.fillText(p, 322, Y(p) + 4); }
  g.textAlign = "center"; for (let i = 0; i <= 5; i++) g.fillText((max * i / 5).toFixed(0), X(max * i / 5), 436);
  g.fillText("Volume of NaOH added (mL)", 550, 454); g.fillText("pH", 322, 20);
  g.fillStyle = `rgba(${ind.b.join(",")},.16)`; g.fillRect(330, Y(ind.hi), 440, Y(ind.lo) - Y(ind.hi));
  if (q("#curve").checked || added > 0) { const end = q("#curve").checked ? max : added; g.strokeStyle = "#22c7ff"; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 500; i++) { const v = end * i / 500; i ? g.lineTo(X(v), Y(tiPH(s, v))) : g.moveTo(X(v), Y(tiPH(s, v))); } g.stroke(); }
  g.fillStyle = "#f2b134"; g.beginPath(); g.arc(X(added), Y(pH), 6, 0, 7); g.fill();
  // burette and flask
  g.strokeStyle = "#dbe7ff"; g.lineWidth = 2; const left = 1 - added / max;
  g.fillStyle = "rgba(120,180,255,.45)"; g.fillRect(128, 30 + 180 * (1 - left), 24, 180 * left); g.strokeRect(128, 30, 24, 180); g.beginPath(); g.moveTo(140, 210); g.lineTo(140, 238); g.stroke();
  const level = Math.min(1, (s.va + added) / 150), top = 420 - 30 - 90 * level;
  g.save(); g.beginPath(); g.moveTo(118, 260); g.lineTo(118, 300); g.lineTo(60, 420); g.lineTo(220, 420); g.lineTo(162, 300); g.lineTo(162, 260); g.closePath(); g.clip(); g.fillStyle = colour; g.fillRect(50, top, 190, 420 - top); g.restore(); g.stroke();
  q("#vb-v").textContent = added.toFixed(2); q("#ca-v").textContent = s.ca.toFixed(2); q("#cb-v").textContent = s.cb.toFixed(2); q("#va-v").textContent = s.va;
  q("#readings").innerHTML = [["pH", pH.toFixed(2)], ["Indicator", f <= 0 ? "acid colour" : f >= 1 ? "base colour" : "changing"], ["Equivalence volume", q("#curve").checked ? eq.toFixed(2) + " mL" : "find it"]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
}
const add = v => { added = Math.max(0, Math.round((added + v) * 100) / 100); draw(); };
q("#vb").addEventListener("input", () => { added = +q("#vb").value; draw(); });
q("#drop").addEventListener("click", () => add(.05)); q("#one").addEventListener("click", () => add(1));
q("#empty").addEventListener("click", () => { added = 0; draw(); });
["#acid", "#ca", "#va", "#cb"].forEach(s => q(s).addEventListener("input", () => { added = 0; draw(); }));
["#ind", "#curve"].forEach(s => q(s).addEventListener("input", draw));
draw();
