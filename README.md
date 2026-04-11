# Domain Favicon Collection

This repository builds and publishes favicon snapshots keyed by domain.

- `main` is the source branch for the Node.js collector, the canonical domain list, and GitHub Actions workflows.
- GitHub Actions builds a fresh collection from `main`, stages a publishable tree, writes it to the `release` branch, and tags that published commit.
- `package.json` `version` is the single release identifier for both source and published data.
- Consumers should use jsDelivr URLs pinned to immutable tags.
- Local commands exist to validate inputs, debug downloads, and preview the exact snapshot tree that GitHub Actions will publish.

## Direct Usage

Published data is meant to be consumed by tag.

- Raw GitHub: `https://raw.githubusercontent.com/<owner>/<repo>/<tag>/...`
- jsDelivr: `https://cdn.jsdelivr.net/gh/<owner>/<repo>@<tag>/...`

Unlike repos that publish one normalized `DOMAIN.png` per site, this repo publishes all collected icons for each domain. Consumers should:

1. read `index.json`
2. resolve the domain's folder from the `domains` map
3. read that folder's `manifest.json`
4. fetch one or more files listed in the manifest

Start here:

```text
https://cdn.jsdelivr.net/gh/<owner>/<repo>@v0.1.0/index.json
https://raw.githubusercontent.com/<owner>/<repo>/v0.1.0/index.json
```

The published index looks like:

```json
{
  "tag": "v0.1.0",
  "domain_count": 74,
  "domains": {
    "github.com": "icons/g/github.com",
    "telegram.org": "icons/t/telegram.org"
  }
}
```

From there, access the per-domain manifest:

```text
https://cdn.jsdelivr.net/gh/<owner>/<repo>@v0.1.0/icons/g/github.com/manifest.json
https://raw.githubusercontent.com/<owner>/<repo>/v0.1.0/icons/g/github.com/manifest.json
```

Then fetch individual files from the same folder:

```text
https://cdn.jsdelivr.net/gh/<owner>/<repo>@v0.1.0/icons/g/github.com/favicon.svg
https://cdn.jsdelivr.net/gh/<owner>/<repo>@v0.1.0/icons/g/github.com/favicon.ico
https://cdn.jsdelivr.net/gh/<owner>/<repo>@v0.1.0/icons/g/github.com/favicon.ico.32.png
```

Do not assume a single `DOMAIN_NAME.png` path in this repository. The canonical lookup path is `index.json` followed by each domain folder's `manifest.json`.

## Branch Model

- `main`: source code, `input/domains.txt`, release automation
- `release`: generated publication tree for CDN consumers
- tags: immutable published snapshots that point at commits on `release`

The source branch keeps the canonical input list at `input/domains.txt`. Published releases contain only generated snapshot data. Local full builds and local sample builds both write directly to `dist/`.

## Published Layout

GitHub Actions builds this tree locally under `dist/` and then publishes that same tree to `release`:

```text
dist/
  index.json
  icons/
```

Consumers start from:

```text
index.json
```

The published index schema includes:

- `tag`
- `exported_at`
- `domain_count`
- `domains`

`domains` maps each normalized host name to its per-domain folder, relative to the repository root.

Each domain folder looks like this:

```text
icons/x/example.com/
  manifest.json
  favicon.svg
  favicon.ico
  favicon.ico.32.png
  favicon.192.png
  gstatic.32.png
```

The shard directory is the first character of the normalized host, with `_` used as a fallback when the first character is not alphanumeric.

## Manifest

Each per-domain `manifest.json` stores:

- `manifest_version`
- `updated_at`
- `domain`
- `icons`

Each item in `icons` stores:

- `file`
- `origin`
- `url`
- `sizes`
- optional `aliases`

`url` is the canonical source URL for the stored file.

`sizes` records the actual square sizes embedded in the stored file:

- ICO files can expose multiple sizes, for example `[16, 32, 48]`
- raster files are accepted only when they are square
- SVG files use `[]` when no concrete square size can be inferred

`aliases` are written only when the same stored file was found through additional sources. Each alias keeps:

- `origin`
- `url`

Current format:

- `manifest_version` is `4`
- if `manifest_version` is missing, it is treated as `0`
- any version other than `4` is considered stale and will be rebuilt

`updated_at` is a UTC ISO 8601 timestamp, for example `2024-08-13T11:41:48Z`.

For `manifest_version: 4`, the default selection priority is:

1. `html`
2. `root`
3. `gstatic`

Origin meanings:

- `html`: discovered from page markup such as `<link rel="icon">`
- `root`: discovered from standard root paths such as `/favicon.ico`
- `gstatic`: discovered from `https://t0.gstatic.com/faviconV2`

Within `icons`, entries are ordered by the same preference policy.

## Naming Rules

- direct assets keep the `favicon` prefix: `favicon.svg`, `favicon.ico`, `favicon.{size}.png`
- extracted ICO sub-images use `favicon.ico.{size}.png`
- `gstatic` assets use the `gstatic` prefix: `gstatic.{size}.png`
- when names would collide, a stable hash suffix is appended before the extension

## GitHub Actions

GitHub Actions is the publication path. Local commands are for preview and debugging only.

### `validate.yml`

Runs on pushes to `main` and on pull requests. It checks:

- `input/domains.txt` validity
- JavaScript syntax for `src/*.js`
- tag policy generation

### `publish-release.yml`

Runs on `workflow_dispatch`. It:

1. reads `package.json.version`
2. fails if `v<version>` already exists
3. validates `input/domains.txt`
4. builds the collection from the canonical domain list
5. writes `dist/`
6. uploads that tree as a workflow artifact
7. publishes that tree to the `release` branch
8. creates the matching immutable git tag

The release workflow is version-driven, not date-driven. Bump `package.json.version` before publishing a new release.

## Tag Policy

Published tags use:

```text
v<package.json.version>
```

Examples:

- `v0.1.0`
- `v1.2.3`

Rules:

- tags are immutable
- tags are derived directly from `package.json.version`
- the release workflow fails if the tag already exists
- tags point to commits on `release`

## Contributor Workflow

1. Edit `input/domains.txt` directly.
2. Validate or test locally if needed.
3. Bump `package.json.version` when you intend to publish a new release.
4. Open a PR against `main`.
5. After merge, publish from GitHub Actions.

Generated snapshot output belongs on `release`, not on `main`.

## Local Preview

Local execution exists to preview what GitHub Actions will publish.

Local preview requires Node.js `20` or newer.

For the most common local commands, you can use either `npm run ...` or the matching `make` shortcut.

Validate the canonical domain list:

```bash
npm run validate
# or: make validate
```

Edit `input/domains.txt` directly when adding domains. Use top-level lines for parent hosts and `- ` lines for subdomains. Keep parent hosts sorted alphabetically, and keep each parent's subdomains sorted alphabetically:

```bash
vi input/domains.txt
npm run validate
```

Example format:

```text
airbnb.com

cncf.io
- gitlab.cncf.io
- landscape.cncf.io
```

Build the full snapshot locally:

```bash
npm run release
# or: make release
```

This cleans and rebuilds `dist/`, including `dist/index.json` and `dist/icons/...`.

For a smaller local preview snapshot, use:

```bash
npm run release-sample
# or: make release-sample
```

That command also cleans and rebuilds `dist/`, but only for the first 5 parent domains from `input/domains.txt`.

When you pass `--domain <parent-host>`, the downloader includes that parent host and any `- ` subdomains declared directly under it. Passing a subdomain host downloads only that specific host.

If you need the raw CLI for a less common command shape, use:

```bash
npm run collection -- <command> ...
```
