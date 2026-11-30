import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = new URL("../public/demo-galleries/", import.meta.url);
const source = JSON.parse(await readFile(new URL("../../docs/data/demo-gyms.json", import.meta.url), "utf8"));
const compiled = await build({
  entryPoints: [fileURLToPath(new URL("./demo-gallery-entry.ts", import.meta.url))],
  bundle: true, write: false, platform: "browser", format: "esm", minify: true,
});
const server = createServer((req, res) => {
  if (req.url === "/scene.js") {
    res.setHeader("Content-Type", "text/javascript");
    res.end(compiled.outputFiles[0].contents);
    return;
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end('<!doctype html><html lang="en"><title>Gym gallery renderer</title><style>body{margin:0}canvas{display:block}</style><script type="module" src="/scene.js"></script></html>');
});
await new Promise((resolve) => server.listen(0,"127.0.0.1",resolve));
let browser;
try {
  browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const page = await browser.newPage({ viewport: { width: 900, height: 600 } });
  page.on("pageerror",(error)=>console.error(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.waitForFunction(() => typeof window.renderGym === "function");
  const manifest = {};
  for (const gym of source) {
    const directory = new URL(gym.id + "/",base);
    await mkdir(directory,{recursive:true});
    manifest[gym.id] = [];
    for (let angle = 0; angle < 5; angle++) {
      const metrics = await page.evaluate(([id,index]) => window.renderGym(id,index),[gym.id,angle]);
      if (metrics.calls > 70 || metrics.triangles > 22_000 || metrics.textures > 32) {
        throw new Error(`3D asset budget exceeded in ${gym.id}: ${JSON.stringify(metrics)}`);
      }
      const png = await page.locator("canvas").screenshot({ timeout: 60_000 });
      const photo = sharp(png);
      const stats = await photo.stats();
      if (stats.entropy < 2.5) throw new Error(`Blank or near-blank render for ${gym.id} angle ${angle + 1}`);
      const name = String(angle + 1);
      for (const width of [360,900]) {
        const out = fileURLToPath(new URL(`${name}-${width}.webp`,directory));
        const { size } = await photo.clone().resize(width).webp({ quality: 85 }).toFile(out);
        if (size > 160_000) throw new Error(`Gallery budget exceeded for ${out}`);
      }
      const blur = await photo.clone().resize(24).webp({ quality: 60 }).toBuffer();
      manifest[gym.id].push(`data:image/webp;base64,${blur.toString("base64")}`);
    }
    console.log(`${gym.id}: 5 distinct camera angles, 10 WebP files`);
  }
  await writeFile(new URL("../src/lib/demo-gallery.json",import.meta.url), JSON.stringify(manifest,null,2)+"\n");
} finally {
  await browser?.close();
  server.close();
}
