import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "dev-dist", "coverage", "test-results", "playwright-report", "node_modules"] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      globals: { ...globals.browser, ...globals.node },
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": "off",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
      // Código anterior a este config (31/10/2026) tem ocorrências; aviso até serem limpas
      "@typescript-eslint/no-explicit-any": "warn",
      "no-useless-escape": "warn",
      // Padrão dos componentes shadcn/ui
      "@typescript-eslint/no-empty-object-type": "off",
    },
  },
  {
    files: ["*.config.{ts,js}"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
);
