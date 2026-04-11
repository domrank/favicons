import { promises as fs } from "node:fs";
import path from "node:path";
import { formatManifestJson, utcTimestamp } from "./json.js";
import { relativeFolderPath, targetFolder } from "./layout.js";

export const DEFAULT_PACKAGE_FILE = "package.json";
export const INDEX_METADATA_PATH = "index.json";

const SEMVER_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z-.]+)?(?:\+[0-9A-Za-z-.]+)?$/;

export async function readPackageVersion(packagePath = DEFAULT_PACKAGE_FILE) {
  let data;
  try {
    data = JSON.parse(await fs.readFile(packagePath, "utf8"));
  } catch (error) {
    throw new Error(`failed to read ${packagePath}: ${error.message}`);
  }
  const version = typeof data.version === "string" ? data.version.trim() : "";
  if (!SEMVER_RE.test(version)) {
    throw new Error(`package.json version must be a valid semver string: ${packagePath}`);
  }
  return version;
}

export function buildReleaseTag(releaseVersion) {
  const version = typeof releaseVersion === "string" ? releaseVersion.trim() : "";
  if (!SEMVER_RE.test(version)) {
    throw new Error(`release version must be a valid semver string: ${releaseVersion}`);
  }
  return `v${version}`;
}

export function buildIndexMetadata(domains, releaseVersion, iconsDir) {
  return {
    tag: buildReleaseTag(releaseVersion),
    exported_at: utcTimestamp(),
    domain_count: domains.length,
    domains: Object.fromEntries(
      [...domains].sort().map((domain) => [domain, relativeFolderPath(targetFolder(iconsDir, domain))]),
    ),
  };
}

export async function writeIndexMetadataFile(indexMetadata, outputPath = INDEX_METADATA_PATH) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${formatManifestJson(indexMetadata)}\n`, "utf8");
}
