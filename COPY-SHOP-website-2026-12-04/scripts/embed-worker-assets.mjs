import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const source = readFileSync(resolve(root, "worker/index.js"), "utf8");
const assets = {
  "__HERO_IMAGE_DATA_URL__": ["assets/hero-logo-cutout.png", "image/png"],
  "__PRODUCT_GASHAPON_DATA_URL__": ["assets/products/gashapon.jpg", "image/jpeg"],
  "__PRODUCT_COFFEE_DATA_URL__": ["assets/products/fourbucks-coffee.jpg", "image/jpeg"],
  "__PRODUCT_TSHIRT_DATA_URL__": ["assets/products/like-tshirt.jpg", "image/jpeg"],
  "__PRODUCT_BADGE_DATA_URL__": ["assets/products/popup-badge.jpg", "image/jpeg"],
  "__PRODUCT_BAG_DATA_URL__": ["assets/products/woven-bag.jpg", "image/jpeg"],
  "__PRODUCT_STICKERS_DATA_URL__": ["assets/products/fourbucks-stickers.jpg", "image/jpeg"],
};

function stripJpegMetadata(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;
  const chunks = [bytes.subarray(0, 2)];
  let offset = 2;
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1];
    if (marker === 0xda || marker === 0xd9) break;
    const length = bytes.readUInt16BE(offset + 2);
    const end = offset + 2 + length;
    if (end > bytes.length) break;
    if (marker !== 0xe1 && marker !== 0xed && marker !== 0xfe) chunks.push(bytes.subarray(offset, end));
    offset = end;
  }
  chunks.push(bytes.subarray(offset));
  return Buffer.concat(chunks);
}

let output = source;
for (const [placeholder, [path, mime]] of Object.entries(assets)) {
  let bytes = readFileSync(resolve(root, path));
  if (mime === "image/jpeg") bytes = stripJpegMetadata(bytes);
  output = output.replaceAll(placeholder, `data:${mime};base64,${bytes.toString("base64")}`);
}

if (output === source || Object.keys(assets).some((placeholder) => output.includes(placeholder))) {
  throw new Error("One or more embedded image placeholders were not replaced.");
}
writeFileSync(resolve(root, "dist/server/index.js"), output);
