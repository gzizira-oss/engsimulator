TOOLS.push({ id: "resistor-code", cat: "elec", title: "Resistor Color Code", desc: "Value of a 4-band resistor.",
  inputs: [S("a", "1st band", digits.slice(1), 4), S("b", "2nd band", digits, 7), S("m", "Multiplier", COL.slice(0, 8).map((c, i) => [i, c[0] + " (×10^" + i + ")"]).concat([[-1, "Gold (×0.1)"], [-2, "Silver (×0.01)"]]), 2), S("t", "Tolerance", Object.entries(TOL).map(([k, x]) => [+k, x[0]]), 5)],
  compute(v) { const R = +((10 * v.a + v.b) * 10 ** v.m).toPrecision(3); return { out: [["Value", ohms(R), ""], ["Minimum", ohms(R * (1 - v.t / 100)), ""], ["Maximum", ohms(R * (1 + v.t / 100)), ""]] }; },
  draw(g, v) {
    D.line(g, 60, 210, 740, 210, STEEL, 12); D.rect(g, 180, 130, 440, 160, "#ead9b5");
    const c = [COL[v.a][1], COL[v.b][1], v.m === -1 ? "#c9a227" : v.m === -2 ? "#c0c4c8" : COL[v.m][1], TOL[v.t][1]]; [230, 310, 390, 540].forEach((x, i) => D.rect(g, x, 130, 36, 160, c[i]));
  } });
