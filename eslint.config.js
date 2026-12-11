import globals from "globals";

export default [
  { ignores: ["dist/**", "test-results/**", "playwright-report/**"] },
  {
    languageOptions: {
      globals: { ...globals.browser, ...globals.node, chrome: "readonly" },
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["error", { args: "none" }],
    },
  },
];
