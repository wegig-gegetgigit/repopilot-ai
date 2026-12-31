// Export one self-contained file: no server, atlas or third-party CDN needed.
import { build } from "vite";
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
const art = {};
for (const file of await readdir("public/art")) {
  if (file.endsWith(".webp"))
    art[file.slice(0, -5)] =
      "data:image/webp;base64," +
      (await readFile("public/art/" + file)).toString("base64");
}
const result = await build({
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    lib: { entry: "main.js", name: "Lintas", formats: ["iife"] },
  },
});
const code = (Array.isArray(result) ? result[0] : result).output.find(
  (f) => f.type === "chunk",
).code;
const css = await readFile("style.css", "utf8");
const template = await readFile("index.html", "utf8");
const html = template
  .replace(/<link rel="stylesheet"[^>]*>/, () => "<style>" + css + "</style>")
  .replace(/<a href=".\/atlas.html"[^>]*>[^<]*<\/a>/, "")
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () =>
      "<script>globalThis.lintasArt=" +
      JSON.stringify(art) +
      ";" +
      code.replaceAll("</script", "<\\/script") +
      "</script>",
  );
await mkdir("dist", { recursive: true });
await writeFile("dist/Lintas-Jawa.html", html);
// Keep compressed geographic tiles in the offline edition. Decode only nearby tiles.
const tiles = {},
  signs = {};
for (const file of await readdir("public/streets")) {
  if (file.endsWith(".bin"))
    tiles[file.slice(0, -4)] = (
      await readFile("public/streets/" + file)
    ).toString("base64");
}
for (const file of await readdir("public/data/contoh-svg")) {
  signs["contoh-svg/" + file] =
    "data:image/svg+xml;base64," +
    (await readFile("public/data/contoh-svg/" + file)).toString("base64");
}
const manifest = await readFile("public/map/index.json", "utf8");
await writeFile(
  "dist/Jelajah-Jawa.html",
  html.replace(
    "<script>globalThis.lintasArt=",
    () =>
      "<script>globalThis.lintasTiles=" +
      JSON.stringify(tiles) +
      ";globalThis.lintasManifest=" +
      manifest +
      ";globalThis.lintasSigns=" +
      JSON.stringify(signs) +
      ";globalThis.lintasArt=",
  ),
);
