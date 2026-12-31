// Serve only the built game and the named downloads, never the working tree.
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve("dist");
const downloads = path.resolve(process.env.DOWNLOAD_DIR || root);
const files = new Set([
  "Lintas-Jawa-Android.apk",
  "Lintas-Jawa-PC.zip",
  "Jelajah-Jawa.zip",
  "Lintas-Lengkap.zip",
  "Map3D.zip",
]);
const mime = {
  svg: "image/svg+xml",
  bin: "application/octet-stream",
  html: "text/html;charset=utf-8",
  js: "text/javascript",
  json: "application/json",
  jpg: "image/jpeg",
  glb: "model/gltf-binary",
  css: "text/css",
  webp: "image/webp",
  zip: "application/zip",
  apk: "application/vnd.android.package-archive",
  png: "image/png",
};
http
  .createServer((req, res) => {
    let name;
    try {
      name =
        decodeURIComponent(new URL(req.url, "http://localhost").pathname).slice(
          1,
        ) || "index.html";
    } catch {
      return res.writeHead(400).end();
    }
    const dl = files.has(name);
    const file = path.resolve(dl ? downloads : root, name);
    if (
      (!dl && !file.startsWith(root + path.sep)) ||
      name.includes("\0") ||
      !["GET", "HEAD"].includes(req.method)
    )
      return res.writeHead(404).end();
    const stat = fs.statSync(file, { throwIfNoEntry: false });
    if (!stat?.isFile()) return res.writeHead(404).end();
    const size = stat.size;
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const start = range ? Number(range[1]) : 0,
      end = range?.[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    if (start > end) return res.writeHead(416).end();
    if (range) res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
    if (dl)
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="' + name + '"',
      );
    res.writeHead(range ? 206 : 200, {
      "Content-Type":
        mime[path.extname(name).slice(1)] || "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
    });
    if (req.method === "HEAD") return res.end();
    const stream = fs.createReadStream(file, { start, end });
    res.on("close", () => stream.destroy());
    stream.on("error", () => res.destroy()).pipe(res);
  })
  .listen(Number(process.env.PORT || 3000), "0.0.0.0");
