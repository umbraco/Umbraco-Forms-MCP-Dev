# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with this repository.

## Overview

`@umbraco-forms/mcp` - an MCP server for Umbraco Forms, built on `@umbraco-cms/mcp-server-sdk`
and published to npm. User-facing docs are in `README.md`; repo setup is in `CONTRIBUTING.md`.

## Umbraco 17 line (`v17/main`, `v17/dev`)

This branch line targets **Umbraco 17 + Umbraco Forms 17.x**; `main`/`dev` target Umbraco 18.
Mirrors the Umbraco CMS MCP's and Automate MCP's `v17/*` branches:

- `v17/main` is the release branch (release-tag.yml tags it, never as "latest"; the Azure pipeline
  publishes it under the `lts-17*` npm dist-tags); `v17/dev` is the integration branch. Feature
  branches come off `v17/dev` and never merge into `main`/`dev`.
- Package version is `17.x`; the chained CMS MCP is `@umbraco-cms/mcp-dev@17`.
- The SDK packages (`@umbraco-cms/mcp-server-sdk`, `@umbraco-cms/mcp-hosted`) are **not** versioned
  per Umbraco major - stay on the same version as `main` (`1.3.x`), which must also be the one the
  chained `@umbraco-cms/mcp-dev@17` depends on (see Hosted Worker). The major this server targets
  is `UMBRACO_TARGET_MAJOR` (`"17"` here), stamped by `npm run generate`.
- Umbraco 17 serves OpenAPI through Swashbuckle: the Forms spec is
  `/umbraco/swagger/forms-management/swagger.json` (OpenAPI 3.0) and Swagger UI's OAuth redirect is
  `/umbraco/swagger/oauth2-redirect.html`. Umbraco 18 uses `/umbraco/openapi/forms-management.json`
  (3.1) and `/umbraco/openapi/oauth2-redirect.html`.
- `orval.config.ts` reads the spec from `UMBRACO_BASE_URL`, the same instance the target-major
  transformer queries, so `npm run generate` can't mix one install's spec with another's version.
- The demo site is Umbraco.Cms 17.8.3, Umbraco.Forms 17.8.0, Clean 7.0.8, with its own database
  (`FormsMcpDbV17`) - Umbraco can't migrate down, so never point it at a database a v18 site has
  used. To run it beside a v18 site, start it on other ports (e.g. 44391/9220).
- Swashbuckle's spec differs from Umbraco 18's in ways the generated code shows: enum references
  lose their nullability (`AnalyticsQueryGet.sort` is `Column?` on the server but `Column` in the
  type), `format: date-span` carries no pattern (hence `prevalue-source/shared/cache-prevalues-for.ts`),
  and the obsolete, ignored `localTimeOffset` record query parameter still appears (the record tools
  omit it; Forms 18 removed it).

### Supporting every Forms 17.x release

The client is generated from the newest Forms 17.x, but the tools support **every** 17.x release.
Forms added endpoints and response properties partway through each major, at a different minor on
each (17.5 has the member endpoints 18.1 has), so every gate looks up the connected major's own
minimum. Two mechanisms, both identical on the v18 line:

**Endpoints** - `FORMS_FEATURE_MIN_VERSIONS` in `tools/shared/forms-version.ts`. Wrap the tool in
`withFormsFeature(feature, tool, alternative?)` inside `withStandardDecorators`; on a 404/405 it
reads the installed version from the package manifest and, if it predates the endpoint, replaces
the bare 404 with a message naming the version needed. Successful calls cost nothing extra.

| Feature | Endpoints | 17.x | 18.x |
|---------|-----------|------|------|
| `treeAncestors` | `GET /tree/{form,data-source,prevalue-source}/ancestors` | 17.1.0 | 18.0.0 |
| `formSearch` | `GET /form/search` (`create-form-from-data-source` falls back to `GET /form`) | 17.2.0 | 18.0.0 |
| `formReferences` | `GET /form/are-referenced`, `/form/{id}/referenced-by`, `/referenced-descendants` | 17.2.0 | 18.0.0 |
| `formCollection` | `GET /form/collection` | 17.3.0 | 18.0.0 |
| `analytics` | `POST /analytics/*` | 17.3.0 | 18.0.0 |
| `prevalueSourceTextFile` | `GET /prevalue-source/{id}/text-file/{fileName}` | 17.4.0 | 18.0.0 |
| `memberForms` | `GET /member/linkable-properties`, `/member/{memberKey}/form-summaries` | 17.5.0 | 18.1.0 |
| `recycleBin` | `PUT /{form,folder}/{id}/restore`, `DELETE .../permanent`, `GET .../original-parent`, `GET /tree/recycle-bin/*`, `DELETE /recycle-bin/empty` | 17.6.0 | 18.2.0 |
| `formVersions` | `GET /form/{id}/version`, `GET /form/version/{versionId}`, `POST .../rollback`, `PUT .../prevent-cleanup` | 17.6.0 | 18.2.0 |
| `formAuditLog` | `GET /form/{id}/audit-log` | 17.6.0 | 18.2.0 |
| `recordWrite` | `POST /form/{formId}/record`, `DELETE /form/{formId}/record/{recordId}` | 17.6.0 | 18.2.0 |

