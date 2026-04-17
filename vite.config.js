import { createReadStream } from "node:fs";
import { promises as fs } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const ROOT_DIR = process.cwd();
const DIST_DIR = path.resolve(ROOT_DIR, "dist");

function contentType(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  switch (extension) {
    case ".css":
      return "text/css; charset=utf-8";
    case ".gif":
      return "image/gif";
    case ".html":
      return "text/html; charset=utf-8";
    case ".ico":
      return "image/x-icon";
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".js":
      return "text/javascript; charset=utf-8";
    case ".json":
      return "application/json; charset=utf-8";
    case ".png":
      return "image/png";
    case ".svg":
      return "image/svg+xml";
    case ".txt":
      return "text/plain; charset=utf-8";
    case ".webp":
      return "image/webp";
    default:
      return "application/octet-stream";
  }
}

function safeJoin(rootDir, requestPath) {
  const resolved = path.resolve(rootDir, `.${requestPath}`);
  const relative = path.relative(rootDir, resolved);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return null;
  }
  return resolved;
}

async function serveFile(targetPath, response) {
  try {
    const stat = await fs.stat(targetPath);
    const filePath = stat.isDirectory() ? path.join(targetPath, "index.html") : targetPath;
    const fileStat = stat.isDirectory() ? await fs.stat(filePath) : stat;
    response.writeHead(200, {
      "Cache-Control": "no-store",
      "Content-Length": fileStat.size,
      "Content-Type": contentType(filePath),
    });
    createReadStream(filePath).pipe(response);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
}

function publishedSnapshotPlugin() {
  return {
    name: "published-snapshot",
    configureServer(server) {
      server.watcher.add(DIST_DIR);

      const fullReload = (file) => {
        if (!file || !file.startsWith(DIST_DIR)) {
          return;
        }
        server.ws.send({ type: "full-reload" });
      };

      server.watcher.on("add", fullReload);
      server.watcher.on("change", fullReload);
      server.watcher.on("unlink", fullReload);

      server.middlewares.use(async (request, response, next) => {
        const pathname = decodeURIComponent(new URL(request.url || "/", "http://127.0.0.1").pathname);
        if (pathname !== "/index.json" && !pathname.startsWith("/icons/")) {
          next();
          return;
        }

        const filePath = safeJoin(DIST_DIR, pathname);
        if (!filePath) {
          response.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
          response.end("Bad request");
          return;
        }

        await serveFile(filePath, response);
      });
    },
  };
}

export default defineConfig(({ command }) => ({
  root: "site",
  publicDir: "public",
  base: command === "serve" ? "/" : "/favicons/",
  build: {
    assetsDir: "site-assets",
    emptyOutDir: false,
    outDir: path.resolve(ROOT_DIR, "dist"),
  },
  plugins: [publishedSnapshotPlugin()],
}));
