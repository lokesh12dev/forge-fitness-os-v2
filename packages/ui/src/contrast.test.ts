import { describe, expect, it } from "vitest";
import { FORGE_TOKENS } from "./tokens";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function luminance([r, g, b]: [number, number, number]): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = luminance(hexToRgb(hex1));
  const l2 = luminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("Part D8 Design System Token Contrast (WCAG 2.2 AA)", () => {
  it("meets >= 4.5:1 for dark theme text and interactive pairs", () => {
    const d = FORGE_TOKENS.dark;
    expect(contrastRatio(d.textPrimary, d.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(d.textPrimary, d.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(d.textPrimary, d.elevated)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(d.textSecondary, d.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(d.accentOnFill, d.accentFill)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(d.accentText, d.background)).toBeGreaterThanOrEqual(4.5);
  });

  it("meets >= 4.5:1 for light theme text and interactive pairs", () => {
    const l = FORGE_TOKENS.light;
    expect(contrastRatio(l.textPrimary, l.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(l.textPrimary, l.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(l.textSecondary, l.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(l.accentOnFill, l.accentFill)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(l.accentText, l.background)).toBeGreaterThanOrEqual(4.5);
  });
});
