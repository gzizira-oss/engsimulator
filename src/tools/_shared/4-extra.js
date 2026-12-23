const G0 = 9.81, DARK = "#0b1022";

const tick = (g, x, y, h, c) => D.line(g, x, y, x, y + h, c || INK, 1.5);

const AS = { 6: 20.1, 8: 36.6, 10: 58, 12: 84.3, 16: 157, 20: 245, 24: 353 };
