# @iivanpopov/kubb

This package provides a Kubb v5 configuration helper (`defineConfig`) and an `ofetch` runtime client (`@iivanpopov/kubb/client`).

## Install

```bash
pnpm add @iivanpopov/kubb
pnpm add -D kubb
```

## Usage

### Configure Kubb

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

| Option       | Default                                                       | Behavior                                                                                                        |
| ------------ | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `output`     | `{ path: "./gen/api", clean: true, format: false }`           | Writes generated files to `./gen/api` and clears old output before each run.                                    |
| `mode`       | `"file"`                                                      | Generates single files (`types.ts`, `client.ts`, `queries.ts`, `schemas.ts`). Accepts `"tag"` or `"directory"`. |
| `ts`         | `asConst` enums                                               | Uses `PascalCase` enum names and `SCREAMING_SNAKE_CASE` keys.                                                   |
| `client`     | `importPath: "@iivanpopov/kubb/client"`, `returnType: "data"` | Emits client functions that call `@iivanpopov/kubb/client` and unwrap response data.                            |
| `reactQuery` | `false`                                                       | Set `true` or pass options to emit `*QueryOptions` and `*MutationOptions` with `hooks: false`.                  |
| `valibot`    | `false`                                                       | Set `true` or pass options to emit Valibot schemas.                                                             |
| `plugins`    | `[]`                                                          | Appends extra Kubb v5 plugins, such as `pluginSvelteQuery()` from `@iivanpopov/kubb-svelte-query`.              |

### Configure the Runtime Client

Import `@iivanpopov/kubb/client` in browser or server code. This entry point imports `ofetch` and excludes Kubb build packages.

```ts
import { configureClient } from "@iivanpopov/kubb/client"

configureClient({
  baseURL: import.meta.env.VITE_API_URL,
  credentials: "include",
})
```

Runtime exports: `client`, `configureClient`, `createClient`, `buildPath`, `unwrapResult`, `withUnwrap`, `resolveThrowOnError`, `isApiError`, `getApiErrorStatus`, and `getApiErrorMessage`.

## License

ISC
