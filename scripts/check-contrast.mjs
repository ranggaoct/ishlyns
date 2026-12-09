// Verifies every text/background token pair meets WCAG AA (4.5:1) in both themes.
const themes = {
  light: {
    bg: "#FFFFFF",
    sf: "#F6F6F7",
    tx: "#09090B",
    mu: "#52525B",
    pr: "#5B4BFF",
    prt: "#4A3AF0",
    soft: "#EFEDFF",
    lime: "#C8F560",
    ok: "#047857",
    okb: "#ECFDF5",
    wa: "#B45309",
    wab: "#FFFBEB",
    er: "#B91C1C",
    erb: "#FEF2F2",
  },
  dark: {
    bg: "#09090B",
    sf: "#121216",
    tx: "#FAFAFA",
    mu: "#A1A1AA",
    pr: "#5B4BFF",
    prt: "#A5A0FF",
    soft: "#1C1A33",
    lime: "#C8F560",
    ok: "#34D399",
    okb: "#0F2A22",
    wa: "#FBBF24",
    wab: "#2A2110",
    er: "#F87171",
    erb: "#2C1416",
  },
};

function lum(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

const pairs = (t) => [
  ["tx on bg", t.tx, t.bg],
  ["tx on sf", t.tx, t.sf],
  ["mu on bg", t.mu, t.bg],
  ["mu on sf", t.mu, t.sf],
  ["prt on bg", t.prt, t.bg],
  ["prt on sf", t.prt, t.sf],
  ["prt on soft", t.prt, t.soft],
  ["white on pr", "#FFFFFF", t.pr],
  ["bg on tx (dark button)", t.bg, t.tx],
  ["ink on lime", "#09090B", t.lime],
  ["ok on okb", t.ok, t.okb],
  ["wa on wab", t.wa, t.wab],
  ["er on erb", t.er, t.erb],
];

let failed = 0;
for (const [name, t] of Object.entries(themes)) {
  for (const [label, fg, bg] of pairs(t)) {
    const r = ratio(fg, bg);
    const ok = r >= 4.5;
    if (!ok) failed++;
    console.log(
      `${ok ? "PASS" : "FAIL"}  ${name.padEnd(5)} ${label.padEnd(24)} ${r.toFixed(2)}:1`,
    );
  }
}
process.exit(failed ? 1 : 0);
