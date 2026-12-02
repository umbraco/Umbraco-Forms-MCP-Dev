# @umbraco-forms/mcp

An [MCP](https://modelcontextprotocol.io) server for **Umbraco Forms**. Point it at an Umbraco
instance and your AI assistant can build forms, manage data sources and prevalue sources, read
submissions, query analytics, and submit entries — 118 tools across 25 collections.

Built on [`@umbraco-cms/mcp-server-sdk`](https://www.npmjs.com/package/@umbraco-cms/mcp-server-sdk).

> **Renamed:** this package was previously published as `@umbraco-forms/mcp-dev`. If your MCP
> client config still names it, change it to `@umbraco-forms/mcp@beta` (Umbraco 19),
> `@umbraco-forms/mcp` (Umbraco 18) or `@umbraco-forms/mcp@lts-17` (Umbraco 17). The command
> (`forms-mcp-server`) is unchanged.

## Requirements

- **Node.js 22.23.4+, 24.22.1+ or 26.12.1+**. Earlier releases are affected by [CVE-2026-111497](https://nodejs.org/en/blog/vulnerability/october-2026-security-releases) (Brotli decoder out-of-bounds write), which Node's built-in `fetch` reaches when it decompresses a Brotli response from Umbraco. Upgrading Node.js is the only fix.
- An **Umbraco instance with Umbraco Forms installed**, reachable over HTTP(S)
- An **API user** on that instance (see below)

This version targets **Umbraco 19** with Umbraco Forms 19.x. Connecting to a different major
version warns and blocks the first tool call; set `UMBRACO_EXPECTED_MAJOR` to override if you know
what you're doing.

### Which version for which Umbraco

| Umbraco | Umbraco Forms | Package |
|---------|---------------|---------|
| **19** | **19.x** | **`@umbraco-forms/mcp@beta`** (19.0.0-beta.x, prerelease) |
| 18 | 18.x | `@umbraco-forms/mcp` |
| 17 | 17.x | `@umbraco-forms/mcp@lts-17` |

Install the version that matches your site's Umbraco major — the API client and the version check
differ between them.

Umbraco 19 isn't released as stable yet, so the Umbraco 19 line is published as `19.0.0-beta.x`
under the `beta` dist-tag; `latest` stays on the Umbraco 18 line until 19 is stable. Install
`@beta` for Umbraco 19. The Umbraco 17 line is published under the `lts-17` dist-tag, so it never
takes over `latest`.

Every Umbraco Forms 19.x release works (checked against 19.0.0-rc1, which has every endpoint
below). On the 17 and 18 lines some arrived partway through, at a different minor on each major; on
an older release the tools that need them fail with a message naming the version they need, and
the rest are unaffected:

| Tools | Forms 19.x | Forms 18.x | Forms 17.x |
|-------|------------|------------|------------|
| The nine `recycle-bin` tools, `list-form-versions`, `get-form-version`, `rollback-form-version`, `set-form-version-prevent-cleanup`, `get-form-audit-log`, `create-record`, `delete-record` | 19.0+ | 18.2+ | 17.6+ |
| `get-member-linkable-properties`, `get-member-form-summaries` | 19.0+ | 18.1+ | 17.5+ |
| `get-prevalue-source-text-file` | 19.0+ | 18.0+ | 17.4+ |
| `list-forms` (use `list-all-forms` before 17.3), the six `query-analytics-*` tools | 19.0+ | 18.0+ | 17.3+ |
| `search-forms`, `get-forms-are-referenced`, `get-form-referenced-by`, `get-form-referenced-descendants` | 19.0+ | 18.0+ | 17.2+ |
| `get-form-tree-ancestors`, `get-data-source-ancestors`, `get-prevalue-source-ancestors` | 19.0+ | 18.0+ | 17.1+ |

On Forms 19, `delete-form` and `delete-folder` move items to the Forms recycle bin instead of
deleting them; the `recycle-bin` tools restore them or delete them for good.

Forms 19's analytics reject a date range longer than 1095 days, so the `query-analytics-*` tools
default to the 1095 days up to the end date (or now) when no start date is given.

## 1. Create an API user in Umbraco

In the Umbraco backoffice:

1. Go to **Settings → Users**
2. Create a new **API user**
3. Note its **Client ID** and **Client Secret**
4. Grant it permissions for the Forms sections you want the assistant to reach

The server authenticates with those credentials via OAuth client credentials.

## 2. Add it to your MCP client

### Claude Code / Claude Desktop

Add to your `.mcp.json` (or `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "umbraco-forms": {
      "command": "npx",
      "args": ["-y", "@umbraco-forms/mcp@beta"],
      "env": {
        "UMBRACO_BASE_URL": "https://your-site.example.com",
        "UMBRACO_CLIENT_ID": "your-client-id",
        "UMBRACO_CLIENT_SECRET": "your-client-secret"
      }
    }
  }
}
```

Restart your client and the tools appear.

### Any other MCP client

The server speaks MCP over stdio. Run it however your client spawns servers:

```bash
UMBRACO_BASE_URL=https://your-site.example.com \
UMBRACO_CLIENT_ID=your-client-id \
UMBRACO_CLIENT_SECRET=your-client-secret \
npx -y @umbraco-forms/mcp@beta
```

### Local Umbraco with a self-signed certificate

Add `"NODE_TLS_REJECT_UNAUTHORIZED": "0"` to `env`. Only do this against local development
instances — it disables certificate verification process-wide.

## 3. Check it works

Without wiring up a client:

```bash
# List every tool this server exposes
npx -y @umbraco-forms/mcp@beta --list-tools

# Show resolved configuration and where each value came from
npx -y @umbraco-forms/mcp@beta --debug-config

# Call a tool directly
UMBRACO_BASE_URL=... UMBRACO_CLIENT_ID=... UMBRACO_CLIENT_SECRET=... \
  npx -y @umbraco-forms/mcp@beta --call list-forms --call-args '{}'
```

`--describe-tool <name>` prints a single tool's full input schema.

## Configuration

Every option is an environment variable, and most also have a CLI flag (`--help` lists them).

CLI flags win over environment variables, and environment variables (including your MCP
client's `env` block) win over a `.env` file in the working directory. A file passed with
`--env <path>` overrides both the environment and `./.env`.

### Connection

| Variable | Required | Purpose |
|----------|----------|---------|
| `UMBRACO_BASE_URL` | yes | Base URL of your Umbraco instance |
| `UMBRACO_CLIENT_ID` | yes | API user's client ID |
| `UMBRACO_CLIENT_SECRET` | yes | API user's client secret |
| `UMBRACO_FORMS_API_KEY` | no | Forms Delivery API key — see below |
| `UMBRACO_EXPECTED_MAJOR` | no | Override the expected Umbraco major version |

### Limiting the tool surface

118 tools is a lot of context. Narrow it down:

| Variable | Purpose |
|----------|---------|
| `UMBRACO_TOOL_MODES` | Enable named groups of collections (see below) |
| `UMBRACO_INCLUDE_TOOL_COLLECTIONS` | Only these collections |
| `UMBRACO_EXCLUDE_TOOL_COLLECTIONS` | Everything except these |
| `UMBRACO_INCLUDE_TOOLS` / `UMBRACO_EXCLUDE_TOOLS` | Individual tools by name |
| `UMBRACO_INCLUDE_SLICES` / `UMBRACO_EXCLUDE_SLICES` | By operation type, e.g. `delete` |
| `UMBRACO_READONLY` | Block every write operation |
| `UMBRACO_DRY_RUN` | Log writes instead of performing them; write tools return a preview instead of their normal result |

Available modes:

| Mode | Includes |
|------|----------|
| `forms-authoring` | Building forms: forms, templates, field types, pickers, folders, recycle bin, themes |
| `data-sources` | Data sources and prevalue sources |
| `submissions` | Submitted records, analytics, workflow types |
| `admin` | Config, licensing, updates, members, email templates, export/import |
| `forms-management-all` | All 22 Forms management collections |
| `umbraco-server` | Server information only |

```json
"env": {
  "UMBRACO_TOOL_MODES": "forms-authoring,submissions",
  "UMBRACO_READONLY": "true"
}
```

> **Note:** the Delivery API tools (`form-submission`) aren't part of any mode. If you set
> `UMBRACO_TOOL_MODES`, add `"UMBRACO_INCLUDE_TOOL_COLLECTIONS": "form-submission"` to keep them.

## What you get

| Collection | Tools | What it covers |
|------------|-------|----------------|
| `form` | 33 | Create, edit, copy, move, export and inspect forms; version history and audit log |
| `data-source` / `data-source-type` | 12 | External data sources backing form fields |
| `prevalue-source` / `prevalue-source-type` | 12 | Dropdown/checkbox value sources |
| `record` | 11 | Submitted entries — search, read, create, update, delete, workflow actions |
| `recycle-bin` | 9 | Browse, restore and permanently delete trashed forms and folders |
| `folder` | 7 | Organising forms into folders |
| `analytics` | 6 | Submission and workflow analytics |
| `picker` | 4 | Document type and data type pickers |
| `field-type` | 4 | Available field types and validation patterns |
| `export` | 3 | Export forms and submissions |
| `form-submission` | 2 | Delivery API: read definitions, submit entries |
| `member`, `email-template`, `workflow-type` | 6 | Members, email templates, workflow types |
| `config`, `licensing`, `updates`, `theme`, `media`, `form-template`, `acceptance-tests`, `umbraco-server` | 8 | Server-wide settings and status |
| `chained` | 1 | Info about the chained CMS server |

Run `--list-tools` for the full list with descriptions.

### Authoring forms

Three ways, in order of preference:

1. **`create-simple-form`** — a name and a flat list of `{label, type}` fields. Generates every
   GUID, page, fieldset and default for you. Use this for ordinary forms.
2. **`add-form-fields`** / **`delete-form-field`** — edit an existing form without restating it.
3. **`create-form`** / **`update-form`** — the full design, for conditions, workflows, multiple
   pages or custom field types.

## Forms Delivery API (optional)

Two tools — `get-form-definition` and `submit-form-entry` — use Umbraco's public Forms **Delivery**
API rather than the Management API. They let an assistant read a form the way a frontend sees it
(including field **aliases**) and submit entries against it.

These need extra setup, because the Delivery API is **off by default** and authenticates with an
`Api-Key` header instead of OAuth.

In your Umbraco project's `appsettings.json`:

```json
{
  "Umbraco": {
    "Forms": {
      "Options": {
        "EnableFormsApi": true
      },
      "Security": {
        "EnableAntiForgeryTokenForFormsApi": false,
        "FormsApiKey": "<a long random string>"
      }
    }
  }
}
```

- `EnableFormsApi` — the master switch; defaults to `false`.
- `FormsApiKey` — the shared secret sent as the `Api-Key` header.
- `EnableAntiForgeryTokenForFormsApi: false` — needed for server-to-server callers. The default
  (`true`) expects a browser-issued antiforgery token that an MCP server can't obtain, so leaving
  it on rejects requests that carry a valid key.

Restart the site, then set the matching key:

```json
"env": {
  "UMBRACO_FORMS_API_KEY": "<the same value as FormsApiKey>"
}
```

> **Treat the key as a credential.** Turning off the antiforgery token disables CSRF protection for
> the Forms API on that instance, and anyone holding `FormsApiKey` can submit entries to any form
> on it. Consider carefully before enabling this on production.

Full details in Umbraco's [Headless/AJAX Forms docs](https://docs.umbraco.com/umbraco-forms/developer/ajaxforms).

## Umbraco CMS tools

By default this server also chains to [`@umbraco-cms/mcp-dev`](https://www.npmjs.com/package/@umbraco-cms/mcp-dev)
(`@^19.0.0-beta.3` on this line, the CMS MCP's Umbraco 19 prereleases), exposing CMS tools (documents, media, members) alongside the Forms ones, prefixed `cms--`
(e.g. `cms--get-document`). It reuses the same credentials.

Set `DISABLE_MCP_CHAINING=true` to turn this off and run Forms tools only.

The hosted (Cloudflare Worker) server chains the same CMS tools, with the same `cms--` prefix,
in-process rather than as a subprocess, using the signed-in backoffice user's token. By default
its consent screen has no tool choices, as in the CMS editor MCP, and every Forms and CMS tool is
available. Set `ENABLE_CONSENT_TOOL_SELECTION=true` on the Worker to let users pick tool groups.
There the CMS tools are **opt-in**: the CMS groups have their own section, and only the ones
ticked are added. If you tick only CMS groups, tick the Forms groups you want too, or the Forms
tools are left out. `DISABLE_MCP_CHAINING=true` on the Worker leaves the CMS tools out, as it
does over stdio.

## Troubleshooting

| Symptom | Likely cause |
|---------|--------------|
| `401` on every tool | Wrong `UMBRACO_CLIENT_ID` / `UMBRACO_CLIENT_SECRET`, or the API user lacks permissions |
| Self-signed certificate errors | Local HTTPS instance — set `NODE_TLS_REJECT_UNAUTHORIZED=0` |
| Version mismatch warning, first tool call blocked | Instance isn't Umbraco 19 — use `@umbraco-forms/mcp` 18.x for Umbraco 18 or `@umbraco-forms/mcp@lts-17` for Umbraco 17, or set `UMBRACO_EXPECTED_MAJOR` |
| A tool says it needs a newer Umbraco Forms | The endpoint arrived later in the line — see the table under [Requirements](#which-version-for-which-umbraco) |
| `403` from the Delivery API tools | `UMBRACO_FORMS_API_KEY` missing or not matching `FormsApiKey`, or `EnableAntiForgeryTokenForFormsApi` is still `true` |
| `404` from the Delivery API for a form that exists | `EnableFormsApi` isn't `true`, or the site wasn't restarted |
| A tool you expected isn't listed | Check `UMBRACO_TOOL_MODES` and the include/exclude variables with `--debug-config` |
| A value in `.env` seems to be ignored | The same variable is also set in your MCP client's `env` block or your shell, and that wins over `./.env`. Remove one of them, or pass the file with `--env <path>` |

## Contributing

Setting up the repo, running the demo Umbraco site and the test suites: see
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT
