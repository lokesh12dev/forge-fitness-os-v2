import fs from "node:fs";
import path from "node:path";

function parseColor(raw) {
  const value = raw.trim();
  if (value.startsWith("#")) {
    const hex = value.slice(1);
    if (hex.length === 3) {
      return {
        r: parseInt(hex[0] + hex[0], 16),
        g: parseInt(hex[1] + hex[1], 16),
        b: parseInt(hex[2] + hex[2], 16),
        a: 1,
      };
    }
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: 1,
    };
  }
  const rgbaMatch = value.match(/rgba?\(([^)]+)\)/i);
  if (rgbaMatch) {
    const [r, g, b, a = "1"] = rgbaMatch[1].split(",").map((p) => Number(p.trim()));
    return { r, g, b, a };
  }
  throw new Error(`Unsupported color syntax: ${raw}`);
}

function compositeOver(fg, bg) {
  const alpha = fg.a ?? 1;
  return {
    r: fg.r * alpha + bg.r * (1 - alpha),
    g: fg.g * alpha + bg.g * (1 - alpha),
    b: fg.b * alpha + bg.b * (1 - alpha),
    a: 1,
  };
}

function relativeLuminance(rgb) {
  const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(fgRaw, bgRaw, baseBgRaw) {
  let bg = parseColor(bgRaw);
  if ((bg.a ?? 1) < 1 && baseBgRaw) {
    bg = compositeOver(bg, parseColor(baseBgRaw));
  }
  const fg = compositeOver(parseColor(fgRaw), bg);
  const l1 = relativeLuminance(fg);
  const l2 = relativeLuminance(bg);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function extractBlock(css, headerPattern) {
  const match = css.match(headerPattern);
  if (!match || match.index === undefined) return {};
  const start = css.indexOf("{", match.index);
  let depth = 0;
  let end = start;
  for (let i = start; i < css.length; i += 1) {
    if (css[i] === "{") depth += 1;
    if (css[i] === "}") depth -= 1;
    if (depth === 0) {
      end = i;
      break;
    }
  }
  const body = css.slice(start + 1, end).replace(/\/\*[\s\S]*?\*\//g, "");
  const vars = {};
  for (const line of body.split(";")) {
    const m = line.match(/\s*(--token-[a-z0-9-]+)\s*:\s*(.+)\s*$/i);
    if (m) vars[m[1]] = m[2].trim();
  }
  return vars;
}

const cssPath = path.resolve(process.cwd(), "src/styles/tokens.css");
const css = fs.readFileSync(cssPath, "utf8");

const lightVars = extractBlock(css, /:root\s*\{/);
const darkVars = { ...lightVars, ...extractBlock(css, /\[data-theme="dark"\]\s*\{/) };
const hcLightVars = { ...lightVars, ...extractBlock(css, /\[data-contrast="more"\]\s*\{/) };
const hcDarkVars = { ...darkVars, ...extractBlock(css, /\[data-theme="dark"\]\[data-contrast="more"\]\s*\{/) };

const checks = [];

function checkMode(modeName, v) {
  const pairs = [
    ["text on bg", v["--token-text"], v["--token-bg"], 4.5],
    ["text on surface", v["--token-text"], v["--token-surface"], 4.5],
    ["text on surface-raised", v["--token-text"], v["--token-surface-raised"], 4.5],
    ["text-secondary on bg", v["--token-text-secondary"], v["--token-bg"], 4.5],
    ["text-secondary on surface", v["--token-text-secondary"], v["--token-surface"], 4.5],
    ["text-secondary on surface-raised", v["--token-text-secondary"], v["--token-surface-raised"], 4.5],
    ["accent-on-fill on accent-fill", v["--token-accent-on-fill"], v["--token-accent-fill"], 4.5],
    ["accent-on-fill on accent-pressed", v["--token-accent-on-fill"], v["--token-accent-pressed"], 4.5],
    ["accent-text on bg", v["--token-accent-text"], v["--token-bg"], 4.5],
    ["accent-text on surface", v["--token-accent-text"], v["--token-surface"], 4.5],
    ["accent-text on surface-raised", v["--token-accent-text"], v["--token-surface-raised"], 4.5],
    ["accent-text on accent-subtle", v["--token-accent-text"], v["--token-accent-subtle"], 4.5],
    ["accent (focus/icon) on bg", v["--token-accent"], v["--token-bg"], 3.0],
    ["accent (focus/icon) on surface", v["--token-accent"], v["--token-surface"], 3.0],
    ["success on bg", v["--token-success"], v["--token-bg"], 4.5],
    ["success on surface", v["--token-success"], v["--token-surface"], 4.5],
    ["success on surface-raised", v["--token-success"], v["--token-surface-raised"], 4.5],
    ["success on success-subtle", v["--token-success"], v["--token-success-subtle"], 4.5],
    ["danger on bg", v["--token-danger"], v["--token-bg"], 4.5],
    ["danger on surface", v["--token-danger"], v["--token-surface"], 4.5],
    ["danger on surface-raised", v["--token-danger"], v["--token-surface-raised"], 4.5],
    ["danger on danger-subtle", v["--token-danger"], v["--token-danger-subtle"], 4.5],
    ["warning on bg", v["--token-warning"], v["--token-bg"], 4.5],
    ["warning on surface", v["--token-warning"], v["--token-surface"], 4.5],
    ["warning on surface-raised", v["--token-warning"], v["--token-surface-raised"], 4.5],
    ["warning on warning-subtle", v["--token-warning"], v["--token-warning-subtle"], 4.5],
  ];

  for (const [label, fg, bg, minRatio] of pairs) {
    const ratio = contrastRatio(fg, bg, v["--token-bg"]);
    const pass = ratio >= minRatio;
    checks.push({ modeName, label, fg, bg, ratio: Number(ratio.toFixed(2)), minRatio, pass });
  }
}

checkMode("light", lightVars);
checkMode("dark", darkVars);
checkMode("high-contrast-light", hcLightVars);
checkMode("high-contrast-dark", hcDarkVars);

const failures = checks.filter((c) => !c.pass);
for (const c of checks) {
  const status = c.pass ? "PASS" : "FAIL";
  console.log(`[${status}] ${c.modeName.padEnd(20)} ${c.label.padEnd(34)} ${String(c.ratio).padStart(5)}:1 (min ${c.minRatio}:1) | ${c.fg} on ${c.bg}`);
}

console.log(`\nChecked ${checks.length} token pairs. Failures: ${failures.length}.`);
if (failures.length > 0) {
  process.exit(1);
}
