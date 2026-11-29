#!/usr/bin/env node
/**
 * CI & Pre-commit Gate: Enforces Part C (THE NO-AI RULE).
 * Fails if any package.json, lockfile, or source file references prohibited AI/ML SDKs or API hostnames.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

const BANNED_PACKAGES = [
  "openai",
  "@anthropic-ai/",
  "@google/generative-ai",
  "@google-cloud/aiplatform",
  "@mediapipe/",
  "@tensorflow/",
  "onnxruntime",
  "@xenova/",
  "transformers",
  "langchain",
  "llamaindex",
  "replicate",
  "cohere-ai",
  "@huggingface/",
];

const BANNED_EXACT_PACKAGES = new Set(["ai"]);

const BANNED_HOSTNAMES = [
  "api.openai.com",
  "api.anthropic.com",
  "generativelanguage.googleapis.com",
  "api.cohere.ai",
  "api.replicate.com",
  "api-inference.huggingface.co",
];

const IGNORE_DIRS = new Set(["node_modules", ".next", ".git", "dist", "coverage", "playwright-report", "test-results"]);

const violations = [];

function checkPackageJson(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const pkg = JSON.parse(raw);
  const allDeps = {
    ...(pkg.dependencies ?? {}),
    ...(pkg.devDependencies ?? {}),
    ...(pkg.optionalDependencies ?? {}),
    ...(pkg.peerDependencies ?? {}),
  };
  for (const dep of Object.keys(allDeps)) {
    if (BANNED_EXACT_PACKAGES.has(dep) || BANNED_PACKAGES.some((b) => dep.startsWith(b) || dep.includes(b))) {
      violations.push(`${path.relative(ROOT, filePath)}: prohibited AI/ML dependency "${dep}"`);
    }
  }
}

function checkLockfile(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  for (const pkg of BANNED_PACKAGES) {
    const escaped = pkg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`"(?:node_modules/)?${escaped}[^"]*"`, "g");
    if (re.test(raw)) {
      violations.push(`${path.relative(ROOT, filePath)}: prohibited AI/ML lockfile entry matching "${pkg}"`);
    }
  }
  if (/"node_modules\/ai"/.test(raw)) {
    violations.push(`${path.relative(ROOT, filePath)}: prohibited AI/ML lockfile entry "ai"`);
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
      continue;
    }
    if (entry.name === "package.json") {
      checkPackageJson(full);
    } else if (entry.name === "package-lock.json" || entry.name === "pnpm-lock.yaml") {
      checkLockfile(full);
    } else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)) {
      if (full.endsWith(path.join("scripts", "check-no-ai.mjs"))) continue;
      const content = fs.readFileSync(full, "utf8");
      for (const pkg of BANNED_PACKAGES) {
        const importRe = new RegExp(`(?:from\\s+["']|import\\s*\\(\\s*["']|require\\s*\\(\\s*["'])${pkg.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
        if (importRe.test(content)) {
          violations.push(`${path.relative(ROOT, full)}: prohibited import matching "${pkg}"`);
        }
      }
      if (/(?:from\s+["']ai["']|require\s*\(\s*["']ai["']\s*\))/.test(content)) {
        violations.push(`${path.relative(ROOT, full)}: prohibited import "ai"`);
      }
      for (const host of BANNED_HOSTNAMES) {
        if (content.includes(host)) {
          violations.push(`${path.relative(ROOT, full)}: prohibited AI API hostname "${host}"`);
        }
      }
    }
  }
}

walk(ROOT);

if (violations.length > 0) {
  console.error("NO-AI GATE FAILED:\n" + violations.map((v) => `  - ${v}`).join("\n"));
  process.exit(1);
}

console.log("check-no-ai: PASS (0 AI/ML dependencies, imports, or hostnames)");
