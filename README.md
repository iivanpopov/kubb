# @iivanpopov/kubb

This package provides a Kubb v5 configuration helper (`defineConfig`), an `ofetch` runtime client (`@iivanpopov/kubb/client`), and the `iivanpopov-kubb` agent skill.

## Install

```bash
pnpm add @iivanpopov/kubb
pnpm add -D kubb
```

## Configure Kubb

Create `kubb.config.ts` in the project root:

```ts
import { defineConfig } from "@iivanpopov/kubb"

export default defineConfig({
  input: "https://dummyjson.com/openapi.json",
  include: [{ type: "tag", pattern: "Products" }],
  reactQuery: true,
})
```

### Default Options

| Option        | Default                                                       | Behavior                                                                                                        |
| ------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `output`      | `{ path: "./gen/api", clean: true, format: false }`           | Writes generated files to `./gen/api` and clears old output before each run.                                    |
| `mode`        | `"file"`                                                      | Generates single files (`types.ts`, `client.ts`, `queries.ts`, `schemas.ts`). Accepts `"tag"` or `"directory"`. |
| `ts`          | `asConst` enums                                               | Uses `PascalCase` enum names and `SCREAMING_SNAKE_CASE` keys.                                                   |
| `client`      | `importPath: "@iivanpopov/kubb/client"`, `returnType: "data"` | Emits client functions that call `@iivanpopov/kubb/client` and unwrap response data.                            |
| `reactQuery`  | `false`                                                       | Set `true` or pass options to emit `*QueryOptions` and `*MutationOptions` with `hooks: false`.                  |
| `svelteQuery` | `false`                                                       | Set `true` or pass options to emit `@tanstack/svelte-query` v6 option and key helpers.                          |
| `valibot`     | `false`                                                       | Set `true` or pass options to emit Valibot schemas.                                                             |
| `plugins`     | `[]`                                                          | Appends extra Kubb v5 plugins.                                                                                  |

## Configure the Runtime Client

Import `@iivanpopov/kubb/client` in browser or server code. This entry point imports `ofetch` and excludes Kubb build packages.

```ts
import { configureClient } from "@iivanpopov/kubb/client"

configureClient({
  baseURL: import.meta.env.VITE_API_URL,
  credentials: "include",
})
```

Runtime exports: `client`, `configureClient`, `createClient`, `buildPath`, `unwrapResult`, `withUnwrap`, `resolveThrowOnError`, `isApiError`, `getApiErrorStatus`, and `getApiErrorMessage`.

## Copy the Runtime Client with the Agent Skill

Use the `iivanpopov-kubb` skill if you want to own `client.ts` inside your project instead of importing `@iivanpopov/kubb/client`.

Install the skill:

```bash
npx skills add iivanpopov/kubb
```

The skill fetches `src/client.ts` from GitHub, installs `ofetch` if absent, updates `client.importPath` in `kubb.config.*`, and replaces `@iivanpopov/kubb/client` imports.

## License

ISC
