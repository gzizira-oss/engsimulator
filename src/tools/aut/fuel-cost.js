TOOLS.push({ id: "fuel-cost", cat: "aut", title: "Fuel Cost Calculator", desc: "Fuel needed and cost of a trip, shared between passengers.",
  inputs: [N("d", "Trip distance", "km", 500, 1, 100000), N("c", "Fuel consumption", "L/100 km", 6.5, 1, 100), N("p", "Price per litre", "", 14, 0, 10000), N("n", "People sharing", "", 2, 1, 60, 1)],
  compute(v) { const l = v.d * v.c / 100; return { out: [["Fuel needed", l, "L"], ["Trip cost", l * v.p, ""], ["Cost per person", l * v.p / v.n, ""]] }; },
  draw(g, v, r) { D.line(g, 80, 300, 720, 300, STEEL, 8); D.rect(g, 300, 200, 200, 70, "#14385c", BLUE); D.circle(g, 340, 280, 28, "#0b1022", INK); D.circle(g, 460, 280, 28, "#0b1022", INK); D.text(g, 400, 130, fmt(r.out[0][1]) + " L", GOLD, 36); } });
