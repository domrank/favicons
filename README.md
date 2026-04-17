# Domain Favicon Collection

This repository publishes favicon snapshots keyed by domain.

- `main` contains the collector, the canonical domain list, and GitHub Actions workflows.
- `gh-pages` contains generated snapshot files and the published catalog site.
- tags such as `v0.1.1` are the immutable public release identifiers.
- pushes to `main` publish a new tag and matching GitHub Release when `package.json.version` is new.

## How To Use

Browse the published catalog at:

```text
https://domrank.github.io/favicons/
```

The catalog provides search, pagination, and direct links to each domain's representative PNG and manifest.

For local development, build `dist/` first and then start the Vite dev server:

```bash
npm run release-sample
npm run site-preview
```

That serves the catalog at `http://127.0.0.1:4173/`. Site code uses Vite hot reload, and changes under `dist/` trigger a full page reload.

You can also use:

```bash
make preview
```

### Representative PNG

For the simplest case, use the canonical PNG path for each domain:

```text
icons/<first-char>/<domain>/favicon.png
```

Examples for `github.com` at tag `v0.1.1`:

```text
https://cdn.jsdelivr.net/gh/domrank/favicons@v0.1.1/icons/g/github.com/favicon.png
https://raw.githubusercontent.com/domrank/favicons/v0.1.1/icons/g/github.com/favicon.png
```

The shard directory is the first character of the normalized host name, lowercased.

Examples:

- `github.com` -> `icons/g/github.com/favicon.png`
- `telegram.org` -> `icons/t/telegram.org/favicon.png`
- `100.daum.net` -> `icons/1/100.daum.net/favicon.png`

### Other Formats And Sizes

Each domain also has a folder with the original collected files and a manifest:

```text
icons/<first-char>/<domain>/
  favicon.png
  manifest.json
  favicon.svg
  favicon.ico
  favicon.ico.32.png
  favicon.192.png
  gstatic.32.png
```

Examples for `github.com`:

```text
https://cdn.jsdelivr.net/gh/domrank/favicons@v0.1.1/icons/g/github.com/manifest.json
https://cdn.jsdelivr.net/gh/domrank/favicons@v0.1.1/icons/g/github.com/favicon.svg
https://cdn.jsdelivr.net/gh/domrank/favicons@v0.1.1/icons/g/github.com/favicon.ico
https://cdn.jsdelivr.net/gh/domrank/favicons@v0.1.1/icons/g/github.com/favicon.ico.32.png
```

Use `manifest.json` when you need exact file names, sizes, origins, or aliases.

### Programmatic Lookup

If you want to enumerate the published domains instead of constructing paths yourself, start from:

```text
https://cdn.jsdelivr.net/gh/domrank/favicons@v0.1.1/index.json
https://raw.githubusercontent.com/domrank/favicons/v0.1.1/index.json
```

The published index looks like:

```json
{
  "tag": "v0.1.1",
  "exported_at": "2026-04-11T08:00:00Z",
  "domain_count": 74,
  "domains": {
    "github.com": "icons/g/github.com",
    "telegram.org": "icons/t/telegram.org"
  }
}
```

`domains` maps each normalized host name to its folder, relative to the repository root.

## Manifest Format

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

Origin meanings:

- `html`: discovered from page markup such as `<link rel="icon">`
- `root`: discovered from standard root paths such as `/favicon.ico`
- `gstatic`: discovered from `https://t0.gstatic.com/faviconV2`

`sizes` records actual square sizes embedded in the stored file.

- ICO files can expose multiple sizes, for example `[16, 32, 48]`
- raster files are accepted only when they are square
- SVG files use `[]` when no concrete square size can be inferred

Current per-domain manifest format:

- `manifest_version` is `4`
- if `manifest_version` is missing, it is treated as `0`
- any version other than `4` is considered stale and will be rebuilt

## Contributing

### Add Domains

Edit `input/domains.txt` directly.

- parent domains go on top-level lines
- subdomains go on `- ` lines directly under their parent
- keep parent domains sorted alphabetically
- keep each parent's subdomains sorted alphabetically

Example:

```text
google.com
- docs.google.com
- drive.google.com
```

Rules:

### Validate

```bash
npm run validate
# or: make validate
```

### Local Preview

`npm run release` builds the full snapshot that GitHub Actions publishes. You can run it locally, but it may take a long time because it downloads the full domain set:

```bash
npm run release
# or: make release
```

For faster local testing, use `npm run release-sample`, which downloads only the first 5 parent domains:

```bash
npm run release-sample
# or: make release-sample
```

To browse the local catalog after either build, run:

```bash
npm run site-preview
# or: make site-preview
```

To test one or more hosts that are already listed in `input/domains.txt`, use:

```bash
npm run collection -- release --domain github.com --domain google.com
```

Both commands clean and rebuild `dist/`.

### Release Flow

GitHub Actions is the publication path.

1. Edit `input/domains.txt`.
2. Validate locally if needed.
3. Bump `package.json.version` when you intend to publish.
4. Open a PR against `main`.
5. Merge to `main`.

Published tags use:

```text
v<package.json.version>
```

If the tag already exists, the publish workflow skips release creation.

If a previously published domain fails to download during publish, the workflow keeps that domain's previous snapshot from `gh-pages`. If a newly added domain fails and no previous snapshot exists for it, the publish step fails.
