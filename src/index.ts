import type { AdapterOasOptions } from "@kubb/adapter-oas"
import type { UserConfig } from "kubb"
import { pluginSvelteQuery } from "@iivanpopov/kubb-svelte-query"
import { adapterOas } from "@kubb/adapter-oas"
import { pluginClient } from "@kubb/plugin-client"
import { pluginReactQuery } from "@kubb/plugin-react-query"
import { pluginTs } from "@kubb/plugin-ts"
import { pluginValibot } from "@kubb/plugin-valibot"
import { defineConfig as defineKubbConfig } from "kubb"

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

export type OutputLayoutMode = "file" | "tag" | "directory"

export type TsPluginOptions = NonNullable<Parameters<typeof pluginTs>[0]>
type RawClientPluginOptions = NonNullable<Parameters<typeof pluginClient>[0]>
export type ClientPluginOptions = DistributiveOmit<RawClientPluginOptions, "importPath"> & {
  importPath?: string
}
export type ReactQueryPluginOptions = NonNullable<Parameters<typeof pluginReactQuery>[0]>
export type SvelteQueryPluginOptions = NonNullable<Parameters<typeof pluginSvelteQuery>[0]>
export type ValibotPluginOptions = NonNullable<Parameters<typeof pluginValibot>[0]>

export interface DefineConfigOptions extends Omit<UserConfig, "adapter" | "output" | "plugins"> {
  output?: Partial<UserConfig["output"]>
  mode?: OutputLayoutMode
  include?: TsPluginOptions["include"]
  exclude?: TsPluginOptions["exclude"]
  adapter?: AdapterOasOptions
  ts?: TsPluginOptions
  client?: ClientPluginOptions | false
  reactQuery?: boolean | ReactQueryPluginOptions
  svelteQuery?: boolean | SvelteQueryPluginOptions
  valibot?: boolean | ValibotPluginOptions
  plugins?: UserConfig["plugins"]
}

const DEFAULT_ENUM_OPTIONS = {
  type: "asConst" as const,
  constCasing: "pascalCase" as const,
  keyCasing: "screamingSnakeCase" as const,
  typeSuffix: "",
}

const buildLayoutOptions = (mode: OutputLayoutMode, fileName: string, dirName: string) => {
  if (mode === "file") {
    return { output: { path: `./${fileName}`, mode: "file" as const } }
  }
  if (mode === "tag") {
    return { output: { path: `./${dirName}` }, group: { type: "tag" as const } }
  }
  return { output: { path: `./${dirName}` } }
}

const buildFilterOptions = (
  include: TsPluginOptions["include"],
  exclude: TsPluginOptions["exclude"],
) => ({
  ...(include ? { include } : {}),
  ...(exclude ? { exclude } : {}),
})

export const defineConfig = ({
  output,
  mode = "file",
  include,
  exclude,
  adapter,
  ts,
  client,
  reactQuery = false,
  svelteQuery = false,
  valibot = false,
  plugins = [],
  ...rest
}: DefineConfigOptions): UserConfig => {
  const filters = buildFilterOptions(include, exclude)

  const resolvedPlugins: NonNullable<UserConfig["plugins"]> = [
    pluginTs({
      ...buildLayoutOptions(mode, "types.ts", "types"),
      ...filters,
      enum: DEFAULT_ENUM_OPTIONS,
      ...ts,
    } as TsPluginOptions),
  ]

  if (client !== false) {
    resolvedPlugins.push(
      pluginClient({
        ...buildLayoutOptions(mode, "client.ts", "clients"),
        ...filters,
        importPath: "@iivanpopov/kubb/client",
        returnType: "data",
        ...client,
      } as RawClientPluginOptions),
    )
  }

  if (reactQuery) {
    const reactQueryOptions = typeof reactQuery === "object" ? reactQuery : {}
    resolvedPlugins.push(
      pluginReactQuery({
        ...buildLayoutOptions(mode, "queries.ts", "queries"),
        ...filters,
        hooks: false,
        ...reactQueryOptions,
      } as ReactQueryPluginOptions),
    )
  }

  if (svelteQuery) {
    const svelteQueryOptions = typeof svelteQuery === "object" ? svelteQuery : {}
    resolvedPlugins.push(
      pluginSvelteQuery({
        ...buildLayoutOptions(mode, "queries.ts", "queries"),
        ...filters,
        ...svelteQueryOptions,
      } as SvelteQueryPluginOptions),
    )
  }

  if (valibot) {
    const valibotOptions = typeof valibot === "object" ? valibot : {}
    resolvedPlugins.push(
      pluginValibot({
        ...buildLayoutOptions(mode, "schemas.ts", "schemas"),
        ...filters,
        ...valibotOptions,
      } as ValibotPluginOptions),
    )
  }

  if (plugins && plugins.length > 0) {
    resolvedPlugins.push(...plugins)
  }

  return defineKubbConfig({
    ...rest,
    output: {
      path: "./gen/api",
      clean: true,
      format: false,
      ...output,
    },
    adapter: adapterOas(adapter),
    plugins: resolvedPlugins,
  })
}
