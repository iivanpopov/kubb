---
name: iivanpopov-kubb
description: Inject the `@iivanpopov/kubb` ofetch runtime client (`client.ts`) directly into a project instead of importing `@iivanpopov/kubb/client`. Use when adding or updating a local Kubb API client file, migrating away from the packaged runtime client, or wiring `kubb.config.ts` `client.importPath` to project code.
---

# Kubb Client Inject

Copy the authoritative `ofetch` runtime client into the target project so the project owns the file directly (edit types, auth, and error handling locally with no package release cycle).

## Source

- **Client source (single source of truth):** `https://raw.githubusercontent.com/iivanpopov/kubb/main/src/client.ts`
- **Required runtime dependency:** `ofetch`

## Steps

### 1. Inspect the target project

Read `package.json`, `tsconfig.json`, `kubb.config.*`, and existing API setup to determine:

- **Destination path:** match the project's API layout (e.g., `src/common/api/client.ts`, `src/lib/api/client.ts`, or `src/api/client.ts` beside `generated/`).
- **`client.importPath` specifier:** use the project's existing path alias (e.g., `#api/client`, `#common/api/client`, `@/lib/api/client`) or a relative path from generated client output to the injected `client.ts`.
- **Auth and `baseURL` init location:** find where the client is configured (e.g., `src/hooks.client.ts` or app entrypoint) and whether auth uses `credentials: "include"` or a dynamic `Authorization` header.
- **Formatting and lint rules:** note tooling covering the destination path so the injected file conforms on the first write.
- **Existing local client:** preserve local customizations when updating an existing file.

**Done when:** destination path, `client.importPath`, init location, `ofetch` install state, and any existing local edits are known.

### 2. Fetch and place `client.ts`

1. Fetch `https://raw.githubusercontent.com/iivanpopov/kubb/main/src/client.ts` (for example with `curl -fsSL`).
2. Write it to the destination path. When updating an existing file, diff first and merge upstream changes over local edits.
3. Keep `ParameterStyle`, `ParameterStyles`, and `styles` intact: `@kubb/plugin-client` emits `styles` whenever OpenAPI declares `style`, `explode`, `allowReserved`, or `contentType` (for example, Huma sets `explode: false` on query params by default, even for scalars).
4. Ensure `ofetch` is in `dependencies` in the target package's `package.json`; install it with the project's package manager if missing.

**Done when:** `client.ts` is placed with `styles` types and local edits preserved, and `ofetch` is installed in target `dependencies`.

### 3. Wire config and runtime imports

1. In `kubb.config.*`, set `client.importPath` to the specifier from step 1:
   ```ts
   client: {
     importPath: "<alias-or-relative-path-to-client>",
   }
   ```
   When using `@iivanpopov/kubb`'s `defineConfig`, keep `returnType: "data"` (default) and existing `valibot`, `plugins`, and `output` options.
2. Replace handwritten `@iivanpopov/kubb/client` imports (`configureClient`, `isApiError`, `getApiErrorMessage`, `getApiErrorStatus`) with the same specifier.
3. Configure the client at startup with `configureClient`:
   - Cookie auth: pass `baseURL` and `credentials: "include"`.
   - Dynamic Bearer tokens: pass `onRequest({ options })`, clone `new Headers(options.headers)`, set `Authorization: Bearer <token>`, and assign `options.headers = headers`.
   - Error payloads when `throwOnError: false`: `res.error` is a `FetchError`, and the parsed JSON body lives at `res.error.data` (guard with `isApiError(res.error)`).

**Done when:** `kubb.config.*` sets `client.importPath` to the injected file, every handwritten `@iivanpopov/kubb/client` import is replaced, and `configureClient` matches the project's auth scheme.

### 4. Regenerate and verify

1. Run the project's generate script when the OpenAPI input is reachable, and verify generated files import from the new specifier with zero `@iivanpopov/kubb/client` references remaining. If the OpenAPI endpoint is unreachable, record regeneration as pending.
2. Run the project's format/lint check, typecheck, and build scripts. Fix any mismatch introduced by the injected file to match project rules.
3. Report destination path, `client.importPath`, whether `ofetch` was installed, regeneration status, and check results.

**Done when:** zero stale `@iivanpopov/kubb/client` imports remain, checks pass (or any blocked step is explicitly reported with reason), and changed files are listed.
