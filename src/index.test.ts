import { expect, it } from "vite-plus/test"

import { defineConfig } from "./index"

it("defineConfig sets gen/api defaults, file layout mode, adapterOas, pluginTs, and @iivanpopov/kubb/client", () => {
  const config = defineConfig({
    input: "./openapi.json",
  })

  expect(config.input).toBe("./openapi.json")
  expect(config.output).toMatchObject({
    path: "./gen/api",
    clean: true,
    format: false,
    lint: false,
    barrel: false,
  })
  expect(config.adapter).toBeDefined()

  const pluginNames = config.plugins?.map((plugin) => plugin.name) ?? []
  expect(pluginNames).toContain("plugin-ts")
  expect(pluginNames).toContain("plugin-client")
  expect(pluginNames).not.toContain("plugin-react-query")
  expect(pluginNames).not.toContain("plugin-svelte-query")
  expect(pluginNames).not.toContain("plugin-valibot")
})

it("defineConfig enables reactQuery, svelteQuery, and valibot presets and supports disabling client", () => {
  const config = defineConfig({
    input: "./openapi.json",
    output: { path: "./gen/custom" },
    mode: "tag",
    include: [{ type: "tag", pattern: "Products" }],
    client: false,
    reactQuery: true,
    svelteQuery: true,
    valibot: true,
  })

  expect(config.output).toMatchObject({
    path: "./gen/custom",
    clean: true,
    format: false,
  })

  const pluginNames = config.plugins?.map((plugin) => plugin.name) ?? []
  expect(pluginNames).toContain("plugin-ts")
  expect(pluginNames).not.toContain("plugin-client")
  expect(pluginNames).toContain("plugin-react-query")
  expect(pluginNames).toContain("plugin-svelte-query")
  expect(pluginNames).toContain("plugin-valibot")
})
