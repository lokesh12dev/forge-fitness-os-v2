import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    ignores: [".next/**", "node_modules/**", "coverage/**", "playwright-report/**", "test-results/**"],
  },
  // Strict Design System token purity (zero raw colors or px typography)
  {
    files: [
      "src/components/ui/**/*.{ts,tsx}",
      "src/app/design-system/**/*.{ts,tsx}",
      "src/styles/**/*.ts",
    ],
    ignores: ["src/styles/tokens.ts"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "Literal[value=/#[0-9a-fA-F]{3,8}\\b/i]",
          message: "Use design system CSS tokens (var(--color-*)) instead of raw hex color literals.",
        },
        {
          selector: "Literal[value=/rgba?\\(/i]",
          message: "Use design system CSS tokens instead of raw rgb()/rgba() color literals.",
        },
        {
          selector: "Literal[value=/text-\\[\\d+px\\]/i]",
          message: "Use rem-based typography tokens (--font-*-size / text-title, text-heading, text-body, text-caption) instead of px font sizes.",
        },
        {
          selector: "TemplateElement[value.raw=/#[0-9a-fA-F]{3,8}\\b/i]",
          message: "Use design system CSS tokens instead of raw hex literals in template strings.",
        },
      ],
    },
  },
  // Temporary React Compiler rule relaxation ONLY on pre-Phase-2 legacy screens scheduled for rebuild
  {
    files: [
      "src/components/*.tsx",
      "src/components/ai/*.tsx",
      "src/components/nutrition/*.tsx",
      "src/app/app/**/page.tsx",
    ],
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/purity": "off",
      "react-hooks/refs": "off",
      "react-hooks/static-components": "off",
      "react-hooks/preserve-manual-memoization": "off",
      "react-hooks/immutability": "off",
      "react/no-unescaped-entities": "off",
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
];

export default eslintConfig;
