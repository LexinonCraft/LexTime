export default {
  locales: [
    "en",
    "de"
  ],
  extract: {
    input: "src/**/*.{js,jsx,mjs,ts,tsx}",
    output: "src/locales/{{language}}/translation.json",
    keySeparator: ".",
    defaultNS: false,
  },
  types: {
    output: "src/types/i18next.d.ts",
    resourcesFile: "src/types/i18next-resources.d.ts"
  }
}