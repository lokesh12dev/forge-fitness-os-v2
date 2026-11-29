#!/usr/bin/env node
/**
 * CI Gate: Basic static secret scan across tracked source files and .env.example files.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const IGNORE_DIRS = new Set(["node_modules", ".next", ".git", "dist", "coverage", "playwright-report"]);

const SECRET_PATTERNS = [
  { name: "AWS Access Key", re: /AKIA[0-9A-Z]{16}/ },
  { name: "Private Key Header", re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { name: "GitHub Token", re: /gh[pousr]_[A-Za-z0-9_]{36,}/ },
  { name: "Stripe Live Secret", re: /sk_live_[0-9a-zA-Z]{24,}/ },
  { name: "Razorpay Live Secret", re: /rzp_live_[0-9a-zA-Z]{14,}/ },
];

const violations = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (!/\.(ts|tsx|js|jsx|mjs|cjs|json|env\.example|yml|yaml)$/.test(entry.name)) continue;
    if (full.endsWith(path.join("scripts", "check-secrets.mjs"))) continue;
    const content = fs.readFileSync(full, "utf8");
    for (const pat of SECRET_PATTERNS) {
      if (pat.re.test(content)) {
        violations.push(`${path.relative(ROOT, full)}: matched ${pat.name}`);
      }
    }
  }
}

walk(ROOT);

if (violations.length > 0) {
  console.error("SECRET SCAN FAILED:\n" + violations.map((v) => `  - ${v}`).join("\n"));
  process.exit(1);
}

console.log("check-secrets: PASS");
