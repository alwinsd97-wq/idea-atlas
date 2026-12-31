"use strict";
const http = require("node:http");
const path = require("node:path");
const fs = require("node:fs");
const root = path.join(__dirname, "../dist/client");
const prefix = "/idea-atlas/";
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".webp": "image/webp",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
};
const server = http.createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405);
    return res.end();
  }
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  if (pathname === "/" || pathname === "/idea-atlas") {
    res.writeHead(302, { location: prefix });
    return res.end();
  }
  if (!pathname.startsWith(prefix)) {
    res.writeHead(404);
    return res.end("Not found");
  }
  let local = path.resolve(root, pathname.slice(prefix.length));
  if (local !== root && !local.startsWith(root + path.sep)) {
    res.writeHead(403);
    return res.end();
  }
  if (!fs.existsSync(local) || !fs.statSync(local).isFile()) {
    if (pathname.startsWith(prefix + "assets/") || path.extname(pathname)) {
      res.writeHead(404);
      return res.end("Asset not found");
    }
    local = path.join(root, "_shell.html");
  }
  res.writeHead(200, {
    "content-type": mime[path.extname(local)] || "application/octet-stream",
    "x-content-type-options": "nosniff",
    "cache-control": "no-cache",
  });
  if (req.method === "HEAD") return res.end();
  fs.createReadStream(local).pipe(res);
});
server.on("error", (error) => {
  console.error("Could not start the local preview:", error.message);
  process.exitCode = 1;
});
server.listen(Number(process.env.PORT) || 4175, "127.0.0.1", () =>
  console.log(
    `IdeaAtlas preview is ready. Open http://127.0.0.1:${server.address().port}/idea-atlas/ in your browser. Press Ctrl+C to stop.`,
  ),
);
