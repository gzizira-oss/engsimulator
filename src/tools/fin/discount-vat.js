TOOLS.push({ id: "discount-vat", cat: "fin", title: "Discount and VAT Calculator", desc: "Final price after a discount and value added tax.",
  inputs: [N("p", "Price before tax", "", 1000, 0, 1e9), N("d", "Discount", "%", 10, 0, 100), N("t", "VAT rate", "%", 20, 0, 50)],
  compute(v) { const net = v.p * (1 - v.d / 100), tax = net * v.t / 100; return { out: [["Amount saved", v.p - net, ""], ["Price after discount", net, ""], ["VAT", tax, ""], ["Total to pay", net + tax, ""]] }; },
  draw(g, v, r) { D.poly(g, [[230, 120], [500, 120], [590, 200], [500, 280], [230, 280], [230, 120]], GOLD, 4); D.circle(g, 525, 200, 14, "#0b1022", INK); D.text(g, 370, 212, fmt(r.out[3][1]), INK, 40); } });
