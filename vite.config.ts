import { oxfmt } from "@iivanpopov/oxfmt"
import { oxlint } from "@iivanpopov/oxlint"
import { defineConfig } from "vite-plus"

export default defineConfig({
  pack: {
    entry: ["src/index.ts", "src/client.ts"],
    format: "esm",
    dts: true,
    clean: true,
    platform: "node",
    fixedExtension: false,
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
  fmt: oxfmt(),
  lint: oxlint({
    vitePlus: true,
    vitest: true,
    node: true,
  }),
})
