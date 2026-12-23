TOOLS.push({ id: "logic-gates", cat: "elec", title: "Logic Gates", desc: "Truth tables of the basic gates.",
  inputs: [S("p", "Gate", Object.keys(GATES).map(k => [k, k])), S("a", "Input A", [[0, "0"], [1, "1"]], 1), S("b", "Input B", [[0, "0"], [1, "1"]], 0)],
  compute(v) { const f = GATES[v.p], not = v.p.startsWith("NOT ("), rows = (not ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]]).map(x => { const cur = x[0] === v.a && (not || x[1] === v.b); return `<tr${cur ? ' style="background:#fff3d6"' : ""}>${x.map(y => `<th>${y}</th>`).join("")}<td>${f(...x)}</td></tr>`; }).join("");
    return { s: f(v.a, v.b), not, out: [["Output S", f(v.a, v.b), ""]], html: `<table aria-label="Truth table"><tr><th><b>A</b></th>${not ? "" : "<th><b>B</b></th>"}<td>S</td></tr>${rows}</table>` }; },
  draw(g, v, r) { const c = x => x ? RED : MUTED; D.rect(g, 320, 120, 160, 180, "#0b1022"); D.text(g, 400, 215, v.p.replace(" (input A)", ""), INK, 24);
    const ins = r.not ? [[210, v.a, "A"]] : [[160, v.a, "A"], [260, v.b, "B"]]; ins.forEach(([y, x, n]) => { D.line(g, 160, y, 320, y, c(x), 6); D.circle(g, 150, y, 18, x ? "#5a1f36" : "#0b1022"); D.text(g, 150, y + 5, x); D.text(g, 115, y + 5, n); });
    D.line(g, 480, 210, 640, 210, c(r.s), 6); D.circle(g, 670, 210, 34, r.s ? "#ffd54f" : "#1b2342"); D.text(g, 670, 216, r.s, r.s ? "#111" : INK, 20); } });
