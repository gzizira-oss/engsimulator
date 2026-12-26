const q = s => document.querySelector(s), svg = q("#board");
let model = trPreset("pratt"), mode = "member", first = null;
const W = 12, H = 6, U = 60, X = x => 40 + x * U, Y = y => 40 + (H - y) * U;
const fmt = v => (Math.abs(v) < .05 ? 0 : v).toFixed(Math.abs(v) >= 100 ? 0 : 1);
const nodeAt = (x, y) => model.nodes.findIndex(n => n[0] === x && n[1] === y);
function removeNode(i) {
  const map = k => k > i ? k - 1 : k, move = o => Object.fromEntries(Object.entries(o).filter(([k]) => +k !== i).map(([k, v]) => [map(+k), v]));
  model = { nodes: model.nodes.filter((_, k) => k !== i), members: model.members.filter(m => !m.includes(i)).map(m => m.map(map)), supports: move(model.supports), loads: move(model.loads) };
}
function click(x, y) {
  let i = nodeAt(x, y);
  if (mode === "member") {
    if (i < 0) i = model.nodes.push([x, y]) - 1;
    if (first === null) first = i;
    else { if (first !== i && !model.members.some(m => m.includes(first) && m.includes(i))) model.members.push([first, i]); first = null; }
  } else if (i >= 0) {
    if (mode === "support") { const next = { undefined: "pin", pin: "roller" }[model.supports[i]]; next ? model.supports[i] = next : delete model.supports[i]; }
    else if (mode === "load") model.loads[i] ? delete model.loads[i] : model.loads[i] = [0, -(+q("#load").value)];
    else removeNode(i);
  }
  draw();
}
const colour = m => m.force > 0 ? "#4aa8ff" : m.force < 0 ? "#ff5d73" : "#7f8bb5";
function draw() {
  const tube = TR_TUBES[+q("#tube").value], r = trSolve(model, tube, +q("#steel").value), deflect = q("#deflect").checked && !r.error;
  const scale = deflect && r.sag > 0 ? .35 / (r.sag / 1000) : 0;
  let s = "";
  for (let x = 0; x <= W; x++) for (let y = 0; y <= H; y++) s += `<circle cx="${X(x)}" cy="${Y(y)}" r="2" fill="#2b3766"/>`;
  model.members.forEach(([i, j], k) => {
    const a = model.nodes[i], b = model.nodes[j], m = r.error ? null : r.members[k], col = m ? colour(m) : "#7f8bb5";
    s += `<line data-m="${k}" x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${col}" stroke-width="${m ? 4 + 5 * Math.min(1, m.use) : 4}" stroke-linecap="round"><title>${m ? `${fmt(Math.abs(m.force))} kN ${m.force > 0 ? "tension" : m.force < 0 ? "compression" : "(zero force)"}, ${Math.round(m.use * 100)} % used` : ""}</title></line>`;
    const [low, high] = a[1] <= b[1] ? [a, b] : [b, a], at = a[1] === b[1] ? .5 : a[0] === b[0] ? .72 : .42; // staggered so labels do not collide
    if (m) s += `<text x="${X(low[0] + (high[0] - low[0]) * at)}" y="${Y(low[1] + (high[1] - low[1]) * at) - 5}" class="f${m.use > 1 ? " over" : ""}">${fmt(m.force)}</text>`;
  });
  if (scale) model.members.forEach(([i, j]) => { const p = k => `${X(model.nodes[k][0] + r.disp[2 * k] / 1000 * scale)},${Y(model.nodes[k][1] + r.disp[2 * k + 1] / 1000 * scale)}`; s += `<polyline points="${p(i)} ${p(j)}" fill="none" stroke="#f2b134" stroke-width="1.5" stroke-dasharray="6 4"/>`; });
  Object.entries(model.supports).forEach(([i, t]) => { const [x, y] = model.nodes[i], px = X(x), py = Y(y); s += `<path d="M${px} ${py}l-14 22h28Z" fill="#141d42" stroke="#dbe7ff"/>` + (t === "roller" ? `<circle cx="${px - 7}" cy="${py + 28}" r="5" fill="none" stroke="#dbe7ff"/><circle cx="${px + 7}" cy="${py + 28}" r="5" fill="none" stroke="#dbe7ff"/>` : `<path d="M${px - 18} ${py + 26}h36" stroke="#dbe7ff" stroke-width="3"/>`); });
  Object.entries(model.loads).forEach(([i, [fx, fy]]) => { const [x, y] = model.nodes[i], L = Math.hypot(fx, fy) || 1, dx = fx / L, dy = -fy / L, px = X(x), py = Y(y); s += `<g stroke="#f2b134" stroke-width="3" fill="#f2b134"><line x1="${px - dx * 44}" y1="${py - dy * 44}" x2="${px - dx * 12}" y2="${py - dy * 12}"/><path d="M${px - dx * 6} ${py - dy * 6}l${-dx * 11 - dy * 6} ${-dy * 11 + dx * 6}l${dy * 12} ${-dx * 12}Z" stroke="none"/></g>`; });
  model.nodes.forEach(([x, y], i) => s += `<circle cx="${X(x)}" cy="${Y(y)}" r="${i === first ? 10 : 7}" fill="${i === first ? "#f2b134" : "#dbe7ff"}"/>`);
  for (let x = 0; x <= W; x++) for (let y = 0; y <= H; y++) s += `<circle class="hit" data-x="${x}" data-y="${y}" cx="${X(x)}" cy="${Y(y)}" r="18" fill="transparent" tabindex="0" role="button" aria-label="Grid point ${x} m, ${y} m"/>`;
  svg.innerHTML = s;
  const st = q("#status");
  if (r.error) { st.textContent = r.error; st.className = "warn"; q("#readings").innerHTML = ""; return; }
  const forces = r.members.map(m => m.force), worst = Math.max(...r.members.map(m => m.use));
  st.textContent = worst > 1 ? "Overloaded: at least one member fails. Use a bigger tube or reduce the load." : "Every member is within its limit.";
  st.className = worst > 1 ? "bad" : "good";
  const rows = [["Max tension", fmt(Math.max(0, ...forces)) + " kN"], ["Max compression", fmt(Math.max(0, ...forces.map(f => -f))) + " kN"], ["Highest use", Math.round(worst * 100) + " %"],
    ["Largest deflection", fmt(r.sag) + " mm"], ["Steel mass", Math.round(r.weight) + " kg"], ...Object.entries(r.reactions).map(([i, [x, y]]) => [`Reaction at x = ${model.nodes[i][0]} m`, `${fmt(y)} kN up${Math.abs(x) > .005 ? `, ${fmt(x)} kN across` : ""}`])];
  q("#readings").innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
}
const act = e => { const t = e.target.closest(".hit"); if (t) click(+t.dataset.x, +t.dataset.y); };
svg.addEventListener("click", act);
svg.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); const { x, y } = e.target.dataset; act(e); const n = svg.querySelector(`.hit[data-x='${x}'][data-y='${y}']`); if (n) n.focus(); } });
q("#preset").addEventListener("change", () => { model = trPreset(q("#preset").value, +q("#load").value); first = null; draw(); });
document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => { mode = b.dataset.mode; first = null; document.querySelectorAll("[data-mode]").forEach(x => x.setAttribute("aria-pressed", x === b)); draw(); }));
q("#load").addEventListener("input", () => { Object.values(model.loads).forEach(l => l[1] = -(+q("#load").value)); q("#load-v").textContent = q("#load").value; draw(); });
["#tube", "#steel", "#deflect"].forEach(s => q(s).addEventListener("change", draw));
q("#tube").innerHTML = TR_TUBES.map((t, i) => `<option value="${i}"${i === 2 ? " selected" : ""}>${t[0]} × ${t[1]} mm</option>`).join("");
draw();