**Response properties** - `MID_LINE_PROPERTIES` in `api/relax-mid-line-fields.ts`, an orval input
transformer that drops them from `required`, so output schemas accept responses from releases that
don't send them yet (tree items' `icon` before 17.1, `BasicForm.entries` before 17.3, the config's
`defaultDaysToRetain*RecordsFor` and the folder item's `isTrashed` before 17.7, ...). The
file lists the first release for each.

Never gate on a single version ("18.1 or later") - that refuses the feature on 17.x releases that
have it. When a regenerated spec gains an endpoint or a required response property, find the first
release that has it (the Management API controllers and models of each `release-17.*` /
`release-18.*` tag in the Umbraco Forms repo), and add it to the matching table. Check tools
through a real MCP client against the oldest 17.x too, not only their handler tests: handler tests
skip the server's output-schema validation.

Forms 17.0.0 can't be installed on a fresh SQL Server database (its `V17_0_0` prevalue migration
fails on `ntext`; fixed in 17.0.1), so 17.0.1 is the oldest release to test against.

## Gitflow

- `dev` - integration branch, all feature branches merge here
- `main` - release branch, only merged from `dev`
- Feature branches: `feature/<name>`, `fix/<name>`, `chore/<name>`, `docs/<name>`
- `v17/dev` / `v17/main` - a second, parallel branch pair with the same relationship as
  `dev`/`main`, tracking the Umbraco 17 line instead of the current (Umbraco 18) line that
  `dev`/`main` track. Feature branches: `v17/feature/<name>` (and `v17/fix/`, `v17/chore/`, …).
  Releases on this line are cut from `v17/dev` into `v17/main`, never from `dev`.

## Release process

