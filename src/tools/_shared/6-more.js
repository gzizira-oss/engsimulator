// strength of materials, electricity, physics and workshop tools
CATS.str = "Strength of Materials";

CATS.phy = "Physics & Chemistry";

const add = (id, cat, title, desc, inputs, compute, draw) => TOOLS.push({ id, cat, title, desc, inputs, compute, draw });

const o = (...r) => ({ out: r });

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

const big = (g, s, c, y) => D.text(g, 400, y || 60, s, c || INK, 26);
