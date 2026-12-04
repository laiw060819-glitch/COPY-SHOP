import { readFileSync, statSync } from "node:fs";

const workerPath = new URL("../dist/server/index.js", import.meta.url);
const manifestPath = new URL("../dist/.openai/hosting.json", import.meta.url);
const source = readFileSync(workerPath, "utf8");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

if (!source.includes("export default") || !source.includes("async fetch")) {
  throw new Error("Worker artifact must default-export an async fetch handler.");
}
for (const match of source.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  new Function(match[1]);
}
if (/__[A-Z0-9_]+_DATA_URL__/.test(source)) {
  throw new Error("One or more image placeholders were not embedded.");
}
if ((source.match(/class="product"/g) || []).length !== 6) {
  throw new Error("The product preview must contain all six supplied items.");
}
if (/id="file"[^>]*\bcapture=/.test(source)) {
  throw new Error("The mobile file picker must allow Photos or Files instead of forcing camera capture.");
}
if (manifest.project_id !== "appgprj_6b1155d34ac48191928777da65c2424f") {
  throw new Error("Hosting manifest lost the persisted Site project ID.");
}
if (manifest.r2 !== "BUCKET") {
  throw new Error("The public gallery requires the BUCKET R2 binding.");
}
if (statSync(workerPath).size > 8 * 1024 * 1024) {
  throw new Error("Worker source unexpectedly exceeds 8 MiB.");
}

console.log("COPY SHOP artifact checks passed.");
