/**
 * Brand-colour maths for the settings page and the public layout: WCAG
 * contrast, and the text/tint tokens derived from one brand hex so every
 * pair still meets AA when the owner changes the colour.
 */

export const HEX_RE = /^#[0-9a-fA-F]{6}$/;
export const AA = 4.5;

type Rgb = [number, number, number];

export function hexToRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]: Rgb): string {
  return (
    "#" +
    [r, g, b]
      .map((v) =>
        Math.round(Math.min(255, Math.max(0, v)))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  ).toUpperCase();
}

function channel(v: number) {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Linear mix of two colours; t = 0 → a, t = 1 → b. */
export function mix(a: string, b: string, t: number): string {
  const [ra, ga, ba] = hexToRgb(a);
  const [rb, gb, bb] = hexToRgb(b);
  return rgbToHex([ra + (rb - ra) * t, ga + (gb - ga) * t, ba + (bb - ba) * t]);
}

/** Moves `hex` toward `toward` until it reaches `min` contrast on every background. */
function ensureContrast(
  hex: string,
  backgrounds: string[],
  toward: string,
  min = AA,
): string {
  for (let t = 0; t <= 1.0001; t += 0.02) {
    const c = mix(hex, toward, t);
    if (backgrounds.every((bg) => contrast(c, bg) >= min)) return c;
  }
  return toward;
}

export const LIGHT = { bg: "#FFFFFF", sf: "#F6F6F7", tx: "#09090B" };
export const DARK = { bg: "#09090B", sf: "#121216", tx: "#FAFAFA" };

export type BrandTokens = {
  pr: string;
  prtLight: string;
  prtDark: string;
  softLight: string;
  softDark: string;
  /** White text on the brand colour (primary buttons). */
  buttonContrast: number;
  passes: boolean;
};

export function brandTokens(brand: string): BrandTokens {
  const pr = brand.toUpperCase();
  const softLight = mix(pr, LIGHT.bg, 0.9);
  const softDark = mix(pr, DARK.bg, 0.84);
  const prtLight = ensureContrast(
    pr,
    [LIGHT.bg, LIGHT.sf, softLight],
    LIGHT.tx,
  );
  const prtDark = ensureContrast(
    mix(pr, DARK.tx, 0.45),
    [DARK.bg, DARK.sf, softDark],
    DARK.tx,
  );
  const buttonContrast = contrast("#FFFFFF", pr);
  return {
    pr,
    prtLight,
    prtDark,
    softLight,
    softDark,
    buttonContrast,
    passes: buttonContrast >= AA,
  };
}

export const DEFAULT_BRAND = "#5B4BFF";

export const HEADING_FONTS = {
  geist: { label: "Geist", css: "var(--font-geist-sans)" },
  system: { label: "System sans", css: "system-ui" },
  serif: { label: "Classic serif", css: "ui-serif, Georgia, serif" },
  mono: { label: "Geist Mono", css: "var(--font-geist-mono)" },
} as const;
export type HeadingFont = keyof typeof HEADING_FONTS;

/** CSS injected by the public layout. Empty for the default look. */
export function brandCss(brand: string, headingFont: string): string {
  const parts: string[] = [];
  if (HEX_RE.test(brand) && brand.toUpperCase() !== DEFAULT_BRAND) {
    const t = brandTokens(brand);
    parts.push(
      `:root{--pr:${t.pr};--prt:${t.prtLight};--soft:${t.softLight};--prt-dark:${t.prtDark}}`,
      `.dark{--soft:${t.softDark}}`,
    );
  }
  const font = HEADING_FONTS[headingFont as HeadingFont];
  if (font && headingFont !== "geist") {
    parts.push(`:root{--font-heading-family:${font.css}}`);
  }
  return parts.join("");
}
