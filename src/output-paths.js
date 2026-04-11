import { DEFAULT_DIST_DIR } from "./config.js";
import { readPackageVersion } from "./index-metadata.js";

export async function resolveOutputPaths({ packagePath } = {}) {
  const releaseVersion = await readPackageVersion(packagePath);
  return {
    releaseVersion,
    outputRoot: DEFAULT_DIST_DIR,
    iconsDir: `${DEFAULT_DIST_DIR}/icons`,
    indexPath: `${DEFAULT_DIST_DIR}/index.json`,
  };
}