Version files for this package: **`package.json`** (the `version` field) and
**`package-lock.json`** (its root `version` field, plus `packages[""].version` - both must match
`package.json`'s version). Bump them together, without touching dependencies:

```bash
npm version <version> --no-git-tag-version
```

Other occurrences of the previous version aren't the package version and stay as they are: the
demo site's `Umbraco.Cms`/`Umbraco.Forms` versions, the `@umbraco-cms/mcp-dev` devDependency, and
the Forms release tables in `api/relax-mid-line-fields.ts`.

## Commands

```bash
npm run build          # Build with tsup
npm run compile        # Type-check only
npm run lint           # ESLint (flat config in eslint.config.js); CI fails on any lint error
npm run lint:fix       # Apply ESLint auto-fixes
npm run generate       # Generate API client from OpenAPI spec (Orval) - reads UMBRACO_BASE_URL
npm run inspect        # Run MCP inspector
npm run test           # Unit tests only
npm run test:evals     # LLM eval tests (requires Claude Code subscription or ANTHROPIC_API_KEY)
npm run test:all       # Both unit and eval tests
```

**Single test:** `npm test -- src/path/__tests__/file.test.ts` (the path is a regex matched against the full file path; `npm run test:one -- <path>` also works and adds `--forceExit`).

**Always use npm scripts** (`npm run compile`, `npm run lint`, `npm test`, `npm run build`) — never run `node`, `npx tsc`, or `jest` directly.

**After changing any code, run `npm run compile` and `npm run lint` and fix all errors before committing or reporting the task done.** Both run in CI (Build & Lint job) and block the PR.

CI (`.github/workflows/test.yml`) runs the Jest suite in **Integration i/n** legs, each on its own runner with its own SQL Server and Umbraco, using `--shard`. `scripts/ci/jest-shard-sequencer.mjs` splits the files by the durations in `scripts/ci/jest-shard-timings.json` (refresh with `node scripts/ci/update-jest-shard-timings.mjs <run-id>`). The required `Test Suite` check is a gate job that fails unless every other job passed. Locally `npm test` is unchanged.

## Source Structure

```
src/
├── umbraco-api/
│   ├── api/
│   │   ├── client.ts          # API client configuration
│   │   └── generated/         # Orval-generated client and Zod schemas
│   ├── tools/
│   │   └── {collection-name}/
│   │       ├── index.ts       # ToolCollectionExport
│   │       ├── get/           # GET tools
│   │       ├── post/          # POST tools
│   │       ├── put/           # PUT tools
│   │       ├── delete/        # DELETE tools
│   │       └── __tests__/     # Integration tests
│   └── mcp-client.ts          # MCP chaining client instance
├── config/
│   ├── index.ts               # Exports all config
│   ├── server-config.ts       # Custom config field definitions
│   ├── slice-registry.ts      # Valid slice names
│   ├── mode-registry.ts       # Mode-to-collection mappings
│   ├── mcp-servers.ts         # Chained MCP server configs
│   └── umbraco-target.generated.ts  # UMBRACO_TARGET_MAJOR — generated by `npm run generate`, do not edit
├── mocks/
│   ├── server.ts              # MSW server setup
│   ├── handlers.ts            # API mock handlers
│   ├── store.ts               # In-memory mock data
│   └── jest-setup.ts          # Test setup file
├── testing/                   # Test helpers specific to this project
└── index.ts                   # Server entry point
tests/
└── evals/
    ├── jest.config.ts         # Separate Jest config for evals
    ├── helpers/
    │   └── e2e-setup.ts       # configureEvals setup (loaded via setupFilesAfterEnv)
    └── *.test.ts              # LLM eval test files
```

## Configuration

**Environment Variables / CLI Flags:**

| Variable | CLI Flag | Purpose |
|----------|----------|---------|
| `UMBRACO_CLIENT_ID` | `--umbraco-client-id` | OAuth client ID |
| `UMBRACO_CLIENT_SECRET` | `--umbraco-client-secret` | OAuth client secret |
| `UMBRACO_BASE_URL` | `--umbraco-base-url` | Umbraco instance URL |
| `UMBRACO_TOOL_MODES` | `--umbraco-tool-modes` | Comma-separated modes |
| `UMBRACO_INCLUDE_SLICES` | `--umbraco-include-slices` | Include only these slices |
| `UMBRACO_EXCLUDE_SLICES` | `--umbraco-exclude-slices` | Exclude these slices |
| `UMBRACO_READONLY` | `--umbraco-readonly` | Block write operations |
| `DISABLE_MCP_CHAINING` | `--disable-mcp-chaining` | Disable MCP server chaining |
| `UMBRACO_EXPECTED_MAJOR` | `--umbraco-expected-major` | Overrides the generated target major (`UMBRACO_TARGET_MAJOR` in `config/umbraco-target.generated.ts`) for the version-mismatch check/block — set only when deliberately targeting a different Umbraco major |

Custom fields defined in `config/server-config.ts`.

## Registries

**slice-registry.ts** - Valid slice names for tool categorization:
- Base slices: `create`, `read`, `update`, `delete`, `list`
- Extended: `tree`, `search`, `publish`, `move`, `copy`, etc.
- Tools with empty slices array are categorized as `other`

**mode-registry.ts** - Named groups mapping to collections:
- Example: `example` mode includes `example` collection
- Users set `UMBRACO_TOOL_MODES=example,content` to enable groups

## Tool Conventions

- One file per tool in operation-type subfolder (`get/`, `post/`, etc.)
- Export default with `withStandardDecorators(tool)` — or `withBodyDecorators(tool)` for tools
  that take a JSON request body (see below)
- Use Zod schemas from Orval-generated `*.zod.ts` files
- Set `slices` array for filtering categorization
- Set `annotations` for MCP hints (`readOnlyHint`, `destructiveHint`, `idempotentHint`)
- Don't declare an `outputSchema` whose JSON Schema runs to tens of KB. It is sent in every
  `tools/list`, on every session, and the response content already shows the shape. The three
  form tools returning a full `FormDesign` used to spend ~60KB — about a fifth of the whole
  tool surface — on a schema nobody read.

### Shared helpers (`tools/shared/` and `tools/form/shared/`)

`tools/shared/` holds only what is genuinely cross-collection:

| Module | Purpose |
|--------|---------|
| `body-text.ts` | `withBodyDecorators` — the standard decorator stack with a body-appropriate sanitiser |
| `forms-version.ts` | `withFormsFeature` and `FORMS_FEATURE_MIN_VERSIONS` — clear errors for endpoints the connected Forms release predates |

Everything else that used to live there is form-only and lives in `tools/form/shared/` instead,
next to the collection that's the only consumer:

| Module | Purpose |
|--------|---------|
| `build-form-design.ts` | Compact spec → full `FormDesign`; `withFormDesignDefaults` backfills a partial design |
| `form-pages-schema.ts` | Relaxed `pages` schema + `normalizePages` backfill |
| `form-field-types.ts` | Built-in Forms field-type GUIDs and friendly aliases |
| `form-design-keys.ts` | The `FormDesign` keys that are server-derivable |
| `optional-shape.ts` | `makeOptional` — relax selected keys of a generated shape |

### Body tools vs. the default sanitiser

`withStandardDecorators` applies the SDK's `withInputSanitization`, which rejects `?`, `&` and
`%XX` in *every* string. That is correct for identifiers interpolated into a URL and wrong for a
form design, where those characters are ordinary content — it made a field labelled
`What is your name?` impossible to create, and rejected any validation regex containing `?`.

Tools whose input is a JSON body use `withBodyDecorators` from `shared/body-text.ts` instead.
Same stack, same ordering; the sanitiser permits `?`, `&` and `%XX` while still rejecting
control characters and path traversal. Reach for it whenever a tool accepts free text that a
human will read, and keep `withStandardDecorators` for tools whose inputs are IDs and paths.

### Authoring forms

Three tools, in order of preference:

1. **`create-simple-form`** — a name plus a flat list of `{label, type}` fields. Generates every
   GUID, page, fieldset and default. Use for ordinary forms.
2. **`add-form-fields`** / **`delete-form-field`** — add or remove fields on an existing form
   without restating the design. Use for edits.
3. **`create-form`** / **`update-form`** — the full design, for conditions, workflows, multiple
   pages or custom field types. Only `name` and `pages` are required (`id` too, on update);
   everything else is backfilled by `withFormDesignDefaults` and `normalizePages`.

`get-form-scaffold` is no longer a prerequisite for creating a form — the write tools generate
what they need. It remains useful for inspecting Umbraco's defaults.

When adding a field type to `create-simple-form`, extend `FIELD_TYPE_ALIASES` in
`form/shared/form-field-types.ts`; the tool's Zod enum and description derive from it automatically.

## Testing

**Testing with Claude Code (`.mcp.json`):**
- The project ships with `.mcp.json` which registers this MCP server in Claude Code automatically
- After `init` + `discover` + `npm run build`, open the project directory in Claude Code — the server is immediately callable
- `.mcp.json` uses `node --env-file=.env ./dist/index.js` so credentials stay in `.env` (gitignored)
- No manual `claude mcp add` required

**Integration tests (`__tests__/`):**
- Run against the real Umbraco instance — no mocking
- Require a running Umbraco instance with an API user configured (see below)
- Call `setupTestEnvironment()` in describe block
- Use builder pattern for test data (e.g., `ExampleBuilder`)
- Test tool handlers directly

**Eval tests (`tests/evals/`):**
- LLM-based acceptance tests using Claude Agent SDK
- Require Claude Code subscription or `ANTHROPIC_API_KEY`
- Use `runScenarioTest` with prompt, tools, requiredTools, successPattern
- Separate Jest config at `tests/evals/jest.config.ts`
- Setup loaded automatically via `setupFilesAfterEnv` (no per-file import needed)
- Run with `--runInBand` to avoid parallel API calls

## API User Setup

Integration tests require an API user in Umbraco with Client ID `umbraco-back-office-mcp` / Secret `1234567890` (matching `.env`).

**Preferred: `npm run create-api-user`** (`scripts/create-api-user.mjs`) — creates the user via the Management API directly (admin login → PKCE token exchange → create API user → set client credentials), no backoffice UI needed:

```bash
node scripts/create-api-user.mjs http://localhost:9219 admin@admin.com 1234567890
```

The script's Swagger OAuth `redirect_uri` must match the `umbraco-swagger` OpenIddict client's registered redirect URI for the installed CMS version: `/umbraco/swagger/oauth2-redirect.html` on Umbraco 17 (this line), `/umbraco/openapi/oauth2-redirect.html` on Umbraco 18.

**Manual alternative:** create the user via the Umbraco backoffice UI:

1. Go to **Settings > Users** in the Umbraco backoffice
2. Create an API user with:
   - **Client ID:** `umbraco-back-office-mcp`
   - **Client Secret:** `1234567890`
3. Grant the user appropriate permissions for the APIs being tested
4. Add these to your `.env` file:
   ```
   UMBRACO_CLIENT_ID=umbraco-back-office-mcp
   UMBRACO_CLIENT_SECRET=1234567890
   ```

## Tool Types Codegen

`npm run build` runs `umbraco-mcp-generate-types` as a `postbuild` step. This walks the compiled `dist/collections.js`, runs every tool's input/output Zod schema through codegen, and writes a typed registry to `dist/tool-types.d.ts`. The `./tool-types` subpath in `package.json#exports` makes this importable by anyone who depends on this package and wants to chain to it with type safety:

```ts
import type { McpDevTools } from "@umbraco-forms/mcp/tool-types";
```

If your MCP is private/internal and no other MCP will chain to it, you can remove the `postbuild` script and the `./tool-types` export — neither is required for the server to run.

See the [SDK docs](../packages/mcp-server-sdk/README.md) and the published [Tool Types Codegen guide](https://docs.umbraco.com/) for full usage.

## API Client

Uses Orval to generate typed client from OpenAPI spec:
1. Configure `orval.config.ts` with the Swagger URL
2. Run `npm run generate`
3. Client and Zod schemas generated to `src/umbraco-api/api/generated/`

Always pass `CAPTURE_RAW_HTTP_RESPONSE` to API methods when using toolkit helpers.

## Umbraco Target Major (version check)

`npm run generate` also writes `src/config/umbraco-target.generated.ts`:

```ts
export const UMBRACO_TARGET_MAJOR = "17";
```

It is stamped out by `createUmbracoTargetMajorTransformer`, wired as an orval **input
transformer** in `orval.config.ts` (orval's `afterAllFilesWrite` hook only receives file paths
and never sees the spec, so a transformer is the only extension point that can read it — and
orval awaits transformers, so it can also make an HTTP call).

**The value does not come from the spec.** Every Umbraco Management API spec hard-codes
`info.version` to the literal string `"Latest"` — `ConfigureUmbracoManagementApiSwaggerGenOptions`
in Umbraco CMS, on 15.x through 18.x — as does the shared `ConfigureUmbracoSwaggerGenOptions`
that add-ons (Forms, Commerce, Deploy, …) inherit. There is no version anywhere else in the
document, and none in the response headers.

**One source: the connected instance.** An authenticated `GET
/umbraco/management/api/v1/server/information`, using `UMBRACO_BASE_URL` /
`UMBRACO_CLIENT_ID` / `UMBRACO_CLIENT_SECRET` — `orval.config.ts` imports `src/load-env.ts` so
they are read from `.env`.

If it can't answer, `npm run generate` **fails**. There is no spec fallback, no `major` option
and no env override: the spec's `info.version` is `"Latest"` on every Umbraco, and a
hand-written value is one nobody revisits, which is how Umbraco-MCP-Base#220 shipped.

`src/index.ts` passes `serverConfig.custom.expectedUmbracoMajor ?? UMBRACO_TARGET_MAJOR` to the
SDK's `checkUmbracoVersion`, where `expectedUmbracoMajor` is a **required** field — so the check
can't be silently left off.

Rules:
- **Never edit the generated file by hand** — regenerate instead.
- The committed value is a **placeholder**, not a real reading — its own doc comment says so. A
  fresh scaffold compiles, but the first `npm run generate` against your instance is what makes
  the version check meaningful.
- **There is no "keep the last value" fallback.** A target major that can't be resolved fails the
  build. The version check *blocks* tool execution on a mismatch, so a stale constant is
  indistinguishable from the placeholder that shipped Umbraco-MCP-Base#220 — failing loudly is
  the cheaper outcome.
- **`npm run generate` needs credentials.** `init`/`discover` sets them up; without them
  generation fails rather than guessing. You need the instance to fetch the spec anyway.
- Each lookup failure warns with its own reason before the throw, so a broken `.env` is
  diagnosable from the generate output.
- Set `UMBRACO_EXPECTED_MAJOR` only to deliberately point at a different Umbraco major at
  runtime.

## Hosted Worker (`src/worker.ts`)

The Cloudflare Worker entry point for hosted deployment. Key configuration:

- `McpAgent.serve("/mcp", { binding: "MCP_AGENT" })` — use `.serve()` for Streamable HTTP (NOT `.mount()` which is SSE)
- `new_sqlite_classes` in `wrangler.toml` migrations (agents library requires SQLite-backed DOs)
- `.dev.vars` — local secrets including `UMBRACO_SERVER_URL` for self-signed cert workaround
- Umbraco needs the Worker registered as an authorization_code OpenIdDict client via a C# Composer (backoffice UI only supports client_credentials)
- Local OAuth client ID: `umbraco-back-office-hosted-mcp` (via `demo-site/McpOAuthComposer.cs`) — must match `UMBRACO_OAUTH_CLIENT_ID` in `.dev.vars`
- Umbraco Cloud OAuth client ID: `umbraco-forms-mcp-hosted` (`siteRouting` in `worker.ts`; the
  `Umbraco.Mcp.HostedAuth` package's single-MCP `umbraco-{product}-mcp-hosted` convention). Every
  Cloud project the Worker serves must register it.

### CMS chaining

stdio chains the CMS MCP as an `npx @umbraco-cms/mcp-dev@17` subprocess (`config/mcp-servers.ts`); a
Worker can't spawn one, so `worker.ts` chains `@umbraco-cms/mcp-dev` **in-process** with
`registerChainedTools` from `@umbraco-cms/mcp-hosted`. Same `cms--` prefix, and admin
readonly/mode/slice settings apply to them too.

The consent screen matches the CMS editor MCP: `worker.ts` leaves `enableConsentToolSelection`
unset, so `ENABLE_CONSENT_TOOL_SELECTION` decides and it's **off** by default. No tool checkboxes,
and every Forms and CMS tool is registered. Don't hardcode the option either way, or the env var
can't turn it on. With it on, the CMS modes get their own section and are **opt-in**
(`@umbraco-cms/mcp-hosted` behaviour): only the CMS modes ticked (`cms:<mode>`) are registered,
and ticking only CMS modes leaves out the Forms tools.

`DISABLE_MCP_CHAINING=true` works on the Worker as on stdio: `init()` skips loading `mcp-dev` and
`registerChainedTools` (`isCmsChainingDisabled` in `worker.ts`), so only Forms tools are
registered. With tool selection on, the consent screen still lists the CMS modes, because the
library builds that section from `chainedServers` once at startup; ticking them adds nothing.

The hosted E2E test (`tests/hosted-e2e/`) covers both screens and the chaining switch, and needs
the demo site plus
`@modelcontextprotocol/inspector` pinned at `1.0.1`, as in the CMS repos: newer 1.0.x releases
drop the Inspector's proxy settings on the OAuth callback and never reconnect.

- `@umbraco-cms/mcp-dev` is a **devDependency**: only the Worker bundle uses it, and wrangler builds
  that from a checkout. Keep its major on this line's Umbraco major (`^17` here, `^18` on `dev`).
- It must share **one copy** of `@umbraco-cms/mcp-server-sdk` and `@umbraco-cms/mcp-hosted` with
  this package. The hosted library puts the signed-in user's token on its SDK client; a second,
  nested SDK copy under `mcp-dev` would send every CMS call without it. After bumping either,
  `npm ls @umbraco-cms/mcp-server-sdk` must show `deduped` under `mcp-dev`.
- Its collections are imported **on first use**, not at module scope (`umbraco-api/cms-collections-loader.ts`):
  importing them builds every CMS tool's schemas, and Cloudflare caps Worker startup at 1 s of CPU.
  `src/__tests__/startup-imports.test.ts` fails on a static import of `mcp-dev` in `worker.ts`.
- Don't call mcp-dev's `setUmbracoVersion` — it's a module-level global, and one Worker serves many
  sites; the hosted library passes the connected version per request instead. File-path uploads stay
  off (mcp-dev's default), since a Worker has no filesystem.
- `expectedUmbracoMajor: UMBRACO_TARGET_MAJOR` in the `options` object wires the version-mismatch check into every request (`env.UMBRACO_EXPECTED_MAJOR` overrides it, mirroring stdio's `UMBRACO_EXPECTED_MAJOR`). Checked fresh per request via a request-scoped `VersionCheckService` and folded into that request's `instructions` — deliberately **not** wired through `configureVersionCheckHook()`, since that hook is a module-level singleton shared by every request in the Worker isolate and would leak one user's/site's mismatch state into another's tool calls (see `createPerRequestServer` in `@umbraco-cms/mcp-hosted`)

Run locally: `npx wrangler dev --port 8787`
Test with MCP Inspector in Direct mode: `http://localhost:8787/`
